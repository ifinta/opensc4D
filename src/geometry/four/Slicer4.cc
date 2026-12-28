/*
 *  opensc4D - 4D extension of OpenSCAD
 *
 *  This program is free software; you can redistribute it and/or modify
 *  it under the terms of the GNU General Public License as published by
 *  the Free Software Foundation; either version 2 of the License, or
 *  (at your option) any later version.
 */

#include "geometry/four/Slicer4.h"

#include <Eigen/Eigenvalues>
#include <Eigen/LU>
#include <algorithm>
#include <array>
#include <cassert>
#include <cmath>
#include <iterator>
#include <limits>
#include <map>
#include <memory>
#include <string>
#include <utility>
#include <vector>

#include "core/CurveDiscretizer.h"
#include "core/LinearExtrudeNode.h"
#include "core/ModuleInstantiation.h"
#include "core/enums.h"
#include "geometry/Geometry.h"
#include "geometry/PolySet.h"
#include "geometry/Polygon2d.h"
#include "geometry/four/PlaneCut4.h"
#include "geometry/linear_extrude.h"
#include "glview/RenderSettings.h"
#include "utils/degree_trig.h"
#ifdef ENABLE_MANIFOLD
#include "geometry/manifold/ManifoldGeometry.h"
#include "geometry/manifold/manifoldutils.h"
#endif
#ifdef ENABLE_CGAL
#include "geometry/cgal/cgalutils.h"
#endif

namespace four {

namespace {

// Builds a right-handed orthonormal basis (u, v, z_hat) as rows of R3 (det = +1).
Matrix3d makeBasisRows(const Vector3d& z_hat)
{
  const Vector3d ref = (std::abs(z_hat.x()) < 0.9) ? Vector3d::UnitX() : Vector3d::UnitY();
  const Vector3d u = (ref - z_hat.dot(ref) * z_hat).normalized();
  const Vector3d v = z_hat.cross(u);
  Matrix3d R;
  R.row(0) = u.transpose();
  R.row(1) = v.transpose();
  R.row(2) = z_hat.transpose();
  return R;
}

// Newell normal of a polygon given vertex positions.
Vector3d polygonNewellNormal(const std::vector<Vector3d>& verts, const std::vector<int>& indices)
{
  Vector3d n(0.0, 0.0, 0.0);
  const size_t count = indices.size();
  for (size_t i = 0; i < count; ++i) {
    const Vector3d& curr = verts[indices[i]];
    const Vector3d& next = verts[indices[(i + 1) % count]];
    n.x() += (curr.y() - next.y()) * (curr.z() + next.z());
    n.y() += (curr.z() - next.z()) * (curr.x() + next.x());
    n.z() += (curr.x() - next.x()) * (curr.y() + next.y());
  }
  return n;
}

std::unique_ptr<PolySet> makeOrientedSlabBox(const Matrix3d& R3, double u_min, double u_max,
                                             double v_min, double v_max, double l_lo, double l_hi)
{
  auto slab = std::make_unique<PolySet>(3, /*convex=*/true);
  slab->vertices.reserve(8);
  const Matrix3d RT = R3.transpose();
  for (int i = 0; i < 8; ++i) {
    const Vector3d local((i & 1) ? u_max : u_min, (i & 2) ? v_max : v_min, (i & 4) ? l_hi : l_lo);
    slab->vertices.push_back(RT * local);
  }
  slab->indices = {
    {4, 5, 7, 6},  // top (+l)
    {2, 3, 1, 0},  // bottom (-l)
    {0, 1, 5, 4},  // -v
    {1, 3, 7, 5},  // +u
    {3, 2, 6, 7},  // +v
    {2, 0, 4, 6},  // -u
  };
  return slab;
}

std::shared_ptr<Geometry> intersectGeometries3D(const std::shared_ptr<const Geometry>& A,
                                                const std::shared_ptr<const Geometry>& B)
{
  if (!A || A->isEmpty() || !B || B->isEmpty()) return nullptr;
#ifdef ENABLE_MANIFOLD
  if (RenderSettings::inst()->backend3D == RenderBackend3D::ManifoldBackend) {
    auto mA = ManifoldUtils::createManifoldFromGeometry(A);
    if (!mA || mA->isEmpty()) return nullptr;
    auto mB = ManifoldUtils::createManifoldFromGeometry(B);
    if (!mB || mB->isEmpty()) return nullptr;
    return std::make_shared<ManifoldGeometry>(*mA * *mB);
  }
#endif
#ifdef ENABLE_CGAL
  Geometry::Geometries items = {{nullptr, A}, {nullptr, B}};
  auto res = CGALUtils::applyOperator3D(items, OpenSCADOperator::INTERSECTION);
  return res ? res->copy() : nullptr;
#else
  return nullptr;
#endif
}

std::shared_ptr<Geometry> intersectWithSlab(const std::shared_ptr<const Geometry>& C3,
                                            std::unique_ptr<PolySet> slab_ps)
{
  return intersectGeometries3D(C3, std::shared_ptr<const PolySet>(std::move(slab_ps)));
}

std::unique_ptr<PolySet> makeSpherePolySet3DOcta(double r, int num_fragments)
{
  const int n = std::max(1, (num_fragments + 3) / 4);
  const int fragments = 4 * n;

  std::vector<double> cos_table(n + 1), sin_table(n + 1);
  for (int m = 0; m <= n; ++m) {
    const double phi = (360.0 * m) / fragments;
    cos_table[m] = cos_degrees(phi);
    sin_table[m] = sin_degrees(phi);
  }

  const auto arc_intersection = [](const Vector3d& a, const Vector3d& b, const Vector3d& c,
                                   const Vector3d& d) -> Vector3d {
    return a.cross(b).cross(c.cross(d)).normalized();
  };

  std::vector<std::vector<Vector3d>> octant(n);
  for (int t = 2; t < n; ++t) {
    octant[t].resize(t);
    const int k = n - t;
    for (int s = 1; s < t; ++s) {
      const int i = t - s;
      const int j = s;
      const Vector3d xz_k(cos_table[k], 0, sin_table[k]);
      const Vector3d yz_k(0, cos_table[k], sin_table[k]);
      const Vector3d xy_j(cos_table[j], sin_table[j], 0);
      const Vector3d yz_j(0, cos_table[n - j], sin_table[n - j]);
      const Vector3d xy_i(cos_table[n - i], sin_table[n - i], 0);
      const Vector3d xz_i(cos_table[n - i], 0, sin_table[n - i]);
      octant[t][s] =
        (arc_intersection(xz_k, yz_k, xy_j, yz_j) + arc_intersection(xz_k, yz_k, xy_i, xz_i) +
         arc_intersection(xy_j, yz_j, xy_i, xz_i))
          .normalized();
    }
  }

  auto polyset = std::make_unique<PolySet>(3, /*convex=*/true);
  polyset->setTriangular(true);
  polyset->vertices.reserve(4 * n * n + 2);
  polyset->indices.reserve(8 * n * n);

  std::vector<int> ring_start(2 * n + 1);
  for (int ring = 0; ring <= 2 * n; ++ring) {
    ring_start[ring] = static_cast<int>(polyset->vertices.size());
    const bool top = ring <= n;
    const int t = top ? ring : 2 * n - ring;
    const int k = n - t;
    if (t == 0) {
      polyset->vertices.emplace_back(0, 0, top ? r : -r);
      continue;
    }
    for (int q = 0; q < 4; ++q) {
      for (int s = 0; s < t; ++s) {
        if (t == n) {
          const double phi = (360.0 * (q * n + s)) / fragments;
          polyset->vertices.emplace_back(r * cos_degrees(phi), r * sin_degrees(phi), 0);
        } else if (s == 0) {
          const int idx = top ? (q < 2 ? k : 2 * n - k) : (q < 2 ? 4 * n - k : 2 * n + k);
          const double phi = (360.0 * idx) / fragments;
          const double c = r * cos_degrees(phi);
          const double z = r * sin_degrees(phi);
          if (q % 2 == 0) {
            polyset->vertices.emplace_back(c, 0, z);
          } else {
            polyset->vertices.emplace_back(0, c, z);
          }
        } else {
          const Vector3d& p = octant[t][s];
          const double z = top ? p.z() : -p.z();
          switch (q) {
          case 0:  polyset->vertices.emplace_back(r * p.x(), r * p.y(), r * z); break;
          case 1:  polyset->vertices.emplace_back(-r * p.y(), r * p.x(), r * z); break;
          case 2:  polyset->vertices.emplace_back(-r * p.x(), -r * p.y(), r * z); break;
          default: polyset->vertices.emplace_back(r * p.y(), -r * p.x(), r * z); break;
          }
        }
      }
    }
  }
  assert(polyset->vertices.size() == static_cast<size_t>(4 * n * n + 2));

  const auto stitch = [&](int inner, int outer, int t, bool mirrored) {
    const int inner_count = 4 * t;
    const int outer_count = 4 * (t + 1);
    const auto inner_index = [&](int i) {
      return t == 0 ? ring_start[inner] : ring_start[inner] + i % inner_count;
    };
    const auto outer_index = [&](int i) { return ring_start[outer] + i % outer_count; };
    const auto add = [&](int a, int b, int c) {
      if (mirrored) {
        polyset->indices.push_back({a, c, b});
      } else {
        polyset->indices.push_back({a, b, c});
      }
    };
    for (int q = 0; q < 4; ++q) {
      for (int s = 0; s <= t; ++s) {
        const int i = q * t + s;
        const int o = q * (t + 1) + s;
        add(inner_index(i), outer_index(o), outer_index(o + 1));
        if (s < t) {
          add(inner_index(i), outer_index(o + 1), inner_index(i + 1));
        }
      }
    }
  };
  for (int t = 0; t < n; ++t) {
    stitch(t, t + 1, t, false);
    stitch(2 * n - t, 2 * n - t - 1, t, true);
  }
  assert(polyset->indices.size() == static_cast<size_t>(8 * n * n));

  return polyset;
}

std::unique_ptr<PolySet> makeSpherePolySet3DOrig(double r, int num_fragments)
{
  const int num_rings = std::max(2, (num_fragments + 1) / 2);
  auto polyset = std::make_unique<PolySet>(3, /*convex=*/true);
  polyset->vertices.reserve(num_rings * num_fragments);

  for (int i = 0; i < num_rings; ++i) {
    const double phi = (180.0 * (i + 0.5)) / num_rings;
    const double radius = r * sin_degrees(phi);
    const double z = r * cos_degrees(phi);
    for (int j = 0; j < num_fragments; ++j) {
      const double theta = (360.0 * j) / num_fragments;
      polyset->vertices.emplace_back(radius * cos_degrees(theta), radius * sin_degrees(theta), z);
    }
  }

  polyset->indices.push_back({});
  for (int i = 0; i < num_fragments; ++i) {
    polyset->indices.back().push_back(i);
  }

  for (int i = 0; i < num_rings - 1; ++i) {
    for (int j = 0; j < num_fragments; ++j) {
      const int next = (j + 1) % num_fragments;
      polyset->indices.push_back({
        i * num_fragments + next,
        i * num_fragments + j,
        (i + 1) * num_fragments + j,
        (i + 1) * num_fragments + next,
      });
    }
  }

  polyset->indices.push_back({});
  for (int i = 0; i < num_fragments; ++i) {
    polyset->indices.back().push_back(num_rings * num_fragments - i - 1);
  }

  return polyset;
}

std::unique_ptr<PolySet> makeSpherePolySet3DWithFragments(double r, int num_fragments,
                                                          const std::string& style)
{
  if (r <= 0.0 || !std::isfinite(r)) return PolySet::createEmpty();
  const int frags = std::max(3, num_fragments);
  if (style == "orig") return makeSpherePolySet3DOrig(r, frags);
  return makeSpherePolySet3DOcta(r, frags);
}

std::unique_ptr<PolySet> makeEllipticCylinderZ(double cx, double rx, double ry, double z_lo,
                                               double z_hi, int segs)
{
  auto ps = std::make_unique<PolySet>(3, /*convex=*/true);
  ps->setTriangular(true);
  if (rx <= 0.0 || ry <= 0.0 || z_hi <= z_lo || segs < 3) return ps;

  ps->vertices.reserve(static_cast<size_t>(2 * segs));
  for (int i = 0; i < segs; ++i) {
    const double phi = (360.0 * i) / segs;
    const double x = cx + rx * cos_degrees(phi);
    const double y = ry * sin_degrees(phi);
    ps->vertices.emplace_back(x, y, z_lo);
  }
  for (int i = 0; i < segs; ++i) {
    const double phi = (360.0 * i) / segs;
    const double x = cx + rx * cos_degrees(phi);
    const double y = ry * sin_degrees(phi);
    ps->vertices.emplace_back(x, y, z_hi);
  }

  ps->indices.reserve(static_cast<size_t>(4 * segs - 4));
  for (int i = 0; i < segs; ++i) {
    const int j = (i + 1) % segs;
    ps->indices.push_back({i, j, segs + j});
    ps->indices.push_back({i, segs + j, segs + i});
  }
  for (int i = 1; i < segs - 1; ++i) {
    ps->indices.push_back({0, i + 1, i});
    ps->indices.push_back({segs, segs + i, segs + i + 1});
  }
  return ps;
}

}  // namespace

std::unique_ptr<PolySet> makeSpherePolySet3D(double r, const CurveDiscretizer& discretizer,
                                             const std::string& style)
{
  if (r <= 0.0 || !std::isfinite(r)) return PolySet::createEmpty();
  const int num_fragments = std::max(3, discretizer.getCircularSegmentCount(r).value_or(3));
  return makeSpherePolySet3DWithFragments(r, num_fragments, style);
}

std::unique_ptr<PolySet> slicePolySet4(const PolySet4& ps4, const Transform4d& M,
                                       const Hyperplane4& H, const HyperFrame& frame)
{
  auto ps = PolySet::createEmpty();
  ps->setTriangular(true);
  if (ps4.isEmpty() || four::containsNonFinite(M) || std::abs(M.linear().determinant()) <= 1e-15) {
    return ps;
  }

  const auto& L = M.linear();
  const auto& t = M.translation();
  const auto H_loc = Hyperplane4::make(L.transpose() * H.n, H.d - H.n.dot(t));
  if (!H_loc) return ps;

  const double scale = std::max(1.0, ps4.getBoundingBox4().diagonal().norm());
  const double eps = 1e-12 * scale;

  const size_t n_verts = ps4.vertices.size();
  std::vector<double> s(n_verts);
  double s_min = std::numeric_limits<double>::infinity();
  double s_max = -std::numeric_limits<double>::infinity();
  for (size_t i = 0; i < n_verts; ++i) {
    const double d = H_loc->signedDistance(ps4.vertices[i]);
    s[i] = d;
    if (d < s_min) s_min = d;
    if (d > s_max) s_max = d;
  }

  if (s_max < -eps || s_min > eps || (s_max - s_min) <= eps) {
    return ps;
  }

  // Closed-interval symbolic perturbation:
  // Tangent to the minimum-s boundary -> push boundary vertices to the negative side so
  // side cells facing the boundary emit the face. Otherwise (interior or max-s boundary)
  // push boundary vertices to the positive side.
  const bool tangent_min = (s_min >= -eps);
  std::vector<bool> pos(n_verts);
  std::vector<double> s_snap(n_verts);
  for (size_t i = 0; i < n_verts; ++i) {
    pos[i] = tangent_min ? (s[i] > eps) : (s[i] >= -eps);
    s_snap[i] = (std::abs(s[i]) <= eps) ? 0.0 : s[i];
  }

  // Welded crossing vertices keyed by (min(a,b), max(a,b)), or (v, v) when snapped to vertex v.
  std::map<std::pair<int, int>, int> edge_to_vid;
  auto getCrossing = [&](int a, int b) -> int {
    std::pair<int, int> key;
    Vector4d y;
    if (s_snap[a] == 0.0) {
      key = {a, a};
      y = ps4.vertices[a];
    } else if (s_snap[b] == 0.0) {
      key = {b, b};
      y = ps4.vertices[b];
    } else {
      key = (a < b) ? std::make_pair(a, b) : std::make_pair(b, a);
      const double alpha = s_snap[a] / (s_snap[a] - s_snap[b]);
      y = ps4.vertices[a] + alpha * (ps4.vertices[b] - ps4.vertices[a]);
    }
    auto it = edge_to_vid.find(key);
    if (it != edge_to_vid.end()) return it->second;
    const int vid = static_cast<int>(ps->vertices.size());
    ps->vertices.push_back(frame.toLocal(M * y));
    edge_to_vid.emplace(key, vid);
    return vid;
  };

  // Covariant normal transform for 4D outward normals: (L^-1)^T.
  const Eigen::Matrix4d normalMat = L.inverse().transpose();

  std::vector<int> P;
  std::vector<int> Q;
  std::vector<int> raw;
  std::vector<int> poly;
  P.reserve(4);
  Q.reserve(4);
  raw.reserve(4);
  poly.reserve(4);

  for (const auto& tet : ps4.tets) {
    P.clear();
    Q.clear();
    for (int vid : tet) {
      if (pos[vid]) P.push_back(vid);
      else Q.push_back(vid);
    }
    if (P.empty() || Q.empty()) continue;

    raw.clear();
    if (P.size() == 1) {
      raw.push_back(getCrossing(P[0], Q[0]));
      raw.push_back(getCrossing(P[0], Q[1]));
      raw.push_back(getCrossing(P[0], Q[2]));
    } else if (Q.size() == 1) {
      raw.push_back(getCrossing(Q[0], P[0]));
      raw.push_back(getCrossing(Q[0], P[1]));
      raw.push_back(getCrossing(Q[0], P[2]));
    } else {
      // P.size() == 2 && Q.size() == 2: convex quad perimeter cycle.
      raw.push_back(getCrossing(P[0], Q[0]));
      raw.push_back(getCrossing(P[0], Q[1]));
      raw.push_back(getCrossing(P[1], Q[1]));
      raw.push_back(getCrossing(P[1], Q[0]));
    }

    // Deduplicate collapsed boundary vertices.
    poly.clear();
    for (int id : raw) {
      if (std::find(poly.begin(), poly.end(), id) == poly.end()) {
        poly.push_back(id);
      }
    }
    if (poly.size() < 3) continue;

    const Vector4d& y0 = ps4.vertices[tet[0]];
    const Vector4d& y1 = ps4.vertices[tet[1]];
    const Vector4d& y2 = ps4.vertices[tet[2]];
    const Vector4d& y3 = ps4.vertices[tet[3]];
    const Vector4d n_tet = four::cross4(y1 - y0, y2 - y0, y3 - y0);
    const Vector3d nu = frame.E.transpose() * (normalMat * n_tet);

    const Vector3d poly_n = polygonNewellNormal(ps->vertices, poly);
    if (poly_n.squaredNorm() <= 1e-30 * scale * scale * scale * scale) continue;
    if (poly_n.dot(nu) < 0.0) {
      std::reverse(poly.begin(), poly.end());
    }

    if (poly.size() == 3) {
      ps->indices.push_back({poly[0], poly[1], poly[2]});
    } else {
      // Split quad along the shorter diagonal.
      const double d02 = (ps->vertices[poly[0]] - ps->vertices[poly[2]]).squaredNorm();
      const double d13 = (ps->vertices[poly[1]] - ps->vertices[poly[3]]).squaredNorm();
      if (d02 <= d13) {
        ps->indices.push_back({poly[0], poly[1], poly[2]});
        ps->indices.push_back({poly[0], poly[2], poly[3]});
      } else {
        ps->indices.push_back({poly[0], poly[1], poly[3]});
        ps->indices.push_back({poly[1], poly[2], poly[3]});
      }
    }
  }

  if (ps4.color && !ps->isEmpty()) {
    ps->setColor(*ps4.color);
  }
  return ps;
}

std::shared_ptr<const Geometry> slicePrism(const std::shared_ptr<const Geometry>& C3, double w0,
                                           double w1, const Transform4d& M, const Hyperplane4& H,
                                           const HyperFrame& frame)
{
  if (!C3 || C3->isEmpty() || w1 <= w0 || four::containsNonFinite(M) ||
      std::abs(M.linear().determinant()) <= 1e-15) {
    return PolySet::createEmpty();
  }

  const auto& L = M.linear();
  const auto& t = M.translation();
  const auto H_loc = Hyperplane4::make(L.transpose() * H.n, H.d - H.n.dot(t));
  if (!H_loc) return PolySet::createEmpty();

  const Vector3d a = H_loc->n.head<3>();
  const double nw = H_loc->n[3];
  const double d_prime = H_loc->d;
  const double a_len = a.norm();

  const BoundingBox bbC = C3->getBoundingBox();
  if (bbC.isEmpty()) return PolySet::createEmpty();
  const double scale = std::max({1.0, bbC.diagonal().norm(), std::abs(w0), std::abs(w1)});

  // Branch 1a: slice parallel to w = const (a == 0).
  if (a_len <= 1e-12) {
    double w_star = d_prime / nw;
    const double eps_w = 1e-12 * scale;
    if (w_star < w0 - eps_w || w_star > w1 + eps_w) {
      return PolySet::createEmpty();
    }
    w_star = std::clamp(w_star, w0, w1);

    auto out = C3->copy();
    Transform3d T_view = Transform3d::Identity();
    T_view.linear() = frame.E.transpose() * L.leftCols<3>();
    T_view.translation() = frame.E.transpose() * (L.col(3) * w_star + t - frame.o);
    out->transform(T_view);
    return out;
  }

  const Vector3d a_hat = a / a_len;
  const Matrix3d R3 = makeBasisRows(a_hat);
  const Vector3d u = R3.row(0).transpose();
  const Vector3d v = R3.row(1).transpose();

  // Branch 1b: oblique slab intersection (|n_w| > 1e-9).
  if (std::abs(nw) > 1e-9) {
    const double s_lo = std::min(d_prime - nw * w0, d_prime - nw * w1);
    const double s_hi = std::max(d_prime - nw * w0, d_prime - nw * w1);
    const double l_lo = s_lo / a_len;
    const double l_hi = s_hi / a_len;

    double u_min = std::numeric_limits<double>::infinity();
    double u_max = -std::numeric_limits<double>::infinity();
    double v_min = std::numeric_limits<double>::infinity();
    double v_max = -std::numeric_limits<double>::infinity();
    double c_min = std::numeric_limits<double>::infinity();
    double c_max = -std::numeric_limits<double>::infinity();
    for (int i = 0; i < 8; ++i) {
      const Vector3d corner = bbC.corner(static_cast<BoundingBox::CornerType>(i));
      const double pu = u.dot(corner);
      const double pv = v.dot(corner);
      const double pc = a_hat.dot(corner);
      u_min = std::min(u_min, pu);
      u_max = std::max(u_max, pu);
      v_min = std::min(v_min, pv);
      v_max = std::max(v_max, pv);
      c_min = std::min(c_min, pc);
      c_max = std::max(c_max, pc);
    }

    const double eps_l = 1e-12 * scale;
    if (c_max < l_lo - eps_l || c_min > l_hi + eps_l) {
      return PolySet::createEmpty();
    }

    std::shared_ptr<Geometry> section;
    if (c_min >= l_lo - eps_l && c_max <= l_hi + eps_l) {
      section = C3->copy();
    } else {
      auto slab_ps = makeOrientedSlabBox(R3, u_min - scale, u_max + scale, v_min - scale, v_max + scale,
                                         l_lo, l_hi);
      section = intersectWithSlab(C3, std::move(slab_ps));
      if (!section || section->isEmpty()) return PolySet::createEmpty();
    }

    Matrix43d B43;
    B43.topRows<3>() = Matrix3d::Identity();
    B43.row(3) = -(a.transpose() / nw);
    const Vector4d y0(0.0, 0.0, 0.0, d_prime / nw);

    Transform3d T_view = Transform3d::Identity();
    T_view.linear() = frame.E.transpose() * L * B43;
    T_view.translation() = frame.E.transpose() * (L * y0 + t - frame.o);
    section->transform(T_view);
    return section;
  }

  // Branch 2: H' contains the w-direction (|n_w| <= 1e-9).
  const double d_a = d_prime / a_len;
  Transform3d T_C = Transform3d::Identity();
  T_C.linear() = R3;
  T_C.translation() = Vector3d(0.0, 0.0, -d_a);

  const auto poly2d = slice3DAtZ0(C3, T_C);
  if (!poly2d || poly2d->isEmpty()) return PolySet::createEmpty();

  ModuleInstantiation dummy_mi("linear_extrude");
  LinearExtrudeNode extrude_node(&dummy_mi, CurveDiscretizer(12));
  extrude_node.height = Vector3d(0.0, 0.0, w1 - w0);
  extrude_node.center = false;
  extrude_node.has_slices = true;
  extrude_node.slices = 1u;
  extrude_node.has_segments = true;
  extrude_node.segments = 0u;

  std::shared_ptr<Geometry> extruded = extrudePolygon(extrude_node, *poly2d);
  if (!extruded || extruded->isEmpty()) return PolySet::createEmpty();

  Matrix43d B43;
  B43.col(0) << u, 0.0;
  B43.col(1) << v, 0.0;
  B43.col(2) << 0.0, 0.0, 0.0, 1.0;
  Vector4d y0;
  y0 << d_a * a_hat, w0;

  Transform3d T_view = Transform3d::Identity();
  T_view.linear() = frame.E.transpose() * L * B43;
  T_view.translation() = frame.E.transpose() * (L * y0 + t - frame.o);
  extruded->transform(T_view);
  return extruded;
}

std::shared_ptr<const Geometry> sliceHypersphere(double r, const CurveDiscretizer& discretizer,
                                                 const Transform4d& M, const Hyperplane4& H,
                                                 const HyperFrame& frame, const std::string& style)
{
  if (r <= 0.0 || !std::isfinite(r) || four::containsNonFinite(M) ||
      std::abs(M.linear().determinant()) <= 1e-15) {
    return PolySet::createEmpty();
  }

  const auto& L = M.linear();
  const auto& t = M.translation();
  const auto H_loc = Hyperplane4::make(L.transpose() * H.n, H.d - H.n.dot(t));
  if (!H_loc) return PolySet::createEmpty();

  const double d_loc = H_loc->d;
  const double r2_rem = r * r - d_loc * d_loc;
  const double eps_r = 1e-12 * r;
  if (r2_rem <= eps_r * eps_r) return PolySet::createEmpty();
  const double r_loc = std::sqrt(r2_rem);

  const HyperFrame f_loc = four::frame(*H_loc);
  const Matrix3d A = frame.E.transpose() * L * f_loc.E;
  const Vector3d b = frame.E.transpose() * (L * f_loc.o + t - frame.o);
  const Matrix3d AAT = A * A.transpose();
  const double sigma2 = AAT.trace() / 3.0;
  if (sigma2 <= 1e-30 || !std::isfinite(sigma2)) return PolySet::createEmpty();
  const double sigma = std::sqrt(sigma2);

  // Conformal fast path: rotations, translations, 4D mirrors, and uniform scales.
  if ((AAT - sigma2 * Matrix3d::Identity()).cwiseAbs().maxCoeff() <= 1e-11 * sigma2) {
    const double R = sigma * r_loc;
    auto ps = makeSpherePolySet3D(R, discretizer, style);
    for (auto& v : ps->vertices) {
      v += b;
    }
    return ps;
  }

  // General anisotropic 4D scale / shear -> exact 3D ellipsoid slice.
  Eigen::SelfAdjointEigenSolver<Matrix3d> eig(AAT);
  const double sigma_max =
    std::sqrt(std::max(sigma2, eig.eigenvalues().maxCoeff()));
  const int frags = std::max(3, discretizer.getCircularSegmentCount(r_loc * sigma_max).value_or(3));
  auto ps = makeSpherePolySet3DWithFragments(r_loc, frags, style);
  Transform3d T_view = Transform3d::Identity();
  T_view.linear() = A;
  T_view.translation() = b;
  ps->transform(T_view);
  return ps;
}

std::shared_ptr<const Geometry> sliceDuocylinder(double r1, double r2,
                                                 const CurveDiscretizer& discretizer,
                                                 const Transform4d& M, const Hyperplane4& H,
                                                 const HyperFrame& frame)
{
  if (r1 <= 0.0 || r2 <= 0.0 || !std::isfinite(r1) || !std::isfinite(r2) ||
      four::containsNonFinite(M) || std::abs(M.linear().determinant()) <= 1e-15) {
    return PolySet::createEmpty();
  }

  const auto& L = M.linear();
  const auto& t = M.translation();
  const auto H_loc = Hyperplane4::make(L.transpose() * H.n, H.d - H.n.dot(t));
  if (!H_loc) return PolySet::createEmpty();

  const Vector2d n_xy = H_loc->n.head<2>();
  const Vector2d n_zw = H_loc->n.tail<2>();
  const double a1 = n_xy.norm();
  const double a2 = n_zw.norm();
  const double d_prime = H_loc->d;

  const double d_max = r1 * a1 + r2 * a2;
  const double eps = 1e-12 * std::max(r1, r2);
  if (std::abs(d_prime) >= d_max - eps) return PolySet::createEmpty();

  const double s_xy = std::max(L.col(0).norm(), L.col(1).norm());
  const double s_zw = std::max(L.col(2).norm(), L.col(3).norm());
  const int seg1 = std::max(3, discretizer.getCircularSegmentCount(r1 * s_xy).value_or(3));
  const int seg2 = std::max(3, discretizer.getCircularSegmentCount(r2 * s_zw).value_or(3));

  auto applyViewTransform = [&](const std::shared_ptr<Geometry>& geom, const Matrix43d& W3,
                                const Vector4d& y0) -> std::shared_ptr<const Geometry> {
    if (!geom || geom->isEmpty()) return PolySet::createEmpty();
    Transform3d T_view = Transform3d::Identity();
    T_view.linear() = frame.E.transpose() * L * W3;
    T_view.translation() = frame.E.transpose() * (L * y0 + t - frame.o);
    geom->transform(T_view);
    return geom;
  };

  // Branch A: normal lies in the zw-plane -> exact circular cylinder of radius r1.
  if (a1 <= 1e-9) {
    const double rem2 = r2 * r2 - d_prime * d_prime;
    if (rem2 <= eps * eps) return PolySet::createEmpty();
    const double h_half = std::sqrt(rem2);
    const Vector2d f1 = n_zw / a2;
    const Vector2d f2(-f1.y(), f1.x());
    const Vector4d y0(0.0, 0.0, d_prime * f1.x(), d_prime * f1.y());
    Matrix43d W3 = Matrix43d::Zero();
    W3.col(0) = Vector4d::UnitX();
    W3.col(1) = Vector4d::UnitY();
    W3.col(2) = Vector4d(0.0, 0.0, f2.x(), f2.y());
    std::shared_ptr<Geometry> cyl = makeEllipticCylinderZ(0.0, r1, r1, -h_half, +h_half, seg1);
    return applyViewTransform(cyl, W3, y0);
  }

  // Branch B: normal lies in the xy-plane -> exact circular cylinder of radius r2.
  if (a2 <= 1e-9) {
    const double rem1 = r1 * r1 - d_prime * d_prime;
    if (rem1 <= eps * eps) return PolySet::createEmpty();
    const double h_half = std::sqrt(rem1);
    const Vector2d e1 = n_xy / a1;
    const Vector2d e2(-e1.y(), e1.x());
    const Vector4d y0(d_prime * e1.x(), d_prime * e1.y(), 0.0, 0.0);
    Matrix43d W3 = Matrix43d::Zero();
    W3.col(0) = Vector4d::UnitZ();
    W3.col(1) = Vector4d::UnitW();
    W3.col(2) = Vector4d(e2.x(), e2.y(), 0.0, 0.0);
    std::shared_ptr<Geometry> cyl = makeEllipticCylinderZ(0.0, r2, r2, -h_half, +h_half, seg2);
    return applyViewTransform(cyl, W3, y0);
  }

  // Branch C: general oblique hyperplane -> intersection of two orthogonal elliptic cylinders.
  const Vector2d e1 = n_xy / a1;
  const Vector2d e2(-e1.y(), e1.x());
  const Vector2d f1 = n_zw / a2;
  const Vector2d f2(-f1.y(), f1.x());

  const Vector4d y0 = d_prime * H_loc->n;
  Matrix43d W3;
  W3.col(0) = Vector4d(a2 * e1.x(), a2 * e1.y(), -a1 * f1.x(), -a1 * f1.y());
  W3.col(1) = Vector4d(e2.x(), e2.y(), 0.0, 0.0);
  W3.col(2) = Vector4d(0.0, 0.0, f2.x(), f2.y());

  auto cyl1 =
    makeEllipticCylinderZ(-d_prime * a1 / a2, r1 / a2, r1, -2.0 * r2, +2.0 * r2, seg1);
  auto cyl2 =
    makeEllipticCylinderZ(+d_prime * a2 / a1, r2 / a1, r2, -2.0 * r1, +2.0 * r1, seg2);
  // Proper rotation (det = +1): (u, v, z) -> (u, -z, v).
  for (auto& v : cyl2->vertices) {
    v = Vector3d(v.x(), -v.z(), v.y());
  }

  auto section = intersectGeometries3D(std::shared_ptr<const PolySet>(std::move(cyl1)),
                                       std::shared_ptr<const PolySet>(std::move(cyl2)));
  return applyViewTransform(section, W3, y0);
}

}  // namespace four
