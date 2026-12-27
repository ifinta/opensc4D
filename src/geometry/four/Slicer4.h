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

#include "geometry/Geometry.h"
#include "geometry/PolySet.h"
#include "geometry/four/PolySet4.h"
#include "geometry/four/linalg4.h"

namespace four {

// Slices a 4D tetrahedral boundary mesh `ps4` (placed by affine transform M) against
// hyperplane H and returns the resulting triangulated 3D PolySet in `frame` coordinates.
std::unique_ptr<PolySet> slicePolySet4(const PolySet4& ps4, const Transform4d& M,
                                       const Hyperplane4& H, const HyperFrame& frame);

// Slices a 4D prism C3 × [w0, w1] (placed by affine transform M) against hyperplane H
// and returns the resulting 3D Geometry in `frame` coordinates.
std::shared_ptr<const Geometry> slicePrism(const std::shared_ptr<const Geometry>& C3, double w0,
                                           double w1, const Transform4d& M, const Hyperplane4& H,
                                           const HyperFrame& frame);

}  // namespace four
