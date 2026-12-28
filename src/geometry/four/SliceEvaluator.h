/*
 *  opensc4D - 4D extension of OpenSCAD
 *
 *  This program is free software; you can redistribute it and/or modify
 *  it under the terms of the GNU General Public License as published by
 *  the Free Software Foundation; either version 2 of the License, or
 *  (at your option) any later version.
 */

#pragma once

#include <list>
#include <map>
#include <memory>
#include <unordered_map>
#include <vector>

#include "core/CSGNode.h"
#include "core/NodeVisitor.h"
#include "core/enums.h"
#include "core/node.h"
#include "geometry/Geometry.h"
#include "geometry/four/Dim4Analyzer.h"
#include "geometry/four/linalg4.h"

class GeometryEvaluator;
class Tree;

namespace four {

// Exact slice-first evaluator for 4D node trees (Option B*, architecture plan §2.5 & §3).
// Accumulates Transform4d down the tree, pushes the hyperplane H into each 4D leaf / prism,
// and executes CSG operations in 3D inside frame(H) coordinates.
class SliceEvaluator : public NodeVisitor
{
public:
  EIGEN_MAKE_ALIGNED_OPERATOR_NEW
  SliceEvaluator(const Tree& tree, GeometryEvaluator& geomEvaluator, const Dim4Analyzer& analyzer);
  SliceEvaluator(const Tree& tree, GeometryEvaluator& geomEvaluator);

  // Geometry mode (F6 / CLI).
  std::shared_ptr<const Geometry> evaluateGeometry(const AbstractNode& root, const Hyperplane4& H,
                                                   bool allownef = true);
  std::shared_ptr<const Geometry> evaluateGeometry(const AbstractNode& root, const Hyperplane4& H,
                                                   const HyperFrame& frame, bool allownef = true);

  // CSG mode (F5 preview).
  std::shared_ptr<CSGNode> evaluateCSG(const AbstractNode& root, const Hyperplane4& H);
  std::shared_ptr<CSGNode> evaluateCSG(const AbstractNode& root, const Hyperplane4& H,
                                       const HyperFrame& frame);

  [[nodiscard]] const std::vector<std::shared_ptr<CSGNode>>& getHighlightNodes() const
  {
    return highlight_nodes_;
  }
  [[nodiscard]] const std::vector<std::shared_ptr<CSGNode>>& getBackgroundNodes() const
  {
    return background_nodes_;
  }

  Response visit(State& state, const AbstractNode& node) override;
  Response visit(State& state, const AbstractIntersectionNode& node) override;
  Response visit(State& state, const ListNode& node) override;
  Response visit(State& state, const GroupNode& node) override;
  Response visit(State& state, const RootNode& node) override;
  Response visit(State& state, const LeafNode& node) override;
  Response visit(State& state, const Leaf4Node& node) override;
  Response visit(State& state, const WExtrudeNode& node) override;
  Response visit(State& state, const CsgOpNode& node) override;
  Response visit(State& state, const TransformNode& node) override;
  Response visit(State& state, const ColorNode& node) override;
  Response visit(State& state, const RenderNode& node) override;
  Response visit(State& state, const CgalAdvNode& node) override;
  Response visit(State& state, const ProjectionNode& node) override;
  Response visit(State& state, const OffsetNode& node) override;
  Response visit(State& state, const LinearExtrudeNode& node) override;
  Response visit(State& state, const RotateExtrudeNode& node) override;
#if defined(ENABLE_EXPERIMENTAL) && defined(ENABLE_CGAL)
  Response visit(State& state, const RoofNode& node) override;
#endif
  Response visit(State& state, const TextNode& node) override;

private:
  enum class Mode { Geometry, CSG };

  void resetRun(const Hyperplane4& H, const HyperFrame& frame, Mode mode,
                const Transform4d& initialM = Transform4d::Identity());
  void ensureAnalyzed(const AbstractNode& root);

  std::shared_ptr<const Geometry> evaluateSubtreeGeometry(const AbstractNode& node,
                                                          const Transform4d& initialM, bool allownef);
  std::shared_ptr<const Geometry> evaluateWExtrudeGeometry(const WExtrudeNode& node,
                                                           const Transform4d& M);
  std::shared_ptr<const Geometry> applyOperator3D(const Geometry::Geometries& children,
                                                  OpenSCADOperator op) const;
  std::shared_ptr<const Geometry> applyGeomToChildren(const AbstractNode& node, OpenSCADOperator op);
  std::shared_ptr<const Geometry> toPolySetForCSG(const std::shared_ptr<const Geometry>& geom) const;
  std::shared_ptr<CSGNode> makeCSGLeaf(const State& state,
                                       const std::shared_ptr<const Geometry>& geom,
                                       const AbstractNode& node) const;
  void applyCSGToChildren(State& state, const AbstractNode& node, OpenSCADOperator op);

  void addGeomToParent(const State& state, const AbstractNode& node,
                       const std::shared_ptr<const Geometry>& geom);
  void addCSGToParent(const State& state, const AbstractNode& node);
  void addEmptyToParent(const State& state, const AbstractNode& node);
  Response handleUnsupported4D(State& state, const AbstractNode& node);
  Response lazyEvaluateRoot(State& state, const AbstractNode& node);

  const Tree& tree_;
  GeometryEvaluator& geom_evaluator_;
  const Dim4Analyzer *analyzer_{nullptr};
  Dim4Analyzer owned_analyzer_;

  Mode mode_{Mode::Geometry};
  Hyperplane4 H_;
  HyperFrame frame_;
  std::vector<Transform4d> matrix_stack_;

  std::unordered_map<int, std::shared_ptr<const Geometry>> geom_memo_;
  std::map<int, Geometry::Geometries> visited_geom_children_;
  std::shared_ptr<const Geometry> geom_root_;

  std::map<int, std::list<std::shared_ptr<const AbstractNode>>> visited_csg_children_;
  std::map<int, std::shared_ptr<CSGNode>> stored_term_;
  std::vector<std::shared_ptr<CSGNode>> highlight_nodes_;
  std::vector<std::shared_ptr<CSGNode>> background_nodes_;
};

}  // namespace four
