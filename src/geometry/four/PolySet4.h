/*
 *  opensc4D - 4D extension of OpenSCAD
 *
 *  This program is free software; you can redistribute it and/or modify
 *  it under the terms of the GNU General Public License as published by
 *  the Free Software Foundation; either version 2 of the License, or
 *  (at your option) any later version.
 */

#pragma once

#include <array>
#include <cstddef>
#include <memory>
#include <optional>
#include <string>
#include <vector>

#include "geometry/Geometry.h"
#include "geometry/four/linalg4.h"
#include "geometry/linalg.h"

// Tetrahedral boundary mesh of a 4D solid (a closed orientable 3-manifold in R^4).
// Each tetrahedron {v0, v1, v2, v3} is oriented so that
//   four::cross4(v1 - v0, v2 - v0, v3 - v0)
// points outward from the 4D solid.
class PolySet4 : public Geometry
{
public:
  EIGEN_MAKE_ALIGNED_OPERATOR_NEW
  VISITABLE_GEOMETRY();

  std::vector<Vector4d> vertices;
  std::vector<std::array<int, 4>> tets;
  std::optional<Color4f> color;

  PolySet4() = default;

  [[nodiscard]] size_t memsize() const override;
  [[nodiscard]] BoundingBox getBoundingBox() const override;
  [[nodiscard]] BoundingBox4 getBoundingBox4() const;
  [[nodiscard]] std::string dump() const override;
  [[nodiscard]] unsigned int getDimension() const override { return 4; }
  [[nodiscard]] bool isEmpty() const override { return tets.empty() || vertices.empty(); }
  [[nodiscard]] std::unique_ptr<Geometry> copy() const override { return std::make_unique<PolySet4>(*this); }
  [[nodiscard]] size_t numFacets() const override { return tets.size(); }

  void setColor(const Color4f& c) override { color = c; }
  void transform(const Transform3d& mat) override { transform4(four::embed3(mat)); }
  void transform4(const Transform4d& mat);

  // Signed 4D hypervolume computed via the 4D divergence theorem.
  [[nodiscard]] double volume4() const;

  static std::unique_ptr<PolySet4> createEmpty();
  // Builds a conforming 48-tetrahedron tesseract (8 cubic 3-cells x 6 Kuhn tets).
  static std::unique_ptr<PolySet4> createTesseract(const Vector4d& min_pt, const Vector4d& max_pt);

private:
  mutable BoundingBox4 bbox4_;
};
