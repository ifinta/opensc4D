#pragma once

#include <string>

#include "core/ModuleInstantiation.h"
#include "core/node.h"
#include "geometry/linalg.h"
#ifdef ENABLE_4D
#include "geometry/four/linalg4.h"
#endif

class TransformNode : public AbstractNode
{
public:
  VISITABLE();
  EIGEN_MAKE_ALIGNED_OPERATOR_NEW
  TransformNode(const ModuleInstantiation *mi, std::string verbose_name);
  std::string toString() const override;
  std::string name() const override;
  std::string verbose_name() const override;
  Transform3d matrix;
#ifdef ENABLE_4D
  // opensc4D: when is4d, matrix4 is the authoritative 5x5 transform and `matrix` holds its
  // xyz block (four::block3), i.e. its action on objects embedded at w=0.
  Transform4d matrix4{Transform4d::Identity()};
  bool is4d{false};
  void setMatrix4(const Transform4d& m);
#endif

private:
  const std::string _name;
};
