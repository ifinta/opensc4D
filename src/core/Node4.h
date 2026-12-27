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
#include <string>

#include "core/ModuleInstantiation.h"
#include "core/node.h"
#include "geometry/Geometry.h"
#include "geometry/PolySet.h"
#include "geometry/four/linalg4.h"

// Base class for 4D primitive leaf nodes.
// Subclasses implement createGeometry() returning a PolySet4, and may override slice()
// with an analytic fast path (e.g. Cube4Node uses the prism rule).
class Leaf4Node : public LeafNode
{
public:
  VISITABLE();
  explicit Leaf4Node(const ModuleInstantiation *mi) : LeafNode(mi) {}

  virtual std::shared_ptr<const Geometry> slice(const Transform4d& M, const Hyperplane4& H,
                                                const HyperFrame& frame) const;
};

// 4D axis-aligned hyperrectangle (tesseract). Dispatches via Leaf4Node::accept.
class Cube4Node : public Leaf4Node
{
public:
  explicit Cube4Node(const ModuleInstantiation *mi) : Leaf4Node(mi) {}

  std::string name() const override { return "cube"; }
  std::string toString() const override;

  std::unique_ptr<const Geometry> createGeometry() const override;
  std::shared_ptr<const Geometry> slice(const Transform4d& M, const Hyperplane4& H,
                                        const HyperFrame& frame) const override;

  double x = 1.0, y = 1.0, z = 1.0, w = 1.0;
  bool center = false;

private:
  std::unique_ptr<PolySet> createBaseCube3() const;
  bool hasValidDimensions() const;
};

// Extrudes 3D children along the w axis over the closed interval [w0, w1].
// Children are 3D (evaluated with GeometryEvaluator); the WExtrudeNode itself is 4D.
class WExtrudeNode : public AbstractPolyNode
{
public:
  VISITABLE();
  explicit WExtrudeNode(const ModuleInstantiation *mi) : AbstractPolyNode(mi) {}

  std::string name() const override { return "w_extrude"; }
  std::string toString() const override;

  double w0 = 0.0;
  double w1 = 1.0;
  unsigned int convexity = 1u;
};

void register_builtin_node4();
