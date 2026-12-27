/*
 *  opensc4D - 4D extension of OpenSCAD
 *
 *  This program is free software; you can redistribute it and/or modify
 *  it under the terms of the GNU General Public License as published by
 *  the Free Software Foundation; either version 2 of the License, or
 *  (at your option) any later version.
 */

#include "geometry/four/linalg4.h"

#include <array>
#include <cctype>
#include <cerrno>
#include <cmath>
#include <cstdlib>
#include <optional>
#include <string>
#include <utility>
#include <vector>

#include "utils/degree_trig.h"

std::optional<Hyperplane4> Hyperplane4::make(const Vector4d& n, double d)
{
  const double len = n.norm();
  if (!std::isfinite(len) || !std::isfinite(d) || len == 0.0) return std::nullopt;
  Hyperplane4 h;
  h.n = n / len;
  h.d = d / len;
  return h;
}

namespace four {

namespace {

int axisIndex(char c)
{
  switch (std::tolower(static_cast<unsigned char>(c))) {
  case 'x': return 0;
  case 'y': return 1;
  case 'z': return 2;
  case 'w': return 3;
  default:  return -1;
  }
}

// Gram-Schmidt step: v minus its components along the given orthonormal columns.
template <typename Basis>
Vector4d orthogonalize(Vector4d v, const Basis& basis, int count)
{
  for (int c = 0; c < count; ++c) {
    v -= basis.col(c).dot(v) * basis.col(c);
  }
  return v;
}

}  // namespace

std::optional<RotationPlane> parsePlane(const std::string& s)
{
  if (s.size() != 2) return std::nullopt;
  const int i = axisIndex(s[0]);
  const int j = axisIndex(s[1]);
  if (i < 0 || j < 0 || i == j) return std::nullopt;
  return RotationPlane{i, j};
}

std::string planeName(const RotationPlane& p)
{
  static const char names[] = {'x', 'y', 'z', 'w'};
  return std::string{names[p.i], names[p.j]};
}

Transform4d rotation4(double angle_degrees, const RotationPlane& plane)
{
  const double c = cos_degrees(angle_degrees);
  const double s = sin_degrees(angle_degrees);
  Transform4d r = Transform4d::Identity();
  r.matrix()(plane.i, plane.i) = c;
  r.matrix()(plane.j, plane.j) = c;
  r.matrix()(plane.j, plane.i) = s;   // e_i -> c e_i + s e_j
  r.matrix()(plane.i, plane.j) = -s;  // e_j -> -s e_i + c e_j
  return r;
}

Transform4d rotation4(const std::vector<std::pair<double, RotationPlane>>& rotations)
{
  Transform4d m = Transform4d::Identity();
  for (const auto& [angle, plane] : rotations) {
    m = rotation4(angle, plane) * m;
  }
  return m;
}

Transform4d mirror4(const Vector4d& normal)
{
  Transform4d m = Transform4d::Identity();
  const double a = normal.squaredNorm();
  if (a == 0.0 || !std::isfinite(a)) return m;
  // Divide inside each term (as the 3D mirror() does) to limit rounding errors.
  for (int r = 0; r < 4; ++r) {
    for (int c = 0; c < 4; ++c) {
      m.matrix()(r, c) = (r == c ? 1.0 : 0.0) - 2.0 * normal[r] * normal[c] / a;
    }
  }
  return m;
}

Transform4d embed3(const Transform3d& m)
{
  Transform4d r = Transform4d::Identity();
  r.linear().topLeftCorner<3, 3>() = m.linear();
  r.translation().head<3>() = m.translation();
  return r;
}

bool isWPreserving(const Transform4d& m, double eps)
{
  const auto& M = m.matrix();
  return std::abs(M(3, 0)) <= eps && std::abs(M(3, 1)) <= eps && std::abs(M(3, 2)) <= eps &&
         std::abs(M(3, 4)) <= eps;
}

Transform3d block3(const Transform4d& m)
{
  Transform3d r = Transform3d::Identity();
  r.linear() = m.linear().topLeftCorner<3, 3>();
  r.translation() = m.translation().head<3>();
  return r;
}

bool containsNonFinite(const Transform4d& m)
{
  return !is_finite(m.matrix());
}

Vector4d cross4(const Vector4d& u1, const Vector4d& u2, const Vector4d& u3)
{
  Eigen::Matrix<double, 3, 4> A;
  A.row(0) = u1.transpose();
  A.row(1) = u2.transpose();
  A.row(2) = u3.transpose();

  auto det3 = [&](int c0, int c1, int c2) {
    Matrix3d sub;
    sub.col(0) = A.col(c0);
    sub.col(1) = A.col(c1);
    sub.col(2) = A.col(c2);
    return sub.determinant();
  };

  return Vector4d(-det3(1, 2, 3), det3(0, 2, 3), -det3(0, 1, 3), det3(0, 1, 2));
}

std::optional<Hyperplane4> parseHyperplane4(const std::string& spec)
{
  std::array<double, 5> vals{};
  size_t pos = 0;
  for (size_t i = 0; i < 5; ++i) {
    const size_t comma = spec.find(',', pos);
    if (i < 4 && comma == std::string::npos) return std::nullopt;
    if (i == 4 && comma != std::string::npos) return std::nullopt;
    size_t start = pos;
    size_t end = (comma == std::string::npos) ? spec.size() : comma;
    while (start < end && std::isspace(static_cast<unsigned char>(spec[start]))) ++start;
    while (end > start && std::isspace(static_cast<unsigned char>(spec[end - 1]))) --end;
    if (start == end) return std::nullopt;
    const std::string token = spec.substr(start, end - start);
    errno = 0;
    char *endptr = nullptr;
    const double v = std::strtod(token.c_str(), &endptr);
    if (errno == ERANGE || endptr != token.c_str() + token.size() || !std::isfinite(v)) {
      return std::nullopt;
    }
    vals[i] = v;
    pos = (comma == std::string::npos) ? spec.size() : comma + 1;
  }
  return Hyperplane4::make(Vector4d(vals[0], vals[1], vals[2], vals[3]), vals[4]);
}

HyperFrame frame(const Hyperplane4& h)
{
  HyperFrame f;
  f.o = h.d * h.n;

  int k = 0;
  for (int a = 1; a < 4; ++a) {
    if (std::abs(h.n[a]) >= std::abs(h.n[k])) k = a;
  }

  int col = 0;
  for (int a = 0; a < 4; ++a) {
    if (a == k) continue;
    Vector4d v = Vector4d::Unit(a);
    v -= h.n.dot(v) * h.n;
    v = orthogonalize(v, f.E, col);
    f.E.col(col++) = v.normalized();
  }
  return f;
}

std::optional<CutFrame> cutFrame(const Hyperplane4& h1, const Hyperplane4& h2, double parallel_eps)
{
  const double c12 = h1.n.dot(h2.n);
  if (std::abs(c12) > 1.0 - parallel_eps) return std::nullopt;

  CutFrame c;

  // o12 = N^T (N N^T)^-1 [d1 d2]^T: the point of P closest to the origin.
  Eigen::Matrix<double, 2, 4> N;
  N.row(0) = h1.n.transpose();
  N.row(1) = h2.n.transpose();
  const Eigen::Matrix2d G = N * N.transpose();
  c.o = N.transpose() * G.inverse() * Eigen::Vector2d(h1.d, h2.d);

  // Orthonormal basis of span(n1, n2).
  Matrix42d Q;
  Q.col(0) = h1.n;
  Q.col(1) = (h2.n - c12 * h1.n).normalized();

  // F: Gram-Schmidt of world axes (natural order) projected onto span(n1, n2)^⊥.
  int col = 0;
  while (col < 2) {
    int best = -1;
    double best_norm = -1.0;
    Vector4d best_v;
    bool accepted = false;
    for (int a = 0; a < 4; ++a) {
      Vector4d v = orthogonalize(Vector4d::Unit(a), Q, 2);
      v = orthogonalize(v, c.F, col);
      const double len = v.norm();
      if (len > 0.1) {
        c.F.col(col++) = v / len;
        accepted = true;
        break;
      }
      if (len > best_norm) {
        best_norm = len;
        best = a;
        best_v = v;
      }
    }
    if (!accepted) {
      // Fallback (not expected: some axis always has a component >= 0.5 in the remaining space).
      if (best < 0 || best_norm <= 0.0) return std::nullopt;
      c.F.col(col++) = best_v / best_norm;
    }
  }
  return c;
}

Transform3d sliceToCutTransform(const HyperFrame& f, const CutFrame& c)
{
  const Vector3d g1 = f.E.transpose() * c.F.col(0);
  const Vector3d g2 = f.E.transpose() * c.F.col(1);
  const Vector3d m = g1.cross(g2);
  const Vector3d p0 = f.toLocal(c.o);

  Matrix3d R;
  R.row(0) = g1.transpose();
  R.row(1) = g2.transpose();
  R.row(2) = m.transpose();

  // T(p) = R (p - p0)
  Transform3d t = Transform3d::Identity();
  t.linear() = R;
  t.translation() = -R * p0;
  return t;
}

}  // namespace four
