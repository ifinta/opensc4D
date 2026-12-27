/*
 *  opensc4D - 4D extension of OpenSCAD
 *
 *  This program is free software; you can redistribute it and/or modify
 *  it under the terms of the GNU General Public License as published by
 *  the Free Software Foundation; either version 2 of the License, or
 *  (at your option) any later version.
 */

#include "geometry/four/Dim4Analyzer.h"

#include "core/Node4.h"
#include "core/TextNode.h"

namespace four {

void Dim4Analyzer::analyze(const AbstractNode& root)
{
  kinds_.clear();
  this->traverse(root);
}

DimKind Dim4Analyzer::kind(const AbstractNode& node) const
{
  const auto it = kinds_.find(node.index());
  if (it == kinds_.end()) return DimKind::Empty;
  return static_cast<DimKind>(it->second);
}

void Dim4Analyzer::propagateToParent(const State& state, uint8_t mask)
{
  if (state.parent() && mask != 0) {
    kinds_[state.parent()->index()] |= mask;
  }
}

Response Dim4Analyzer::visit(State& state, const AbstractNode& node)
{
  if (state.isPrefix()) {
    kinds_.try_emplace(node.index(), static_cast<uint8_t>(DimKind::Empty));
  }
  if (state.isPostfix()) {
    const uint8_t mask = kinds_[node.index()];
    propagateToParent(state, mask);
  }
  return Response::ContinueTraversal;
}

Response Dim4Analyzer::visit(State& state, const LeafNode& node)
{
  if (state.isPrefix()) {
    const uint8_t mask = static_cast<uint8_t>(DimKind::Lower);
    kinds_[node.index()] = mask;
    propagateToParent(state, mask);
  }
  return Response::PruneTraversal;
}

Response Dim4Analyzer::visit(State& state, const TextNode& node)
{
  if (state.isPrefix()) {
    const uint8_t mask = static_cast<uint8_t>(DimKind::Lower);
    kinds_[node.index()] = mask;
    propagateToParent(state, mask);
  }
  return Response::PruneTraversal;
}

Response Dim4Analyzer::visit(State& state, const Leaf4Node& node)
{
  if (state.isPrefix()) {
    const uint8_t mask = static_cast<uint8_t>(DimKind::Four);
    kinds_[node.index()] = mask;
    propagateToParent(state, mask);
  }
  return Response::PruneTraversal;
}

Response Dim4Analyzer::visit(State& state, const WExtrudeNode& node)
{
  if (state.isPrefix()) {
    const uint8_t mask = static_cast<uint8_t>(DimKind::Four);
    kinds_[node.index()] = mask;
    propagateToParent(state, mask);
  }
  // Stop recursion: WExtrudeNode's children are 3D, evaluated by GeometryEvaluator.
  return Response::PruneTraversal;
}

}  // namespace four
