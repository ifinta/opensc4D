/*
 *  opensc4D - 4D extension of OpenSCAD
 *
 *  This program is free software; you can redistribute it and/or modify
 *  it under the terms of the GNU General Public License as published by
 *  the Free Software Foundation; either version 2 of the License, or
 *  (at your option) any later version.
 */

#include "geometry/four/PlaneCut4.h"

#include <algorithm>
#include <cmath>
#include <memory>

#include "geometry/ClipperUtils.h"
#include "geometry/Polygon2d.h"
#include "glview/RenderSettings.h"
#ifdef ENABLE_MANIFOLD
#include <manifold/cross_section.h>

#include "geometry/manifold/ManifoldGeometry.h"
#include "geometry/manifold/manifoldutils.h"
#endif
#ifdef ENABLE_CGAL
#include "geometry/cgal/CGALNefGeometry.h"
#include "geometry/cgal/cgalutils.h"
#endif

namespace four {

std::shared_ptr<const Polygon2d> slice3DAtZ0(const std::shared_ptr<const Geometry>& geom3,
                                             const Transform3d& T)
{
  if (!geom3 || geom3->isEmpty()) return std::make_shared<Polygon2d>();

#ifdef ENABLE_MANIFOLD
  if (RenderSettings::inst()->backend3D == RenderBackend3D::ManifoldBackend) {
    auto mani_geom = ManifoldUtils::createManifoldFromGeometry(geom3);
    if (!mani_geom || mani_geom->isEmpty()) return std::make_shared<Polygon2d>();

    ManifoldGeometry transformed(*mani_geom);
    transformed.transform(T);
    const BoundingBox bb = transformed.getBoundingBox();
    if (bb.isEmpty()) return std::make_shared<Polygon2d>();

    const double scale = std::max(1.0, bb.diagonal().norm());
    const double eps = 1e-12 * scale;
    if (bb.max().z() < -eps || bb.min().z() > eps) {
      return std::make_shared<Polygon2d>();
    }

    double h = 0.0;
    if (std::abs(bb.min().z()) <= eps && bb.max().z() > 10.0 * eps) {
      h = 10.0 * eps;
    } else if (std::abs(bb.max().z()) <= eps && bb.min().z() < -10.0 * eps) {
      h = -10.0 * eps;
    }

    auto cs = manifold::CrossSection(transformed.getManifold().Slice(h));
    auto poly2d = ManifoldUtils::polygonsToPolygon2d(cs.ToPolygons());
    return std::shared_ptr<const Polygon2d>(ClipperUtils::sanitize(poly2d));
  }
#endif

#ifdef ENABLE_CGAL
  auto nef = CGALUtils::getNefPolyhedronFromGeometry(geom3);
  if (!nef || nef->isEmpty()) return std::make_shared<Polygon2d>();

  CGALNefGeometry copy_nef(*nef);
  copy_nef.transform(T);
  const BoundingBox bb = copy_nef.getBoundingBox();
  if (bb.isEmpty()) return std::make_shared<Polygon2d>();

  const double scale = std::max(1.0, bb.diagonal().norm());
  const double eps = 1e-12 * scale;
  if (bb.max().z() < -eps || bb.min().z() > eps) {
    return std::make_shared<Polygon2d>();
  }

  double h = 0.0;
  if (std::abs(bb.min().z()) <= eps && bb.max().z() > 10.0 * eps) {
    h = 10.0 * eps;
  } else if (std::abs(bb.max().z()) <= eps && bb.min().z() < -10.0 * eps) {
    h = -10.0 * eps;
  }
  if (h != 0.0) {
    Transform3d nudge = Transform3d::Identity();
    nudge.translation().z() = -h;
    copy_nef.transform(nudge);
  }

  auto poly = CGALUtils::project(copy_nef, /*cut=*/true);
  if (!poly) return std::make_shared<Polygon2d>();
  return std::shared_ptr<const Polygon2d>(ClipperUtils::sanitize(*poly));
#else
  return std::make_shared<Polygon2d>();
#endif
}

std::shared_ptr<const Polygon2d> cutSlice(const std::shared_ptr<const Geometry>& geom3,
                                          const Hyperplane4& h1, const Hyperplane4& h2)
{
  const auto cut = four::cutFrame(h1, h2);
  if (!cut) return nullptr;  // H1 || H2
  return cutSlice(geom3, four::frame(h1), *cut);
}

std::shared_ptr<const Polygon2d> cutSlice(const std::shared_ptr<const Geometry>& geom3,
                                          const HyperFrame& frame1, const CutFrame& cut)
{
  const Transform3d T1 = four::sliceToCutTransform(frame1, cut);
  return slice3DAtZ0(geom3, T1);
}

}  // namespace four
