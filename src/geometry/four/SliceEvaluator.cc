/*
 *  opensc4D - 4D extension of OpenSCAD
 *
 *  This program is free software; you can redistribute it and/or modify
 *  it under the terms of the GNU General Public License as published by
 *  the Free Software Foundation; either version 2 of the License, or
 *  (at your option) any later version.
 */

#include "geometry/four/SliceEvaluator.h"

#include <cassert>
#include <cmath>
#include <memory>
#include <utility>

#include "Feature.h"
#include "core/CgalAdvNode.h"
#include "core/ColorNode.h"
#include "core/CsgOpNode.h"
#include "core/LinearExtrudeNode.h"
#include "core/ModuleInstantiation.h"
#include "core/Node4.h"
#include "core/OffsetNode.h"
#include "core/ProjectionNode.h"
#include "core/RenderNode.h"
#include "core/RoofNode.h"
#include "core/RotateExtrudeNode.h"
#include "core/State.h"
#include "core/TextNode.h"
#include "core/TransformNode.h"
#include "core/Tree.h"
#include "geometry/GeometryEvaluator.h"
#include "geometry/PolySet.h"
#include "geometry/PolySetUtils.h"
#include "geometry/four/Slicer4.h"
#include "glview/RenderSettings.h"
#include "utils/printutils.h"
#ifdef ENABLE_MANIFOLD
#include "geometry/manifold/manifoldutils.h"
#endif
#ifdef ENABLE_CGAL
#include "geometry/cgal/cgalutils.h"
#endif

namespace four {

SliceEvaluator::SliceEvaluator(const Tree& tree, GeometryEvaluator& geomEvaluator,
                               const Dim4Analyzer& analyzer)
  : tree_(tree), geom_evaluator_(geomEvaluator), analyzer_(&analyzer)
{
}

SliceEvaluator::SliceEvaluator(const Tree& tree, GeometryEvaluator& geomEvaluator)
  : tree_(tree), geom_evaluator_(geomEvaluator)
{
}

void SliceEvaluator::ensureAnalyzed(const AbstractNode& root)
{
  if (!analyzer_) {
    owned_analyzer_.analyze(root);
    analyzer_ = &owned_analyzer_;
  }
}

void SliceEvaluator::resetRun(const Hyperplane4& H, const HyperFrame& frame, Mode mode,
                              const Transform4d& initialM)
{
  mode_ = mode;
  H_ = H;
  frame_ = frame;
  matrix_stack_.clear();
  matrix_stack_.push_back(initialM);
  geom_memo_.clear();
  visited_geom_children_.clear();
  geom_root_.reset();
  visited_csg_children_.clear();
  stored_term_.clear();
  highlight_nodes_.clear();
  background_nodes_.clear();
}

std::shared_ptr<const Geometry> SliceEvaluator::evaluateGeometry(const AbstractNode& root,
                                                                 const Hyperplane4& H, bool allownef)
{
  return evaluateGeometry(root, H, four::frame(H), allownef);
}

std::shared_ptr<const Geometry> SliceEvaluator::evaluateGeometry(const AbstractNode& root,
                                                                 const Hyperplane4& H,
                                                                 const HyperFrame& frame, bool allownef)
{
  ensureAnalyzed(root);
  resetRun(H, frame, Mode::Geometry);
  this->traverse(root);
  std::shared_ptr<const Geometry> result = geom_root_;
  if (!allownef && result) {
    result = toPolySetForCSG(result);
  }
  return result;
}

std::shared_ptr<const Geometry> SliceEvaluator::evaluateSubtreeGeometry(const AbstractNode& node,
                                                                        const Transform4d& initialM,
                                                                        bool allownef)
{
  SliceEvaluator sub(tree_, geom_evaluator_, *analyzer_);
  sub.resetRun(H_, frame_, Mode::Geometry, initialM);
  sub.traverse(node);
  std::shared_ptr<const Geometry> result = sub.geom_root_;
  if (!allownef && result) {
    result = sub.toPolySetForCSG(result);
  }
  return result;
}

std::shared_ptr<CSGNode> SliceEvaluator::evaluateCSG(const AbstractNode& root, const Hyperplane4& H)
{
  return evaluateCSG(root, H, four::frame(H));
}

std::shared_ptr<CSGNode> SliceEvaluator::evaluateCSG(const AbstractNode& root, const Hyperplane4& H,
                                                     const HyperFrame& frame)
{
  ensureAnalyzed(root);
  resetRun(H, frame, Mode::CSG);
  this->traverse(root);

  std::shared_ptr<CSGNode> t = stored_term_[root.index()];
  if (t) {
    if (t->isHighlight()) highlight_nodes_.push_back(t);
    if (t->isBackground()) {
      background_nodes_.push_back(t);
      t.reset();
    }
  }
  return t;
}

std::shared_ptr<const Geometry> SliceEvaluator::toPolySetForCSG(
  const std::shared_ptr<const Geometry>& geom) const
{
  if (!geom) return nullptr;
  auto ps = PolySetUtils::getGeometryAsPolySet(geom);
  if (ps && !ps->isEmpty() && !ps->isTriangular()) {
    const bool convex = bool(ps->convexValue());
    if (!convex) {
      ps = PolySetUtils::tessellate_faces(*ps);
    }
  }
  return ps;
}

std::shared_ptr<CSGNode> SliceEvaluator::makeCSGLeaf(const State& state,
                                                     const std::shared_ptr<const Geometry>& geom,
                                                     const AbstractNode& node) const
{
  std::shared_ptr<const PolySet> ps;
  if (geom && !geom->isEmpty()) {
    ps = std::dynamic_pointer_cast<const PolySet>(toPolySetForCSG(geom));
  }
  std::shared_ptr<CSGNode> leaf = std::make_shared<CSGLeaf>(
    ps, Transform3d::Identity(), state.color(), STR(node.name(), node.index()), node.index());
  if (node.modinst->isHighlight() || state.isHighlight()) leaf->setHighlight(true);
  if (node.modinst->isBackground() || state.isBackground()) leaf->setBackground(true);
  return leaf;
}

void SliceEvaluator::addGeomToParent(const State& state, const AbstractNode& node,
                                     const std::shared_ptr<const Geometry>& geom)
{
  visited_geom_children_.erase(node.index());
  if (state.parent()) {
    visited_geom_children_[state.parent()->index()].emplace_back(node.shared_from_this(), geom);
  } else {
    geom_root_ = geom;
    assert(visited_geom_children_.empty());
  }
}

void SliceEvaluator::addCSGToParent(const State& state, const AbstractNode& node)
{
  visited_csg_children_.erase(node.index());
  if (state.parent()) {
    visited_csg_children_[state.parent()->index()].push_back(node.shared_from_this());
  }
}

void SliceEvaluator::addEmptyToParent(const State& state, const AbstractNode& node)
{
  if (mode_ == Mode::Geometry) {
    addGeomToParent(state, node, nullptr);
  } else {
    stored_term_[node.index()] = CSGNode::createEmptySet();
    addCSGToParent(state, node);
  }
}

std::shared_ptr<const Geometry> SliceEvaluator::applyOperator3D(const Geometry::Geometries& children,
                                                                OpenSCADOperator op) const
{
  if (children.empty()) return nullptr;

  if (op == OpenSCADOperator::UNION) {
    Geometry::Geometries actual;
    for (const auto& item : children) {
      if (item.second && !item.second->isEmpty()) actual.push_back(item);
    }
    if (actual.empty()) return nullptr;
    if (actual.size() == 1) return actual.front().second;
#ifdef ENABLE_MANIFOLD
    if (RenderSettings::inst()->backend3D == RenderBackend3D::ManifoldBackend) {
      return ManifoldUtils::applyOperator3DManifold(actual, OpenSCADOperator::UNION);
    }
#endif
#ifdef ENABLE_CGAL
    return std::shared_ptr<const Geometry>(CGALUtils::applyUnion3D(actual.begin(), actual.end()));
#else
    assert(false && "No boolean backend available");
    return nullptr;
#endif
  }

  if (children.size() == 1) return children.front().second;
#ifdef ENABLE_MANIFOLD
  if (RenderSettings::inst()->backend3D == RenderBackend3D::ManifoldBackend) {
    return ManifoldUtils::applyOperator3DManifold(children, op);
  }
#endif
#ifdef ENABLE_CGAL
  return CGALUtils::applyOperator3D(children, op);
#else
  assert(false && "No boolean backend available");
  return nullptr;
#endif
}

std::shared_ptr<const Geometry> SliceEvaluator::applyGeomToChildren(const AbstractNode& node,
                                                                    OpenSCADOperator op)
{
  Geometry::Geometries filtered;
  const auto it = visited_geom_children_.find(node.index());
  if (it == visited_geom_children_.end()) return nullptr;

  for (const auto& item : it->second) {
    if (item.first && item.first->modinst && item.first->modinst->isBackground()) continue;
    if (item.second && item.second->getDimension() != 3 && !item.second->isEmpty()) {
      LOG(message_group::Error, item.first->modinst->location(), tree_.getDocumentPath(),
          "Mixing 2D/3D and 4D objects is not supported.");
      continue;
    }
    if (op == OpenSCADOperator::UNION) {
      if (item.second && !item.second->isEmpty()) filtered.push_back(item);
    } else {
      // Preserve empty/null non-background children for DIFFERENCE and INTERSECTION so that
      // e.g. difference() { empty; cube4; } evaluates to empty rather than cube4.
      if (item.second) {
        filtered.push_back(item);
      } else {
        filtered.emplace_back(item.first, PolySet::createEmpty());
      }
    }
  }
  return applyOperator3D(filtered, op);
}

void SliceEvaluator::applyCSGToChildren(State& state, const AbstractNode& node, OpenSCADOperator op)
{
  const auto& vc = visited_csg_children_[node.index()];
  if (vc.empty()) {
    stored_term_[node.index()] = CSGNode::createEmptySet();
    return;
  }

  std::shared_ptr<CSGNode> t1;
  for (const auto& chnode : vc) {
    std::shared_ptr<CSGNode> t2 = stored_term_[chnode->index()];
    stored_term_.erase(chnode->index());
    if (t2 && !t1) {
      t1 = t2;
    } else if (t2 && t1) {
      std::shared_ptr<CSGNode> t;
      if (t2->isBackground()) {
        t = t1;
        background_nodes_.push_back(t2);
      } else if (t1->isBackground()) {
        t = t2;
        background_nodes_.push_back(t1);
      } else {
        t = CSGOperation::createCSGNode(op, t1, t2);
      }

      switch (op) {
      case OpenSCADOperator::DIFFERENCE:
        if (t != t1 && t1->isHighlight()) {
          t->setHighlight(true);
        } else if (t != t2 && t2->isHighlight()) {
          highlight_nodes_.push_back(t2);
        }
        break;
      case OpenSCADOperator::INTERSECTION:
        if (t && !t->isEmptySet() && t != t1 && t != t2 && t1->isHighlight() && t2->isHighlight()) {
          t->setHighlight(true);
        } else {
          if (t != t1 && t1->isHighlight()) highlight_nodes_.push_back(t1);
          if (t != t2 && t2->isHighlight()) highlight_nodes_.push_back(t2);
        }
        break;
      case OpenSCADOperator::UNION:
        if (t != t1 && t != t2 && t1->isHighlight() && t2->isHighlight()) {
          t->setHighlight(true);
        } else if (t != t1 && t1->isHighlight()) {
          highlight_nodes_.push_back(t1);
          t = t2;
        } else if (t != t2 && t2->isHighlight()) {
          highlight_nodes_.push_back(t2);
          t = t1;
        }
        break;
      default: break;
      }
      t1 = t;
    }
  }
  if (t1) {
    if (node.modinst->isBackground() || state.isBackground()) t1->setBackground(true);
    if (node.modinst->isHighlight() || state.isHighlight()) t1->setHighlight(true);
  }
  stored_term_[node.index()] = t1;
}

std::shared_ptr<const Geometry> SliceEvaluator::evaluateWExtrudeGeometry(const WExtrudeNode& node,
                                                                         const Transform4d& M)
{
  const auto memo_it = geom_memo_.find(node.index());
  if (memo_it != geom_memo_.end()) return memo_it->second;

  Geometry::Geometries base_children;
  for (const auto& ch : node.getChildren()) {
    if (!ch || (ch->modinst && ch->modinst->isBackground())) continue;

    Dim4Analyzer child_analyzer;
    child_analyzer.analyze(*ch);
    if (child_analyzer.is4D(*ch)) {
      LOG(message_group::Error, ch->modinst->location(), tree_.getDocumentPath(),
          "w_extrude() requires 3D child objects (got 4D object).");
      continue;
    }

    auto g = geom_evaluator_.evaluateGeometry(*ch, /*allownef=*/true);
    if (!g || g->isEmpty()) continue;
    if (g->getDimension() != 3) {
      LOG(message_group::Error, ch->modinst->location(), tree_.getDocumentPath(),
          "w_extrude() requires 3D child objects.");
      continue;
    }
    base_children.emplace_back(ch, g);
  }

  auto base3d = applyOperator3D(base_children, OpenSCADOperator::UNION);
  std::shared_ptr<const Geometry> sliced;
  if (base3d && !base3d->isEmpty()) {
    sliced = four::slicePrism(base3d, node.w0, node.w1, M, H_, frame_);
  }
  geom_memo_[node.index()] = sliced;
  return sliced;
}

Response SliceEvaluator::visit(State& state, const AbstractNode& node)
{
  if (state.isPostfix()) {
    if (mode_ == Mode::Geometry) {
      addGeomToParent(state, node, applyGeomToChildren(node, OpenSCADOperator::UNION));
    } else {
      applyCSGToChildren(state, node, OpenSCADOperator::UNION);
      addCSGToParent(state, node);
    }
    node.progress_report();
  }
  return Response::ContinueTraversal;
}

Response SliceEvaluator::visit(State& state, const GroupNode& node)
{
  return visit(state, static_cast<const AbstractNode&>(node));
}

Response SliceEvaluator::lazyEvaluateRoot(State& state, const AbstractNode& node)
{
  if (state.isPrefix() && node.modinst->isBackground()) {
    return Response::PruneTraversal;
  }
  if (state.isPostfix()) {
    Geometry::Geometries geometries;
    const auto it = visited_geom_children_.find(node.index());
    if (it != visited_geom_children_.end()) {
      for (const auto& item : it->second) {
        if (item.first && item.first->modinst && item.first->modinst->isBackground()) continue;
        if (item.second && !item.second->isEmpty()) geometries.push_back(item);
      }
      visited_geom_children_.erase(it);
    }
    if (geometries.size() == 1) {
      geom_root_ = geometries.front().second;
    } else if (geometries.size() > 1) {
      geom_root_ = std::make_shared<GeometryList>(geometries);
    } else {
      geom_root_.reset();
    }
  }
  return Response::ContinueTraversal;
}

Response SliceEvaluator::visit(State& state, const RootNode& node)
{
  if (mode_ == Mode::Geometry && Feature::ExperimentalLazyUnion.is_enabled()) {
    return lazyEvaluateRoot(state, node);
  }
  return visit(state, static_cast<const GroupNode&>(node));
}

Response SliceEvaluator::visit(State& state, const ListNode& node)
{
  if (state.parent()) {
    if (state.isPrefix()) {
      if (node.modinst->isHighlight()) state.setHighlight(true);
      if (node.modinst->isBackground()) {
        state.setBackground(true);
        if (mode_ == Mode::Geometry) return Response::PruneTraversal;
      }
    }
    if (state.isPostfix()) {
      if (mode_ == Mode::Geometry) {
        const auto it = visited_geom_children_.find(node.index());
        if (it != visited_geom_children_.end()) {
          for (const auto& item : it->second) {
            addGeomToParent(state, *item.first, item.second);
          }
          visited_geom_children_.erase(it);
        }
      } else {
        for (const auto& chnode : visited_csg_children_[node.index()]) {
          addCSGToParent(state, *chnode);
        }
        visited_csg_children_.erase(node.index());
      }
    }
    return Response::ContinueTraversal;
  }

  if (mode_ == Mode::Geometry) {
    return lazyEvaluateRoot(state, node);
  }
  return visit(state, static_cast<const AbstractNode&>(node));
}

Response SliceEvaluator::visit(State& state, const AbstractIntersectionNode& node)
{
  if (state.isPostfix()) {
    if (mode_ == Mode::Geometry) {
      addGeomToParent(state, node, applyGeomToChildren(node, OpenSCADOperator::INTERSECTION));
    } else {
      applyCSGToChildren(state, node, OpenSCADOperator::INTERSECTION);
      addCSGToParent(state, node);
    }
    node.progress_report();
  }
  return Response::ContinueTraversal;
}

Response SliceEvaluator::visit(State& state, const CsgOpNode& node)
{
  if (state.isPostfix()) {
    if (mode_ == Mode::Geometry) {
      addGeomToParent(state, node, applyGeomToChildren(node, node.type));
    } else {
      applyCSGToChildren(state, node, node.type);
      addCSGToParent(state, node);
    }
    node.progress_report();
  }
  return Response::ContinueTraversal;
}

Response SliceEvaluator::visit(State& state, const TransformNode& node)
{
  if (state.isPrefix()) {
    const Transform4d localM = node.is4d ? node.matrix4 : four::embed3(node.matrix);
    if (four::containsNonFinite(localM)) {
      LOG(message_group::Warning, node.modinst->location(), tree_.getDocumentPath(),
          "Transformation matrix contains Not-a-Number and/or Infinity - removing object.");
      addEmptyToParent(state, node);
      return Response::PruneTraversal;
    }
    if (std::abs(localM.linear().determinant()) <= 1e-15) {
      addEmptyToParent(state, node);
      return Response::PruneTraversal;
    }
    matrix_stack_.push_back(matrix_stack_.back() * localM);
    if (mode_ == Mode::CSG) {
      if (node.modinst->isHighlight()) state.setHighlight(true);
      if (node.modinst->isBackground()) state.setBackground(true);
    }
  }
  if (state.isPostfix()) {
    matrix_stack_.pop_back();
    if (mode_ == Mode::Geometry) {
      // Children are already sliced directly into frame(H) coordinates; do not transform in 3D.
      addGeomToParent(state, node, applyGeomToChildren(node, OpenSCADOperator::UNION));
    } else {
      applyCSGToChildren(state, node, OpenSCADOperator::UNION);
      addCSGToParent(state, node);
    }
    node.progress_report();
  }
  return Response::ContinueTraversal;
}

Response SliceEvaluator::visit(State& state, const ColorNode& node)
{
  if (state.isPrefix() && mode_ == Mode::CSG) {
    if (!state.color().isValid()) state.setColor(node.color);
  }
  if (state.isPostfix()) {
    if (mode_ == Mode::Geometry) {
      auto geom = applyGeomToChildren(node, OpenSCADOperator::UNION);
      if (geom && (node.color.hasRgb() || node.color.hasAlpha())) {
        auto mutable_geom = geom->copy();
        if (mutable_geom) {
          mutable_geom->setColor(node.color);
          geom = std::shared_ptr<Geometry>(std::move(mutable_geom));
        }
      }
      addGeomToParent(state, node, geom);
    } else {
      applyCSGToChildren(state, node, OpenSCADOperator::UNION);
      addCSGToParent(state, node);
    }
    node.progress_report();
  }
  return Response::ContinueTraversal;
}

Response SliceEvaluator::visit(State& state, const RenderNode& node)
{
  if (mode_ == Mode::CSG) {
    if (state.isPrefix()) {
      auto geom = evaluateSubtreeGeometry(node, matrix_stack_.back(), /*allownef=*/false);
      stored_term_[node.index()] = makeCSGLeaf(state, geom, node);
      addCSGToParent(state, node);
      node.progress_report();
    }
    return Response::PruneTraversal;
  }

  if (state.isPostfix()) {
    auto geom = applyGeomToChildren(node, OpenSCADOperator::UNION);
    if (geom) {
      auto mutable_geom = geom->copy();
      if (mutable_geom) {
        mutable_geom->setConvexity(node.convexity);
        geom = std::shared_ptr<Geometry>(std::move(mutable_geom));
      }
    }
    addGeomToParent(state, node, geom);
    node.progress_report();
  }
  return Response::ContinueTraversal;
}

Response SliceEvaluator::visit(State& state, const Leaf4Node& node)
{
  if (state.isPrefix()) {
    if (mode_ == Mode::Geometry && (node.modinst->isBackground() || state.isBackground())) {
      return Response::PruneTraversal;
    }
    std::shared_ptr<const Geometry> geom;
    const auto memo_it = geom_memo_.find(node.index());
    if (memo_it != geom_memo_.end()) {
      geom = memo_it->second;
    } else {
      geom = node.slice(matrix_stack_.back(), H_, frame_);
      geom_memo_[node.index()] = geom;
    }

    if (mode_ == Mode::Geometry) {
      addGeomToParent(state, node, geom);
    } else {
      stored_term_[node.index()] = makeCSGLeaf(state, geom, node);
      addCSGToParent(state, node);
    }
    node.progress_report();
  }
  return Response::PruneTraversal;
}

Response SliceEvaluator::visit(State& state, const WExtrudeNode& node)
{
  if (state.isPrefix()) {
    if (mode_ == Mode::Geometry && (node.modinst->isBackground() || state.isBackground())) {
      return Response::PruneTraversal;
    }
    const auto geom = evaluateWExtrudeGeometry(node, matrix_stack_.back());
    if (mode_ == Mode::Geometry) {
      addGeomToParent(state, node, geom);
    } else {
      stored_term_[node.index()] = makeCSGLeaf(state, geom, node);
      addCSGToParent(state, node);
    }
    node.progress_report();
  }
  return Response::PruneTraversal;
}

Response SliceEvaluator::handleUnsupported4D(State& state, const AbstractNode& node)
{
  if (state.isPrefix()) {
    if (analyzer_->is4D(node)) {
      LOG(message_group::Error, node.modinst->location(), tree_.getDocumentPath(),
          "%1$s() is not yet supported for 4D objects.", node.name());
    } else if (analyzer_->hasLower(node)) {
      LOG(message_group::Error, node.modinst->location(), tree_.getDocumentPath(),
          "Mixing 2D/3D and 4D objects is not supported.");
    }
    addEmptyToParent(state, node);
  }
  return Response::PruneTraversal;
}

Response SliceEvaluator::visit(State& state, const CgalAdvNode& node)
{
  return handleUnsupported4D(state, node);
}

Response SliceEvaluator::visit(State& state, const ProjectionNode& node)
{
  return handleUnsupported4D(state, node);
}

Response SliceEvaluator::visit(State& state, const OffsetNode& node)
{
  return handleUnsupported4D(state, node);
}

Response SliceEvaluator::visit(State& state, const LinearExtrudeNode& node)
{
  return handleUnsupported4D(state, node);
}

Response SliceEvaluator::visit(State& state, const RotateExtrudeNode& node)
{
  return handleUnsupported4D(state, node);
}

#if defined(ENABLE_EXPERIMENTAL) && defined(ENABLE_CGAL)
Response SliceEvaluator::visit(State& state, const RoofNode& node)
{
  return handleUnsupported4D(state, node);
}
#endif

Response SliceEvaluator::visit(State& state, const LeafNode& node)
{
  if (state.isPrefix()) {
    LOG(message_group::Error, node.modinst->location(), tree_.getDocumentPath(),
        "Mixing 2D/3D and 4D objects is not supported.");
    addEmptyToParent(state, node);
  }
  return Response::PruneTraversal;
}

Response SliceEvaluator::visit(State& state, const TextNode& node)
{
  if (state.isPrefix()) {
    LOG(message_group::Error, node.modinst->location(), tree_.getDocumentPath(),
        "Mixing 2D/3D and 4D objects is not supported.");
    addEmptyToParent(state, node);
  }
  return Response::PruneTraversal;
}

}  // namespace four
