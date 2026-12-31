/*
 *  opensc4D - 4D extension of OpenSCAD
 *
 *  This program is free software; you can redistribute it and/or modify
 *  it under the terms of the GNU General Public License as published by
 *  the Free Software Foundation; either version 2 of the License, or
 *  (at your option) any later version.
 */

#ifdef ENABLE_4D

#include "wasm/opensc4d_wasm_api.h"

#include <algorithm>
#include <array>
#include <cctype>
#include <chrono>
#include <cmath>
#include <cstddef>
#include <cstdint>
#include <cstdlib>
#include <cstring>
#include <deque>
#include <exception>
#include <filesystem>
#include <iomanip>
#include <limits>
#include <locale>
#include <memory>
#include <new>
#include <optional>
#include <sstream>
#include <string>
#include <utility>
#include <vector>

#include "Feature.h"
#include "FontCache.h"
#include "core/AST.h"
#include "core/BuiltinContext.h"
#include "core/Builtins.h"
#include "core/Context.h"
#include "core/EvaluationSession.h"
#include "core/ScopeContext.h"
#include "core/SourceFile.h"
#include "core/Tree.h"
#include "core/Value.h"
#include "core/node.h"
#include "geometry/Geometry.h"
#include "geometry/GeometryCache.h"
#include "geometry/GeometryEvaluator.h"
#include "geometry/PolySet.h"
#include "geometry/PolySetUtils.h"
#include "geometry/Polygon2d.h"
#include "geometry/four/Dim4Analyzer.h"
#include "geometry/four/PlaneCut4.h"
#include "geometry/four/SliceEvaluator.h"
#include "geometry/four/linalg4.h"
#include "glview/ColorMap.h"
#include "glview/RenderSettings.h"
#include "openscad.h"
#include "platform/PlatformUtils.h"
#include "utils/exceptions.h"
#include "utils/printutils.h"
#ifdef ENABLE_MANIFOLD
#include "geometry/manifold/ManifoldGeometry.h"
#endif

namespace {

namespace fs = std::filesystem;

constexpr size_t kMaxLogEntries = 200;
constexpr size_t kGeometryCacheMaxMB = 64;
constexpr double kHyperplaneEps = 1e-12;
constexpr float kOpaqueAlphaThreshold = 0.999f;

using SteadyClock = std::chrono::steady_clock;

double elapsedMs(SteadyClock::time_point start)
{
  const auto end = SteadyClock::now();
  return std::chrono::duration<double, std::milli>(end - start).count();
}

bool sameHyperplane(const std::optional<Hyperplane4>& a, const Hyperplane4& b)
{
  if (!a.has_value()) return false;
  return (a->n - b.n).cwiseAbs().maxCoeff() <= kHyperplaneEps &&
         std::abs(a->d - b.d) <= kHyperplaneEps;
}

std::string alignedAxisLabel(const Vector4d& v)
{
  static constexpr const char *kNames[4] = {"X", "Y", "Z", "W"};
  int best = 0;
  double best_mag = std::abs(v[0]);
  for (int i = 1; i < 4; ++i) {
    const double mag = std::abs(v[i]);
    if (mag > best_mag) {
      best_mag = mag;
      best = i;
    }
  }
  if (best_mag >= 1.0 - 1e-6) {
    return (v[best] >= 0.0) ? std::string(kNames[best]) : (std::string("-") + kNames[best]);
  }
  return "";
}

std::array<std::string, 3> frameAxisLabels(const HyperFrame& f)
{
  static constexpr const char *kFallback[3] = {"u", "v", "m"};
  std::array<std::string, 3> labels;
  for (int c = 0; c < 3; ++c) {
    labels[c] = alignedAxisLabel(f.E.col(c));
    if (labels[c].empty()) labels[c] = kFallback[c];
  }
  return labels;
}

std::array<std::string, 2> cutAxisLabels(const CutFrame& c, bool flipView)
{
  const Vector4d f0 = flipView ? Vector4d(-c.F.col(0)) : Vector4d(c.F.col(0));
  std::string l0 = alignedAxisLabel(f0);
  std::string l1 = alignedAxisLabel(c.F.col(1));
  if (l0.empty() || l1.empty()) {
    return {flipView ? "-u" : "u", "v"};
  }
  return {std::move(l0), std::move(l1)};
}

void writeAxisLabel(char dst[4], const std::string& label)
{
  std::memset(dst, 0, 4);
  const size_t n = std::min<size_t>(3, label.size());
  std::memcpy(dst, label.data(), n);
}

uint8_t floatToU8(float v)
{
  const float clamped = std::clamp(v, 0.0f, 1.0f);
  return static_cast<uint8_t>(std::lround(clamped * 255.0f));
}

void appendJsonString(std::ostringstream& out, const std::string& s)
{
  out << '"';
  for (unsigned char c : s) {
    switch (c) {
    case '"':  out << "\\\""; break;
    case '\\': out << "\\\\"; break;
    case '\b': out << "\\b"; break;
    case '\f': out << "\\f"; break;
    case '\n': out << "\\n"; break;
    case '\r': out << "\\r"; break;
    case '\t': out << "\\t"; break;
    default:
      if (c < 0x20) {
        out << "\\u" << std::hex << std::setw(4) << std::setfill('0') << static_cast<int>(c)
            << std::dec;
      } else {
        out << static_cast<char>(c);
      }
      break;
    }
  }
  out << '"';
}

double finiteOrZero(double v)
{
  return std::isfinite(v) ? v : 0.0;
}

std::string movieViewToString(four::MovieView mv)
{
  switch (mv) {
  case four::MovieView::V1:  return "v1";
  case four::MovieView::V2:  return "v2";
  case four::MovieView::V3:  return "v3";
  case four::MovieView::All:
  default:                   return "all";
  }
}

struct PackedTri {
  std::array<float, 9> pos;
  std::array<float, 9> nrm;
  std::array<uint8_t, 4> rgba;
};

void emitTriangle(const Vector3d& a, const Vector3d& b, const Vector3d& c, const Color4f& col,
                  std::vector<PackedTri>& opaque, std::vector<PackedTri>& translucent)
{
  const Vector3d raw_n = (b - a).cross(c - a);
  const double len = raw_n.norm();
  if (!std::isfinite(len) || len <= 1e-18) return;
  const Vector3d n = raw_n / len;

  PackedTri tri;
  tri.pos = {
    static_cast<float>(a.x()), static_cast<float>(a.y()), static_cast<float>(a.z()),
    static_cast<float>(b.x()), static_cast<float>(b.y()), static_cast<float>(b.z()),
    static_cast<float>(c.x()), static_cast<float>(c.y()), static_cast<float>(c.z()),
  };
  const float nx = static_cast<float>(n.x());
  const float ny = static_cast<float>(n.y());
  const float nz = static_cast<float>(n.z());
  tri.nrm = {nx, ny, nz, nx, ny, nz, nx, ny, nz};
  tri.rgba = {floatToU8(col.r()), floatToU8(col.g()), floatToU8(col.b()), floatToU8(col.a())};

  if (col.a() >= kOpaqueAlphaThreshold) {
    opaque.push_back(tri);
  } else {
    translucent.push_back(tri);
  }
}

Color4f defaultFaceColor()
{
  auto scheme = ColorMap::instance().findColorScheme(RenderSettings::inst()->colorscheme);
  if (scheme) {
    Color4f c = ColorMap::getColor(*scheme, RenderColor::CGAL_FACE_FRONT_COLOR);
    if (c.hasRgb()) {
      if (!c.hasAlpha()) c.setAlpha(1.0f);
      return c;
    }
  }
  return Color4f(0.98f, 0.90f, 0.17f, 1.0f);
}

Color4f resolvePolyColor(const PolySet& ps, size_t face_idx, const Color4f& fallback)
{
  if (face_idx < ps.color_indices.size()) {
    const int32_t ci = ps.color_indices[face_idx];
    if (ci >= 0 && static_cast<size_t>(ci) < ps.colors.size()) {
      Color4f c = ps.colors[static_cast<size_t>(ci)];
      if (!c.hasRgb()) c.setRgb(fallback.r(), fallback.g(), fallback.b());
      if (!c.hasAlpha()) c.setAlpha(1.0f);
      return c;
    }
  }
  return fallback;
}

void collectPolySetTriangles(const PolySet& ps, const Color4f& fallback,
                             std::vector<PackedTri>& opaque, std::vector<PackedTri>& translucent)
{
  if (ps.isEmpty() || ps.getDimension() != 3) return;

  const bool use_direct_tri = ps.isTriangular();
  const bool assume_convex = bool(ps.convexValue());

  for (size_t fi = 0; fi < ps.indices.size(); ++fi) {
    const auto& poly = ps.indices[fi];
    if (poly.size() < 3) continue;
    const Color4f col = resolvePolyColor(ps, fi, fallback);

    if (poly.size() == 3) {
      emitTriangle(ps.vertices[poly[0]], ps.vertices[poly[1]], ps.vertices[poly[2]], col, opaque,
                   translucent);
    } else if (use_direct_tri || assume_convex) {
      for (size_t k = 1; k + 1 < poly.size(); ++k) {
        emitTriangle(ps.vertices[poly[0]], ps.vertices[poly[k]], ps.vertices[poly[k + 1]], col,
                     opaque, translucent);
      }
    } else {
      // Non-convex polygon: tessellate this single face's PolySet clone to preserve per-face color.
      auto single = std::make_unique<PolySet>(3);
      single->vertices.reserve(poly.size());
      IndexedFace idx_face;
      idx_face.reserve(poly.size());
      for (size_t k = 0; k < poly.size(); ++k) {
        single->vertices.push_back(ps.vertices[poly[k]]);
        idx_face.push_back(static_cast<int>(k));
      }
      single->indices.push_back(std::move(idx_face));
      auto tess = PolySetUtils::tessellate_faces(*single);
      if (!tess) continue;
      for (const auto& tf : tess->indices) {
        if (tf.size() != 3) continue;
        emitTriangle(tess->vertices[tf[0]], tess->vertices[tf[1]], tess->vertices[tf[2]], col,
                     opaque, translucent);
      }
    }
  }
}

void collectGeometryTriangles(const std::shared_ptr<const Geometry>& geom, const Color4f& fallback,
                              std::vector<PackedTri>& opaque, std::vector<PackedTri>& translucent)
{
  if (!geom || geom->isEmpty()) return;

  if (auto gl = std::dynamic_pointer_cast<const GeometryList>(geom)) {
    for (const auto& item : gl->flatten()) {
      collectGeometryTriangles(item.second, fallback, opaque, translucent);
    }
    return;
  }

  if (geom->getDimension() != 3) return;
  auto ps = PolySetUtils::getGeometryAsPolySet(geom);
  if (!ps || ps->isEmpty()) return;
  collectPolySetTriangles(*ps, fallback, opaque, translucent);
}

void serializeMeshBuffer(std::vector<uint8_t>& out, uint8_t view_id, bool is_4d,
                         const std::array<std::string, 3>& axis_labels,
                         const std::shared_ptr<const Geometry>& geom)
{
  std::vector<PackedTri> opaque;
  std::vector<PackedTri> translucent;
  if (geom && !geom->isEmpty()) {
    collectGeometryTriangles(geom, defaultFaceColor(), opaque, translucent);
  }

  const uint32_t opaque_count = static_cast<uint32_t>(opaque.size());
  const uint32_t trans_count = static_cast<uint32_t>(translucent.size());
  const size_t total_tris = static_cast<size_t>(opaque_count) + static_cast<size_t>(trans_count);

  const size_t pos_offset = sizeof(Osc4MeshHeader);
  const size_t nrm_offset = pos_offset + total_tris * 36u;
  const size_t col_offset = nrm_offset + total_tris * 36u;
  const size_t total_bytes = col_offset + total_tris * 12u;

  out.assign(total_bytes, 0);

  Osc4MeshHeader hdr{};
  hdr.magic = OSC4_MAGIC;
  hdr.version = static_cast<uint16_t>(OSC4_VERSION);
  hdr.viewId = view_id;
  hdr.flags = 0;
  if (total_tris == 0) hdr.flags |= OSC4_FLAG_EMPTY;
  if (is_4d) hdr.flags |= OSC4_FLAG_IS_4D;
  if (trans_count > 0) hdr.flags |= OSC4_FLAG_HAS_TRANSLUCENT;
  hdr.opaqueTriCount = opaque_count;
  hdr.translucentTriCount = trans_count;

  if (total_tris > 0) {
    float bmin[3] = {std::numeric_limits<float>::infinity(), std::numeric_limits<float>::infinity(),
                     std::numeric_limits<float>::infinity()};
    float bmax[3] = {-std::numeric_limits<float>::infinity(),
                     -std::numeric_limits<float>::infinity(),
                     -std::numeric_limits<float>::infinity()};

    auto writeList = [&](const std::vector<PackedTri>& list, size_t start_tri) {
      for (size_t i = 0; i < list.size(); ++i) {
        const size_t ti = start_tri + i;
        const PackedTri& tri = list[i];
        std::memcpy(out.data() + pos_offset + ti * 36u, tri.pos.data(), 36u);
        std::memcpy(out.data() + nrm_offset + ti * 36u, tri.nrm.data(), 36u);
        uint8_t *cdst = out.data() + col_offset + ti * 12u;
        for (size_t v = 0; v < 3; ++v) {
          std::memcpy(cdst + v * 4u, tri.rgba.data(), 4u);
          for (int a = 0; a < 3; ++a) {
            const float coord = tri.pos[v * 3 + a];
            bmin[a] = std::min(bmin[a], coord);
            bmax[a] = std::max(bmax[a], coord);
          }
        }
      }
    };

    writeList(opaque, 0);
    writeList(translucent, opaque.size());
    for (int a = 0; a < 3; ++a) {
      hdr.bboxMin[a] = bmin[a];
      hdr.bboxMax[a] = bmax[a];
    }
  }

  for (int a = 0; a < 3; ++a) {
    writeAxisLabel(hdr.axisLabels[a], axis_labels[a]);
  }
  std::memcpy(out.data(), &hdr, sizeof(Osc4MeshHeader));
}

void finalizeManifoldIfNeeded(const std::shared_ptr<const Geometry>& geom)
{
#ifdef ENABLE_MANIFOLD
  if (auto mg = std::dynamic_pointer_cast<const ManifoldGeometry>(geom)) {
    (void)mg->getManifold().Status();
  }
#else
  (void)geom;
#endif
}

struct LogEntry {
  std::string group;
  std::string text;
};

struct ScriptCamera {
  bool has_vpt{false};
  bool has_vpr{false};
  bool has_vpd{false};
  Vector3d vpt{0, 0, 0};
  Vector3d vpr{0, 0, 0};
  double vpd{0.0};
};

class Engine4D
{
public:
  EIGEN_MAKE_ALIGNED_OPERATOR_NEW

  static Engine4D& inst()
  {
    static Engine4D engine;
    return engine;
  }

  int init(const char *fonts_dir)
  {
    ScopedLogCapture log_guard(*this);
    logs_.clear();

    const_cast<Feature&>(Feature::Experimental4D).enable(true);
    const_cast<Feature&>(Feature::ExperimentalLazyUnion).enable(true);

    if (!builtins_initialized_) {
      PlatformUtils::registerApplicationPath(".");
      Builtins::initialize();
      builtins_initialized_ = true;
    }

#ifdef ENABLE_MANIFOLD
    RenderSettings::inst()->backend3D = RenderBackend3D::ManifoldBackend;
#endif
    GeometryCache::instance()->setMaxSizeMB(kGeometryCacheMaxMB);

    if (fonts_dir && fonts_dir[0] != '\0') {
      const fs::path fdir(fonts_dir);
#if !defined(_WIN32)
      setenv("FONTCONFIG_PATH", fdir.string().c_str(), 1);
      const fs::path fconf = fdir / "fonts.conf";
      std::error_code ec_conf;
      if (fs::exists(fconf, ec_conf) && !ec_conf) {
        setenv("FONTCONFIG_FILE", fconf.string().c_str(), 1);
      }
#endif
      std::error_code ec;
      if (fs::is_directory(fdir, ec) && !ec) {
        for (const auto& entry : fs::directory_iterator(fdir, ec)) {
          if (ec) break;
          if (!entry.is_regular_file()) continue;
          std::string ext = entry.path().extension().string();
          std::transform(ext.begin(), ext.end(), ext.begin(),
                         [](unsigned char ch) { return static_cast<char>(std::tolower(ch)); });
          if (ext == ".ttf" || ext == ".otf" || ext == ".ttc") {
            FontCache::instance()->register_font_file(entry.path().string());
          }
        }
      }
    }

    initEmptyBuffers();
    writeStateJson(OPENSC4D_STATUS_OK, 0.0, 0.0, 0.0, 0.0);
    initialized_ = true;
    return OPENSC4D_STATUS_OK;
  }

  int compile(const char *scad_src, double t, int apply_script_overrides)
  {
    ScopedLogCapture log_guard(*this);
    logs_.clear();

    if (!initialized_) {
      const int irc = init(nullptr);
      if (irc != OPENSC4D_STATUS_OK) return irc;
    }

    const auto t_start = SteadyClock::now();
    current_t_ = std::isfinite(t) ? t : 0.0;
    script_state_ = four::Script4State{};
    script_camera_ = ScriptCamera{};
    invalidateSlices();
    root_.reset();
    file_context_.reset();
    source_file_.reset();
    tree_.reset();
    geom_eval_.reset();
    is_4d_ = false;

    const std::string code = scad_src ? std::string(scad_src) : std::string();
    SourceFile *raw_file = nullptr;
    if (!parse(raw_file, code, "main.scad", "main.scad", false) || !raw_file) {
      delete raw_file;
      initEmptyBuffers();
      writeStateJson(OPENSC4D_STATUS_PARSE_ERROR, elapsedMs(t_start), 0.0, 0.0, 0.0);
      return OPENSC4D_STATUS_PARSE_ERROR;
    }
    source_file_.reset(raw_file);

    AbstractNode::resetIndexCounter();
    session_ = std::make_unique<EvaluationSession>(".");
    ContextHandle<BuiltinContext> builtin_ctx{Context::create<BuiltinContext>(session_.get())};
    builtin_ctx->set_variable("$t", Value(current_t_));

    root_ = source_file_->instantiate(*builtin_ctx, &file_context_);
    if (!root_) {
      initEmptyBuffers();
      writeStateJson(OPENSC4D_STATUS_EVAL_ERROR, elapsedMs(t_start), 0.0, 0.0, 0.0);
      return OPENSC4D_STATUS_EVAL_ERROR;
    }

    tree_ = std::make_unique<Tree>(root_, ".");
    geom_eval_ = std::make_unique<GeometryEvaluator>(*tree_);
    analyzer_.analyze(*root_);
    is_4d_ = analyzer_.is4D(*root_);

    four::updateFromFileContext(file_context_, script_state_);
    extractScriptCamera(file_context_, script_camera_);

    if (apply_script_overrides != 0) {
      if (script_state_.h1Modified) active_h1_ = script_state_.h1;
      if (script_state_.h2Modified) active_h2_ = script_state_.h2;
      if (script_state_.v3Modified) active_v3_ = script_state_.v3;
    }

    const double compile_ms = elapsedMs(t_start);
    return runSlicesAndCut(compile_ms);
  }

  int slice(double h1_nx, double h1_ny, double h1_nz, double h1_nw, double h1_d, double h2_nx,
            double h2_ny, double h2_nz, double h2_nw, double h2_d, int v3_source, double v3_offset,
            int v3_crossover, int v3_entry_branch, int v3_flip, int v3_auto_flip)
  {
    ScopedLogCapture log_guard(*this);
    logs_.clear();

    const auto nh1 = Hyperplane4::make(Vector4d(h1_nx, h1_ny, h1_nz, h1_nw), h1_d);
    const auto nh2 = Hyperplane4::make(Vector4d(h2_nx, h2_ny, h2_nz, h2_nw), h2_d);
    if (!nh1 || !nh2) {
      writeStateJson(OPENSC4D_STATUS_EVAL_ERROR, 0.0, 0.0, 0.0, 0.0);
      return OPENSC4D_STATUS_EVAL_ERROR;
    }

    active_h1_ = *nh1;
    active_h2_ = *nh2;
    applyV3Args(v3_source, v3_offset, v3_crossover, v3_entry_branch, v3_flip, v3_auto_flip);

    if (!root_ || !tree_ || !geom_eval_) {
      initEmptyBuffers();
      writeStateJson(OPENSC4D_STATUS_EVAL_ERROR, 0.0, 0.0, 0.0, 0.0);
      return OPENSC4D_STATUS_EVAL_ERROR;
    }

    return runSlicesAndCut(0.0);
  }

  int cutV3(int v3_source, double v3_offset, int v3_crossover, int v3_entry_branch, int v3_flip,
            int v3_auto_flip)
  {
    ScopedLogCapture log_guard(*this);
    logs_.clear();

    applyV3Args(v3_source, v3_offset, v3_crossover, v3_entry_branch, v3_flip, v3_auto_flip);
    const auto t_v3 = SteadyClock::now();
    int status = OPENSC4D_STATUS_OK;
    runV3CutOnly(status);
    writeStateJson(status, 0.0, 0.0, 0.0, elapsedMs(t_v3));
    return status;
  }

  void clearCache()
  {
    invalidateSlices();
    root_.reset();
    geom_eval_.reset();
    tree_.reset();
    file_context_.reset();
    source_file_.reset();
    session_.reset();
    is_4d_ = false;
    script_state_ = four::Script4State{};
    script_camera_ = ScriptCamera{};
    last_cut_poly_.reset();
    GeometryCache::instance()->clear();
    logs_.clear();
    initEmptyBuffers();
    writeStateJson(OPENSC4D_STATUS_OK, 0.0, 0.0, 0.0, 0.0);
  }

  void handleException(int status, const std::string& message)
  {
    if (status == OPENSC4D_STATUS_OOM) {
      clearCache();
    }
    pushLog(status == OPENSC4D_STATUS_OOM ? "ERROR" : "ERROR", message);
    writeStateJson(status, 0.0, 0.0, 0.0, 0.0);
  }

  const uint8_t *meshPtr(int view) const
  {
    if (view < 0 || view > 1) return nullptr;
    return mesh_buf_[view].data();
  }

  uint32_t meshLen(int view) const
  {
    if (view < 0 || view > 1) return 0;
    return static_cast<uint32_t>(mesh_buf_[view].size());
  }

  const char *stateJsonPtr() const { return state_json_.c_str(); }
  uint32_t stateJsonLen() const { return static_cast<uint32_t>(state_json_.size()); }

private:
  struct ScopedLogCapture {
    Engine4D& owner;
    OutputHandlerFunc *prev_handler{nullptr};
    void *prev_data{nullptr};

    explicit ScopedLogCapture(Engine4D& o)
      : owner(o), prev_handler(outputhandler), prev_data(outputhandler_data)
    {
      set_output_handler(&ScopedLogCapture::onMessage, nullptr, &owner);
    }
    ~ScopedLogCapture() { set_output_handler(prev_handler, nullptr, prev_data); }

    static void onMessage(const Message& msg, void *userdata)
    {
      auto *self = static_cast<Engine4D *>(userdata);
      std::string group = getGroupName(msg.group);
      if (group.empty()) group = "INFO";
      self->pushLog(std::move(group), msg.str());
    }
  };

  void pushLog(std::string group, std::string text)
  {
    if (logs_.size() >= kMaxLogEntries) logs_.pop_front();
    logs_.push_back(LogEntry{std::move(group), std::move(text)});
  }

  void applyV3Args(int v3_source, double v3_offset, int v3_crossover, int v3_entry_branch,
                   int v3_flip, int v3_auto_flip)
  {
    active_v3_.source = (v3_source != 0) ? four::CutSource::H2 : four::CutSource::H1;
    active_v3_.offset = std::isfinite(v3_offset) ? v3_offset : 0.0;
    active_v3_.crossOver = (v3_crossover != 0);
    active_v3_.entryBranch = (v3_entry_branch < 0) ? -1 : 1;
    active_v3_.flipView = (v3_flip != 0);
    active_v3_.autoFlipTowardPortal = (v3_auto_flip != 0);
  }

  void invalidateSlices()
  {
    last_h1_.reset();
    last_g1_.reset();
    last_h2_.reset();
    last_g2_.reset();
    last_cut_poly_.reset();
  }

  void initEmptyBuffers()
  {
    const HyperFrame f1 = four::frame(active_h1_);
    const HyperFrame f2 = four::frame(active_h2_);
    serializeMeshBuffer(mesh_buf_[0], 0, is_4d_, frameAxisLabels(f1), nullptr);
    serializeMeshBuffer(mesh_buf_[1], 1, is_4d_, frameAxisLabels(f2), nullptr);
  }

  static void extractScriptCamera(const std::shared_ptr<const FileContext>& ctx, ScriptCamera& cam)
  {
    cam = ScriptCamera{};
    if (!ctx) return;

    if (const auto v = ctx->lookup_local_variable("$vpt"); v && v->type() != Value::Type::UNDEFINED) {
      double x = 0.0, y = 0.0, z = 0.0;
      if (v->getVec3(x, y, z) && std::isfinite(x) && std::isfinite(y) && std::isfinite(z)) {
        cam.has_vpt = true;
        cam.vpt = Vector3d(x, y, z);
      }
    }
    if (const auto v = ctx->lookup_local_variable("$vpr"); v && v->type() != Value::Type::UNDEFINED) {
      double x = 0.0, y = 0.0, z = 0.0;
      if (v->getVec3(x, y, z) && std::isfinite(x) && std::isfinite(y) && std::isfinite(z)) {
        cam.has_vpr = true;
        cam.vpr = Vector3d(x, y, z);
      }
    }
    if (const auto v = ctx->lookup_local_variable("$vpd"); v && v->type() != Value::Type::UNDEFINED) {
      double d = 0.0;
      if (v->getFiniteDouble(d) && d > 0.0) {
        cam.has_vpd = true;
        cam.vpd = d;
      }
    }
  }

  int runSlicesAndCut(double compile_ms)
  {
    int status = OPENSC4D_STATUS_OK;
    double slice1_ms = 0.0;
    double slice2_ms = 0.0;

    const bool reuse1 = sameHyperplane(last_h1_, active_h1_);
    const bool reuse2 = sameHyperplane(last_h2_, active_h2_);

    const HyperFrame f1 = four::frame(active_h1_);
    const HyperFrame f2 = four::frame(active_h2_);

    if (!reuse1) {
      const auto t1 = SteadyClock::now();
      std::shared_ptr<const Geometry> g1;
      if (is_4d_) {
        four::SliceEvaluator eval(*tree_, *geom_eval_, analyzer_);
        g1 = eval.evaluateGeometry(*root_, active_h1_, f1, /*allownef=*/true);
      } else if (analyzer_.hasLower(*root_)) {
        g1 = geom_eval_->evaluateGeometry(*root_, /*allownef=*/true);
      }
      finalizeManifoldIfNeeded(g1);
      last_h1_ = active_h1_;
      last_g1_ = g1;
      serializeMeshBuffer(mesh_buf_[0], 0, is_4d_, is_4d_ ? frameAxisLabels(f1) : std::array<std::string, 3>{"X", "Y", "Z"}, g1);
      slice1_ms = elapsedMs(t1);
    }

    if (!reuse2) {
      const auto t2 = SteadyClock::now();
      std::shared_ptr<const Geometry> g2;
      if (is_4d_) {
        four::SliceEvaluator eval(*tree_, *geom_eval_, analyzer_);
        g2 = eval.evaluateGeometry(*root_, active_h2_, f2, /*allownef=*/true);
      }
      finalizeManifoldIfNeeded(g2);
      last_h2_ = active_h2_;
      last_g2_ = g2;
      serializeMeshBuffer(mesh_buf_[1], 1, is_4d_, frameAxisLabels(f2), g2);
      slice2_ms = elapsedMs(t2);
    }

    const auto t_v3 = SteadyClock::now();
    runV3CutOnly(status);
    const double cut_ms = elapsedMs(t_v3);

    writeStateJson(status, compile_ms, slice1_ms, slice2_ms, cut_ms);
    return status;
  }

  void runV3CutOnly(int& status)
  {
    const auto cut = four::cutFrame(active_h1_, active_h2_);
    if (!cut.has_value()) {
      last_cut_poly_.reset();
      status |= OPENSC4D_STATUS_PARALLEL_H1_H2;
      return;
    }
    if (!is_4d_) {
      last_cut_poly_.reset();
      return;
    }
    last_cut_poly_ = four::cutSlice(last_g1_, last_g2_, active_h1_, active_h2_, active_v3_);
  }

  void writeStateJson(int status, double compile_ms, double slice1_ms, double slice2_ms,
                      double cut_ms)
  {
    std::ostringstream out;
    out.imbue(std::locale::classic());
    out << std::setprecision(7);

    out << "{";
    out << "\"status\":" << status << ",";
    out << "\"t\":" << finiteOrZero(current_t_) << ",";
    out << "\"is4D\":" << (is_4d_ ? "true" : "false") << ",";

    // Script overrides block
    out << "\"scriptOverrides\":{";
    out << "\"h1Modified\":" << (script_state_.h1Modified ? "true" : "false") << ",";
    out << "\"h1\":{\"n\":[" << finiteOrZero(script_state_.h1.n[0]) << ","
        << finiteOrZero(script_state_.h1.n[1]) << "," << finiteOrZero(script_state_.h1.n[2]) << ","
        << finiteOrZero(script_state_.h1.n[3]) << "],\"d\":" << finiteOrZero(script_state_.h1.d)
        << "},";
    out << "\"h2Modified\":" << (script_state_.h2Modified ? "true" : "false") << ",";
    out << "\"h2\":{\"n\":[" << finiteOrZero(script_state_.h2.n[0]) << ","
        << finiteOrZero(script_state_.h2.n[1]) << "," << finiteOrZero(script_state_.h2.n[2]) << ","
        << finiteOrZero(script_state_.h2.n[3]) << "],\"d\":" << finiteOrZero(script_state_.h2.d)
        << "},";
    out << "\"v3Modified\":" << (script_state_.v3Modified ? "true" : "false") << ",";
    out << "\"movieView\":";
    appendJsonString(out, movieViewToString(script_state_.movieView));
    out << ",\"camera\":{";
    out << "\"vpt\":";
    if (script_camera_.has_vpt) {
      out << "[" << finiteOrZero(script_camera_.vpt.x()) << ","
          << finiteOrZero(script_camera_.vpt.y()) << "," << finiteOrZero(script_camera_.vpt.z())
          << "]";
    } else {
      out << "null";
    }
    out << ",\"vpr\":";
    if (script_camera_.has_vpr) {
      out << "[" << finiteOrZero(script_camera_.vpr.x()) << ","
          << finiteOrZero(script_camera_.vpr.y()) << "," << finiteOrZero(script_camera_.vpr.z())
          << "]";
    } else {
      out << "null";
    }
    out << ",\"vpd\":";
    if (script_camera_.has_vpd) {
      out << finiteOrZero(script_camera_.vpd);
    } else {
      out << "null";
    }
    out << "}},";

    // V3 intersection plane block
    const auto cut = four::cutFrame(active_h1_, active_h2_);
    const bool parallel = !cut.has_value();
    const four::CutSource eff_src = active_v3_.effectiveSource();
    const double eff_off = active_v3_.effectiveOffset(active_h1_, active_h2_);
    const bool eff_flip = active_v3_.effectiveFlipView(active_h1_, active_h2_);
    const int entry_branch = active_v3_.normalizedEntryBranch();
    const int exit_branch = active_v3_.exitBranch(active_h1_, active_h2_);
    const std::array<std::string, 2> v3_labels =
      cut.has_value() ? cutAxisLabels(*cut, eff_flip) : std::array<std::string, 2>{"u", "v"};

    out << "\"v3\":{";
    out << "\"parallel\":" << (parallel ? "true" : "false") << ",";
    out << "\"effectiveSource\":";
    appendJsonString(out, eff_src == four::CutSource::H1 ? "h1" : "h2");
    out << ",\"effectiveOffset\":" << finiteOrZero(eff_off) << ",";
    out << "\"crossOver\":" << (active_v3_.crossOver ? "true" : "false") << ",";
    out << "\"entryBranch\":" << entry_branch << ",";
    out << "\"exitBranch\":" << exit_branch << ",";
    out << "\"effectiveFlip\":" << (eff_flip ? "true" : "false") << ",";
    out << "\"axisLabels\":[";
    appendJsonString(out, v3_labels[0]);
    out << ",";
    appendJsonString(out, v3_labels[1]);
    out << "],";

    double area = 0.0;
    std::ostringstream path_d;
    path_d.imbue(std::locale::classic());
    path_d << std::setprecision(7);

    if (last_cut_poly_ && !last_cut_poly_->isEmpty()) {
      const BoundingBox bb = last_cut_poly_->getBoundingBox();
      out << "\"bbox\":{\"minX\":" << finiteOrZero(bb.min().x())
          << ",\"minY\":" << finiteOrZero(bb.min().y())
          << ",\"maxX\":" << finiteOrZero(bb.max().x())
          << ",\"maxY\":" << finiteOrZero(bb.max().y()) << "},";
      area = finiteOrZero(last_cut_poly_->area());
    } else {
      out << "\"bbox\":{\"minX\":0,\"minY\":0,\"maxX\":0,\"maxY\":0},";
    }
    out << "\"area\":" << area << ",";

    std::ostringstream outlines_json;
    outlines_json.imbue(std::locale::classic());
    outlines_json << std::setprecision(7);
    outlines_json << "[";

    bool first_outline = true;
    if (last_cut_poly_ && !last_cut_poly_->isEmpty()) {
      for (const auto& ol : last_cut_poly_->outlines()) {
        if (ol.vertices.size() < 3) continue;
        if (!first_outline) {
          path_d << " ";
          outlines_json << ",";
        }
        first_outline = false;
        outlines_json << "{\"positive\":" << (ol.positive ? "true" : "false") << ",\"pts\":[";
        for (size_t i = 0; i < ol.vertices.size(); ++i) {
          const double px = finiteOrZero(ol.vertices[i].x());
          const double py = finiteOrZero(ol.vertices[i].y());
          if (i == 0) {
            path_d << "M " << px << " " << py;
          } else {
            path_d << " L " << px << " " << py;
            outlines_json << ",";
          }
          outlines_json << "[" << px << "," << py << "]";
        }
        path_d << " Z";
        outlines_json << "]}";
      }
    }
    outlines_json << "]";

    out << "\"svgPathD\":";
    appendJsonString(out, path_d.str());
    out << ",\"outlines\":" << outlines_json.str() << "},";

    // Timings
    out << "\"timingsMs\":{\"compile\":" << finiteOrZero(compile_ms)
        << ",\"slice1\":" << finiteOrZero(slice1_ms)
        << ",\"slice2\":" << finiteOrZero(slice2_ms)
        << ",\"cutV3\":" << finiteOrZero(cut_ms) << "},";

    // Logs
    out << "\"logs\":[";
    for (size_t i = 0; i < logs_.size(); ++i) {
      if (i > 0) out << ",";
      out << "{\"group\":";
      appendJsonString(out, logs_[i].group);
      out << ",\"text\":";
      appendJsonString(out, logs_[i].text);
      out << "}";
    }
    out << "]";

    out << "}";
    state_json_ = out.str();
  }

  bool builtins_initialized_{false};
  bool initialized_{false};

  // Declared before source_file_ / file_context_ so reverse destruction frees contexts first.
  std::unique_ptr<EvaluationSession> session_;
  std::unique_ptr<SourceFile> source_file_;
  std::shared_ptr<const FileContext> file_context_;
  std::shared_ptr<AbstractNode> root_;
  std::unique_ptr<Tree> tree_;
  std::unique_ptr<GeometryEvaluator> geom_eval_;
  four::Dim4Analyzer analyzer_;

  bool is_4d_{false};
  double current_t_{0.0};
  four::Script4State script_state_{};
  ScriptCamera script_camera_{};

  Hyperplane4 active_h1_{Vector4d(0, 0, 0, 1), 0.0};
  Hyperplane4 active_h2_{Vector4d(1, 0, 0, 0), 0.0};
  four::V3CutParams active_v3_{};

  std::optional<Hyperplane4> last_h1_;
  std::shared_ptr<const Geometry> last_g1_;
  std::optional<Hyperplane4> last_h2_;
  std::shared_ptr<const Geometry> last_g2_;
  std::shared_ptr<const Polygon2d> last_cut_poly_;

  std::array<std::vector<uint8_t>, 2> mesh_buf_;
  std::string state_json_{"{}"};
  std::deque<LogEntry> logs_;
};

}  // namespace

extern "C" {

int opensc4d_init(const char *fonts_dir)
{
  try {
    return Engine4D::inst().init(fonts_dir);
  } catch (const std::bad_alloc&) {
    Engine4D::inst().handleException(OPENSC4D_STATUS_OOM, "Out of memory during opensc4d_init");
    return OPENSC4D_STATUS_OOM;
  } catch (const std::exception& e) {
    Engine4D::inst().handleException(OPENSC4D_STATUS_EVAL_ERROR, e.what());
    return OPENSC4D_STATUS_EVAL_ERROR;
  } catch (...) {
    Engine4D::inst().handleException(OPENSC4D_STATUS_EVAL_ERROR, "Unknown error in opensc4d_init");
    return OPENSC4D_STATUS_EVAL_ERROR;
  }
}

int opensc4d_compile(const char *scad_src, double t, int apply_script_overrides)
{
  try {
    return Engine4D::inst().compile(scad_src, t, apply_script_overrides);
  } catch (const HardWarningException& e) {
    Engine4D::inst().handleException(OPENSC4D_STATUS_EVAL_ERROR, e.what());
    return OPENSC4D_STATUS_EVAL_ERROR;
  } catch (const std::bad_alloc&) {
    Engine4D::inst().handleException(OPENSC4D_STATUS_OOM, "Out of memory during opensc4d_compile");
    return OPENSC4D_STATUS_OOM;
  } catch (const std::exception& e) {
    Engine4D::inst().handleException(OPENSC4D_STATUS_EVAL_ERROR, e.what());
    return OPENSC4D_STATUS_EVAL_ERROR;
  } catch (...) {
    Engine4D::inst().handleException(OPENSC4D_STATUS_EVAL_ERROR, "Unknown error in opensc4d_compile");
    return OPENSC4D_STATUS_EVAL_ERROR;
  }
}

int opensc4d_slice(double h1_nx, double h1_ny, double h1_nz, double h1_nw, double h1_d,
                   double h2_nx, double h2_ny, double h2_nz, double h2_nw, double h2_d,
                   int v3_source, double v3_offset, int v3_crossover, int v3_entry_branch,
                   int v3_flip, int v3_auto_flip)
{
  try {
    return Engine4D::inst().slice(h1_nx, h1_ny, h1_nz, h1_nw, h1_d, h2_nx, h2_ny, h2_nz, h2_nw, h2_d,
                                  v3_source, v3_offset, v3_crossover, v3_entry_branch, v3_flip,
                                  v3_auto_flip);
  } catch (const HardWarningException& e) {
    Engine4D::inst().handleException(OPENSC4D_STATUS_EVAL_ERROR, e.what());
    return OPENSC4D_STATUS_EVAL_ERROR;
  } catch (const std::bad_alloc&) {
    Engine4D::inst().handleException(OPENSC4D_STATUS_OOM, "Out of memory during opensc4d_slice");
    return OPENSC4D_STATUS_OOM;
  } catch (const std::exception& e) {
    Engine4D::inst().handleException(OPENSC4D_STATUS_EVAL_ERROR, e.what());
    return OPENSC4D_STATUS_EVAL_ERROR;
  } catch (...) {
    Engine4D::inst().handleException(OPENSC4D_STATUS_EVAL_ERROR, "Unknown error in opensc4d_slice");
    return OPENSC4D_STATUS_EVAL_ERROR;
  }
}

int opensc4d_cut_v3(int v3_source, double v3_offset, int v3_crossover, int v3_entry_branch,
                    int v3_flip, int v3_auto_flip)
{
  try {
    return Engine4D::inst().cutV3(v3_source, v3_offset, v3_crossover, v3_entry_branch, v3_flip,
                                  v3_auto_flip);
  } catch (const HardWarningException& e) {
    Engine4D::inst().handleException(OPENSC4D_STATUS_EVAL_ERROR, e.what());
    return OPENSC4D_STATUS_EVAL_ERROR;
  } catch (const std::bad_alloc&) {
    Engine4D::inst().handleException(OPENSC4D_STATUS_OOM, "Out of memory during opensc4d_cut_v3");
    return OPENSC4D_STATUS_OOM;
  } catch (const std::exception& e) {
    Engine4D::inst().handleException(OPENSC4D_STATUS_EVAL_ERROR, e.what());
    return OPENSC4D_STATUS_EVAL_ERROR;
  } catch (...) {
    Engine4D::inst().handleException(OPENSC4D_STATUS_EVAL_ERROR, "Unknown error in opensc4d_cut_v3");
    return OPENSC4D_STATUS_EVAL_ERROR;
  }
}

const uint8_t *opensc4d_get_mesh_ptr(int view)
{
  return Engine4D::inst().meshPtr(view);
}

uint32_t opensc4d_get_mesh_len(int view)
{
  return Engine4D::inst().meshLen(view);
}

const char *opensc4d_get_state_json_ptr(void)
{
  return Engine4D::inst().stateJsonPtr();
}

uint32_t opensc4d_get_state_json_len(void)
{
  return Engine4D::inst().stateJsonLen();
}

void opensc4d_clear_cache(void)
{
  try {
    Engine4D::inst().clearCache();
  } catch (...) {
  }
}

}  // extern "C"

#endif  // ENABLE_4D
