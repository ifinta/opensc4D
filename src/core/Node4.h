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
#include <memory>
#include <string>
#include <vector>

#include "core/CurveDiscretizer.h"
#include "core/ModuleInstantiation.h"
#include "core/node.h"
#include "geometry/Geometry.h"
#include "geometry/PolySet.h"
#include "geometry/four/PolySet4.h"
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

// 4D hypersphere (glome / 4-ball B^4). Uses an exact analytic 3D sphere/ellipsoid slice path.
class HypersphereNode : public Leaf4Node
{
public:
  HypersphereNode(const ModuleInstantiation *mi, CurveDiscretizer discretizer)
    : Leaf4Node(mi), discretizer(std::move(discretizer))
  {
  }

  std::string name() const override { return "hypersphere"; }
  std::string toString() const override;

  std::unique_ptr<const Geometry> createGeometry() const override;
  std::shared_ptr<const Geometry> slice(const Transform4d& M, const Hyperplane4& H,
                                        const HyperFrame& frame) const override;

  CurveDiscretizer discretizer;
  double r = 1.0;
  std::string style = "octa";
};

// 4D spherinder (prism B^3 x I). Slices via four::slicePrism on a 3D sphere.
class SpherinderNode : public Leaf4Node
{
public:
  SpherinderNode(const ModuleInstantiation *mi, CurveDiscretizer discretizer)
    : Leaf4Node(mi), discretizer(std::move(discretizer))
  {
  }

  std::string name() const override { return "spherinder"; }
  std::string toString() const override;

  std::unique_ptr<const Geometry> createGeometry() const override;
  std::shared_ptr<const Geometry> slice(const Transform4d& M, const Hyperplane4& H,
                                        const HyperFrame& frame) const override;

  CurveDiscretizer discretizer;
  double r = 1.0;
  double h = 1.0;
  bool center = false;
  std::string style = "octa";
};

// 4D duocylinder (B^2(r1) x B^2(r2)). Slices analytically as a cylinder or elliptic-cylinder intersection.
class DuocylinderNode : public Leaf4Node
{
public:
  DuocylinderNode(const ModuleInstantiation *mi, CurveDiscretizer discretizer)
    : Leaf4Node(mi), discretizer(std::move(discretizer))
  {
  }

  std::string name() const override { return "duocylinder"; }
  std::string toString() const override;

  std::unique_ptr<const Geometry> createGeometry() const override;
  std::shared_ptr<const Geometry> slice(const Transform4d& M, const Hyperplane4& H,
                                        const HyperFrame& frame) const override;

  CurveDiscretizer discretizer;
  double r1 = 1.0;
  double r2 = 1.0;
};

// User-defined 4D tetrahedral boundary mesh (analogue of 3D polyhedron()).
class Polytope4Node : public Leaf4Node
{
public:
  EIGEN_MAKE_ALIGNED_OPERATOR_NEW
  explicit Polytope4Node(const ModuleInstantiation *mi) : Leaf4Node(mi) {}

  std::string name() const override { return "polytope4"; }
  std::string toString() const override;

  std::unique_ptr<const Geometry> createGeometry() const override;
  std::shared_ptr<const Geometry> slice(const Transform4d& M, const Hyperplane4& H,
                                        const HyperFrame& frame) const override;

  std::vector<Vector4d> points;
  std::vector<std::array<int, 4>> tets;
  unsigned int convexity = 1u;

private:
  std::shared_ptr<const PolySet4> getOrBuildPolySet4() const;
  mutable std::shared_ptr<const PolySet4> cached_ps4_;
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
