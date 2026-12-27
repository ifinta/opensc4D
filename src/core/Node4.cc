/*
 *  opensc4D - 4D extension of OpenSCAD
 *
 *  This program is free software; you can redistribute it and/or modify
 *  it under the terms of the GNU General Public License as published by
 *  the Free Software Foundation; either version 2 of the License, or
 *  (at your option) any later version.
 */

#include "core/Node4.h"

#include <cmath>
#include <memory>
#include <sstream>
#include <utility>

#include "Feature.h"
#include "core/Builtins.h"
#include "core/Children.h"
#include "core/ModuleInstantiation.h"
#include "core/Parameters.h"
#include "core/module.h"
#include "geometry/PolySet.h"
#include "geometry/four/PolySet4.h"
#include "geometry/four/Slicer4.h"
#include "utils/printutils.h"

std::shared_ptr<const Geometry> Leaf4Node::slice(const Transform4d& M, const Hyperplane4& H,
                                                 const HyperFrame& frame) const
{
  auto g = createGeometry();
  const auto *ps4 = dynamic_cast<const PolySet4 *>(g.get());
  if (!ps4 || ps4->isEmpty()) return PolySet::createEmpty();
  return four::slicePolySet4(*ps4, M, H, frame);
}

bool Cube4Node::hasValidDimensions() const
{
  return x > 0.0 && y > 0.0 && z > 0.0 && w > 0.0 && std::isfinite(x) && std::isfinite(y) &&
         std::isfinite(z) && std::isfinite(w);
}

std::string Cube4Node::toString() const
{
  std::ostringstream stream;
  stream << "cube(size = [" << x << ", " << y << ", " << z << ", " << w
         << "], center = " << (center ? "true" : "false") << ")";
  return stream.str();
}

std::unique_ptr<PolySet> Cube4Node::createBaseCube3() const
{
  const double x1 = center ? -x / 2.0 : 0.0;
  const double x2 = center ? +x / 2.0 : x;
  const double y1 = center ? -y / 2.0 : 0.0;
  const double y2 = center ? +y / 2.0 : y;
  const double z1 = center ? -z / 2.0 : 0.0;
  const double z2 = center ? +z / 2.0 : z;

  auto ps = std::make_unique<PolySet>(3, /*convex=*/true);
  ps->vertices.reserve(8);
  for (int i = 0; i < 8; ++i) {
    ps->vertices.emplace_back((i & 1) ? x2 : x1, (i & 2) ? y2 : y1, (i & 4) ? z2 : z1);
  }
  ps->indices = {
    {4, 5, 7, 6},  // top
    {2, 3, 1, 0},  // bottom
    {0, 1, 5, 4},  // front
    {1, 3, 7, 5},  // right
    {3, 2, 6, 7},  // back
    {2, 0, 4, 6},  // left
  };
  return ps;
}

std::unique_ptr<const Geometry> Cube4Node::createGeometry() const
{
  if (!hasValidDimensions()) return PolySet4::createEmpty();
  const Vector4d min_pt = center ? Vector4d(-x / 2.0, -y / 2.0, -z / 2.0, -w / 2.0) : Vector4d::Zero();
  const Vector4d max_pt = center ? Vector4d(+x / 2.0, +y / 2.0, +z / 2.0, +w / 2.0) : Vector4d(x, y, z, w);
  return PolySet4::createTesseract(min_pt, max_pt);
}

std::shared_ptr<const Geometry> Cube4Node::slice(const Transform4d& M, const Hyperplane4& H,
                                                 const HyperFrame& frame) const
{
  if (!hasValidDimensions()) return PolySet::createEmpty();
  const double w1 = center ? -w / 2.0 : 0.0;
  const double w2 = center ? +w / 2.0 : w;
  return four::slicePrism(createBaseCube3(), w1, w2, M, H, frame);
}

std::string WExtrudeNode::toString() const
{
  std::ostringstream stream;
  stream << "w_extrude(height = [" << w0 << ", " << w1 << "]";
  if (convexity > 1) {
    stream << ", convexity = " << convexity;
  }
  stream << ")";
  return stream.str();
}

namespace {

std::shared_ptr<AbstractNode> builtin_w_extrude(const ModuleInstantiation *inst, Arguments arguments,
                                                const Children& children)
{
  Parameters parameters =
    Parameters::parse(std::move(arguments), inst->location(), {"height", "center"}, {"convexity", "h"});
  parameters.set_caller("w_extrude");

  auto node = std::make_shared<WExtrudeNode>(inst);
  parameters["convexity"].getPositiveInt(node->convexity);

  const bool center = (parameters["center"].type() == Value::Type::BOOL) && parameters["center"].toBool();
  const Value& hval = parameters[{"height", "h"}];

  if (!hval.isDefined()) {
    node->w0 = center ? -0.5 : 0.0;
    node->w1 = center ? +0.5 : 1.0;
  } else if (hval.type() == Value::Type::VECTOR) {
    double a = 0.0;
    double b = 0.0;
    const bool ok = hval.toVector().size() == 2 && hval.getVec2(a, b) && std::isfinite(a) &&
                    std::isfinite(b);
    if (!ok) {
      LOG(message_group::Warning, inst->location(), parameters.documentRoot(),
          "Unable to convert w_extrude(height=%1$s) parameter to a number or [w0, w1] interval",
          hval.toEchoStringNoThrow());
      node->w0 = 0.0;
      node->w1 = 0.0;
    } else {
      if (parameters["center"].isDefined()) {
        LOG(message_group::Warning, inst->location(), parameters.documentRoot(),
            "When an interval [w0, w1] is given to w_extrude(), center is ignored");
      }
      if (OpenSCAD::rangeCheck && b <= a) {
        LOG(message_group::Warning, inst->location(), parameters.documentRoot(),
            "w_extrude(height=%1$s) has empty interval (w1 <= w0)", hval.toEchoStringNoThrow());
      }
      node->w0 = a;
      node->w1 = b;
    }
  } else {
    double h = 0.0;
    if (!hval.getFiniteDouble(h)) {
      LOG(message_group::Warning, inst->location(), parameters.documentRoot(),
          "Unable to convert w_extrude(height=%1$s) parameter to a number or [w0, w1] interval",
          hval.toEchoStringNoThrow());
      node->w0 = 0.0;
      node->w1 = 0.0;
    } else {
      if (OpenSCAD::rangeCheck && h <= 0.0) {
        LOG(message_group::Warning, inst->location(), parameters.documentRoot(),
            "w_extrude(height=%1$s)", hval.toEchoStringNoThrow());
      }
      if (h <= 0.0) {
        node->w0 = 0.0;
        node->w1 = 0.0;
      } else {
        node->w0 = center ? -0.5 * h : 0.0;
        node->w1 = center ? +0.5 * h : h;
      }
    }
  }

  children.instantiate(node);
  return node;
}

}  // namespace

void register_builtin_node4()
{
  Builtins::init("w_extrude", new BuiltinModule(builtin_w_extrude, &Feature::Experimental4D),
                 {
                   "w_extrude(height, center = false)",
                   "w_extrude([w0, w1])",
                 });
}
