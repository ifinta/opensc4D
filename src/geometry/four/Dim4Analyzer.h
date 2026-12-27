/*
 *  opensc4D - 4D extension of OpenSCAD
 *
 *  This program is free software; you can redistribute it and/or modify
 *  it under the terms of the GNU General Public License as published by
 *  the Free Software Foundation; either version 2 of the License, or
 *  (at your option) any later version.
 */

#pragma once

#include <cstdint>
#include <unordered_map>

#include "core/NodeVisitor.h"
#include "core/node.h"

namespace four {

// Bitmask classifying the dimensionality of nodes inside a subtree.
enum class DimKind : uint8_t {
  Empty = 0,
  Lower = 1,  // 2D/3D geometry
  Four = 2,   // 4D geometry
  Mixed = 3,  // both Lower and Four
};

// Single-pass node traversal marking which subtrees contain 4D geometry.
// Recursion stops at WExtrudeNode (its children are 3D, while WExtrudeNode itself is 4D).
class Dim4Analyzer : public NodeVisitor
{
public:
  Dim4Analyzer() = default;

  void analyze(const AbstractNode& root);

  [[nodiscard]] DimKind kind(const AbstractNode& node) const;
  [[nodiscard]] bool is4D(const AbstractNode& node) const
  {
    return (static_cast<uint8_t>(kind(node)) & static_cast<uint8_t>(DimKind::Four)) != 0;
  }
  [[nodiscard]] bool hasLower(const AbstractNode& node) const
  {
    return (static_cast<uint8_t>(kind(node)) & static_cast<uint8_t>(DimKind::Lower)) != 0;
  }
  [[nodiscard]] bool isMixed(const AbstractNode& node) const { return kind(node) == DimKind::Mixed; }

  Response visit(State& state, const AbstractNode& node) override;
  Response visit(State& state, const LeafNode& node) override;
  Response visit(State& state, const TextNode& node) override;
  Response visit(State& state, const Leaf4Node& node) override;
  Response visit(State& state, const WExtrudeNode& node) override;

private:
  void propagateToParent(const State& state, uint8_t mask);

  std::unordered_map<int, uint8_t> kinds_;
};

}  // namespace four
