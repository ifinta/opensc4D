/*
 *  opensc4D - 4D extension of OpenSCAD
 *
 *  This program is free software; you can redistribute it and/or modify
 *  it under the terms of the GNU General Public License as published by
 *  the Free Software Foundation; either version 2 of the License, or
 *  (at your option) any later version.
 */

#pragma once

// 4D linear algebra for opensc4D (see opensc4D_architecture_plan.md, section 2).
//
// Conventions:
// - Axis indices: x=0, y=1, z=2, w=3.
// - Transform4d is an affine map of R^4, stored as a 5x5 homogeneous matrix.
// - Plane rotation R(a, "ij") (a in degrees) maps
//     e_i -> cos(a) e_i + sin(a) e_j,   e_j -> -sin(a) e_i + cos(a) e_j.
//   "xy" == rotation about z, "yz" == about x, "zx" == about y (as in OpenSCAD 3D).
//   R(a, "ji") == R(-a, "ij").
// - A hyperplane H = { x : n.x = d } is stored with |n| = 1.
// - HyperFrame maps between H and its 3D view coordinates:  x = o + E p,  p = E^T (x - o).

#include <Eigen/Core>
#include <Eigen/Geometry>
#include <optional>
#include <string>
#include <vector>

#include "geometry/linalg.h"

using Transform4d = Eigen::Transform<double, 4, Eigen::Affine>;  // 5x5 homogeneous
using BoundingBox4 = Eigen::AlignedBox<double, 4>;
using Matrix5d = Eigen::Matrix<double, 5, 5>;
using Matrix43d = Eigen::Matrix<double, 4, 3>;
using Matrix42d = Eigen::Matrix<double, 4, 2>;

struct Hyperplane4 {
  EIGEN_MAKE_ALIGNED_OPERATOR_NEW
  Vector4d n{0, 0, 0, 1};  // unit normal
  double d{0};             // signed distance of H from the origin along n

  // Normalizes (n, d) so that |n| = 1. Returns nullopt for a zero or non-finite normal.
  static std::optional<Hyperplane4> make(const Vector4d& n, double d);

  [[nodiscard]] double signedDistance(const Vector4d& x) const { return n.dot(x) - d; }
};

// Orthonormal frame of a hyperplane: x = o + E p.
struct HyperFrame {
  EIGEN_MAKE_ALIGNED_OPERATOR_NEW
  Vector4d o{0, 0, 0, 0};
  Matrix43d E{Matrix43d::Zero()};

  [[nodiscard]] Vector3d toLocal(const Vector4d& x) const { return E.transpose() * (x - o); }
  [[nodiscard]] Vector4d toWorld(const Vector3d& p) const { return o + E * p; }
};

// Orthonormal frame of the 2-plane P = H1 ∩ H2: x = o + F q.
struct CutFrame {
  EIGEN_MAKE_ALIGNED_OPERATOR_NEW
  Vector4d o{0, 0, 0, 0};
  Matrix42d F{Matrix42d::Zero()};

  [[nodiscard]] Vector2d toLocal(const Vector4d& x) const { return F.transpose() * (x - o); }
  [[nodiscard]] Vector4d toWorld(const Vector2d& q) const { return o + F * q; }
};

namespace four {

// Ordered pair of distinct axes (i, j); the rotation turns e_i towards e_j.
struct RotationPlane {
  int i{0};
  int j{1};
  bool operator==(const RotationPlane& o) const { return i == o.i && j == o.j; }
};

// Parses "xy", "xw", "wx", ... (case-insensitive). Returns nullopt for anything else.
std::optional<RotationPlane> parsePlane(const std::string& s);
std::string planeName(const RotationPlane& p);

// Givens rotation by angle_degrees in the given plane.
Transform4d rotation4(double angle_degrees, const RotationPlane& plane);

// Ordered composition: M = R(a_k, p_k) * ... * R(a_1, p_1) (the first entry is applied first).
Transform4d rotation4(const std::vector<std::pair<double, RotationPlane>>& rotations);

// Householder reflection I - 2 n n^T / |n|^2. Returns identity for a zero normal.
Transform4d mirror4(const Vector4d& normal);

// Embeds a 3D affine transform into 4D, leaving w unchanged.
Transform4d embed3(const Transform3d& m);

// True if M maps the hyperplane w=0 into itself, i.e. M can act on a 3D object
// embedded at w=0 without moving it out of that hyperplane:
// L(3,0) = L(3,1) = L(3,2) = 0 and t(3) = 0 (within eps).
bool isWPreserving(const Transform4d& m, double eps = 1e-12);

// The xyz block of M (rows/cols 0..2 of the linear part plus translation 0..2).
// This is the action of M on w=0 when isWPreserving(M).
Transform3d block3(const Transform4d& m);

bool containsNonFinite(const Transform4d& m);

// Generalized 4D cross product: N.dot(w) == det([u1 u2 u3 w]) for all w in R^4.
// cross4(e_x, e_y, e_z) == +e_w.
Vector4d cross4(const Vector4d& u1, const Vector4d& u2, const Vector4d& u3);

// Parses "nx,ny,nz,nw,d" (whitespace trimmed around tokens) into a normalized Hyperplane4.
// Returns nullopt if the format is invalid, non-finite, or the normal is zero.
std::optional<Hyperplane4> parseHyperplane4(const std::string& spec);

// Canonical frame of a hyperplane (plan section 2.3):
// o = d n; E = Gram-Schmidt of the three world axes other than k = argmax|n_k|
// (ties -> highest index), taken in natural order x<y<z<w, each projected onto n^⊥.
HyperFrame frame(const Hyperplane4& h);

// Canonical frame of P = H1 ∩ H2 (plan section 2.4). Returns nullopt if H1 ∥ H2.
std::optional<CutFrame> cutFrame(const Hyperplane4& h1, const Hyperplane4& h2,
                                 double parallel_eps = 1e-9);

// Rigid 3D transform (det = +1) taking view coordinates p of hyperplane H (frame f) to
// [q; z], where q are the 2D coordinates of the cut frame c and z is the signed distance
// from the trace of P inside H. Precondition: c was computed from H and another hyperplane.
Transform3d sliceToCutTransform(const HyperFrame& f, const CutFrame& c);

}  // namespace four
