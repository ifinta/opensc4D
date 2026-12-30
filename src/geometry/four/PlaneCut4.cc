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
#include <cctype>
#include <cmath>
#include <memory>
#include <string>

#include "core/ScopeContext.h"
#include "core/Value.h"
#include "geometry/ClipperUtils.h"
#include "geometry/Polygon2d.h"
#include "glview/RenderSettings.h"
#include "utils/printutils.h"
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

int V3CutParams::exitBranch(const Hyperplane4& h1, const Hyperplane4& h2) const
{
  const int s1 = normalizedEntryBranch();
  const auto cut = four::cutFrame(h1, h2);
  if (!cut) return -s1;
  const HyperFrame f1 = four::frame(h1);
  const HyperFrame f2 = four::frame(h2);
  const Vector3d m1 = (f1.E.transpose() * cut->F.col(0)).cross(f1.E.transpose() * cut->F.col(1));
  const Vector3d m2 = (f2.E.transpose() * cut->F.col(0)).cross(f2.E.transpose() * cut->F.col(1));
  const Vector4d em1 = f1.E * m1;
  const Vector4d em2 = f2.E * m2;
  const double prod = h2.n.dot(em1) * h1.n.dot(em2);
  if (!std::isfinite(prod) || std::abs(prod) <= 1e-12) return -s1;
  return (prod > 0.0) ? -s1 : s1;
}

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
                                          const Hyperplane4& h1, const Hyperplane4& h2,
                                          CutSource source, double offset, bool flipView)
{
  const auto cut = four::cutFrame(h1, h2);
  if (!cut) return nullptr;  // H1 || H2
  const Hyperplane4& hp = (source == CutSource::H1) ? h1 : h2;
  return cutSlice(geom3, four::frame(hp), *cut, offset, flipView);
}

std::shared_ptr<const Polygon2d> cutSlice(const std::shared_ptr<const Geometry>& g1,
                                          const std::shared_ptr<const Geometry>& g2,
                                          const Hyperplane4& h1, const Hyperplane4& h2,
                                          CutSource source, double offset, bool flipView)
{
  const auto cut = four::cutFrame(h1, h2);
  if (!cut) return nullptr;  // H1 || H2
  const auto& g = (source == CutSource::H1) ? g1 : g2;
  const Hyperplane4& hp = (source == CutSource::H1) ? h1 : h2;
  return cutSlice(g, four::frame(hp), *cut, offset, flipView);
}

std::shared_ptr<const Polygon2d> cutSlice(const std::shared_ptr<const Geometry>& geom3,
                                          const HyperFrame& sourceFrame, const CutFrame& cut,
                                          double offset, bool flipView)
{
  Transform3d T = four::sliceToCutTransform(sourceFrame, cut);
  // In sliceToCutTransform coordinates [q1; q2; z], z = m . (p - p0). Shifting the cutting
  // plane by +offset along m inside sourceFrame slices at z' = z - offset = 0.
  T.translation().z() -= offset;
  if (flipView) {
    // 180-deg rotation around the f2 (Y) axis on the shifted cutting plane z' = 0:
    // (q1, q2, z') -> (-q1, q2, -z'). Keeps det(T) == +1 (proper rigid 3D rotation for both
    // Manifold and CGAL Nef_polyhedron_3), slices the exact same plane z' = 0, and mirrors f1.
    T.matrix().row(0) = -T.matrix().row(0);
    T.matrix().row(2) = -T.matrix().row(2);
  }
  return slice3DAtZ0(geom3, T);
}

std::shared_ptr<const Polygon2d> cutSlice(const std::shared_ptr<const Geometry>& g1,
                                          const std::shared_ptr<const Geometry>& g2,
                                          const Hyperplane4& h1, const Hyperplane4& h2,
                                          const V3CutParams& params)
{
  return cutSlice(g1, g2, h1, h2, params.effectiveSource(), params.effectiveOffset(h1, h2),
                  params.effectiveFlipView(h1, h2));
}

std::shared_ptr<const Polygon2d> cutSlice(const std::shared_ptr<const Geometry>& geom3,
                                          const HyperFrame& sourceFrame, const CutFrame& cut,
                                          const V3CutParams& params)
{
  return cutSlice(geom3, sourceFrame, cut, params.effectiveOffset(), params.effectiveFlipView());
}

void updateFromFileContext(const std::shared_ptr<const FileContext>& context, Script4State& state)
{
  if (!context) return;

  auto toLower = [](std::string s) {
    std::transform(s.begin(), s.end(), s.begin(),
                   [](unsigned char c) { return static_cast<char>(std::tolower(c)); });
    return s;
  };

  auto applyNormal = [&](const char *name, Hyperplane4& hp, bool& modified) {
    const auto v = context->lookup_local_variable(name);
    if (!v || v->type() == Value::Type::UNDEFINED) return;
    double nx = 0.0, ny = 0.0, nz = 0.0, nw = 0.0;
    if (!v->getVec4(nx, ny, nz, nw)) {
      LOG(message_group::Warning, "Unable to convert %1$s=%2$s to a vec4 of numbers", name,
          v->toEchoString());
      return;
    }
    const auto parsed = Hyperplane4::make(Vector4d(nx, ny, nz, nw), 0.0);
    if (!parsed) {
      LOG(message_group::Warning, "Invalid %1$s=%2$s: expected finite non-zero vec4 normal", name,
          v->toEchoString());
      return;
    }
    hp.n = parsed->n;
    modified = true;
  };

  auto applyNumber = [&](const char *name, double& out, bool& modified) {
    const auto v = context->lookup_local_variable(name);
    if (!v || v->type() == Value::Type::UNDEFINED) return;
    if (v->type() != Value::Type::NUMBER || !std::isfinite(v->toDouble())) {
      LOG(message_group::Warning, "Unable to convert %1$s=%2$s to a finite number", name,
          v->toEchoString());
      return;
    }
    out = v->toDouble();
    modified = true;
  };

  auto applyBool = [&](const char *name, bool& out, bool& modified) {
    const auto v = context->lookup_local_variable(name);
    if (!v || v->type() == Value::Type::UNDEFINED) return;
    if (v->type() != Value::Type::BOOL) {
      LOG(message_group::Warning, "Unable to convert %1$s=%2$s to a boolean", name,
          v->toEchoString());
      return;
    }
    out = v->toBool();
    modified = true;
  };

  applyNormal("$h1_n", state.h1, state.h1Modified);
  applyNumber("$h1_d", state.h1.d, state.h1Modified);
  applyNormal("$h2_n", state.h2, state.h2Modified);
  applyNumber("$h2_d", state.h2.d, state.h2Modified);

  applyNumber("$v3_offset", state.v3.offset, state.v3Modified);
  applyBool("$v3_crossover", state.v3.crossOver, state.v3Modified);
  applyBool("$v3_flip", state.v3.flipView, state.v3Modified);

  if (const auto v = context->lookup_local_variable("$v3_entry_branch");
      v && v->type() != Value::Type::UNDEFINED) {
    if (v->type() == Value::Type::NUMBER && std::isfinite(v->toDouble())) {
      const double d = v->toDouble();
      if (d == 1.0) {
        state.v3.entryBranch = 1;
        state.v3Modified = true;
      } else if (d == -1.0) {
        state.v3.entryBranch = -1;
        state.v3Modified = true;
      } else {
        LOG(message_group::Warning,
            "Invalid $v3_entry_branch=%1$s: expected +1, -1, \"+m\", or \"-m\"",
            v->toEchoString());
      }
    } else if (v->type() == Value::Type::STRING) {
      const std::string s = toLower(v->toString());
      if (s == "+m" || s == "+m1" || s == "m" || s == "+1" || s == "1") {
        state.v3.entryBranch = 1;
        state.v3Modified = true;
      } else if (s == "-m" || s == "-m1" || s == "-1") {
        state.v3.entryBranch = -1;
        state.v3Modified = true;
      } else {
        LOG(message_group::Warning,
            "Invalid $v3_entry_branch=%1$s: expected +1, -1, \"+m\", or \"-m\"",
            v->toEchoString());
      }
    } else {
      LOG(message_group::Warning,
          "Unable to convert $v3_entry_branch=%1$s to +1, -1, \"+m\", or \"-m\"",
          v->toEchoString());
    }
  }

  if (const auto v = context->lookup_local_variable("$v3_source");
      v && v->type() != Value::Type::UNDEFINED) {
    if (v->type() != Value::Type::STRING) {
      LOG(message_group::Warning, "Unable to convert $v3_source=%1$s to \"h1\" or \"h2\"",
          v->toEchoString());
    } else {
      const std::string s = toLower(v->toString());
      if (s == "h1") {
        state.v3.source = CutSource::H1;
        state.v3Modified = true;
      } else if (s == "h2") {
        state.v3.source = CutSource::H2;
        state.v3Modified = true;
      } else {
        LOG(message_group::Warning, "Invalid $v3_source=%1$s: expected \"h1\" or \"h2\"",
            v->toEchoString());
      }
    }
  }

  if (const auto v = context->lookup_local_variable("$movie_view");
      v && v->type() != Value::Type::UNDEFINED) {
    if (v->type() != Value::Type::STRING) {
      LOG(message_group::Warning,
          "Unable to convert $movie_view=%1$s to \"all\", \"v1\", \"v2\", or \"v3\"",
          v->toEchoString());
    } else {
      const std::string s = toLower(v->toString());
      if (s == "all") {
        state.movieView = MovieView::All;
        state.movieViewModified = true;
      } else if (s == "v1") {
        state.movieView = MovieView::V1;
        state.movieViewModified = true;
      } else if (s == "v2") {
        state.movieView = MovieView::V2;
        state.movieViewModified = true;
      } else if (s == "v3") {
        state.movieView = MovieView::V3;
        state.movieViewModified = true;
      } else {
        LOG(message_group::Warning,
            "Invalid $movie_view=%1$s: expected \"all\", \"v1\", \"v2\", or \"v3\"",
            v->toEchoString());
      }
    }
  }
}

}  // namespace four
