/*
 *  opensc4D - 4D extension of OpenSCAD
 *
 *  This program is free software; you can redistribute it and/or modify
 *  it under the terms of the GNU General Public License as published by
 *  the Free Software Foundation; either version 2 of the License, or
 *  (at your option) any later version.
 */

#pragma once

#include <QObject>
#include <QThread>
#include <QTimer>
#include <memory>
#include <optional>

#include "geometry/Geometry.h"
#include "geometry/Polygon2d.h"
#include "geometry/four/Dim4Analyzer.h"
#include "geometry/four/PlaneCut4.h"
#include "geometry/four/linalg4.h"

class AbstractNode;
class GeometryEvaluator;
class Tree;

// Runs F6 4D slicing (H1, H2, and P = H1 ∩ H2 cut) on a worker thread with a 150 ms debounce
// for interactive slider drags. Lives on the GUI thread so timer and cache invalidation stay safe.
class Slice4Worker : public QObject
{
  Q_OBJECT

public:
  EIGEN_MAKE_ALIGNED_OPERATOR_NEW

  explicit Slice4Worker(QObject *parent = nullptr);
  ~Slice4Worker() override;

  // Starts an immediate job (used by F6 Render when GuiLocker is already held by MainWindow).
  void startImmediate(const Tree& tree, const Hyperplane4& h1, const Hyperplane4& h2,
                      const four::V3CutParams& v3 = {}, bool clearMemo = false);

  // Coalesces rapid hyperplane / V3 cut edits behind a single-shot debounce timer.
  // Emits jobAboutToStart() synchronously on the GUI thread right before dispatching.
  void requestDebounced(const Tree& tree, const Hyperplane4& h1, const Hyperplane4& h2,
                        const four::V3CutParams& v3 = {}, int debounceMs = 150);

  void clearCache();
  [[nodiscard]] bool isRunning() const { return running_; }

signals:
  void jobAboutToStart();
  void done(std::shared_ptr<const Geometry> g1, std::shared_ptr<const Geometry> g2,
            std::shared_ptr<const Polygon2d> poly2d);

private slots:
  void onDebounceTimeout();
  void onWorkerFinished(std::shared_ptr<const Geometry> g1, std::shared_ptr<const Geometry> g2,
                        std::shared_ptr<const Polygon2d> poly2d);

private:
  void launchJob(std::shared_ptr<const AbstractNode> root, const std::string& docPath,
                 const Hyperplane4& h1, const Hyperplane4& h2, const four::V3CutParams& v3,
                 bool clearMemo);

  class Runner;

  QThread *thread_{nullptr};
  Runner *runner_{nullptr};
  QTimer debounce_timer_;

  // Persistent evaluation state owned by worker execution while running_ is true.
  std::shared_ptr<const AbstractNode> cached_root_;
  std::unique_ptr<Tree> cached_tree_;
  std::unique_ptr<GeometryEvaluator> cached_geom_eval_;
  four::Dim4Analyzer cached_analyzer_;

  std::optional<Hyperplane4> last_h1_;
  std::shared_ptr<const Geometry> last_g1_;
  std::optional<Hyperplane4> last_h2_;
  std::shared_ptr<const Geometry> last_g2_;

  bool running_{false};
  bool pending_clear_cache_{false};

  bool has_pending_{false};
  std::shared_ptr<const AbstractNode> pending_root_;
  std::string pending_doc_path_;
  Hyperplane4 pending_h1_;
  Hyperplane4 pending_h2_;
  four::V3CutParams pending_v3_{};
};
