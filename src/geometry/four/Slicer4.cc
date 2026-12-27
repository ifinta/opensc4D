/*
 *  opensc4D - 4D extension of OpenSCAD
 *
 *  This program is free software; you can redistribute it and/or modify
 *  it under the terms of the GNU General Public License as published by
 *  the Free Software Foundation; either version 2 of the License, or
 *  (at your option) any later version.
 */

#include "geometry/four/Slicer4.h"

#include <Eigen/LU>
#include <algorithm>
#include <array>
#include <cmath>
#include <map>
#include <memory>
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

std::shared_ptr<Geometry> intersectWithSlab(const std::shared_ptr<const Geometry>& C3,
                                            std::unique_ptr<PolySet> slab_ps)
{
#ifdef ENABLE_MANIFOLD
  if (RenderSettings::inst()->backend3D == RenderBackend3D::ManifoldBackend) {
    auto mC = ManifoldUtils::createManifoldFromGeometry(C3);
    if (!mC || mC->isEmpty()) return nullptr;
    auto mS = ManifoldUtils::createManifoldFromPolySet(*slab_ps);
    if (!mS || mS->isEmpty()) return nullptr;
    return std::make_shared<ManifoldGeometry>(*mC * *mS);
  }
#endif
#ifdef ENABLE_CGAL
  Geometry::Geometries items = {{nullptr, C3}, {nullptr, std::move(slab_ps)}};
  auto res = CGALUtils::applyOperator3D(items, OpenSCADOperator::INTERSECTION);
  return res ? res->copy() : nullptr;
#else
  return nullptr;
#endif
}

}  // namespace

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

}  // namespace four
