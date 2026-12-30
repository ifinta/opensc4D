/*
 *  opensc4D - 4D extension of OpenSCAD
 *
 *  This program is free software; you can redistribute it and/or modify
 *  it under the terms of the GNU General Public License as published by
 *  the Free Software Foundation; either version 2 of the License, or
 *  (at your option) any later version.
 */

#pragma once

#include "gui/QGLView.h"

#include <QCheckBox>
#include <QImage>
#include <QLabel>
#include <QSplitter>
#include <QStackedWidget>
#include <QString>
#include <QWidget>
#include <functional>

#include "geometry/four/PlaneCut4.h"
#include "geometry/four/linalg4.h"

// Container hosting the classic primary QGLView (reparented once at startup as Viewport 1)
// alongside Viewport 2 (H2 3D slice) and Viewport 3 (P = H1 ∩ H2 2D ortho intersection canvas).
// When 4D mode is inactive, only view1 fills the widget so classic single-view mode is unchanged.
class ViewportGrid : public QWidget
{
  Q_OBJECT

public:
  explicit ViewportGrid(QGLView *primaryView, QWidget *parent = nullptr);
  ~ViewportGrid() override = default;

  [[nodiscard]] QGLView *view1() const { return view1_; }
  [[nodiscard]] QGLView *view2() const { return view2_; }
  [[nodiscard]] QGLView *view3() const { return view3_; }

  void setFourDMode(bool active);
  [[nodiscard]] bool isFourDMode() const { return four_d_active_; }

  [[nodiscard]] bool isCameraLocked() const;
  void setCameraLocked(bool locked);
  void syncV2FromV1IfLocked();

  void setParallel(bool parallel);
  [[nodiscard]] bool isParallel() const { return is_parallel_; }

  void resetView3();
  void apply2DMouseActionsToView3();

  // Updates pane titles, per-view axis labels, parallel indicator, and returns a compact
  // status-bar summary string for the current (H1, H2, V3 cut) state.
  QString updateHyperplaneInfo(const Hyperplane4& h1, const Hyperplane4& h2,
                               const four::V3CutParams& v3 = {});

  // Captures either a single viewport's framebuffer or a composite of all three panes + headers.
  QImage grabMovieFrame(four::MovieView view);

  void forEachView(const std::function<void(QGLView *)>& fn);
  void forEach3DView(const std::function<void(QGLView *)>& fn);

private:
  void configureView3As2D();
  void enforceView3TopOrtho();
  void syncCamera(QGLView *src, QGLView *dst);

  QGLView *view1_{nullptr};
  QGLView *view2_{nullptr};
  QGLView *view3_{nullptr};

  QSplitter *mainSplitter_{nullptr};
  QSplitter *topSplitter_{nullptr};

  QWidget *pane1_{nullptr};
  QWidget *header1_{nullptr};
  QLabel *label1_{nullptr};
  QCheckBox *lockCameraCheck_{nullptr};

  QWidget *pane2_{nullptr};
  QWidget *header2_{nullptr};
  QLabel *label2_{nullptr};

  QWidget *pane3_{nullptr};
  QWidget *header3_{nullptr};
  QLabel *label3_{nullptr};
  QStackedWidget *v3Stack_{nullptr};
  QLabel *parallelLabel_{nullptr};

  bool four_d_active_{false};
  bool initialized_splitter_sizes_{false};
  bool syncing_camera_{false};
  bool enforcing_view3_{false};
  bool is_parallel_{false};
};
