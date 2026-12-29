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

enum class CutSource { H1, H2 };

struct V3CutParams {
  CutSource source{CutSource::H1};
  double offset{0.0};
  bool flipView{false};
  bool crossOver{false};
  bool autoFlipTowardPortal{true};

  [[nodiscard]] CutSource effectiveSource() const
  {
    if (crossOver) {
      return (offset <= 0.0) ? CutSource::H1 : CutSource::H2;
    }
    return source;
  }

  [[nodiscard]] double effectiveOffset() const
  {
    if (crossOver) {
      const double val = (offset <= 0.0) ? -offset : offset;
      return (val == 0.0) ? 0.0 : val;
    }
    return offset;
  }

  [[nodiscard]] bool effectiveFlipView() const
  {
    const bool autoFlip = autoFlipTowardPortal && (effectiveOffset() < 0.0);
    return flipView != autoFlip;
  }
};

// Shared helper: transforms a 3D geometry by T and slices it at z = 0, returning a sanitized Polygon2d.
// Boundary faces at z = 0 are handled via a small interior nudge (closed-interval rule).
std::shared_ptr<const Polygon2d> slice3DAtZ0(const std::shared_ptr<const Geometry>& geom3,
                                             const Transform3d& T);

// Cuts a single 3D slice (assumed to be in the frame of `source`) with the trace of H1 ∩ H2
// shifted parallel to itself by `offset` along its unit normal m inside `source`, optionally
// mirroring the 2D f1 axis when `flipView` is true.
// Returns nullptr if and only if H1 and H2 are parallel (H1 ∥ H2).
std::shared_ptr<const Polygon2d> cutSlice(const std::shared_ptr<const Geometry>& geom3,
                                          const Hyperplane4& h1, const Hyperplane4& h2,
                                          CutSource source = CutSource::H1, double offset = 0.0,
                                          bool flipView = false);

// Selects g1 (CutSource::H1) or g2 (CutSource::H2) and cuts it in the corresponding frame.
// Returns nullptr if and only if H1 and H2 are parallel (H1 ∥ H2).
std::shared_ptr<const Polygon2d> cutSlice(const std::shared_ptr<const Geometry>& g1,
                                          const std::shared_ptr<const Geometry>& g2,
                                          const Hyperplane4& h1, const Hyperplane4& h2,
                                          CutSource source = CutSource::H1, double offset = 0.0,
                                          bool flipView = false);

// Overload accepting precomputed frames. Always returns a non-null Polygon2d (empty if geom3 misses).
std::shared_ptr<const Polygon2d> cutSlice(const std::shared_ptr<const Geometry>& geom3,
                                          const HyperFrame& sourceFrame, const CutFrame& cut,
                                          double offset = 0.0, bool flipView = false);

// Convenience overloads resolving effectiveSource(), effectiveOffset(), and effectiveFlipView().
std::shared_ptr<const Polygon2d> cutSlice(const std::shared_ptr<const Geometry>& g1,
                                          const std::shared_ptr<const Geometry>& g2,
                                          const Hyperplane4& h1, const Hyperplane4& h2,
                                          const V3CutParams& params);

std::shared_ptr<const Polygon2d> cutSlice(const std::shared_ptr<const Geometry>& geom3,
                                          const HyperFrame& sourceFrame, const CutFrame& cut,
                                          const V3CutParams& params);

}  // namespace four
