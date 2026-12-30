/*
 *  opensc4D - 4D extension of OpenSCAD
 *
 *  This program is free software; you can redistribute it and/or modify
 *  it under the terms of the GNU General Public License as published by
 *  the Free Software Foundation; either version 2 of the License, or
 *  (at your option) any later version.
 */

#pragma once

#include <cmath>
#include <memory>

#include "geometry/Geometry.h"
#include "geometry/Polygon2d.h"
#include "geometry/four/linalg4.h"
#include "geometry/linalg.h"

class FileContext;

namespace four {

enum class CutSource { H1, H2 };
enum class MovieView { All, V1, V2, V3 };

struct V3CutParams {
  CutSource source{CutSource::H1};
  double offset{0.0};
  bool flipView{false};
  bool crossOver{false};
  bool autoFlipTowardPortal{true};
  int entryBranch{1};  // +1 for +m₁ entry, -1 for -m₁ entry when crossOver is true

  [[nodiscard]] int normalizedEntryBranch() const { return (entryBranch < 0) ? -1 : 1; }

  // Derived exit branch s₂ ∈ {+1, -1} in H₂ for a continuous, monotonic rotation in the (n₁, n₂)
  // plane without reversing angular momentum: s₂ = -s₁ * sign((n₂ · (E₁ m₁)) * (n₁ · (E₂ m₂))).
  // Defaults to -s₁ if H₁ and H₂ are parallel or degenerate.
  [[nodiscard]] int exitBranch(const Hyperplane4& h1, const Hyperplane4& h2) const;

  [[nodiscard]] CutSource effectiveSource() const
  {
    if (crossOver) {
      return (offset <= 0.0) ? CutSource::H1 : CutSource::H2;
    }
    return source;
  }

  [[nodiscard]] double effectiveOffset(const Hyperplane4& h1, const Hyperplane4& h2) const
  {
    if (crossOver) {
      const int branch = (offset <= 0.0) ? normalizedEntryBranch() : exitBranch(h1, h2);
      const double val = static_cast<double>(branch) * std::abs(offset);
      return (val == 0.0) ? 0.0 : val;
    }
    return offset;
  }

  [[nodiscard]] double effectiveOffset() const
  {
    if (crossOver) {
      const int branch = (offset <= 0.0) ? normalizedEntryBranch() : -normalizedEntryBranch();
      const double val = static_cast<double>(branch) * std::abs(offset);
      return (val == 0.0) ? 0.0 : val;
    }
    return offset;
  }

  [[nodiscard]] bool effectiveFlipView(const Hyperplane4& h1, const Hyperplane4& h2) const
  {
    const bool autoFlip = autoFlipTowardPortal && (effectiveOffset(h1, h2) < 0.0);
    return flipView != autoFlip;
  }

  [[nodiscard]] bool effectiveFlipView() const
  {
    const bool autoFlip = autoFlipTowardPortal && (effectiveOffset() < 0.0);
    return flipView != autoFlip;
  }
};

struct Script4State {
  EIGEN_MAKE_ALIGNED_OPERATOR_NEW
  Hyperplane4 h1{Vector4d(0, 0, 0, 1), 0.0};
  Hyperplane4 h2{Vector4d(1, 0, 0, 0), 0.0};
  V3CutParams v3{};
  MovieView movieView{MovieView::All};

  bool h1Modified{false};
  bool h2Modified{false};
  bool v3Modified{false};
  bool movieViewModified{false};
};

// Evaluates top-level 4D special variables ($h1_n, $h1_d, $h2_n, $h2_d, $v3_offset,
// $v3_source, $v3_crossover, $v3_entry_branch, $v3_flip, $movie_view) from `context`, updating
// `state` in place for any variable assigned a non-undef value.
void updateFromFileContext(const std::shared_ptr<const FileContext>& context, Script4State& state);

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
