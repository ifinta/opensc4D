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
#include "geometry/Polygon2d.h"
#include "geometry/four/linalg4.h"
#include "geometry/linalg.h"

namespace four {

// Shared helper: transforms a 3D geometry by T and slices it at z = 0, returning a sanitized Polygon2d.
// Boundary faces at z = 0 are handled via a small interior nudge (closed-interval rule).
std::shared_ptr<const Polygon2d> slice3DAtZ0(const std::shared_ptr<const Geometry>& geom3,
                                             const Transform3d& T);

// Cuts a 3D slice (in frame1 coordinates) with the trace of H2 inside H1, returning a sanitized
// Polygon2d in the canonical 2D frame F of P = H1 ∩ H2.
// Returns nullptr if and only if H1 and H2 are parallel (H1 ∥ H2).
std::shared_ptr<const Polygon2d> cutSlice(const std::shared_ptr<const Geometry>& geom3,
                                          const Hyperplane4& h1, const Hyperplane4& h2);

// Overload accepting precomputed frames. Always returns a non-null Polygon2d (empty if geom3 misses P).
std::shared_ptr<const Polygon2d> cutSlice(const std::shared_ptr<const Geometry>& geom3,
                                          const HyperFrame& frame1, const CutFrame& cut);

}  // namespace four
