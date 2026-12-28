/*
 *  opensc4D - 4D extension of OpenSCAD
 *
 *  This program is free software; you can redistribute it and/or modify
 *  it under the terms of the GNU General Public License as published by
 *  the Free Software Foundation; either version 2 of the License, or
 *  (at your option) any later version.
 */

#include "core/Node4.h"

#include <algorithm>
#include <array>
#include <cmath>
#include <deque>
#include <map>
#include <memory>
#include <sstream>
#include <utility>
#include <vector>

#include "Feature.h"
#include "core/Builtins.h"
#include "core/Children.h"
#include "core/ModuleInstantiation.h"
#include "core/Parameters.h"
#include "core/Value.h"
#include "core/module.h"
#include "geometry/PolySet.h"
#include "geometry/four/PolySet4.h"
#include "geometry/four/Slicer4.h"
#include "utils/degree_trig.h"
#include "utils/printutils.h"

std::shared_ptr<const Geometry> Leaf4Node::slice(const Transform4d& M, const Hyperplane4& H,
                                                 const HyperFrame& frame) const
{
  auto g = createGeometry();
  const auto *ps4 = dynamic_cast<const PolySet4 *>(g.get());
  if (!ps4 || ps4->isEmpty()) return PolySet::createEmpty();
  return four::slicePolySet4(*ps4, M, H, frame);
}

bool Cube4Node::hasValidDimensions() const
{
  return x > 0.0 && y > 0.0 && z > 0.0 && w > 0.0 && std::isfinite(x) && std::isfinite(y) &&
         std::isfinite(z) && std::isfinite(w);
}

std::string Cube4Node::toString() const
{
  std::ostringstream stream;
  stream << "cube(size = [" << x << ", " << y << ", " << z << ", " << w
         << "], center = " << (center ? "true" : "false") << ")";
  return stream.str();
}

std::unique_ptr<PolySet> Cube4Node::createBaseCube3() const
{
  const double x1 = center ? -x / 2.0 : 0.0;
  const double x2 = center ? +x / 2.0 : x;
  const double y1 = center ? -y / 2.0 : 0.0;
  const double y2 = center ? +y / 2.0 : y;
  const double z1 = center ? -z / 2.0 : 0.0;
  const double z2 = center ? +z / 2.0 : z;

  auto ps = std::make_unique<PolySet>(3, /*convex=*/true);
  ps->vertices.reserve(8);
  for (int i = 0; i < 8; ++i) {
    ps->vertices.emplace_back((i & 1) ? x2 : x1, (i & 2) ? y2 : y1, (i & 4) ? z2 : z1);
  }
  ps->indices = {
    {4, 5, 7, 6},  // top
    {2, 3, 1, 0},  // bottom
    {0, 1, 5, 4},  // front
    {1, 3, 7, 5},  // right
    {3, 2, 6, 7},  // back
    {2, 0, 4, 6},  // left
  };
  return ps;
}

std::unique_ptr<const Geometry> Cube4Node::createGeometry() const
{
  if (!hasValidDimensions()) return PolySet4::createEmpty();
  const Vector4d min_pt = center ? Vector4d(-x / 2.0, -y / 2.0, -z / 2.0, -w / 2.0) : Vector4d::Zero();
  const Vector4d max_pt = center ? Vector4d(+x / 2.0, +y / 2.0, +z / 2.0, +w / 2.0) : Vector4d(x, y, z, w);
  return PolySet4::createTesseract(min_pt, max_pt);
}

std::shared_ptr<const Geometry> Cube4Node::slice(const Transform4d& M, const Hyperplane4& H,
                                                 const HyperFrame& frame) const
{
  if (!hasValidDimensions()) return PolySet::createEmpty();
  const double w1 = center ? -w / 2.0 : 0.0;
  const double w2 = center ? +w / 2.0 : w;
  return four::slicePrism(createBaseCube3(), w1, w2, M, H, frame);
}

std::string WExtrudeNode::toString() const
{
  std::ostringstream stream;
  stream << "w_extrude(height = [" << w0 << ", " << w1 << "]";
  if (convexity > 1) {
    stream << ", convexity = " << convexity;
  }
  stream << ")";
  return stream.str();
}

namespace {

std::pair<std::array<int, 3>, int> canonicalTri(int a, int b, int c)
{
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
  return {s, parity};
}

void orientTetOutward(std::array<int, 4>& tet, const std::vector<Vector4d>& verts,
                      const Vector4d& outward_ref)
{
  const Vector4d n = four::cross4(verts[tet[1]] - verts[tet[0]], verts[tet[2]] - verts[tet[0]],
                                  verts[tet[3]] - verts[tet[0]]);
  if (n.dot(outward_ref) < 0.0) {
    std::swap(tet[2], tet[3]);
  }
}

void orientPolySet4Tets(PolySet4& ps)
{
  if (ps.isEmpty()) return;

  using RidgeMap = std::map<std::array<int, 3>, std::vector<std::pair<size_t, int>>>;
  RidgeMap ridges;
  for (size_t ti = 0; ti < ps.tets.size(); ++ti) {
    const auto& t = ps.tets[ti];
    const std::array<std::array<int, 3>, 4> faces = {{
      {t[1], t[2], t[3]},
      {t[0], t[3], t[2]},
      {t[0], t[1], t[3]},
      {t[0], t[2], t[1]},
    }};
    for (const auto& f : faces) {
      const auto [key, parity] = canonicalTri(f[0], f[1], f[2]);
      ridges[key].emplace_back(ti, parity);
    }
  }

  bool all_deg2_consistent = true;
  bool has_deg2 = false;
  for (const auto& [key, inc] : ridges) {
    if (inc.size() == 2) {
      has_deg2 = true;
      if (inc[0].second + inc[1].second != 0) {
        all_deg2_consistent = false;
        break;
      }
    }
  }

  if (has_deg2 && all_deg2_consistent) {
    if (ps.volume4() < -1e-18) {
      for (auto& t : ps.tets) std::swap(t[2], t[3]);
    }
    return;
  }

  // BFS parity propagation across degree-2 ridges per connected component.
  const size_t n_tets = ps.tets.size();
  std::vector<std::vector<std::pair<size_t, bool>>> adj(n_tets);
  for (const auto& [key, inc] : ridges) {
    if (inc.size() == 2) {
      const bool need_flip = (inc[0].second == inc[1].second);
      adj[inc[0].first].emplace_back(inc[1].first, need_flip);
      adj[inc[1].first].emplace_back(inc[0].first, need_flip);
    }
  }

  std::vector<int> visited(n_tets, 0);
  std::vector<bool> flip(n_tets, false);
  for (size_t start = 0; start < n_tets; ++start) {
    if (visited[start]) continue;
    std::vector<size_t> comp;
    std::deque<size_t> q;
    visited[start] = 1;
    flip[start] = false;
    q.push_back(start);
    while (!q.empty()) {
      const size_t u = q.front();
      q.pop_front();
      comp.push_back(u);
      for (const auto& [v, rel_flip] : adj[u]) {
        if (!visited[v]) {
          visited[v] = 1;
          flip[v] = flip[u] ^ rel_flip;
          q.push_back(v);
        }
      }
    }

    for (size_t ti : comp) {
      if (flip[ti]) std::swap(ps.tets[ti][2], ps.tets[ti][3]);
    }

    // Orient component outward relative to its vertex centroid.
    Vector4d centroid = Vector4d::Zero();
    size_t vcount = 0;
    for (size_t ti : comp) {
      for (int vid : ps.tets[ti]) {
        centroid += ps.vertices[vid];
        ++vcount;
      }
    }
    if (vcount > 0) centroid /= static_cast<double>(vcount);

    double signed_sum = 0.0;
    for (size_t ti : comp) {
      const auto& t = ps.tets[ti];
      const Vector4d& v0 = ps.vertices[t[0]];
      const Vector4d n = four::cross4(ps.vertices[t[1]] - v0, ps.vertices[t[2]] - v0,
                                      ps.vertices[t[3]] - v0);
      signed_sum += (v0 - centroid).dot(n);
    }
    if (signed_sum < 0.0) {
      for (size_t ti : comp) std::swap(ps.tets[ti][2], ps.tets[ti][3]);
    }
  }
}

std::array<int, 3> sortedTri(int a, int b, int c)
{
  std::array<int, 3> s{a, b, c};
  std::sort(s.begin(), s.end());
  return s;
}

}  // namespace

// ---------------------------------------------------------------------------------------------
// HypersphereNode
// ---------------------------------------------------------------------------------------------

std::string HypersphereNode::toString() const
{
  std::ostringstream stream;
  stream << "hypersphere(" << discretizer << ", r = " << r << ", style = \"" << style << "\")";
  return stream.str();
}

std::unique_ptr<const Geometry> HypersphereNode::createGeometry() const
{
  if (r <= 0.0 || !std::isfinite(r)) return PolySet4::createEmpty();

  const int frags = std::max(3, discretizer.getCircularSegmentCount(r).value_or(3));
  const int m = std::clamp((frags + 3) / 4, 1, 6);

  auto ps = std::make_unique<PolySet4>();
  // 16-cell pole vertices: 0:+x, 1:-x, 2:+y, 3:-y, 4:+z, 5:-z, 6:+w, 7:-w.
  const std::array<Vector4d, 8> poles = {
    Vector4d(1, 0, 0, 0),  Vector4d(-1, 0, 0, 0), Vector4d(0, 1, 0, 0),  Vector4d(0, -1, 0, 0),
    Vector4d(0, 0, 1, 0),  Vector4d(0, 0, -1, 0), Vector4d(0, 0, 0, 1),  Vector4d(0, 0, 0, -1),
  };

  using BaryKey = std::vector<std::pair<int, int>>;
  std::map<BaryKey, int> vert_map;
  auto getVert = [&](const std::array<int, 4>& oct_verts, const std::array<int, 4>& bary) -> int {
    BaryKey key;
    key.reserve(4);
    for (int i = 0; i < 4; ++i) {
      if (bary[i] > 0) key.emplace_back(oct_verts[i], bary[i]);
    }
    std::sort(key.begin(), key.end());
    auto it = vert_map.find(key);
    if (it != vert_map.end()) return it->second;

    Vector4d p = Vector4d::Zero();
    for (const auto& [vid, weight] : key) {
      p += static_cast<double>(weight) * poles[vid];
    }
    const int idx = static_cast<int>(ps->vertices.size());
    ps->vertices.push_back(p.normalized() * r);
    vert_map.emplace(std::move(key), idx);
    return idx;
  };

  static constexpr std::array<std::array<int, 3>, 6> kPerms = {{
    {0, 1, 2}, {0, 2, 1}, {1, 0, 2}, {1, 2, 0}, {2, 0, 1}, {2, 1, 0},
  }};

  for (int mask = 0; mask < 16; ++mask) {
    std::array<int, 4> ov = {
      (mask & 1) ? 0 : 1,
      (mask & 2) ? 2 : 3,
      (mask & 4) ? 4 : 5,
      (mask & 8) ? 6 : 7,
    };
    std::sort(ov.begin(), ov.end());

    // Kuhn triangulation of cumulative lattice 0 <= z3 <= z2 <= z1 <= m.
    for (int c1 = 0; c1 < m; ++c1) {
      for (int c2 = 0; c2 < m; ++c2) {
        for (int c3 = 0; c3 < m; ++c3) {
          for (const auto& perm : kPerms) {
            std::array<int, 3> z{c1, c2, c3};
            std::array<std::array<int, 3>, 4> pts;
            pts[0] = z;
            bool valid = true;
            for (int step = 0; step < 3; ++step) {
              z[perm[step]] += 1;
              pts[step + 1] = z;
            }
            for (const auto& p : pts) {
              if (!(0 <= p[2] && p[2] <= p[1] && p[1] <= p[0] && p[0] <= m)) {
                valid = false;
                break;
              }
            }
            if (!valid) continue;

            std::array<int, 4> tet{};
            Vector4d centroid = Vector4d::Zero();
            for (int i = 0; i < 4; ++i) {
              const std::array<int, 4> bary = {m - pts[i][0], pts[i][0] - pts[i][1],
                                               pts[i][1] - pts[i][2], pts[i][2]};
              tet[i] = getVert(ov, bary);
              centroid += ps->vertices[tet[i]];
            }
            orientTetOutward(tet, ps->vertices, centroid);
            ps->tets.push_back(tet);
          }
        }
      }
    }
  }
  return ps;
}

std::shared_ptr<const Geometry> HypersphereNode::slice(const Transform4d& M, const Hyperplane4& H,
                                                       const HyperFrame& frame) const
{
  return four::sliceHypersphere(r, discretizer, M, H, frame, style);
}

// ---------------------------------------------------------------------------------------------
// SpherinderNode
// ---------------------------------------------------------------------------------------------

std::string SpherinderNode::toString() const
{
  std::ostringstream stream;
  stream << "spherinder(" << discretizer << ", r = " << r << ", h = " << h
         << ", center = " << (center ? "true" : "false") << ", style = \"" << style << "\")";
  return stream.str();
}

std::unique_ptr<const Geometry> SpherinderNode::createGeometry() const
{
  if (r <= 0.0 || !std::isfinite(r) || h <= 0.0 || !std::isfinite(h)) {
    return PolySet4::createEmpty();
  }
  const double w0 = center ? -0.5 * h : 0.0;
  const double w1 = center ? +0.5 * h : h;

  const auto base3 = four::makeSpherePolySet3D(r, discretizer, "octa");
  if (!base3 || base3->isEmpty()) return PolySet4::createEmpty();

  const int V = static_cast<int>(base3->vertices.size());
  auto ps = std::make_unique<PolySet4>();
  ps->vertices.reserve(static_cast<size_t>(2 * V + 2));
  for (int i = 0; i < V; ++i) {
    const auto& p = base3->vertices[i];
    ps->vertices.emplace_back(p.x(), p.y(), p.z(), w0);
  }
  for (int i = 0; i < V; ++i) {
    const auto& p = base3->vertices[i];
    ps->vertices.emplace_back(p.x(), p.y(), p.z(), w1);
  }
  const int bot_center = 2 * V;
  const int top_center = 2 * V + 1;
  ps->vertices.emplace_back(0.0, 0.0, 0.0, w0);
  ps->vertices.emplace_back(0.0, 0.0, 0.0, w1);

  ps->tets.reserve(base3->indices.size() * 5);
  for (const auto& f : base3->indices) {
    if (f.size() != 3) continue;
    const auto [i0, i1, i2] = sortedTri(f[0], f[1], f[2]);

    // Bottom cap tet oriented -e_w.
    std::array<int, 4> t_bot = {bot_center, i0, i1, i2};
    orientTetOutward(t_bot, ps->vertices, -Vector4d::UnitW());
    ps->tets.push_back(t_bot);

    // Top cap tet oriented +e_w.
    std::array<int, 4> t_top = {top_center, V + i0, V + i1, V + i2};
    orientTetOutward(t_top, ps->vertices, Vector4d::UnitW());
    ps->tets.push_back(t_top);

    // Conforming 3-tet prism decomposition of lateral face (i0 < i1 < i2).
    const Vector3d mid3 = base3->vertices[i0] + base3->vertices[i1] + base3->vertices[i2];
    const Vector4d out_lat(mid3.x(), mid3.y(), mid3.z(), 0.0);
    std::array<std::array<int, 4>, 3> lat = {{
      {i0, i1, i2, V + i2},
      {i0, i1, V + i1, V + i2},
      {i0, V + i0, V + i1, V + i2},
    }};
    for (auto& t : lat) {
      orientTetOutward(t, ps->vertices, out_lat);
      ps->tets.push_back(t);
    }
  }
  return ps;
}

std::shared_ptr<const Geometry> SpherinderNode::slice(const Transform4d& M, const Hyperplane4& H,
                                                      const HyperFrame& frame) const
{
  if (r <= 0.0 || !std::isfinite(r) || h <= 0.0 || !std::isfinite(h)) {
    return PolySet::createEmpty();
  }
  const double w0 = center ? -0.5 * h : 0.0;
  const double w1 = center ? +0.5 * h : h;
  return four::slicePrism(four::makeSpherePolySet3D(r, discretizer, style), w0, w1, M, H, frame);
}

// ---------------------------------------------------------------------------------------------
// DuocylinderNode
// ---------------------------------------------------------------------------------------------

std::string DuocylinderNode::toString() const
{
  std::ostringstream stream;
  stream << "duocylinder(" << discretizer << ", r1 = " << r1 << ", r2 = " << r2 << ")";
  return stream.str();
}

std::unique_ptr<const Geometry> DuocylinderNode::createGeometry() const
{
  if (r1 <= 0.0 || r2 <= 0.0 || !std::isfinite(r1) || !std::isfinite(r2)) {
    return PolySet4::createEmpty();
  }
  const int n1 = std::max(3, discretizer.getCircularSegmentCount(r1).value_or(3));
  const int n2 = std::max(3, discretizer.getCircularSegmentCount(r2).value_or(3));

  std::vector<Vector2d> d1;
  d1.reserve(static_cast<size_t>(n1 + 1));
  d1.emplace_back(0.0, 0.0);
  for (int i = 0; i < n1; ++i) {
    const double phi = (360.0 * i) / n1;
    d1.emplace_back(r1 * cos_degrees(phi), r1 * sin_degrees(phi));
  }

  std::vector<Vector2d> d2;
  d2.reserve(static_cast<size_t>(n2 + 1));
  d2.emplace_back(0.0, 0.0);
  for (int j = 0; j < n2; ++j) {
    const double phi = (360.0 * j) / n2;
    d2.emplace_back(r2 * cos_degrees(phi), r2 * sin_degrees(phi));
  }

  const int stride = n2 + 1;
  auto vid = [stride](int u1, int u2) { return u1 * stride + u2; };

  auto ps = std::make_unique<PolySet4>();
  ps->vertices.reserve(static_cast<size_t>((n1 + 1) * (n2 + 1)));
  for (int u1 = 0; u1 <= n1; ++u1) {
    for (int u2 = 0; u2 <= n2; ++u2) {
      ps->vertices.emplace_back(d1[u1].x(), d1[u1].y(), d2[u2].x(), d2[u2].y());
    }
  }

  ps->tets.reserve(static_cast<size_t>(6 * n1 * n2));

  // Boundary S^1(r1) x D^2(r2).
  for (int i = 0; i < n1; ++i) {
    int p_lo = 1 + i;
    int p_hi = 1 + ((i + 1) % n1);
    if (p_lo > p_hi) std::swap(p_lo, p_hi);
    const Vector2d mid_xy = d1[p_lo] + d1[p_hi];
    const Vector4d out_xy(mid_xy.x(), mid_xy.y(), 0.0, 0.0);

    for (int j = 0; j < n2; ++j) {
      int q_lo = 1 + j;
      int q_hi = 1 + ((j + 1) % n2);
      if (q_lo > q_hi) std::swap(q_lo, q_hi);
      std::array<std::array<int, 4>, 3> tets = {{
        {vid(p_lo, 0), vid(p_lo, q_lo), vid(p_lo, q_hi), vid(p_hi, q_hi)},
        {vid(p_lo, 0), vid(p_lo, q_lo), vid(p_hi, q_lo), vid(p_hi, q_hi)},
        {vid(p_lo, 0), vid(p_hi, 0), vid(p_hi, q_lo), vid(p_hi, q_hi)},
      }};
      for (auto& t : tets) {
        orientTetOutward(t, ps->vertices, out_xy);
        ps->tets.push_back(t);
      }
    }
  }

  // Boundary D^2(r1) x S^1(r2).
  for (int i = 0; i < n1; ++i) {
    int p_lo = 1 + i;
    int p_hi = 1 + ((i + 1) % n1);
    if (p_lo > p_hi) std::swap(p_lo, p_hi);

    for (int j = 0; j < n2; ++j) {
      int q_lo = 1 + j;
      int q_hi = 1 + ((j + 1) % n2);
      if (q_lo > q_hi) std::swap(q_lo, q_hi);
      const Vector2d mid_zw = d2[q_lo] + d2[q_hi];
      const Vector4d out_zw(0.0, 0.0, mid_zw.x(), mid_zw.y());

      std::array<std::array<int, 4>, 3> tets = {{
        {vid(0, q_lo), vid(p_lo, q_lo), vid(p_hi, q_lo), vid(p_hi, q_hi)},
        {vid(0, q_lo), vid(p_lo, q_lo), vid(p_lo, q_hi), vid(p_hi, q_hi)},
        {vid(0, q_lo), vid(0, q_hi), vid(p_lo, q_hi), vid(p_hi, q_hi)},
      }};
      for (auto& t : tets) {
        orientTetOutward(t, ps->vertices, out_zw);
        ps->tets.push_back(t);
      }
    }
  }

  return ps;
}

std::shared_ptr<const Geometry> DuocylinderNode::slice(const Transform4d& M, const Hyperplane4& H,
                                                       const HyperFrame& frame) const
{
  return four::sliceDuocylinder(r1, r2, discretizer, M, H, frame);
}

// ---------------------------------------------------------------------------------------------
// Polytope4Node
// ---------------------------------------------------------------------------------------------

std::string Polytope4Node::toString() const
{
  std::ostringstream stream;
  stream << "polytope4(points = [";
  for (size_t i = 0; i < points.size(); ++i) {
    if (i > 0) stream << ", ";
    stream << "[" << points[i][0] << ", " << points[i][1] << ", " << points[i][2] << ", "
           << points[i][3] << "]";
  }
  stream << "], tets = [";
  for (size_t i = 0; i < tets.size(); ++i) {
    if (i > 0) stream << ", ";
    stream << "[" << tets[i][0] << ", " << tets[i][1] << ", " << tets[i][2] << ", " << tets[i][3]
           << "]";
  }
  stream << "], convexity = " << convexity << ")";
  return stream.str();
}

std::shared_ptr<const PolySet4> Polytope4Node::getOrBuildPolySet4() const
{
  if (cached_ps4_) return cached_ps4_;
  auto ps = std::make_shared<PolySet4>();
  ps->setConvexity(convexity);
  ps->vertices = points;
  ps->tets = tets;
  orientPolySet4Tets(*ps);
  cached_ps4_ = ps;
  return cached_ps4_;
}

std::unique_ptr<const Geometry> Polytope4Node::createGeometry() const
{
  return std::make_unique<PolySet4>(*getOrBuildPolySet4());
}

std::shared_ptr<const Geometry> Polytope4Node::slice(const Transform4d& M, const Hyperplane4& H,
                                                     const HyperFrame& frame) const
{
  const auto ps4 = getOrBuildPolySet4();
  if (!ps4 || ps4->isEmpty()) return PolySet::createEmpty();
  return four::slicePolySet4(*ps4, M, H, frame);
}

// ---------------------------------------------------------------------------------------------
// Builtin module callbacks
// ---------------------------------------------------------------------------------------------

namespace {

std::shared_ptr<AbstractNode> builtin_hypersphere(const ModuleInstantiation *inst, Arguments arguments)
{
  Parameters parameters =
    Parameters::parse(std::move(arguments), inst->location(), {"r"}, {"d", "style"});
  parameters.set_caller("hypersphere");

  auto node = std::make_shared<HypersphereNode>(inst, CurveDiscretizer(parameters, inst->location()));

  std::string dr_var;
  const auto r = parameters.lookupRadius(dr_var, "d", "r");
  if (r) {
    node->r = r->toDouble();
  }

  (void)parameters.valid("style", Value::Type::STRING);
  const std::string style = parameters.get("style", node->style);
  if (style == "orig" || style == "octa") {
    node->style = style;
  } else {
    LOG(message_group::Warning, inst->location(), parameters.documentRoot(),
        "hypersphere(style=\"%1$s\") is not \"orig\" or \"octa\", using \"%2$s\"", style, node->style);
  }

  return node;
}

std::shared_ptr<AbstractNode> builtin_spherinder(const ModuleInstantiation *inst, Arguments arguments)
{
  Parameters parameters =
    Parameters::parse(std::move(arguments), inst->location(), {"r", "h", "center"},
                      {"d", "height", "style"});
  parameters.set_caller("spherinder");

  auto node = std::make_shared<SpherinderNode>(inst, CurveDiscretizer(parameters, inst->location()));

  std::string dr_var;
  const auto r = parameters.lookupRadius(dr_var, "d", "r");
  if (r) {
    node->r = r->toDouble();
  }

  const Value& hval = parameters[{"h", "height"}];
  if (hval.isDefined()) {
    double h = 0.0;
    if (hval.getFiniteDouble(h)) {
      node->h = h;
      if (OpenSCAD::rangeCheck && node->h <= 0.0) {
        LOG(message_group::Warning, inst->location(), parameters.documentRoot(),
            "spherinder(h=%1$s, ...)", hval.toEchoStringNoThrow());
      }
    } else {
      node->h = 0.0;
      LOG(message_group::Warning, inst->location(), parameters.documentRoot(),
          "spherinder(h=%1$s, ...)", hval.toEchoStringNoThrow());
    }
  }

  if (parameters["center"].type() == Value::Type::BOOL) {
    node->center = parameters["center"].toBool();
  }

  (void)parameters.valid("style", Value::Type::STRING);
  const std::string style = parameters.get("style", node->style);
  if (style == "orig" || style == "octa") {
    node->style = style;
  } else {
    LOG(message_group::Warning, inst->location(), parameters.documentRoot(),
        "spherinder(style=\"%1$s\") is not \"orig\" or \"octa\", using \"%2$s\"", style, node->style);
  }

  return node;
}

std::shared_ptr<AbstractNode> builtin_duocylinder(const ModuleInstantiation *inst, Arguments arguments)
{
  Parameters parameters =
    Parameters::parse(std::move(arguments), inst->location(), {"r1", "r2"}, {"r", "d", "d1", "d2"});
  parameters.set_caller("duocylinder");

  auto node = std::make_shared<DuocylinderNode>(inst, CurveDiscretizer(parameters, inst->location()));

  std::string dr_var, dr1_var, dr2_var;
  const auto r = parameters.lookupRadius(dr_var, "d", "r", false);
  const auto r1 = parameters.lookupRadius(dr1_var, "d1", "r1", false);
  const auto r2 = parameters.lookupRadius(dr2_var, "d2", "r2", false);
  if (r && (r1 || r2)) {
    LOG(message_group::Warning, inst->location(), parameters.documentRoot(),
        "Duocylinder arguments ambiguous: both %1$s and %2$s specified", quoteVar(dr_var),
        quoteVar(r1 ? dr1_var : dr2_var));
  }
  if (r) {
    node->r1 = r->toDouble();
    node->r2 = r->toDouble();
  }
  if (r1) {
    node->r1 = r1->toDouble();
  }
  if (r2) {
    node->r2 = r2->toDouble();
  }

  if (OpenSCAD::rangeCheck) {
    if (node->r1 <= 0.0 || !std::isfinite(node->r1) || node->r2 <= 0.0 || !std::isfinite(node->r2)) {
      LOG(message_group::Warning, inst->location(), parameters.documentRoot(),
          "duocylinder(r1=%1$s, r2=%2$s, ...)", node->r1, node->r2);
    }
  }

  return node;
}

std::shared_ptr<AbstractNode> builtin_polytope4(const ModuleInstantiation *inst, Arguments arguments)
{
  Parameters parameters =
    Parameters::parse(std::move(arguments), inst->location(), {"points", "tets", "convexity"},
                      {"cells"});
  parameters.set_caller("polytope4");

  auto node = std::make_shared<Polytope4Node>(inst);

  const Value& pts_val = parameters["points"];
  if (pts_val.type() != Value::Type::VECTOR) {
    LOG(message_group::Warning, inst->location(), parameters.documentRoot(),
        "Unable to convert points = %1$s to a vector of 4D coordinates", pts_val.toEchoStringNoThrow());
    return node;
  }

  node->points.reserve(pts_val.toVector().size());
  for (const Value& pt_val : pts_val.toVector()) {
    Vector4d p;
    if (pt_val.type() == Value::Type::VECTOR && pt_val.toVector().size() == 4 &&
        pt_val.getVec4(p[0], p[1], p[2], p[3]) && is_finite(p)) {
      node->points.push_back(p);
    } else {
      LOG(message_group::Warning, inst->location(), parameters.documentRoot(),
          "Unable to convert points[%1$d] = %2$s to a vec4 of finite numbers", node->points.size(),
          pt_val.toEchoStringNoThrow());
      node->points.push_back(Vector4d::Zero());
    }
  }

  const Value& tets_val = parameters[{"tets", "cells"}];
  if (tets_val.type() != Value::Type::VECTOR) {
    LOG(message_group::Warning, inst->location(), parameters.documentRoot(),
        "Unable to convert tets = %1$s to a vector of 4-index tetrahedra", tets_val.toEchoStringNoThrow());
    return node;
  }

  const size_t n_pts = node->points.size();
  node->tets.reserve(tets_val.toVector().size());
  for (size_t ti = 0; ti < tets_val.toVector().size(); ++ti) {
    const Value& tv = tets_val.toVector()[ti];
    if (tv.type() != Value::Type::VECTOR || tv.toVector().size() != 4) {
      LOG(message_group::Warning, inst->location(), parameters.documentRoot(),
          "Unable to convert tets[%1$d] = %2$s to a 4-index tetrahedron", ti, tv.toEchoStringNoThrow());
      continue;
    }

    std::array<int, 4> tet{};
    bool ok = true;
    for (int k = 0; k < 4; ++k) {
      double idx_d = 0.0;
      if (!tv.toVector()[k].getFiniteDouble(idx_d) || idx_d < 0.0 || std::floor(idx_d) != idx_d ||
          idx_d >= static_cast<double>(n_pts)) {
        LOG(message_group::Warning, inst->location(), parameters.documentRoot(),
            "Point index %1$s is out of bounds or invalid (from tets[%2$d][%3$d])",
            tv.toVector()[k].toEchoStringNoThrow(), ti, k);
        ok = false;
        break;
      }
      tet[k] = static_cast<int>(idx_d);
    }
    if (!ok) continue;

    // Skip degenerate tetrahedra with repeated vertex indices.
    if (tet[0] == tet[1] || tet[0] == tet[2] || tet[0] == tet[3] || tet[1] == tet[2] ||
        tet[1] == tet[3] || tet[2] == tet[3]) {
      LOG(message_group::Warning, inst->location(), parameters.documentRoot(),
          "Skipping degenerate tetrahedron tets[%1$d] with repeated vertex index", ti);
      continue;
    }
    node->tets.push_back(tet);
  }

  parameters["convexity"].getPositiveInt(node->convexity);
  return node;
}

std::shared_ptr<AbstractNode> builtin_w_extrude(const ModuleInstantiation *inst, Arguments arguments,
                                                const Children& children)
{
  Parameters parameters =
    Parameters::parse(std::move(arguments), inst->location(), {"height", "center"}, {"convexity", "h"});
  parameters.set_caller("w_extrude");

  auto node = std::make_shared<WExtrudeNode>(inst);
  parameters["convexity"].getPositiveInt(node->convexity);

  const bool center = (parameters["center"].type() == Value::Type::BOOL) && parameters["center"].toBool();
  const Value& hval = parameters[{"height", "h"}];

  if (!hval.isDefined()) {
    node->w0 = center ? -0.5 : 0.0;
    node->w1 = center ? +0.5 : 1.0;
  } else if (hval.type() == Value::Type::VECTOR) {
    double a = 0.0;
    double b = 0.0;
    const bool ok = hval.toVector().size() == 2 && hval.getVec2(a, b) && std::isfinite(a) &&
                    std::isfinite(b);
    if (!ok) {
      LOG(message_group::Warning, inst->location(), parameters.documentRoot(),
          "Unable to convert w_extrude(height=%1$s) parameter to a number or [w0, w1] interval",
          hval.toEchoStringNoThrow());
      node->w0 = 0.0;
      node->w1 = 0.0;
    } else {
      if (parameters["center"].isDefined()) {
        LOG(message_group::Warning, inst->location(), parameters.documentRoot(),
            "When an interval [w0, w1] is given to w_extrude(), center is ignored");
      }
      if (OpenSCAD::rangeCheck && b <= a) {
        LOG(message_group::Warning, inst->location(), parameters.documentRoot(),
            "w_extrude(height=%1$s) has empty interval (w1 <= w0)", hval.toEchoStringNoThrow());
      }
      node->w0 = a;
      node->w1 = b;
    }
  } else {
    double h = 0.0;
    if (!hval.getFiniteDouble(h)) {
      LOG(message_group::Warning, inst->location(), parameters.documentRoot(),
          "Unable to convert w_extrude(height=%1$s) parameter to a number or [w0, w1] interval",
          hval.toEchoStringNoThrow());
      node->w0 = 0.0;
      node->w1 = 0.0;
    } else {
      if (OpenSCAD::rangeCheck && h <= 0.0) {
        LOG(message_group::Warning, inst->location(), parameters.documentRoot(),
            "w_extrude(height=%1$s)", hval.toEchoStringNoThrow());
      }
      if (h <= 0.0) {
        node->w0 = 0.0;
        node->w1 = 0.0;
      } else {
        node->w0 = center ? -0.5 * h : 0.0;
        node->w1 = center ? +0.5 * h : h;
      }
    }
  }

  children.instantiate(node);
  return node;
}

}  // namespace

void register_builtin_node4()
{
  Builtins::init("w_extrude", new BuiltinModule(builtin_w_extrude, &Feature::Experimental4D),
                 {
                   "w_extrude(height, center = false)",
                   "w_extrude([w0, w1])",
                 });
  Builtins::init("hypersphere", new BuiltinModule(builtin_hypersphere, &Feature::Experimental4D),
                 {
                   "hypersphere(r)",
                   "hypersphere(d = value)",
                 });
  Builtins::init("spherinder", new BuiltinModule(builtin_spherinder, &Feature::Experimental4D),
                 {
                   "spherinder(r, h, center = false)",
                   "spherinder(d = value, h = value, center = false)",
                 });
  Builtins::init("duocylinder", new BuiltinModule(builtin_duocylinder, &Feature::Experimental4D),
                 {
                   "duocylinder(r1, r2)",
                   "duocylinder(d1 = value, d2 = value)",
                 });
  Builtins::init("polytope4", new BuiltinModule(builtin_polytope4, &Feature::Experimental4D),
                 {
                   "polytope4(points = [[x,y,z,w],...], tets = [[i0,i1,i2,i3],...])",
                 });
}
