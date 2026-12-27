/*
 *  opensc4D - 4D extension of OpenSCAD
 *
 *  This program is free software; you can redistribute it and/or modify
 *  it under the terms of the GNU General Public License as published by
 *  the Free Software Foundation; either version 2 of the License, or
 *  (at your option) any later version.
 */

#include "geometry/four/PolySet4.h"

#include <algorithm>
#include <array>
#include <cstddef>
#include <memory>
#include <sstream>
#include <string>
#include <utility>

size_t PolySet4::memsize() const
{
  return sizeof(PolySet4) + vertices.size() * sizeof(Vector4d) + tets.size() * sizeof(std::array<int, 4>);
}

BoundingBox4 PolySet4::getBoundingBox4() const
{
  if (bbox4_.isEmpty() && !isEmpty()) {
    for (const auto& t : tets) {
      for (int idx : t) {
        bbox4_.extend(vertices[idx]);
      }
    }
  }
  return bbox4_;
}

BoundingBox PolySet4::getBoundingBox() const
{
  if (isEmpty()) return {};
  const BoundingBox4 b4 = getBoundingBox4();
  return BoundingBox(b4.min().head<3>(), b4.max().head<3>());
}

std::string PolySet4::dump() const
{
  std::ostringstream out;
  out << "PolySet4:\n"
      << " dimensions: 4\n"
      << " convexity: " << this->convexity << "\n"
      << " num vertices: " << vertices.size() << "\n"
      << " num tets: " << tets.size() << "\n"
      << " tets data:";
  for (const auto& t : tets) {
    out << "\n  tet begin:";
    for (int idx : t) {
      out << "\n   vertex: " << vertices[idx].transpose();
    }
  }
  out << "\nPolySet4 end";
  return out.str();
}

void PolySet4::transform4(const Transform4d& mat)
{
  const bool mirrored = mat.linear().determinant() < 0.0;
  for (auto& v : vertices) {
    v = mat * v;
  }
  if (mirrored) {
    for (auto& t : tets) {
      std::swap(t[2], t[3]);
    }
  }
  bbox4_.setEmpty();
}

double PolySet4::volume4() const
{
  double sum = 0.0;
  for (const auto& t : tets) {
    const Vector4d& v0 = vertices[t[0]];
    const Vector4d& v1 = vertices[t[1]];
    const Vector4d& v2 = vertices[t[2]];
    const Vector4d& v3 = vertices[t[3]];
    const Vector4d n = four::cross4(v1 - v0, v2 - v0, v3 - v0);
    sum += v0.dot(n);
  }
  return sum / 24.0;
}

std::unique_ptr<PolySet4> PolySet4::createEmpty()
{
  return std::make_unique<PolySet4>();
}

std::unique_ptr<PolySet4> PolySet4::createTesseract(const Vector4d& min_pt, const Vector4d& max_pt)
{
  auto ps = std::make_unique<PolySet4>();
  if ((max_pt.array() <= min_pt.array()).any()) return ps;

  ps->vertices.reserve(16);
  for (int mask = 0; mask < 16; ++mask) {
    ps->vertices.emplace_back((mask & 1) ? max_pt[0] : min_pt[0],
                              (mask & 2) ? max_pt[1] : min_pt[1],
                              (mask & 4) ? max_pt[2] : min_pt[2],
                              (mask & 8) ? max_pt[3] : min_pt[3]);
  }

  // Kuhn triangulation of each of the 8 cubic boundary 3-cells.
  // Walking from local (0,0,0) to (1,1,1) along all 6 permutations of the 3 free axes
  // guarantees matching face diagonals on all 24 shared square 2-ridges.
  static constexpr std::array<std::array<int, 3>, 6> kPerms = {{
    {0, 1, 2}, {0, 2, 1}, {1, 0, 2}, {1, 2, 0}, {2, 0, 1}, {2, 1, 0},
  }};

  ps->tets.reserve(48);
  for (int k = 0; k < 4; ++k) {
    std::array<int, 3> free_axes{};
    int f = 0;
    for (int a = 0; a < 4; ++a) {
      if (a != k) free_axes[f++] = a;
    }
    for (int s = 0; s < 2; ++s) {
      const Vector4d outward = (s == 1 ? 1.0 : -1.0) * Vector4d::Unit(k);
      const int base = s << k;
      for (const auto& perm : kPerms) {
        const int v0 = base;
        const int v1 = v0 | (1 << free_axes[perm[0]]);
        const int v2 = v1 | (1 << free_axes[perm[1]]);
        const int v3 = v2 | (1 << free_axes[perm[2]]);
        std::array<int, 4> tet{v0, v1, v2, v3};
        const Vector4d n = four::cross4(ps->vertices[v1] - ps->vertices[v0],
                                        ps->vertices[v2] - ps->vertices[v0],
                                        ps->vertices[v3] - ps->vertices[v0]);
        if (n.dot(outward) < 0.0) {
          std::swap(tet[2], tet[3]);
        }
        ps->tets.push_back(tet);
      }
    }
  }
  return ps;
}
