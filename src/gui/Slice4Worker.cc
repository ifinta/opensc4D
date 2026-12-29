/*
 *  opensc4D - 4D extension of OpenSCAD
 *
 *  This program is free software; you can redistribute it and/or modify
 *  it under the terms of the GNU General Public License as published by
 *  the Free Software Foundation; either version 2 of the License, or
 *  (at your option) any later version.
 */

#include "gui/Slice4Worker.h"

#include <QMetaObject>
#include <cmath>
#include <exception>
#include <memory>
#include <string>
#include <utility>

#include "core/Tree.h"
#include "core/node.h"
#include "core/progress.h"
#include "geometry/GeometryEvaluator.h"
#include "geometry/four/PlaneCut4.h"
#include "geometry/four/SliceEvaluator.h"
#include "gui/MainWindow.h"
#include "utils/exceptions.h"
#include "utils/printutils.h"
#ifdef ENABLE_MANIFOLD
#include "geometry/manifold/ManifoldGeometry.h"
#endif

namespace {

constexpr int kDebounceMs = 150;

bool sameHyperplane(const std::optional<Hyperplane4>& a, const Hyperplane4& b)
{
  if (!a.has_value()) return false;
  return (a->n - b.n).cwiseAbs().maxCoeff() <= 1e-12 && std::abs(a->d - b.d) <= 1e-12;
}

void finalizeManifold(const std::shared_ptr<const Geometry>& geom, const char *label)
{
#ifdef ENABLE_MANIFOLD
  if (auto manifold = std::dynamic_pointer_cast<const ManifoldGeometry>(geom)) {
    // Calling Status() forces manifold evaluation on the worker thread.
    if (manifold->getManifold().Status() != manifold::Manifold::Error::NoError) {
      LOG(message_group::Error, "Rendering %1$s cancelled due to unknown manifold error.", label);
    }
  }
#else
  (void)geom;
  (void)label;
#endif
}

}  // namespace

class Slice4Worker::Runner : public QObject
{
  Q_OBJECT

public:
  explicit Runner(Slice4Worker *owner) : owner_(owner) {}

public slots:
  void execute(std::shared_ptr<const AbstractNode> root, std::string docPath, Hyperplane4 h1,
               Hyperplane4 h2, four::V3CutParams v3, bool clearMemo)
  {
    std::shared_ptr<const Geometry> g1;
    std::shared_ptr<const Geometry> g2;
    std::shared_ptr<const Polygon2d> poly2d;

    try {
      if (root) {
        const bool needRebuild = clearMemo || owner_->cached_root_ != root || !owner_->cached_tree_ ||
                                 !owner_->cached_geom_eval_;
        if (needRebuild) {
          owner_->cached_root_ = root;
          owner_->cached_tree_ = std::make_unique<Tree>(root, docPath);
          owner_->cached_geom_eval_ = std::make_unique<GeometryEvaluator>(*owner_->cached_tree_);
          owner_->cached_analyzer_.analyze(*root);
          owner_->last_h1_.reset();
          owner_->last_g1_.reset();
          owner_->last_h2_.reset();
          owner_->last_g2_.reset();
        }

        const bool reuse1 = !needRebuild && sameHyperplane(owner_->last_h1_, h1);
        const bool reuse2 = !needRebuild && sameHyperplane(owner_->last_h2_, h2);

        if (reuse1 && reuse2) {
          // Only V3 cut parameters changed: reuse both 3D slices without re-evaluating the 4D tree.
          g1 = owner_->last_g1_;
          g2 = owner_->last_g2_;
        } else {
          four::SliceEvaluator eval(*owner_->cached_tree_, *owner_->cached_geom_eval_,
                                    owner_->cached_analyzer_);

          if (reuse1) {
            g1 = owner_->last_g1_;
          } else {
            g1 = eval.evaluateGeometry(*root, h1, /*allownef=*/true);
            finalizeManifold(g1, "H1");
            owner_->last_h1_ = h1;
            owner_->last_g1_ = g1;
          }

          if (reuse2) {
            g2 = owner_->last_g2_;
          } else {
            g2 = eval.evaluateGeometry(*root, h2, /*allownef=*/true);
            finalizeManifold(g2, "H2");
            owner_->last_h2_ = h2;
            owner_->last_g2_ = g2;
          }
        }

        poly2d = four::cutSlice(g1, g2, h1, h2, v3.effectiveSource(), v3.offset, v3.flipView);
      }
    } catch (const ProgressCancelException&) {
      LOG("4D rendering cancelled.");
    } catch (const HardWarningException&) {
      LOG("4D rendering cancelled on first warning.");
    } catch (const std::exception& e) {
      LOG(message_group::Error, "4D rendering cancelled by exception %1$s", e.what());
    } catch (...) {
      LOG(message_group::Error, "4D rendering cancelled by unknown exception.");
    }

    emit finished(g1, g2, poly2d);
  }

signals:
  void finished(std::shared_ptr<const Geometry> g1, std::shared_ptr<const Geometry> g2,
                std::shared_ptr<const Polygon2d> poly2d);

private:
  Slice4Worker *owner_;
};

Slice4Worker::Slice4Worker(QObject *parent) : QObject(parent)
{
  qRegisterMetaType<std::shared_ptr<const Polygon2d>>();

  debounce_timer_.setSingleShot(true);
  debounce_timer_.setInterval(kDebounceMs);
  connect(&debounce_timer_, &QTimer::timeout, this, &Slice4Worker::onDebounceTimeout);

  thread_ = new QThread(this);
  if (thread_->stackSize() < 1024 * 1024) thread_->setStackSize(1024 * 1024);

  runner_ = new Runner(this);
  runner_->moveToThread(thread_);
  connect(thread_, &QThread::finished, runner_, &QObject::deleteLater);
  connect(runner_, &Runner::finished, this, &Slice4Worker::onWorkerFinished, Qt::QueuedConnection);
  thread_->start();
}

Slice4Worker::~Slice4Worker()
{
  debounce_timer_.stop();
  has_pending_ = false;
  if (thread_) {
    thread_->quit();
    thread_->wait();
  }
}

void Slice4Worker::startImmediate(const Tree& tree, const Hyperplane4& h1, const Hyperplane4& h2,
                                  const four::V3CutParams& v3, bool clearMemo)
{
  debounce_timer_.stop();
  has_pending_ = false;
  if (!tree.root()) return;

  if (running_) {
    has_pending_ = true;
    pending_root_ = tree.root();
    pending_doc_path_ = tree.getDocumentPath();
    pending_h1_ = h1;
    pending_h2_ = h2;
    pending_v3_ = v3;
    if (clearMemo) pending_clear_cache_ = true;
    return;
  }

  launchJob(tree.root(), tree.getDocumentPath(), h1, h2, v3, clearMemo || pending_clear_cache_);
  pending_clear_cache_ = false;
}

void Slice4Worker::requestDebounced(const Tree& tree, const Hyperplane4& h1, const Hyperplane4& h2,
                                    const four::V3CutParams& v3, int debounceMs)
{
  if (!tree.root()) return;
  has_pending_ = true;
  pending_root_ = tree.root();
  pending_doc_path_ = tree.getDocumentPath();
  pending_h1_ = h1;
  pending_h2_ = h2;
  pending_v3_ = v3;
  debounce_timer_.start(debounceMs);
}

void Slice4Worker::clearCache()
{
  if (running_) {
    pending_clear_cache_ = true;
    return;
  }
  cached_root_.reset();
  cached_tree_.reset();
  cached_geom_eval_.reset();
  last_h1_.reset();
  last_g1_.reset();
  last_h2_.reset();
  last_g2_.reset();
}

void Slice4Worker::onDebounceTimeout()
{
  if (!has_pending_) return;
  if (running_ || GuiLocker::isLocked()) {
    debounce_timer_.start(50);
    return;
  }

  const auto root = pending_root_;
  const auto docPath = pending_doc_path_;
  const auto h1 = pending_h1_;
  const auto h2 = pending_h2_;
  const auto v3 = pending_v3_;
  const bool clearMemo = pending_clear_cache_;
  has_pending_ = false;
  pending_clear_cache_ = false;

  emit jobAboutToStart();
  launchJob(root, docPath, h1, h2, v3, clearMemo);
}

void Slice4Worker::launchJob(std::shared_ptr<const AbstractNode> root, const std::string& docPath,
                             const Hyperplane4& h1, const Hyperplane4& h2,
                             const four::V3CutParams& v3, bool clearMemo)
{
  running_ = true;
  QMetaObject::invokeMethod(
    runner_,
    [runner = runner_, root = std::move(root), docPath, h1, h2, v3, clearMemo]() {
      runner->execute(root, docPath, h1, h2, v3, clearMemo);
    },
    Qt::QueuedConnection);
}

void Slice4Worker::onWorkerFinished(std::shared_ptr<const Geometry> g1,
                                    std::shared_ptr<const Geometry> g2,
                                    std::shared_ptr<const Polygon2d> poly2d)
{
  running_ = false;
  if (pending_clear_cache_ && !has_pending_) {
    clearCache();
    pending_clear_cache_ = false;
  }

  emit done(std::move(g1), std::move(g2), std::move(poly2d));

  if (has_pending_ && !debounce_timer_.isActive()) {
    debounce_timer_.start(0);
  }
}

#include "Slice4Worker.moc"
