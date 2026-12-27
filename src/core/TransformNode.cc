/*
 *  OpenSCAD (www.openscad.org)
 *  Copyright (C) 2009-2011 Clifford Wolf <clifford@clifford.at> and
 *                          Marius Kintel <marius@kintel.net>
 *
 *  This program is free software; you can redistribute it and/or modify
 *  it under the terms of the GNU General Public License as published by
 *  the Free Software Foundation; either version 2 of the License, or
 *  (at your option) any later version.
 *
 *  As a special exception, you have permission to link this program
 *  with the CGAL library and distribute executables, as long as you
 *  follow the requirements of the GNU GPL in regard to all of the
 *  software in the executable aside from CGAL.
 *
 *  This program is distributed in the hope that it will be useful,
 *  but WITHOUT ANY WARRANTY; without even the implied warranty of
 *  MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 *  GNU General Public License for more details.
 *
 *  You should have received a copy of the GNU General Public License
 *  along with this program; if not, write to the Free Software
 *  Foundation, Inc., 59 Temple Place, Suite 330, Boston, MA  02111-1307  USA
 *
 */

#include "core/TransformNode.h"

#include <algorithm>
#include <boost/assign/std/vector.hpp>
#include <cassert>
#include <cmath>
#include <cstddef>
#include <memory>
#include <sstream>
#include <utility>
#include <vector>

#include "core/Builtins.h"
#include "core/Children.h"
#include "core/ModuleInstantiation.h"
#include "core/Parameters.h"
#include "core/Value.h"
#include "core/module.h"
#include "geometry/linalg.h"
#include "utils/degree_trig.h"
#include "utils/printutils.h"
#ifdef ENABLE_4D
#include <string>

#include "Feature.h"
#include "geometry/four/linalg4.h"
#endif
using namespace boost::assign;  // bring 'operator+=()' into scope

enum class transform_type_e { SCALE, ROTATE, MIRROR, TRANSLATE, MULTMATRIX };

#ifdef ENABLE_4D
namespace {

// Overloaded legacy syntax (4-vectors, 5x5 matrices) only switches to 4D when the experimental
// feature is enabled, so existing scripts keep their exact legacy behaviour (and warnings) otherwise.
// New syntax without legacy meaning (rotate's plane= / plane lists) is gated with
// ExperimentalFeatureException::check() instead.
bool is4dVectorArg(const Value& v)
{
  return Feature::Experimental4D.is_enabled() && v.type() == Value::Type::VECTOR &&
         v.toVector().size() == 4;
}

bool is5x5MatrixArg(const Value& m)
{
  if (!Feature::Experimental4D.is_enabled() || m.type() != Value::Type::VECTOR) return false;
  const auto& rows = m.toVector();
  if (rows.size() >= 5) return true;
  for (const auto& row : rows) {
    if (row.type() == Value::Type::VECTOR && row.toVector().size() >= 5) return true;
  }
  return false;
}

bool isPlaneList(const Value& a)
{
  if (a.type() != Value::Type::VECTOR) return false;
  const auto& v = a.toVector();
  return v.size() > 0 && v[0].type() == Value::Type::VECTOR;
}

bool getPlane(const Value& v, four::RotationPlane& out)
{
  if (v.type() != Value::Type::STRING) return false;
  const auto plane = four::parsePlane(v.toString());
  if (!plane) return false;
  out = *plane;
  return true;
}

// Handles rotate(a, plane="xw") and rotate([[a1, "xw"], [a2, "yz"], ...]).
// Returns false if the arguments are not 4D rotate syntax (legacy rotate applies).
bool rotate4(const ModuleInstantiation *inst, const Parameters& parameters, TransformNode& node)
{
  const auto& val_a = parameters["a"];
  const auto& val_v = parameters["v"];
  const auto& val_plane = parameters["plane"];
  const bool plane_given = val_plane.isDefined();
  if (!plane_given && !isPlaneList(val_a)) return false;

  ExperimentalFeatureException::check(Feature::Experimental4D);

  std::vector<std::pair<double, four::RotationPlane>> rotations;
  bool ok = true;
  if (plane_given) {
    double a = 0.0;
    four::RotationPlane plane;
    ok = val_a.getFiniteDouble(a) && getPlane(val_plane, plane);
    if (ok) rotations.emplace_back(a, plane);
    else {
      LOG(message_group::Warning, inst->location(), parameters.documentRoot(),
          "Unable to convert rotate(a=%1$s, plane=%2$s) parameters: expected a number and a plane "
          "of two distinct axes from x, y, z, w (e.g. \"xw\")",
          val_a.toEchoStringNoThrow(), val_plane.toEchoStringNoThrow());
    }
  } else {
    for (const auto& entry : val_a.toVector()) {
      double a = 0.0;
      four::RotationPlane plane;
      const bool entry_ok = entry.type() == Value::Type::VECTOR && entry.toVector().size() == 2 &&
                            entry.toVector()[0].getFiniteDouble(a) &&
                            getPlane(entry.toVector()[1], plane);
      if (!entry_ok) {
        ok = false;
        break;
      }
      rotations.emplace_back(a, plane);
    }
    if (!ok) {
      LOG(message_group::Warning, inst->location(), parameters.documentRoot(),
          "Unable to convert rotate(%1$s): expected a list of [angle, plane] pairs "
          "(e.g. [[30, \"xw\"], [45, \"yz\"]])",
          val_a.toEchoStringNoThrow());
    }
  }
  if (val_v.isDefined()) {
    LOG(message_group::Warning, inst->location(), parameters.documentRoot(),
        "When a rotation plane is given, v is ignored rotate(a=%1$s, v=%2$s)",
        val_a.toEchoStringNoThrow(), val_v.toEchoStringNoThrow());
  }
  // On error the node stays the identity, like the legacy rotate().
  if (ok) node.setMatrix4(four::rotation4(rotations));
  return true;
}

}  // namespace

void TransformNode::setMatrix4(const Transform4d& m)
{
  this->matrix4 = m;
  this->is4d = true;
  this->matrix = four::block3(m);
}
#endif  // ENABLE_4D

std::shared_ptr<AbstractNode> builtin_scale(const ModuleInstantiation *inst, Arguments arguments,
                                            const Children& children)
{
  auto node = std::make_shared<TransformNode>(inst, "scale");

  Parameters parameters = Parameters::parse(std::move(arguments), inst->location(), {"v"});

#ifdef ENABLE_4D
  if (is4dVectorArg(parameters["v"])) {
    Vector4d s(1, 1, 1, 1);
    if (!parameters["v"].getVec4(s[0], s[1], s[2], s[3])) {
      LOG(message_group::Warning, inst->location(), parameters.documentRoot(),
          "Unable to convert scale(%1$s) parameter to a vec4 of numbers",
          parameters["v"].toEchoStringNoThrow());
      return children.instantiate(node);
    }
    if (OpenSCAD::rangeCheck && ((s.array() == 0.0).any() || !is_finite(s))) {
      LOG(message_group::Warning, inst->location(), parameters.documentRoot(), "scale(%1$s)",
          parameters["v"].toEchoStringNoThrow());
    }
    Transform4d m = Transform4d::Identity();
    m.linear() = s.asDiagonal();
    node->setMatrix4(m);
    return children.instantiate(node);
  }
#endif

  Vector3d scalevec(1, 1, 1);
  if (!parameters["v"].getVec3(scalevec[0], scalevec[1], scalevec[2], 1.0)) {
    double num;
    if (parameters["v"].getDouble(num)) {
      scalevec.setConstant(num);
    } else {
      LOG(message_group::Warning, inst->location(), parameters.documentRoot(),
          "Unable to convert scale(%1$s) parameter to a number or a vec3 or vec2 of numbers",
          parameters["v"].toEchoStringNoThrow());
    }
  }
  if (OpenSCAD::rangeCheck) {
    if (scalevec[0] == 0 || scalevec[1] == 0 || scalevec[2] == 0 || !std::isfinite(scalevec[0]) ||
        !std::isfinite(scalevec[1]) || !std::isfinite(scalevec[2])) {
      LOG(message_group::Warning, inst->location(), parameters.documentRoot(), "scale(%1$s)",
          parameters["v"].toEchoStringNoThrow());
    }
  }
  node->matrix.scale(scalevec);

  return children.instantiate(node);
}

std::shared_ptr<AbstractNode> builtin_rotate(const ModuleInstantiation *inst, Arguments arguments,
                                             const Children& children)
{
  auto node = std::make_shared<TransformNode>(inst, "rotate");

#ifdef ENABLE_4D
  Parameters parameters =
    Parameters::parse(std::move(arguments), inst->location(), {"a", "v", "plane"});
  if (rotate4(inst, parameters, *node)) return children.instantiate(node);
#else
  Parameters parameters = Parameters::parse(std::move(arguments), inst->location(), {"a", "v"});
#endif

  const auto& val_a = parameters["a"];
  const auto& val_v = parameters["v"];
  if (val_a.type() == Value::Type::VECTOR) {
    double sx = 0, sy = 0, sz = 0;
    double cx = 1, cy = 1, cz = 1;
    double a = 0.0;
    bool ok = true;
    const auto& vec_a = val_a.toVector();
    switch (vec_a.size()) {
    default: ok &= false; [[fallthrough]];
    case 3:
      ok &= vec_a[2].getDouble(a);
      ok &= !std::isinf(a) && !std::isnan(a);
      sz = sin_degrees(a);
      cz = cos_degrees(a);
      [[fallthrough]];
    case 2:
      ok &= vec_a[1].getDouble(a);
      ok &= !std::isinf(a) && !std::isnan(a);
      sy = sin_degrees(a);
      cy = cos_degrees(a);
      [[fallthrough]];
    case 1:
      ok &= vec_a[0].getDouble(a);
      ok &= !std::isinf(a) && !std::isnan(a);
      sx = sin_degrees(a);
      cx = cos_degrees(a);
      break;
    case 0: break;
    }

    bool v_supplied = val_v.isDefined();
    if (ok) {
      if (v_supplied) {
        LOG(message_group::Warning, inst->location(), parameters.documentRoot(),
            "When parameter a is supplied as vector, v is ignored rotate(a=%1$s, v=%2$s)",
            val_a.toEchoStringNoThrow(), val_v.toEchoStringNoThrow());
      }
    } else {
      if (v_supplied) {
        LOG(message_group::Warning, inst->location(), parameters.documentRoot(),
            "Problem converting rotate(a=%1$s, v=%2$s) parameter", val_a.toEchoStringNoThrow(),
            val_v.toEchoStringNoThrow());
      } else {
        LOG(message_group::Warning, inst->location(), parameters.documentRoot(),
            "Problem converting rotate(a=%1$s) parameter", val_a.toEchoStringNoThrow());
      }
    }
    Matrix3d M;
    // clang-format off
    M << cy * cz, cz * sx * sy - cx * sz, cx * cz * sy + sx * sz,
         cy * sz, cx * cz + sx * sy * sz, -cz * sx + cx * sy * sz,
         -sy,     cy * sx,                cx * cy;
    // clang-format on
    node->matrix.rotate(M);
  } else {
    double a = 0.0;
    bool aConverted = val_a.getDouble(a);
    aConverted &= !std::isinf(a) && !std::isnan(a);

    Vector3d v(0, 0, 1);
    bool vConverted = val_v.getVec3(v[0], v[1], v[2], 0.0);
    node->matrix.rotate(angle_axis_degrees(aConverted ? a : 0, v));
    if (val_v.isDefined() && !vConverted) {
      if (aConverted) {
        LOG(message_group::Warning, inst->location(), parameters.documentRoot(),
            "Problem converting rotate(..., v=%1$s) parameter", val_v.toEchoStringNoThrow());
      } else {
        LOG(message_group::Warning, inst->location(), parameters.documentRoot(),
            "Problem converting rotate(a=%1$s, v=%2$s) parameter", val_a.toEchoStringNoThrow(),
            val_v.toEchoStringNoThrow());
      }
    } else if (!aConverted) {
      LOG(message_group::Warning, inst->location(), parameters.documentRoot(),
          "Problem converting rotate(a=%1$s) parameter", val_a.toEchoStringNoThrow());
    }
  }

  return children.instantiate(node);
}

std::shared_ptr<AbstractNode> builtin_mirror(const ModuleInstantiation *inst, Arguments arguments,
                                             const Children& children)
{
  auto node = std::make_shared<TransformNode>(inst, "mirror");

  Parameters parameters = Parameters::parse(std::move(arguments), inst->location(), {"v"});

#ifdef ENABLE_4D
  if (is4dVectorArg(parameters["v"])) {
    Vector4d n(0, 0, 0, 0);
    if (!parameters["v"].getVec4(n[0], n[1], n[2], n[3])) {
      LOG(message_group::Warning, inst->location(), parameters.documentRoot(),
          "Unable to convert mirror(%1$s) parameter to a vec4 of numbers",
          parameters["v"].toEchoStringNoThrow());
    } else if (!n.isZero(0.0)) {
      node->setMatrix4(four::mirror4(n));
    }
    return children.instantiate(node);
  }
#endif

  double x = 1.0, y = 0.0, z = 0.0;
  if (!parameters["v"].getVec3(x, y, z, 0.0)) {
    LOG(message_group::Warning, inst->location(), parameters.documentRoot(),
        "Unable to convert mirror(%1$s) parameter to a vec3 or vec2 of numbers",
        parameters["v"].toEchoStringNoThrow());
  }

  // x /= sqrt(x*x + y*y + z*z)
  // y /= sqrt(x*x + y*y + z*z)
  // z /= sqrt(x*x + y*y + z*z)
  if (x != 0.0 || y != 0.0 || z != 0.0) {
    // skip using sqrt to normalize the vector since each element of matrix contributes it with two
    // multiplied terms instead just divide directly within each matrix element simplified calculation
    // leads to less float errors
    double a = x * x + y * y + z * z;

    Matrix4d m;
    // clang-format off
    m << 1 - 2 * x * x / a, -2 * y * x / a,    -2 * z * x / a,    0,
         -2 * x * y / a,    1 - 2 * y * y / a, -2 * z * y / a,    0,
         -2 * x * z / a,    -2 * y * z / a,    1 - 2 * z * z / a, 0,
         0,                 0,                 0,                 1;
    // clang-format on
    node->matrix = m;
  }

  return children.instantiate(node);
}

std::shared_ptr<AbstractNode> builtin_translate(const ModuleInstantiation *inst, Arguments arguments,
                                                const Children& children)
{
  auto node = std::make_shared<TransformNode>(inst, "translate");

  Parameters parameters = Parameters::parse(std::move(arguments), inst->location(), {"v"});

#ifdef ENABLE_4D
  if (is4dVectorArg(parameters["v"])) {
    Vector4d t(0, 0, 0, 0);
    if (parameters["v"].getVec4(t[0], t[1], t[2], t[3]) && is_finite(t)) {
      Transform4d m = Transform4d::Identity();
      m.translation() = t;
      node->setMatrix4(m);
    } else {
      LOG(message_group::Warning, inst->location(), parameters.documentRoot(),
          "Unable to convert translate(%1$s) parameter to a vec4 of numbers",
          parameters["v"].toEchoStringNoThrow());
    }
    return children.instantiate(node);
  }
#endif

  Vector3d translatevec(0, 0, 0);
  bool ok = parameters["v"].getVec3(translatevec[0], translatevec[1], translatevec[2], 0.0);
  ok &=
    std::isfinite(translatevec[0]) && std::isfinite(translatevec[1]) && std::isfinite(translatevec[2]);
  if (ok) {
    node->matrix.translate(translatevec);
  } else {
    LOG(message_group::Warning, inst->location(), parameters.documentRoot(),
        "Unable to convert translate(%1$s) parameter to a vec3 or vec2 of numbers",
        parameters["v"].toEchoStringNoThrow());
  }

  return children.instantiate(node);
}

std::shared_ptr<AbstractNode> builtin_multmatrix(const ModuleInstantiation *inst, Arguments arguments,
                                                 const Children& children)
{
  auto node = std::make_shared<TransformNode>(inst, "multmatrix");

  Parameters parameters = Parameters::parse(std::move(arguments), inst->location(), {"m"});

#ifdef ENABLE_4D
  if (is5x5MatrixArg(parameters["m"])) {
    Matrix5d rawmatrix{Matrix5d::Identity()};
    const auto& mat = parameters["m"].toVector();
    for (size_t row_i = 0; row_i < std::min(mat.size(), size_t(5)); ++row_i) {
      const auto& row = mat[row_i].toVector();
      for (size_t col_i = 0; col_i < std::min(row.size(), size_t(5)); ++col_i) {
        row[col_i].getDouble(rawmatrix(row_i, col_i));
      }
    }
    const double w = rawmatrix(4, 4);
    if (w != 1.0) rawmatrix /= w;
    Transform4d m;
    m.matrix() = rawmatrix;
    m.makeAffine();
    node->setMatrix4(m);
    return children.instantiate(node);
  }
#endif

  if (parameters["m"].type() == Value::Type::VECTOR) {
    Matrix4d rawmatrix{Matrix4d::Identity()};
    const auto& mat = parameters["m"].toVector();
    for (size_t row_i = 0; row_i < std::min(mat.size(), size_t(4)); ++row_i) {
      const auto& row = mat[row_i].toVector();
      for (size_t col_i = 0; col_i < std::min(row.size(), size_t(4)); ++col_i) {
        row[col_i].getDouble(rawmatrix(row_i, col_i));
      }
    }
    double w = rawmatrix(3, 3);
    if (w != 1.0) node->matrix = rawmatrix / w;
    else node->matrix = rawmatrix;
  }

  return children.instantiate(node);
}

std::string TransformNode::toString() const
{
  std::ostringstream stream;

#ifdef ENABLE_4D
  if (this->is4d) {
    // 5x5 form: geometry cache key, and re-parses (with the 4d feature) to the same transform.
    const auto& m = this->matrix4.matrix();
    stream << "multmatrix([";
    for (int j = 0; j < 5; ++j) {
      stream << "[";
      for (int i = 0; i < 5; ++i) {
        stream << m(j, i);
        if (i != 4) stream << ", ";
      }
      stream << "]";
      if (j != 4) stream << ", ";
    }
    stream << "])";
    return stream.str();
  }
#endif

  stream << "multmatrix([";
  for (int j = 0; j < 4; ++j) {
    stream << "[";
    for (int i = 0; i < 4; ++i) {
      stream << this->matrix(j, i);
      if (i != 3) stream << ", ";
    }
    stream << "]";
    if (j != 3) stream << ", ";
  }
  stream << "])";

  return stream.str();
}

TransformNode::TransformNode(const ModuleInstantiation *mi, std::string verbose_name)
  : AbstractNode(mi), matrix(Transform3d::Identity()), _name(std::move(verbose_name))
{
}

std::string TransformNode::name() const
{
  return "transform";
}

std::string TransformNode::verbose_name() const
{
  return _name;
}

void register_builtin_transform()
{
  Builtins::init("scale", new BuiltinModule(builtin_scale),
                 {
                   "scale([x, y, z])",
                 });

  Builtins::init("rotate", new BuiltinModule(builtin_rotate),
                 {
                   "rotate([x, y, z])",
                 });

  Builtins::init("mirror", new BuiltinModule(builtin_mirror),
                 {
                   "mirror([x, y, z])",
                 });

  Builtins::init("translate", new BuiltinModule(builtin_translate),
                 {
                   "translate([x, y, z])",
                 });

  Builtins::init("multmatrix", new BuiltinModule(builtin_multmatrix),
                 {
                   "multmatrix(matrix_4_by_4)",
                 });
}
