/*
 *  opensc4D - unit tests for Phase 2 (PolySet4, Slicer4, PlaneCut4, SliceEvaluator)
 *
 *  This program is free software; you can redistribute it and/or modify
 *  it under the terms of the GNU General Public License as published by
 *  the Free Software Foundation; either version 2 of the License, or
 *  (at your option) any later version.
 */

// The test glob picks up this file in every build, so it is compiled only with ENABLE_4D.
#ifdef ENABLE_4D

#include "geometry/four/Slicer4.h"

#include <algorithm>
#include <array>
#include <catch2/catch_all.hpp>
#include <cmath>
#include <map>
#include <memory>
#include <random>
#include <string>
#include <vector>

#include "Feature.h"
#include "core/BuiltinContext.h"
#include "core/Builtins.h"
#include "core/Context.h"
#include "core/EvaluationSession.h"
#include "core/Node4.h"
#include "core/SourceFile.h"
#include "core/Tree.h"
#include "geometry/ClipperUtils.h"
#include "geometry/GeometryEvaluator.h"
#include "geometry/Polygon2d.h"
#include "geometry/four/Dim4Analyzer.h"
#include "geometry/four/PlaneCut4.h"
#include "geometry/four/PolySet4.h"
#include "geometry/four/SliceEvaluator.h"
#include "geometry/four/linalg4.h"
#include "glview/RenderSettings.h"
#include "openscad.h"
#include "utils/printutils.h"
#ifdef ENABLE_MANIFOLD
#include "geometry/manifold/ManifoldGeometry.h"
#include "geometry/manifold/manifoldutils.h"
#endif

namespace {

constexpr double kBBoxTol = 1e-9;
constexpr double kVolTol = 1e-6;

struct FeatureGuard {
  const Feature& feature;
  bool previous;
  FeatureGuard(const Feature& f, bool enable) : feature(f), previous(f.is_enabled())
  {
    const_cast<Feature&>(feature).enable(enable);
  }
  ~FeatureGuard() { const_cast<Feature&>(feature).enable(previous); }
};

struct MessageCapture {
  std::vector<std::string> messages;
  MessageCapture() { set_output_handler(&MessageCapture::handle, nullptr, this); }
  ~MessageCapture() { set_output_handler(nullptr, nullptr, nullptr); }
  static void handle(const Message& msg, void *userdata)
  {
    static_cast<MessageCapture *>(userdata)->messages.push_back(msg.str());
  }
  bool contains(const std::string& needle) const
  {
    return std::any_of(messages.begin(), messages.end(),
                       [&](const std::string& m) { return m.find(needle) != std::string::npos; });
  }
};

struct EvalContext {
  // Declared first so reverse-order destruction frees file_context before session.
  std::unique_ptr<EvaluationSession> session;
  std::unique_ptr<SourceFile> file;
  std::shared_ptr<const FileContext> file_context;
  std::shared_ptr<AbstractNode> root;
  std::unique_ptr<Tree> tree;
  std::unique_ptr<GeometryEvaluator> geom_eval;
};

EvalContext parseScad(const std::string& code)
{
  static const bool builtins_initialized = [] {
    Builtins::initialize();
    return true;
  }();
  (void)builtins_initialized;

  EvalContext ctx;
  SourceFile *file = nullptr;
  REQUIRE(parse(file, code, "slicer4_test.scad", "slicer4_test.scad", false));
  REQUIRE(file != nullptr);
  ctx.file.reset(file);

  AbstractNode::resetIndexCounter();
  ctx.session = std::make_unique<EvaluationSession>(".");
  ContextHandle<BuiltinContext> builtin_context{Context::create<BuiltinContext>(ctx.session.get())};
  ctx.root = ctx.file->instantiate(*builtin_context, &ctx.file_context);
  REQUIRE(ctx.root != nullptr);
  ctx.tree = std::make_unique<Tree>(ctx.root, ".");
  ctx.geom_eval = std::make_unique<GeometryEvaluator>(*ctx.tree);
  return ctx;
}

double volume3D(const std::shared_ptr<const Geometry>& geom)
{
  REQUIRE(geom != nullptr);
  REQUIRE_FALSE(geom->isEmpty());
#ifdef ENABLE_MANIFOLD
  auto mani = ManifoldUtils::createManifoldFromGeometry(geom);
  REQUIRE(mani != nullptr);
  CHECK(mani->getManifold().Status() == manifold::Manifold::Error::NoError);
  return mani->getManifold().Volume();
#else
  FAIL("Manifold required for exact volume check in test");
  return 0.0;
#endif
}

void checkBBox(const BoundingBox& actual, const Vector3d& expected_min, const Vector3d& expected_max,
               double tol = kBBoxTol)
{
  REQUIRE_FALSE(actual.isEmpty());
  INFO("actual min: " << actual.min().transpose() << " expected: " << expected_min.transpose());
  INFO("actual max: " << actual.max().transpose() << " expected: " << expected_max.transpose());
  CHECK((actual.min() - expected_min).cwiseAbs().maxCoeff() <= tol);
  CHECK((actual.max() - expected_max).cwiseAbs().maxCoeff() <= tol);
}

double symmetricDiffArea(const std::shared_ptr<const Polygon2d>& a,
                         const std::shared_ptr<const Polygon2d>& b)
{
  REQUIRE(a != nullptr);
  REQUIRE(b != nullptr);
  auto d1 = ClipperUtils::apply({a, b}, Clipper2Lib::ClipType::Difference);
  auto d2 = ClipperUtils::apply({b, a}, Clipper2Lib::ClipType::Difference);
  return (d1 ? d1->area() : 0.0) + (d2 ? d2->area() : 0.0);
}

Vector4d randomUnit4(std::mt19937& rng)
{
  std::normal_distribution<double> nd(0.0, 1.0);
  Vector4d v;
  do {
    v = Vector4d(nd(rng), nd(rng), nd(rng), nd(rng));
  } while (v.norm() < 1e-3);
  return v.normalized();
}

std::shared_ptr<const Leaf4Node> findLeaf4(const std::shared_ptr<const AbstractNode>& node)
{
  if (!node) return nullptr;
  if (auto l = std::dynamic_pointer_cast<const Leaf4Node>(node)) return l;
  for (const auto& ch : node->getChildren()) {
    if (auto l = findLeaf4(ch)) return l;
  }
  return nullptr;
}

void checkClosedManifold4(const PolySet4& ps4)
{
  REQUIRE_FALSE(ps4.isEmpty());
  auto canonicalTri = [](int a, int b, int c) {
    std::array<int, 3> s{a, b, c};
    int parity = 1;
    if (s[0] > s[1]) {
      std::swap(s[0], s[1]);
      parity = -parity;
    }
    if (s[1] > s[2]) {
      std::swap(s[1], s[2]);
      parity = -parity;
    }
    if (s[0] > s[1]) {
      std::swap(s[0], s[1]);
      parity = -parity;
    }
    return std::make_pair(s, parity);
  };

  std::map<std::array<int, 3>, int> count_map;
  std::map<std::array<int, 3>, int> orient_sum;
  for (const auto& t : ps4.tets) {
    const std::array<std::array<int, 3>, 4> faces = {{
      {t[1], t[2], t[3]},
      {t[0], t[3], t[2]},
      {t[0], t[1], t[3]},
      {t[0], t[2], t[1]},
    }};
    for (const auto& f : faces) {
      const auto [key, parity] = canonicalTri(f[0], f[1], f[2]);
      count_map[key] += 1;
      orient_sum[key] += parity;
    }
  }
  CHECK(count_map.size() == 2u * ps4.tets.size());
  for (const auto& [key, cnt] : count_map) {
    CHECK(cnt == 2);
    CHECK(orient_sum[key] == 0);
  }
  CHECK(ps4.volume4() > 0.0);
}

}  // namespace

// ---------------------------------------------------------------------------------------------
// linalg4 Phase 2 helpers
// ---------------------------------------------------------------------------------------------

TEST_CASE("cross4 and parseHyperplane4", "[4d][linalg4]")
{
  CHECK((four::cross4(Vector4d::UnitX(), Vector4d::UnitY(), Vector4d::UnitZ()) - Vector4d::UnitW())
          .cwiseAbs()
          .maxCoeff() <= 1e-12);

  // Orthogonality to all three inputs
  const Vector4d u1(1, 2, -1, 0.5), u2(0, -1, 3, 2), u3(2, 0, 1, -1);
  const Vector4d n = four::cross4(u1, u2, u3);
  CHECK(n.dot(u1) == Catch::Approx(0.0).margin(1e-12));
  CHECK(n.dot(u2) == Catch::Approx(0.0).margin(1e-12));
  CHECK(n.dot(u3) == Catch::Approx(0.0).margin(1e-12));

  // parseHyperplane4 normalizes and rejects invalid specs
  const auto hp = four::parseHyperplane4(" 0, 0 , 0, 2, 3 ");
  REQUIRE(hp.has_value());
  CHECK((hp->n - Vector4d::UnitW()).cwiseAbs().maxCoeff() <= 1e-12);
  CHECK(hp->d == Catch::Approx(1.5).margin(1e-12));

  for (const char *bad :
       {"", "0,0,0,0,1", "1,2,3,4", "1,2,3,4,5,6", "1,2,3,4,nan", "1,2,3,4,1x", "1,2,,4,5"}) {
    INFO("spec = '" << bad << "'");
    CHECK_FALSE(four::parseHyperplane4(bad).has_value());
  }
}

// ---------------------------------------------------------------------------------------------
// PolySet4 tesseract topology & hypervolume
// ---------------------------------------------------------------------------------------------

TEST_CASE("PolySet4 tesseract is a closed oriented 48-tet 3-manifold", "[4d][PolySet4]")
{
  auto ps4 = PolySet4::createTesseract(Vector4d(-1, -1, -1, -1), Vector4d(1, 1, 1, 1));
  REQUIRE(ps4 != nullptr);
  CHECK(ps4->getDimension() == 4u);
  CHECK(ps4->vertices.size() == 16u);
  CHECK(ps4->tets.size() == 48u);
  CHECK(ps4->volume4() == Catch::Approx(16.0).margin(1e-12));

  // Every triangular 2-ridge must appear in exactly 2 tets with opposite induced orientations.
  // For an oriented tet (v0, v1, v2, v3), its 4 oriented boundary faces are:
  //   (v1, v2, v3), (v0, v3, v2), (v0, v1, v3), (v0, v2, v1)
  auto canonicalTri = [](int a, int b, int c) {
    // Returns (sorted triple, parity relative to sorted order: +1 even, -1 odd)
    std::array<int, 3> s{a, b, c};
    int parity = 1;
    if (s[0] > s[1]) {
      std::swap(s[0], s[1]);
      parity = -parity;
    }
    if (s[1] > s[2]) {
      std::swap(s[1], s[2]);
      parity = -parity;
    }
    if (s[0] > s[1]) {
      std::swap(s[0], s[1]);
      parity = -parity;
    }
    return std::make_pair(s, parity);
  };

  std::map<std::array<int, 3>, int> count_map;
  std::map<std::array<int, 3>, int> orient_sum;
  for (const auto& t : ps4->tets) {
    const std::array<std::array<int, 3>, 4> faces = {{
      {t[1], t[2], t[3]},
      {t[0], t[3], t[2]},
      {t[0], t[1], t[3]},
      {t[0], t[2], t[1]},
    }};
    for (const auto& f : faces) {
      const auto [key, parity] = canonicalTri(f[0], f[1], f[2]);
      count_map[key] += 1;
      orient_sum[key] += parity;
    }
  }
  CHECK(count_map.size() == 96u);  // 48 * 4 / 2
  for (const auto& [key, cnt] : count_map) {
    CHECK(cnt == 2);
    CHECK(orient_sum[key] == 0);
  }

  // Mirroring preserves positive 4D volume (tets swap indices 2 & 3).
  ps4->transform4(four::mirror4(Vector4d(1, 0, 0, 1)));
  CHECK(ps4->volume4() == Catch::Approx(16.0).margin(1e-12));
}

// ---------------------------------------------------------------------------------------------
// Section 6 Analytic Oracles
// ---------------------------------------------------------------------------------------------

TEST_CASE("Oracle 1 & 2: 30-deg XW-rotated tesseract sliced by H1 (w=0) and H2 (x=0)",
          "[4d][Slicer4][oracle]")
{
  FeatureGuard guard(Feature::Experimental4D, true);

  const double c30 = std::cos(30.0 * M_PI / 180.0);
  const double half_x = 1.0 / c30;
  const double expected_vol = 8.0 / c30;

  const auto h1 = *Hyperplane4::make(Vector4d(0, 0, 0, 1), 0.0);
  const auto h2 = *Hyperplane4::make(Vector4d(1, 0, 0, 0), 0.0);

  const std::vector<std::string> scripts = {
    "rotate(30, plane=\"xw\") cube([2,2,2,2], center=true);",
    "rotate(30, plane=\"xw\") w_extrude(2, center=true) cube(2, center=true);",
    "rotate(30, plane=\"xw\") w_extrude([-1, 1]) cube(2, center=true);",
  };

  for (const auto& src : scripts) {
    INFO("script: " << src);
    auto ctx = parseScad(src);
    four::Dim4Analyzer analyzer;
    analyzer.analyze(*ctx.root);
    CHECK(analyzer.is4D(*ctx.root));
    CHECK_FALSE(analyzer.hasLower(*ctx.root));

    four::SliceEvaluator eval(*ctx.tree, *ctx.geom_eval, analyzer);

    // H1: w = 0 -> frame XYZ
    auto g1 = eval.evaluateGeometry(*ctx.root, h1);
    checkBBox(g1->getBoundingBox(), Vector3d(-half_x, -1, -1), Vector3d(half_x, 1, 1));
    CHECK(volume3D(g1) == Catch::Approx(expected_vol).margin(kVolTol));

    // H2: x = 0 -> frame YZW
    auto g2 = eval.evaluateGeometry(*ctx.root, h2);
    checkBBox(g2->getBoundingBox(), Vector3d(-1, -1, -half_x), Vector3d(1, 1, half_x));
    CHECK(volume3D(g2) == Catch::Approx(expected_vol).margin(kVolTol));
  }

  // Direct PolySet4 slicing matches the analytic prism slicer.
  auto ps4 = PolySet4::createTesseract(Vector4d(-1, -1, -1, -1), Vector4d(1, 1, 1, 1));
  const Transform4d M = four::rotation4(30.0, *four::parsePlane("xw"));
  auto s1 = std::shared_ptr<const Geometry>(four::slicePolySet4(*ps4, M, h1, four::frame(h1)));
  checkBBox(s1->getBoundingBox(), Vector3d(-half_x, -1, -1), Vector3d(half_x, 1, 1));
  CHECK(volume3D(s1) == Catch::Approx(expected_vol).margin(kVolTol));

  auto s2 = std::shared_ptr<const Geometry>(four::slicePolySet4(*ps4, M, h2, four::frame(h2)));
  checkBBox(s2->getBoundingBox(), Vector3d(-1, -1, -half_x), Vector3d(1, 1, half_x));
  CHECK(volume3D(s2) == Catch::Approx(expected_vol).margin(kVolTol));
}

TEST_CASE("Oracle 3 & 6: 2D cut H1 ∩ H2, T1/T2 cross-check, and parallel case",
          "[4d][PlaneCut4][oracle]")
{
  FeatureGuard guard(Feature::Experimental4D, true);

  const auto h1 = *Hyperplane4::make(Vector4d(0, 0, 0, 1), 0.0);
  const auto h2 = *Hyperplane4::make(Vector4d(1, 0, 0, 0), 0.0);
  const auto f1 = four::frame(h1);
  const auto f2 = four::frame(h2);
  const auto cut = four::cutFrame(h1, h2);
  REQUIRE(cut.has_value());

  auto ctx = parseScad("rotate(30, plane=\"xw\") cube([2,2,2,2], center=true);");
  four::SliceEvaluator eval(*ctx.tree, *ctx.geom_eval);
  auto g1 = eval.evaluateGeometry(*ctx.root, h1, f1);
  auto g2 = eval.evaluateGeometry(*ctx.root, h2, f2);

  auto c1 = four::cutSlice(g1, f1, *cut);
  auto c2 = four::cutSlice(g2, f2, *cut);
  REQUIRE(c1 != nullptr);
  REQUIRE(c2 != nullptr);

  checkBBox(c1->getBoundingBox(), Vector3d(-1, -1, 0), Vector3d(1, 1, 0));
  CHECK(c1->area() == Catch::Approx(4.0).margin(kVolTol));
  CHECK(c2->area() == Catch::Approx(4.0).margin(kVolTol));
  CHECK(symmetricDiffArea(c1, c2) <= 1e-9);

  // Parallel hyperplanes -> nullptr without crash.
  const auto h1_par = *Hyperplane4::make(Vector4d(0, 0, 0, 1), 0.5);
  CHECK(four::cutSlice(g1, h1, h1_par) == nullptr);

  // Random non-parallel hyperplane pairs on an asymmetric rotated/translated CSG model.
  auto csg_ctx = parseScad(
    "translate([0.2, -0.3, 0.1, 0.15]) rotate([[25, \"xw\"], [18, \"yz\"]])"
    " difference() { cube([2,2,2,2], center=true); translate([0.4, 0.2, 0.1, -0.2]) cube([1,1,1,1], center=true); }");
  four::SliceEvaluator csg_eval(*csg_ctx.tree, *csg_ctx.geom_eval);
  std::mt19937 rng(12345);
  std::uniform_real_distribution<double> ud(-0.4, 0.4);
  int checked = 0;
  for (int i = 0; i < 12; ++i) {
    const auto rh1 = *Hyperplane4::make(randomUnit4(rng), ud(rng));
    const auto rh2 = *Hyperplane4::make(randomUnit4(rng), ud(rng));
    const auto rcut = four::cutFrame(rh1, rh2);
    if (!rcut) continue;
    const auto rf1 = four::frame(rh1);
    const auto rf2 = four::frame(rh2);
    auto rg1 = csg_eval.evaluateGeometry(*csg_ctx.root, rh1, rf1);
    auto rg2 = csg_eval.evaluateGeometry(*csg_ctx.root, rh2, rf2);
    auto rc1 = four::cutSlice(rg1, rf1, *rcut);
    auto rc2 = four::cutSlice(rg2, rf2, *rcut);
    REQUIRE(rc1 != nullptr);
    REQUIRE(rc2 != nullptr);
    INFO("pair " << i << " area1=" << rc1->area() << " area2=" << rc2->area());
    CHECK(symmetricDiffArea(rc1, rc2) <= 1e-6);
    ++checked;
  }
  CHECK(checked >= 10);
}

TEST_CASE("Oracle 4: Push-down hyperplane matching object rotation yields exact 2x2x2 cube",
          "[4d][Slicer4][oracle]")
{
  FeatureGuard guard(Feature::Experimental4D, true);

  const Transform4d R = four::rotation4(30.0, *four::parsePlane("xw"));
  const auto h = *Hyperplane4::make(R.linear() * Vector4d::UnitW(), 0.0);

  auto ctx = parseScad("rotate(30, plane=\"xw\") cube([2,2,2,2], center=true);");
  four::SliceEvaluator eval(*ctx.tree, *ctx.geom_eval);
  auto g = eval.evaluateGeometry(*ctx.root, h);
  checkBBox(g->getBoundingBox(), Vector3d(-1, -1, -1), Vector3d(1, 1, 1));
  CHECK(volume3D(g) == Catch::Approx(8.0).margin(kVolTol));
}

TEST_CASE("Oracle 5: 4D CSG difference, intersection, union, and mirror",
          "[4d][SliceEvaluator][oracle]")
{
  FeatureGuard guard(Feature::Experimental4D, true);

  const auto h = *Hyperplane4::make(Vector4d(0, 0, 0, 1), 0.0);

  auto ctx = parseScad(
    "difference() {"
    "  cube([2,2,2,2], center=true);"
    "  w_extrude(4, center=true) sphere(0.5, $fn=48);"
    "}");
  four::SliceEvaluator eval(*ctx.tree, *ctx.geom_eval);
  auto g = eval.evaluateGeometry(*ctx.root, h);
  checkBBox(g->getBoundingBox(), Vector3d(-1, -1, -1), Vector3d(1, 1, 1));

  // Compare against the exact tessellated sphere volume used by OpenSCAD.
  auto s_ctx = parseScad("sphere(0.5, $fn=48);");
  auto sphere_geom = s_ctx.geom_eval->evaluateGeometry(*s_ctx.root, true);
  const double expected = 8.0 - volume3D(sphere_geom);
  CHECK(volume3D(g) == Catch::Approx(expected).margin(kVolTol));
  // Also close to analytic 8 - (4/3)*pi*0.5^3
  CHECK(volume3D(g) == Catch::Approx(8.0 - (4.0 / 3.0) * M_PI * 0.125).margin(5e-3));

  // Rotated mirror (det < 0) preserves volume.
  auto m_ctx = parseScad("mirror([1, 0, 0, 1]) rotate(30, plane=\"xw\") cube([2,2,2,2], center=true);");
  four::SliceEvaluator m_eval(*m_ctx.tree, *m_ctx.geom_eval);
  auto mg = m_eval.evaluateGeometry(*m_ctx.root, h);
  CHECK(volume3D(mg) == Catch::Approx(8.0 / std::cos(30.0 * M_PI / 180.0)).margin(kVolTol));

  // Intersection and union.
  auto i_ctx = parseScad(
    "intersection() { cube([2,2,2,2], center=true); translate([1,0,0,0]) cube([2,2,2,2], center=true); }");
  four::SliceEvaluator i_eval(*i_ctx.tree, *i_ctx.geom_eval);
  auto ig = i_eval.evaluateGeometry(*i_ctx.root, h);
  checkBBox(ig->getBoundingBox(), Vector3d(0, -1, -1), Vector3d(1, 1, 1));
  CHECK(volume3D(ig) == Catch::Approx(4.0).margin(kVolTol));

  // difference() with empty first child evaluates to empty.
  auto e_ctx = parseScad(
    "difference() { translate([0,0,0,10]) cube([1,1,1,1], center=true); cube([2,2,2,2], center=true); }");
  four::SliceEvaluator e_eval(*e_ctx.tree, *e_ctx.geom_eval);
  auto eg = e_eval.evaluateGeometry(*e_ctx.root, h);
  CHECK((eg == nullptr || eg->isEmpty()));
}

TEST_CASE("Oracle 7 & 8: Prism n_w=0 branch and closed-interval boundary rule",
          "[4d][Slicer4][oracle]")
{
  FeatureGuard guard(Feature::Experimental4D, true);

  const std::vector<std::string> scripts = {
    "cube([2,2,2,2], center=true);",
    "w_extrude(2, center=true) cube(2, center=true);",
    "w_extrude([-1, 1]) cube(2, center=true);",
  };

  const auto hx_03 = *Hyperplane4::make(Vector4d(1, 0, 0, 0), 0.3);
  const auto hw_p1 = *Hyperplane4::make(Vector4d(0, 0, 0, 1), 1.0);
  const auto hw_m1 = *Hyperplane4::make(Vector4d(0, 0, 0, 1), -1.0);
  const auto hx_p1 = *Hyperplane4::make(Vector4d(1, 0, 0, 0), 1.0);
  const auto hx_m1 = *Hyperplane4::make(Vector4d(1, 0, 0, 0), -1.0);
  const auto hw_out = *Hyperplane4::make(Vector4d(0, 0, 0, 1), 1.001);

  for (const auto& src : scripts) {
    INFO("script: " << src);
    auto ctx = parseScad(src);
    four::SliceEvaluator eval(*ctx.tree, *ctx.geom_eval);

    for (const auto& hp : {hx_03, hw_p1, hw_m1, hx_p1, hx_m1}) {
      INFO("hp n=" << hp.n.transpose() << " d=" << hp.d);
      auto g = eval.evaluateGeometry(*ctx.root, hp);
      checkBBox(g->getBoundingBox(), Vector3d(-1, -1, -1), Vector3d(1, 1, 1));
      CHECK(volume3D(g) == Catch::Approx(8.0).margin(kVolTol));
    }

    auto gout = eval.evaluateGeometry(*ctx.root, hw_out);
    CHECK((gout == nullptr || gout->isEmpty()));
  }

  // Same boundary checks on PolySet4 path.
  auto ps4 = PolySet4::createTesseract(Vector4d(-1, -1, -1, -1), Vector4d(1, 1, 1, 1));
  for (const auto& hp : {hx_03, hw_p1, hw_m1, hx_p1, hx_m1}) {
    INFO("PolySet4 hp n=" << hp.n.transpose() << " d=" << hp.d);
    auto g = std::shared_ptr<const Geometry>(
      four::slicePolySet4(*ps4, Transform4d::Identity(), hp, four::frame(hp)));
    checkBBox(g->getBoundingBox(), Vector3d(-1, -1, -1), Vector3d(1, 1, 1));
    CHECK(volume3D(g) == Catch::Approx(8.0).margin(kVolTol));
  }
  auto gout = std::shared_ptr<const Geometry>(
    four::slicePolySet4(*ps4, Transform4d::Identity(), hw_out, four::frame(hw_out)));
  CHECK(gout->isEmpty());
}

// ---------------------------------------------------------------------------------------------
// F5 CSG mode & Error handling
// ---------------------------------------------------------------------------------------------

TEST_CASE("SliceEvaluator CSG mode and error reporting", "[4d][SliceEvaluator]")
{
  FeatureGuard guard(Feature::Experimental4D, true);
  const auto h = *Hyperplane4::make(Vector4d(0, 0, 0, 1), 0.0);

  SECTION("CSG mode builds CSGOperation tree with highlight and background nodes")
  {
    auto ctx = parseScad(
      "difference() {"
      "  cube([2,2,2,2], center=true);"
      "  #w_extrude(4, center=true) cube(1, center=true);"
      "  %translate([3,0,0,0]) cube([1,1,1,1], center=true);"
      "}");
    four::SliceEvaluator eval(*ctx.tree, *ctx.geom_eval);
    auto term = eval.evaluateCSG(*ctx.root, h);
    REQUIRE(term != nullptr);
    CHECK_FALSE(term->isEmptySet());
    CHECK(std::dynamic_pointer_cast<CSGOperation>(term) != nullptr);
    CHECK(eval.getHighlightNodes().size() == 1u);
    CHECK(eval.getBackgroundNodes().size() == 1u);
  }

  SECTION("GeometryEvaluator on 4D node without SliceEvaluator reports explicit error")
  {
    MessageCapture cap;
    auto ctx = parseScad("cube([2,2,2,2], center=true);");
    auto g = ctx.geom_eval->evaluateGeometry(*ctx.root, true);
    CHECK(g == nullptr);
    CHECK(cap.contains("4D object: needs a hyperplane view (GUI 4D mode or --h1)"));
  }

  SECTION("Unsupported 4D ops and mixed 3D+4D siblings report explicit errors")
  {
    for (const char *src : {
           "hull() { cube([2,2,2,2], center=true); translate([1,0,0,0]) cube([2,2,2,2], center=true); }",
           "minkowski() { cube([1,1,1,1]); cube([1,1,1,1]); }",
           "projection() cube([2,2,2,2], center=true);",
           "resize([1,1,1]) cube([2,2,2,2], center=true);",
           "offset(1) cube([2,2,2,2], center=true);",
         }) {
      INFO("source: " << src);
      MessageCapture cap;
      auto ctx = parseScad(src);
      four::Dim4Analyzer analyzer;
      analyzer.analyze(*ctx.root);
      CHECK(analyzer.is4D(*ctx.root));
      four::SliceEvaluator eval(*ctx.tree, *ctx.geom_eval, analyzer);
      auto g = eval.evaluateGeometry(*ctx.root, h);
      CHECK((g == nullptr || g->isEmpty()));
      CHECK(cap.contains("is not yet supported for 4D objects"));
    }

    MessageCapture cap;
    auto mixed = parseScad("union() { cube([2,2,2,2], center=true); cube(1); }");
    four::Dim4Analyzer analyzer;
    analyzer.analyze(*mixed.root);
    CHECK(analyzer.isMixed(*mixed.root));
    four::SliceEvaluator eval(*mixed.tree, *mixed.geom_eval, analyzer);
    eval.evaluateGeometry(*mixed.root, h);
    CHECK(cap.contains("Mixing 2D/3D and 4D objects is not supported"));
  }
}

// ---------------------------------------------------------------------------------------------
// Phase 4D Primitive Library: hypersphere, spherinder, duocylinder, polytope4
// ---------------------------------------------------------------------------------------------

TEST_CASE("hypersphere analytic slices, transforms, cuts, and PolySet4 topology",
          "[4d][hypersphere]")
{
  FeatureGuard guard(Feature::Experimental4D, true);

  const auto hw0 = *Hyperplane4::make(Vector4d(0, 0, 0, 1), 0.0);
  const auto hw12 = *Hyperplane4::make(Vector4d(0, 0, 0, 1), 1.2);
  const auto hw_tan = *Hyperplane4::make(Vector4d(0, 0, 0, 1), 2.0);
  const auto hw_out = *Hyperplane4::make(Vector4d(0, 0, 0, 1), 2.5);

  SECTION("Equatorial, d= alias, and off-center slices match exact 3D octa spheres")
  {
    auto ctx_r = parseScad("hypersphere(r = 2, $fn = 64);");
    auto ctx_d = parseScad("hypersphere(d = 4, $fn = 64);");
    four::SliceEvaluator eval_r(*ctx_r.tree, *ctx_r.geom_eval);
    four::SliceEvaluator eval_d(*ctx_d.tree, *ctx_d.geom_eval);

    auto g_eq = eval_r.evaluateGeometry(*ctx_r.root, hw0);
    auto g_d = eval_d.evaluateGeometry(*ctx_d.root, hw0);
    checkBBox(g_eq->getBoundingBox(), Vector3d(-2, -2, -2), Vector3d(2, 2, 2));
    checkBBox(g_d->getBoundingBox(), Vector3d(-2, -2, -2), Vector3d(2, 2, 2));

    auto ref2_ctx = parseScad("sphere(r = 2, $fn = 64, style = \"octa\");");
    auto ref2 = ref2_ctx.geom_eval->evaluateGeometry(*ref2_ctx.root, true);
    CHECK(volume3D(g_eq) == Catch::Approx(volume3D(ref2)).margin(1e-9));
    CHECK(volume3D(g_d) == Catch::Approx(volume3D(ref2)).margin(1e-9));
    CHECK(volume3D(g_eq) == Catch::Approx((32.0 / 3.0) * M_PI).margin(0.2));

    // Off-center w = 1.2 -> exact radius sqrt(4 - 1.44) = 1.6.
    auto g_off = eval_r.evaluateGeometry(*ctx_r.root, hw12);
    checkBBox(g_off->getBoundingBox(), Vector3d(-1.6, -1.6, -1.6), Vector3d(1.6, 1.6, 1.6));
    auto ref16_ctx = parseScad("sphere(r = 1.6, $fn = 64, style = \"octa\");");
    auto ref16 = ref16_ctx.geom_eval->evaluateGeometry(*ref16_ctx.root, true);
    CHECK(volume3D(g_off) == Catch::Approx(volume3D(ref16)).margin(1e-9));

    // Tangent and exterior slices are empty.
    auto g_tan = eval_r.evaluateGeometry(*ctx_r.root, hw_tan);
    auto g_out = eval_r.evaluateGeometry(*ctx_r.root, hw_out);
    CHECK((g_tan == nullptr || g_tan->isEmpty()));
    CHECK((g_out == nullptr || g_out->isEmpty()));
  }

  SECTION("Translated + rotated oblique slice and T1/T2 PlaneCut4 cross-check")
  {
    const Vector4d center(1.0, -2.0, 0.5, 1.5);
    const auto h1 = *Hyperplane4::make(Vector4d(1, 0, 0, 1), 1.0);
    const auto h2 = *Hyperplane4::make(Vector4d(0, 1, 0, -0.5), 0.25);
    const auto f1 = four::frame(h1);
    const auto f2 = four::frame(h2);
    const auto cut = four::cutFrame(h1, h2);
    REQUIRE(cut.has_value());

    const double delta = std::abs(h1.signedDistance(center));
    const double r_slice = std::sqrt(2.5 * 2.5 - delta * delta);
    const Vector3d exp_center = f1.toLocal(center);

    auto ctx = parseScad(
      "translate([1, -2, 0.5, 1.5]) rotate(37, plane=\"xw\") hypersphere(r = 2.5, $fn = 64);");
    four::SliceEvaluator eval(*ctx.tree, *ctx.geom_eval);
    auto g1 = eval.evaluateGeometry(*ctx.root, h1, f1);
    auto g2 = eval.evaluateGeometry(*ctx.root, h2, f2);

    checkBBox(g1->getBoundingBox(), exp_center - Vector3d(r_slice, r_slice, r_slice),
              exp_center + Vector3d(r_slice, r_slice, r_slice));

    auto c1 = four::cutSlice(g1, f1, *cut);
    auto c2 = four::cutSlice(g2, f2, *cut);
    REQUIRE(c1 != nullptr);
    REQUIRE(c2 != nullptr);
    CHECK(symmetricDiffArea(c1, c2) <= 1e-6);
  }

  SECTION("Anisotropic 4D scale yields exact 3D ellipsoid slice")
  {
    auto ctx = parseScad("scale([2, 3, 4, 5]) hypersphere(r = 1, $fn = 64);");
    const auto hw3 = *Hyperplane4::make(Vector4d(0, 0, 0, 1), 3.0);
    four::SliceEvaluator eval(*ctx.tree, *ctx.geom_eval);
    auto g = eval.evaluateGeometry(*ctx.root, hw3);
    // At w = 3, local w = 0.6 -> local radius = 0.8; semi-axes = (1.6, 2.4, 3.2).
    checkBBox(g->getBoundingBox(), Vector3d(-1.6, -2.4, -3.2), Vector3d(1.6, 2.4, 3.2));

    auto ref_ctx = parseScad("sphere(r = 0.8, $fn = 64, style = \"octa\");");
    auto ref = ref_ctx.geom_eval->evaluateGeometry(*ref_ctx.root, true);
    CHECK(volume3D(g) == Catch::Approx(24.0 * volume3D(ref)).margin(1e-6));
  }

  SECTION("createGeometry() produces a closed oriented 3-manifold PolySet4")
  {
    auto ctx = parseScad("hypersphere(r = 1.5, $fn = 12);");
    auto leaf = findLeaf4(ctx.root);
    REQUIRE(leaf != nullptr);
    auto geom = leaf->createGeometry();
    const auto *ps4 = dynamic_cast<const PolySet4 *>(geom.get());
    REQUIRE(ps4 != nullptr);
    checkClosedManifold4(*ps4);
    CHECK(ps4->volume4() <= 0.5 * M_PI * M_PI * std::pow(1.5, 4));
  }
}

TEST_CASE("spherinder prism slices, boundary caps, n_w=0 cylinder, and PolySet4 topology",
          "[4d][spherinder]")
{
  FeatureGuard guard(Feature::Experimental4D, true);

  SECTION("Centered and uncentered w-slices and closed interval boundary rule")
  {
    auto ctx = parseScad("spherinder(r = 1.5, h = 4, center = true, $fn = 64);");
    four::SliceEvaluator eval(*ctx.tree, *ctx.geom_eval);
    auto ref_ctx = parseScad("sphere(r = 1.5, $fn = 64, style = \"octa\");");
    auto ref = ref_ctx.geom_eval->evaluateGeometry(*ref_ctx.root, true);
    const double ref_vol = volume3D(ref);

    for (double w : {-2.0, 0.5, 2.0}) {
      const auto hw = *Hyperplane4::make(Vector4d(0, 0, 0, 1), w);
      auto g = eval.evaluateGeometry(*ctx.root, hw);
      checkBBox(g->getBoundingBox(), Vector3d(-1.5, -1.5, -1.5), Vector3d(1.5, 1.5, 1.5));
      CHECK(volume3D(g) == Catch::Approx(ref_vol).margin(1e-6));
    }
    const auto hw_out = *Hyperplane4::make(Vector4d(0, 0, 0, 1), 2.001);
    auto gout = eval.evaluateGeometry(*ctx.root, hw_out);
    CHECK((gout == nullptr || gout->isEmpty()));

    auto unc = parseScad("spherinder(r = 1, h = 3, center = false, $fn = 48);");
    four::SliceEvaluator ueval(*unc.tree, *unc.geom_eval);
    for (double w : {0.0, 1.5, 3.0}) {
      auto g = ueval.evaluateGeometry(*unc.root, *Hyperplane4::make(Vector4d(0, 0, 0, 1), w));
      checkBBox(g->getBoundingBox(), Vector3d(-1, -1, -1), Vector3d(1, 1, 1));
    }
    auto gneg = ueval.evaluateGeometry(*unc.root, *Hyperplane4::make(Vector4d(0, 0, 0, 1), -0.01));
    CHECK((gneg == nullptr || gneg->isEmpty()));
  }

  SECTION("n_w = 0 branch yields a 3D cylinder in YZW")
  {
    auto ctx = parseScad("spherinder(r = 1.5, h = 4, center = true, $fn = 64);");
    four::SliceEvaluator eval(*ctx.tree, *ctx.geom_eval);
    const auto hx09 = *Hyperplane4::make(Vector4d(1, 0, 0, 0), 0.9);
    auto g = eval.evaluateGeometry(*ctx.root, hx09);
    // Radius = sqrt(2.25 - 0.81) = 1.2, height = 4 -> volume = pi * 1.44 * 4 = 5.76 * pi.
    checkBBox(g->getBoundingBox(), Vector3d(-1.2, -1.2, -2.0), Vector3d(1.2, 1.2, 2.0), 1e-2);
    CHECK(volume3D(g) == Catch::Approx(5.76 * M_PI).margin(0.15));
  }

  SECTION("Oblique 30-deg XW rotation yields prolate ellipsoid slice")
  {
    const double c30 = std::cos(30.0 * M_PI / 180.0);
    auto ctx = parseScad("rotate(30, plane=\"xw\") spherinder(r = 1.0, h = 4.0, center = true, $fn = 64);");
    four::SliceEvaluator eval(*ctx.tree, *ctx.geom_eval);
    auto g = eval.evaluateGeometry(*ctx.root, *Hyperplane4::make(Vector4d(0, 0, 0, 1), 0.0));
    checkBBox(g->getBoundingBox(), Vector3d(-1.0 / c30, -1.0, -1.0),
              Vector3d(1.0 / c30, 1.0, 1.0));

    auto ref_ctx = parseScad("sphere(r = 1.0, $fn = 64, style = \"octa\");");
    auto ref = ref_ctx.geom_eval->evaluateGeometry(*ref_ctx.root, true);
    CHECK(volume3D(g) == Catch::Approx(volume3D(ref) / c30).margin(1e-6));
  }

  SECTION("createGeometry() produces a closed oriented 3-manifold PolySet4")
  {
    auto ctx = parseScad("spherinder(r = 1.2, h = 2.5, center = true, $fn = 12);");
    auto leaf = findLeaf4(ctx.root);
    REQUIRE(leaf != nullptr);
    auto geom = leaf->createGeometry();
    const auto *ps4 = dynamic_cast<const PolySet4 *>(geom.get());
    REQUIRE(ps4 != nullptr);
    checkClosedManifold4(*ps4);
  }
}

TEST_CASE("duocylinder orthogonal slices, rectangular cut, Steinmetz solid, and PolySet4 topology",
          "[4d][duocylinder]")
{
  FeatureGuard guard(Feature::Experimental4D, true);

  SECTION("Orthogonal H1/H2 cylinder slices and exact rectangular 2D cut")
  {
    auto ctx = parseScad("duocylinder(r1 = 2.0, r2 = 1.0, $fn = 128);");
    four::SliceEvaluator eval(*ctx.tree, *ctx.geom_eval);

    const auto h1 = *Hyperplane4::make(Vector4d(0, 0, 0, 1), 0.6);
    const auto h2 = *Hyperplane4::make(Vector4d(1, 0, 0, 0), 1.2);
    const auto f1 = four::frame(h1);
    const auto f2 = four::frame(h2);
    const auto cut = four::cutFrame(h1, h2);
    REQUIRE(cut.has_value());

    // H1: w = 0.6 -> cylinder of radius 2, height 2*sqrt(1 - 0.36) = 1.6.
    auto g1 = eval.evaluateGeometry(*ctx.root, h1, f1);
    checkBBox(g1->getBoundingBox(), Vector3d(-2.0, -2.0, -0.8), Vector3d(2.0, 2.0, 0.8));
    const double poly_area_r2 = 128.0 * 0.5 * 4.0 * std::sin(2.0 * M_PI / 128.0);
    CHECK(volume3D(g1) == Catch::Approx(poly_area_r2 * 1.6).margin(1e-9));
    CHECK(volume3D(g1) == Catch::Approx(6.4 * M_PI).margin(1e-2));

    // H2: x = 1.2 -> cylinder in YZW of radius 1, height 2*sqrt(4 - 1.44) = 3.2.
    auto g2 = eval.evaluateGeometry(*ctx.root, h2, f2);
    checkBBox(g2->getBoundingBox(), Vector3d(-1.6, -1.0, -1.0), Vector3d(1.6, 1.0, 1.0));
    CHECK(volume3D(g2) == Catch::Approx(3.2 * M_PI).margin(1e-2));

    // 2D cut H1 ∩ H2 -> rectangle [-1.6, 1.6] x [-0.8, 0.8], area = 5.12.
    auto c1 = four::cutSlice(g1, f1, *cut);
    auto c2 = four::cutSlice(g2, f2, *cut);
    REQUIRE(c1 != nullptr);
    REQUIRE(c2 != nullptr);
    checkBBox(c1->getBoundingBox(), Vector3d(-1.6, -0.8, 0.0), Vector3d(1.6, 0.8, 0.0), 5e-4);
    CHECK(c1->area() == Catch::Approx(5.12).margin(2e-3));
    CHECK(symmetricDiffArea(c1, c2) <= 3e-3);
  }

  SECTION("45-deg XW-rotated duocylinder produces Steinmetz bicylinder")
  {
    auto ctx = parseScad("rotate(45, plane=\"xw\") duocylinder(r1 = 1.5, r2 = 1.5, $fn = 128);");
    four::SliceEvaluator eval(*ctx.tree, *ctx.geom_eval);
    auto g = eval.evaluateGeometry(*ctx.root, *Hyperplane4::make(Vector4d(0, 0, 0, 1), 0.0));
    const double s2 = std::sqrt(2.0);
    checkBBox(g->getBoundingBox(), Vector3d(-1.5 * s2, -1.5, -1.5),
              Vector3d(1.5 * s2, 1.5, 1.5), 1e-3);
    // Analytic volume = (16 * sqrt(2) / 3) * r^3 = 18 * sqrt(2).
    CHECK(volume3D(g) == Catch::Approx(18.0 * s2).margin(3e-2));
  }

  SECTION("createGeometry() produces a closed oriented 3-manifold PolySet4")
  {
    auto ctx = parseScad("duocylinder(r1 = 2.0, r2 = 1.0, $fn = 24);");
    auto leaf = findLeaf4(ctx.root);
    REQUIRE(leaf != nullptr);
    auto geom = leaf->createGeometry();
    const auto *ps4 = dynamic_cast<const PolySet4 *>(geom.get());
    REQUIRE(ps4 != nullptr);
    checkClosedManifold4(*ps4);
    const double analytic_v4 = M_PI * M_PI * 4.0 * 1.0;
    CHECK(ps4->volume4() == Catch::Approx(analytic_v4).margin(0.05 * analytic_v4));
  }
}

TEST_CASE("polytope4 5-cell, 16-cell, CSG, toString round-trip, and feature gating",
          "[4d][polytope4]")
{
  FeatureGuard guard(Feature::Experimental4D, true);

  SECTION("5-cell (4-simplex) auto-orients outward and slices to exact tetrahedra")
  {
    const std::string scad =
      "polytope4("
      "  points = [[0,0,0,0],[2,0,0,0],[0,2,0,0],[0,0,2,0],[0,0,0,2]],"
      "  tets = [[1,2,3,4],[0,2,3,4],[0,1,3,4],[0,1,2,4],[0,1,2,3]]"
      ");";
    auto ctx = parseScad(scad);
    auto leaf = findLeaf4(ctx.root);
    REQUIRE(leaf != nullptr);
    auto geom4 = leaf->createGeometry();
    const auto *ps4 = dynamic_cast<const PolySet4 *>(geom4.get());
    REQUIRE(ps4 != nullptr);
    checkClosedManifold4(*ps4);
    CHECK(ps4->volume4() == Catch::Approx(16.0 / 24.0).margin(1e-12));

    four::SliceEvaluator eval(*ctx.tree, *ctx.geom_eval);
    auto g05 = eval.evaluateGeometry(*ctx.root, *Hyperplane4::make(Vector4d(0, 0, 0, 1), 0.5));
    checkBBox(g05->getBoundingBox(), Vector3d(0, 0, 0), Vector3d(1.5, 1.5, 1.5));
    CHECK(volume3D(g05) == Catch::Approx(std::pow(1.5, 3) / 6.0).margin(1e-9));

    auto g0 = eval.evaluateGeometry(*ctx.root, *Hyperplane4::make(Vector4d(0, 0, 0, 1), 0.0));
    checkBBox(g0->getBoundingBox(), Vector3d(0, 0, 0), Vector3d(2.0, 2.0, 2.0));
    CHECK(volume3D(g0) == Catch::Approx(8.0 / 6.0).margin(1e-9));
  }

  SECTION("16-cell (orthoplex) slices to exact octahedron")
  {
    const std::string scad =
      "polytope4("
      "  points = [[1,0,0,0],[-1,0,0,0],[0,1,0,0],[0,-1,0,0],[0,0,1,0],[0,0,-1,0],[0,0,0,1],[0,0,0,-1]],"
      "  tets = ["
      "    [0,2,4,6],[0,2,4,7],[0,2,5,6],[0,2,5,7],[0,3,4,6],[0,3,4,7],[0,3,5,6],[0,3,5,7],"
      "    [1,2,4,6],[1,2,4,7],[1,2,5,6],[1,2,5,7],[1,3,4,6],[1,3,4,7],[1,3,5,6],[1,3,5,7]"
      "  ]"
      ");";
    auto ctx = parseScad(scad);
    auto leaf = findLeaf4(ctx.root);
    REQUIRE(leaf != nullptr);
    auto geom4 = leaf->createGeometry();
    const auto *ps4 = dynamic_cast<const PolySet4 *>(geom4.get());
    REQUIRE(ps4 != nullptr);
    checkClosedManifold4(*ps4);
    // Unit 4D cross-polytope (16-cell) hypervolume = 2^4 / 4! = 2/3.
    CHECK(ps4->volume4() == Catch::Approx(2.0 / 3.0).margin(1e-12));

    four::SliceEvaluator eval(*ctx.tree, *ctx.geom_eval);
    auto g = eval.evaluateGeometry(*ctx.root, *Hyperplane4::make(Vector4d(0, 0, 0, 1), 0.25));
    checkBBox(g->getBoundingBox(), Vector3d(-0.75, -0.75, -0.75), Vector3d(0.75, 0.75, 0.75));
    CHECK(volume3D(g) == Catch::Approx((4.0 / 3.0) * std::pow(0.75, 3)).margin(1e-9));
  }

  SECTION("CSG difference, F5 CSG preview, and toString() round-trip")
  {
    const auto hw0 = *Hyperplane4::make(Vector4d(0, 0, 0, 1), 0.0);
    auto csg_ctx = parseScad(
      "difference() { hypersphere(r = 2, $fn = 48); duocylinder(r1 = 0.8, r2 = 3, $fn = 48); }");
    four::SliceEvaluator eval(*csg_ctx.tree, *csg_ctx.geom_eval);
    auto geom = eval.evaluateGeometry(*csg_ctx.root, hw0);
    const double vol = volume3D(geom);
    CHECK(vol > 0.0);
    CHECK(vol < (32.0 / 3.0) * M_PI);

    auto term = eval.evaluateCSG(*csg_ctx.root, hw0);
    REQUIRE(term != nullptr);
    CHECK_FALSE(term->isEmptySet());
    CHECK(std::dynamic_pointer_cast<CSGOperation>(term) != nullptr);

    const std::vector<std::string> scripts = {
      "hypersphere(r = 2, $fn = 32);",
      "spherinder(r = 1.5, h = 3, center = true, $fn = 32);",
      "duocylinder(r1 = 1.5, r2 = 1.0, $fn = 32);",
      "polytope4(points=[[0,0,0,0],[2,0,0,0],[0,2,0,0],[0,0,2,0],[0,0,0,2]],"
      "tets=[[1,2,3,4],[0,2,3,4],[0,1,3,4],[0,1,2,4],[0,1,2,3]]);",
    };
    for (const auto& s : scripts) {
      INFO("round-trip: " << s);
      auto c1 = parseScad(s);
      four::SliceEvaluator e1(*c1.tree, *c1.geom_eval);
      const std::string dumped = c1.tree->getString(*c1.root, "");
      auto c2 = parseScad(dumped);
      four::SliceEvaluator e2(*c2.tree, *c2.geom_eval);
      const double v1 = volume3D(e1.evaluateGeometry(*c1.root, hw0));
      const double v2 = volume3D(e2.evaluateGeometry(*c2.root, hw0));
      CHECK(v2 == Catch::Approx(v1).margin(1e-9));
    }
  }

  SECTION("All 4 new primitives are gated by Feature::Experimental4D")
  {
    FeatureGuard off(Feature::Experimental4D, false);
    for (const char *s : {
           "hypersphere(r = 1);",
           "spherinder(r = 1, h = 2);",
           "duocylinder(r1 = 1, r2 = 1);",
           "polytope4(points=[[0,0,0,0],[1,0,0,0],[0,1,0,0],[0,0,1,0],[0,0,0,1]],"
           "tets=[[1,2,3,4],[0,2,3,4],[0,1,3,4],[0,1,2,4],[0,1,2,3]]);",
         }) {
      INFO("gated: " << s);
      auto ctx = parseScad(s);
      CHECK(findLeaf4(ctx.root) == nullptr);
    }
  }
}

TEST_CASE("PlaneCut4 V3 controls: non-zero offset, CutSource::H2, flipView, and crossOver",
          "[4d][PlaneCut4]")
{
  FeatureGuard guard(Feature::Experimental4D, true);

  const auto h1 = *Hyperplane4::make(Vector4d(0, 0, 0, 1), 0.0);
  const auto h2 = *Hyperplane4::make(Vector4d(1, 0, 0, 0), 0.0);
  const auto f1 = four::frame(h1);
  const auto f2 = four::frame(h2);

  SECTION("Non-zero offset slices hypersphere to exact circles")
  {
    auto ctx = parseScad("hypersphere(r = 2.0, $fn = 64);");
    four::SliceEvaluator eval(*ctx.tree, *ctx.geom_eval);
    auto g1 = eval.evaluateGeometry(*ctx.root, h1, f1);
    auto g2 = eval.evaluateGeometry(*ctx.root, h2, f2);

    for (double off : {-1.2, 1.2}) {
      auto c1 = four::cutSlice(g1, h1, h2, four::CutSource::H1, off, false);
      auto c2 = four::cutSlice(g2, h1, h2, four::CutSource::H2, off, false);
      REQUIRE(c1 != nullptr);
      REQUIRE(c2 != nullptr);
      checkBBox(c1->getBoundingBox(), Vector3d(-1.6, -1.6, 0.0), Vector3d(1.6, 1.6, 0.0), 5e-3);
      checkBBox(c2->getBoundingBox(), Vector3d(-1.6, -1.6, 0.0), Vector3d(1.6, 1.6, 0.0), 5e-3);
      CHECK(c1->area() == Catch::Approx(2.56 * M_PI).margin(0.05));
      CHECK(c2->area() == Catch::Approx(2.56 * M_PI).margin(0.05));
    }

    auto cout = four::cutSlice(g1, h1, h2, four::CutSource::H1, 2.5, false);
    REQUIRE(cout != nullptr);
    CHECK(cout->isEmpty());
  }

  SECTION("Two-world scene verifies CutSource::H1/H2, flipView, crossOver, and parallel case")
  {
    auto ctx = parseScad(
      "union() {"
      "  translate([-2.0, 0.5, -0.25, 0.0]) cube([1.0, 2.0, 1.5, 0.6], center=true);"
      "  translate([0.0, -1.0, 0.5, 2.0]) cube([0.6, 1.0, 3.0, 1.0], center=true);"
      "}");
    four::SliceEvaluator eval(*ctx.tree, *ctx.geom_eval);
    auto g1 = eval.evaluateGeometry(*ctx.root, h1, f1);
    auto g2 = eval.evaluateGeometry(*ctx.root, h2, f2);

    // CutSource::H1 at offset = -2.0 hits H1 box; CutSource::H2 at offset = -2.0 is empty.
    auto c_h1 = four::cutSlice(g1, g2, h1, h2, four::CutSource::H1, -2.0, false);
    auto c_h2_miss = four::cutSlice(g1, g2, h1, h2, four::CutSource::H2, -2.0, false);
    REQUIRE(c_h1 != nullptr);
    REQUIRE(c_h2_miss != nullptr);
    checkBBox(c_h1->getBoundingBox(), Vector3d(-0.5, -1.0, 0.0), Vector3d(1.5, 0.5, 0.0));
    CHECK(c_h1->area() == Catch::Approx(3.0).margin(kVolTol));
    CHECK(c_h2_miss->isEmpty());

    // flipView mirrors f1 (X) while keeping f2 (Y) unchanged and area positive.
    auto c_h1_flip = four::cutSlice(g1, g2, h1, h2, four::CutSource::H1, -2.0, true);
    REQUIRE(c_h1_flip != nullptr);
    checkBBox(c_h1_flip->getBoundingBox(), Vector3d(-1.5, -1.0, 0.0), Vector3d(0.5, 0.5, 0.0));
    CHECK(c_h1_flip->area() == Catch::Approx(3.0).margin(kVolTol));

    // CutSource::H2 at offset = +2.0 hits H2 box; CutSource::H1 at offset = +2.0 is empty.
    auto c_h2 = four::cutSlice(g1, g2, h1, h2, four::CutSource::H2, 2.0, false);
    auto c_h1_miss = four::cutSlice(g1, g2, h1, h2, four::CutSource::H1, 2.0, false);
    REQUIRE(c_h2 != nullptr);
    REQUIRE(c_h1_miss != nullptr);
    checkBBox(c_h2->getBoundingBox(), Vector3d(-1.5, -1.0, 0.0), Vector3d(-0.5, 2.0, 0.0));
    CHECK(c_h2->area() == Catch::Approx(3.0).margin(kVolTol));
    CHECK(c_h1_miss->isEmpty());

    // flipView in H2 mirrors f1 (X) while keeping f2 (Y) unchanged and area positive.
    auto c_h2_flip = four::cutSlice(g1, g2, h1, h2, four::CutSource::H2, 2.0, true);
    REQUIRE(c_h2_flip != nullptr);
    checkBBox(c_h2_flip->getBoundingBox(), Vector3d(0.5, -1.0, 0.0), Vector3d(1.5, 2.0, 0.0));
    CHECK(c_h2_flip->area() == Catch::Approx(3.0).margin(kVolTol));

    // Continuous 90° hinge-pivot crossOver across P = H1 ∩ H2 and portal-facing auto-flip.
    auto p_ctx = parseScad(
      "union() {"
      "  translate([ 0.24,  0.5, -0.25,  0.00]) cube([0.2, 2.0, 1.5, 0.6], center=true);"
      "  translate([-0.24, -0.6,  0.10,  0.00]) cube([0.2, 1.0, 1.0, 0.6], center=true);"
      "  translate([ 0.0,  -1.0,  0.50,  0.24]) cube([0.6, 1.0, 3.0, 0.2], center=true);"
      "  translate([ 0.0,   0.5, -0.50, -0.24]) cube([0.6, 2.0, 2.0, 0.2], center=true);"
      "}");
    four::SliceEvaluator p_eval(*p_ctx.tree, *p_ctx.geom_eval);
    auto pg1 = p_eval.evaluateGeometry(*p_ctx.root, h1, f1);
    auto pg2 = p_eval.evaluateGeometry(*p_ctx.root, h2, f2);

    // entryBranch = +1 (+x entry in H1) automatically unfolds onto s2 = -1 (-w Heaven exit in H2).
    four::V3CutParams p;
    p.crossOver = true;
    p.source = four::CutSource::H2;  // ignored while crossOver is true
    CHECK(p.entryBranch == 1);
    CHECK(p.exitBranch(h1, h2) == -1);
    p.offset = -0.24;
    CHECK(p.effectiveSource() == four::CutSource::H1);
    CHECK(p.effectiveOffset(h1, h2) == Catch::Approx(0.24).margin(1e-12));
    CHECK_FALSE(p.effectiveFlipView(h1, h2));
    auto cross1 = four::cutSlice(pg1, pg2, h1, h2, p);
    REQUIRE(cross1 != nullptr);
    // Hits the +x = +0.24 box in H1 (NOT the -x = -0.24 box).
    checkBBox(cross1->getBoundingBox(), Vector3d(-0.5, -1.0, 0.0), Vector3d(1.5, 0.5, 0.0));
    CHECK(cross1->area() == Catch::Approx(3.0).margin(kVolTol));

    p.offset = 0.0;
    CHECK(p.effectiveSource() == four::CutSource::H1);
    CHECK(p.effectiveOffset(h1, h2) == Catch::Approx(0.0).margin(1e-12));
    CHECK_FALSE(p.effectiveFlipView(h1, h2));

    p.offset = 0.24;
    CHECK(p.effectiveSource() == four::CutSource::H2);
    CHECK(p.effectiveOffset(h1, h2) == Catch::Approx(-0.24).margin(1e-12));
    CHECK(p.effectiveFlipView(h1, h2));
    auto cross2 = four::cutSlice(pg1, pg2, h1, h2, p);
    REQUIRE(cross2 != nullptr);
    // Hits the -w = -0.24 box in H2 (y in [-0.5, 1.5], z in [-1.5, 0.5]); auto-flip mirrors y.
    checkBBox(cross2->getBoundingBox(), Vector3d(-1.5, -1.5, 0.0), Vector3d(0.5, 0.5, 0.0), 1e-8);
    CHECK(cross2->area() == Catch::Approx(4.0).margin(kVolTol));

    // entryBranch = -1 (-x entry in H1) automatically unfolds onto s2 = +1 (+w exit in H2).
    p.entryBranch = -1;
    CHECK(p.exitBranch(h1, h2) == 1);
    p.offset = -0.24;
    CHECK(p.effectiveSource() == four::CutSource::H1);
    CHECK(p.effectiveOffset(h1, h2) == Catch::Approx(-0.24).margin(1e-12));
    CHECK(p.effectiveFlipView(h1, h2));
    auto cross_neg_h1 = four::cutSlice(pg1, pg2, h1, h2, p);
    REQUIRE(cross_neg_h1 != nullptr);
    // Hits the -x = -0.24 box in H1; auto-flip mirrors y in [-1.1, -0.1] -> [0.1, 1.1].
    checkBBox(cross_neg_h1->getBoundingBox(), Vector3d(0.1, -0.4, 0.0), Vector3d(1.1, 0.6, 0.0),
              1e-8);
    CHECK(cross_neg_h1->area() == Catch::Approx(1.0).margin(kVolTol));

    p.offset = 0.24;
    CHECK(p.effectiveSource() == four::CutSource::H2);
    CHECK(p.effectiveOffset(h1, h2) == Catch::Approx(0.24).margin(1e-12));
    CHECK_FALSE(p.effectiveFlipView(h1, h2));
    auto cross_neg_h2 = four::cutSlice(pg1, pg2, h1, h2, p);
    REQUIRE(cross_neg_h2 != nullptr);
    // Hits the +w = +0.24 box in H2.
    checkBBox(cross_neg_h2->getBoundingBox(), Vector3d(-1.5, -1.0, 0.0), Vector3d(-0.5, 2.0, 0.0));
    CHECK(cross_neg_h2->area() == Catch::Approx(3.0).margin(kVolTol));

    // Verify tilted H3 (x = w, n = [-1, 0, 0, 1]/sqrt(2)): prod < 0 so s2 == s1.
    const auto h3 = *Hyperplane4::make(Vector4d(-1, 0, 0, 1), 0.0);
    p.entryBranch = -1;
    CHECK(p.exitBranch(h1, h3) == -1);
    p.entryBranch = 1;
    CHECK(p.exitBranch(h1, h3) == 1);

    // With crossOver = false and effectiveOffset() < 0, autoFlipTowardPortal flips automatically.
    four::V3CutParams af;
    af.source = four::CutSource::H1;
    af.offset = -0.24;
    CHECK(af.autoFlipTowardPortal);
    CHECK(af.effectiveOffset() == Catch::Approx(-0.24).margin(1e-12));
    CHECK(af.effectiveFlipView());
    auto af_cut = four::cutSlice(pg1, pg2, h1, h2, af);
    REQUIRE(af_cut != nullptr);
    // -x box at y in [-1.1, -0.1], z in [-0.4, 0.6]; flipped f1 mirrors y -> [0.1, 1.1].
    checkBBox(af_cut->getBoundingBox(), Vector3d(0.1, -0.4, 0.0), Vector3d(1.1, 0.6, 0.0), 1e-8);
    CHECK(af_cut->area() == Catch::Approx(1.0).margin(kVolTol));

    // Manual flipView XORs with auto-flip.
    af.flipView = true;
    CHECK_FALSE(af.effectiveFlipView());
    auto af_unflipped = four::cutSlice(pg1, pg2, h1, h2, af);
    REQUIRE(af_unflipped != nullptr);
    checkBBox(af_unflipped->getBoundingBox(), Vector3d(-1.1, -0.4, 0.0), Vector3d(-0.1, 0.6, 0.0),
              1e-8);

    // Disabling autoFlipTowardPortal leaves effectiveFlipView() == flipView.
    af.autoFlipTowardPortal = false;
    af.flipView = false;
    CHECK_FALSE(af.effectiveFlipView());
    af.flipView = true;
    CHECK(af.effectiveFlipView());

    // Parallel hyperplanes return nullptr regardless of CutSource, offset, or flipView.
    const auto h1_par = *Hyperplane4::make(Vector4d(0, 0, 0, 1), 0.5);
    CHECK(four::cutSlice(g1, g2, h1, h1_par, four::CutSource::H2, 1.5, true) == nullptr);
    CHECK(four::cutSlice(g1, g2, h1, h1_par, p) == nullptr);
  }
}

#endif  // ENABLE_4D
