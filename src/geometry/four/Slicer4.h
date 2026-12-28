/*
 *  opensc4D - 4D extension of OpenSCAD
 *
 *  This program is free software; you can redistribute it and/or modify
 *  it under the terms of the GNU General Public License as published by
 *  the Free Software Foundation; either version 2 of the License, or
 *  (at your option) any later version.
 */

#pragma once

#include <memory>
#include <string>

#include "core/CurveDiscretizer.h"
#include "geometry/Geometry.h"
#include "geometry/PolySet.h"
#include "geometry/four/PolySet4.h"
#include "geometry/four/linalg4.h"

namespace four {

// Builds a closed outward-oriented 3D sphere PolySet of radius r centered at the origin.
// style == "octa" (default): subdivided octahedron with exact vertices on all 6 axis poles
// and triangular faces (safe under arbitrary 3D affine shear/scale).
// style == "orig": OpenSCAD latitude-ring tessellation.
std::unique_ptr<PolySet> makeSpherePolySet3D(double r, const CurveDiscretizer& discretizer,
                                             const std::string& style = "octa");

// Slices a 4D tetrahedral boundary mesh `ps4` (placed by affine transform M) against
// hyperplane H and returns the resulting triangulated 3D PolySet in `frame` coordinates.
std::unique_ptr<PolySet> slicePolySet4(const PolySet4& ps4, const Transform4d& M,
                                       const Hyperplane4& H, const HyperFrame& frame);

// Slices a 4D prism C3 × [w0, w1] (placed by affine transform M) against hyperplane H
// and returns the resulting 3D Geometry in `frame` coordinates.
std::shared_ptr<const Geometry> slicePrism(const std::shared_ptr<const Geometry>& C3, double w0,
                                           double w1, const Transform4d& M, const Hyperplane4& H,
                                           const HyperFrame& frame);

// Exact analytic hyperplane slice of a 4D hypersphere (4-ball B^4 of radius r centered at 0),
// placed by 4D affine transform M, sliced by hyperplane H into `frame` 3D coordinates.
// For rigid/conformal M = (sigma*Q, c), yields an exact 3D sphere of radius sqrt((sigma*r)^2 - delta^2)
// where delta = |n.c - d| < sigma*r; for general invertible M, yields the exact 3D ellipsoid slice.
std::shared_ptr<const Geometry> sliceHypersphere(double r, const CurveDiscretizer& discretizer,
                                                 const Transform4d& M, const Hyperplane4& H,
                                                 const HyperFrame& frame,
                                                 const std::string& style = "octa");

// Exact hyperplane slice of a 4D duocylinder B^2(r1) x B^2(r2) = {(x,y,z,w) : x^2+y^2 <= r1^2, z^2+w^2 <= r2^2},
// placed by 4D affine transform M, sliced by hyperplane H into `frame` 3D coordinates.
std::shared_ptr<const Geometry> sliceDuocylinder(double r1, double r2,
                                                 const CurveDiscretizer& discretizer,
                                                 const Transform4d& M, const Hyperplane4& H,
                                                 const HyperFrame& frame);

}  // namespace four
