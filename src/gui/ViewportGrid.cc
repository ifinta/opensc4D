/*
 *  opensc4D - 4D extension of OpenSCAD
 *
 *  This program is free software; you can redistribute it and/or modify
 *  it under the terms of the GNU General Public License as published by
 *  the Free Software Foundation; either version 2 of the License, or
 *  (at your option) any later version.
 */

#include "gui/ViewportGrid.h"

#include <QHBoxLayout>
#include <QPainter>
#include <QPixmap>
#include <QVBoxLayout>
#include <array>
#include <cmath>

#include "core/MouseConfig.h"

namespace {

// Returns the signed world-axis label ("X", "-Y", "W", ...) if v aligns with ±e_k within eps,
// or empty string otherwise.
std::string alignedAxisLabel(const Vector4d& v, double eps = 1e-6)
{
  static constexpr const char *kNames[4] = {"X", "Y", "Z", "W"};
  for (int k = 0; k < 4; ++k) {
    if (std::abs(std::abs(v[k]) - 1.0) <= eps && (v.squaredNorm() - v[k] * v[k]) <= eps * eps) {
      return (v[k] < 0.0) ? (std::string("-") + kNames[k]) : std::string(kNames[k]);
    }
  }
  return {};
}

std::array<std::string, 3> frameAxisLabels(const HyperFrame& f)
{
  std::array<std::string, 3> labels;
  for (int c = 0; c < 3; ++c) {
    labels[c] = alignedAxisLabel(f.E.col(c));
    if (labels[c].empty()) {
      return {"u", "v", "t"};
    }
  }
  return labels;
}

std::array<std::string, 3> cutAxisLabels(const CutFrame& c, bool flipView)
{
  std::array<std::string, 3> labels{"", "", ""};
  const Vector4d f0 = flipView ? Vector4d(-c.F.col(0)) : Vector4d(c.F.col(0));
  labels[0] = alignedAxisLabel(f0);
  labels[1] = alignedAxisLabel(c.F.col(1));
  if (labels[0].empty() || labels[1].empty()) {
    return {flipView ? "-u" : "u", "v", ""};
  }
  return labels;
}

QString formatEquation(const Hyperplane4& h)
{
  static constexpr const char *kAxes[4] = {"x", "y", "z", "w"};
  QString lhs;
  for (int k = 0; k < 4; ++k) {
    const double coeff = h.n[k];
    if (std::abs(coeff) < 1e-6) continue;
    const bool is_neg = coeff < 0.0;
    const double mag = std::abs(coeff);
    if (!lhs.isEmpty()) {
      lhs += is_neg ? " − " : " + ";
    } else if (is_neg) {
      lhs += "−";
    }
    if (std::abs(mag - 1.0) <= 1e-6) {
      lhs += kAxes[k];
    } else {
      lhs += QString::number(mag, 'f', 2) + kAxes[k];
    }
  }
  if (lhs.isEmpty()) lhs = "0";
  return QString("%1 = %2").arg(lhs, QString::number(h.d, 'f', 2));
}

QString formatAxesTuple(const std::array<std::string, 3>& labels, int count)
{
  QStringList parts;
  for (int i = 0; i < count; ++i) {
    parts.append(QString::fromStdString(labels[i]));
  }
  return parts.join(",");
}

QWidget *makeHeaderBar(QWidget *parent, QLabel *& outLabel, QCheckBox *extraCheck = nullptr)
{
  auto *bar = new QWidget(parent);
  bar->setSizePolicy(QSizePolicy::Preferred, QSizePolicy::Fixed);
  auto *layout = new QHBoxLayout(bar);
  layout->setContentsMargins(6, 2, 6, 2);
  layout->setSpacing(8);

  outLabel = new QLabel(bar);
  QFont f = outLabel->font();
  f.setBold(true);
  outLabel->setFont(f);
  layout->addWidget(outLabel);
  layout->addStretch(1);

  if (extraCheck) {
    layout->addWidget(extraCheck);
  }
  return bar;
}

}  // namespace

ViewportGrid::ViewportGrid(QGLView *primaryView, QWidget *parent) : QWidget(parent), view1_(primaryView)
{
  auto *rootLayout = new QVBoxLayout(this);
  rootLayout->setContentsMargins(0, 0, 0, 0);
  rootLayout->setSpacing(0);

  mainSplitter_ = new QSplitter(Qt::Vertical, this);
  mainSplitter_->setChildrenCollapsible(false);

  topSplitter_ = new QSplitter(Qt::Horizontal, mainSplitter_);
  topSplitter_->setChildrenCollapsible(false);

  // --- Viewport 1 (reparented existing qglview) ---
  pane1_ = new QWidget(topSplitter_);
  auto *pane1Layout = new QVBoxLayout(pane1_);
  pane1Layout->setContentsMargins(0, 0, 0, 0);
  pane1Layout->setSpacing(0);

  lockCameraCheck_ = new QCheckBox(tr("Lock V1↔V2 camera"), pane1_);
  lockCameraCheck_->setChecked(true);
  header1_ = makeHeaderBar(pane1_, label1_, lockCameraCheck_);
  label1_->setText(tr("V1 — H₁: w = 0 (X,Y,Z)"));
  pane1Layout->addWidget(header1_);

  if (view1_) {
    view1_->setParent(pane1_);
    pane1Layout->addWidget(view1_, 1);
  }

  // --- Viewport 2 (H2 3D slice) ---
  pane2_ = new QWidget(topSplitter_);
  auto *pane2Layout = new QVBoxLayout(pane2_);
  pane2Layout->setContentsMargins(0, 0, 0, 0);
  pane2Layout->setSpacing(0);

  header2_ = makeHeaderBar(pane2_, label2_);
  label2_->setText(tr("V2 — H₂: x = 0 (Y,Z,W)"));
  pane2Layout->addWidget(header2_);

  view2_ = new QGLView(pane2_);
  view2_->setSizePolicy(QSizePolicy::Expanding, QSizePolicy::Expanding);
  view2_->setMinimumSize(100, 80);
  pane2Layout->addWidget(view2_, 1);

  topSplitter_->addWidget(pane1_);
  topSplitter_->addWidget(pane2_);

  // --- Viewport 3 (P = H1 ∩ H2 2D intersection canvas) ---
  pane3_ = new QWidget(mainSplitter_);
  auto *pane3Layout = new QVBoxLayout(pane3_);
  pane3Layout->setContentsMargins(0, 0, 0, 0);
  pane3Layout->setSpacing(0);

  header3_ = makeHeaderBar(pane3_, label3_);
  label3_->setText(tr("V3 — P = H₁ ∩ H₂ (Y,Z)"));
  pane3Layout->addWidget(header3_);

  v3Stack_ = new QStackedWidget(pane3_);
  view3_ = new QGLView(v3Stack_);
  view3_->setSizePolicy(QSizePolicy::Expanding, QSizePolicy::Expanding);
  view3_->setMinimumSize(100, 80);
  v3Stack_->addWidget(view3_);

  parallelLabel_ = new QLabel(tr("H₁ ∥ H₂\n(Hyperplanes are parallel — no 2D plane intersection)"), v3Stack_);
  parallelLabel_->setAlignment(Qt::AlignCenter);
  QFont pf = parallelLabel_->font();
  pf.setPointSize(pf.pointSize() + 2);
  pf.setBold(true);
  parallelLabel_->setFont(pf);
  v3Stack_->addWidget(parallelLabel_);

  v3Stack_->setCurrentIndex(0);
  pane3Layout->addWidget(v3Stack_, 1);

  mainSplitter_->addWidget(topSplitter_);
  mainSplitter_->addWidget(pane3_);

  rootLayout->addWidget(mainSplitter_);

  configureView3As2D();

  if (view1_ && view2_) {
    connect(view1_, &QGLView::cameraChanged, this, [this]() { syncCamera(view1_, view2_); });
    connect(view2_, &QGLView::cameraChanged, this, [this]() { syncCamera(view2_, view1_); });
  }
  connect(lockCameraCheck_, &QCheckBox::toggled, this, [this](bool checked) {
    if (checked) syncV2FromV1IfLocked();
  });

  // Start in classic single-view mode until a 4D root is detected with Experimental4D enabled.
  setFourDMode(false);
}

void ViewportGrid::configureView3As2D()
{
  if (!view3_) return;
  apply2DMouseActionsToView3();
  resetView3();
  connect(view3_, &QGLView::cameraChanged, this, &ViewportGrid::enforceView3TopOrtho);
}

void ViewportGrid::apply2DMouseActionsToView3()
{
  if (!view3_) return;
  using MouseConfig::MouseAction;
  using MouseConfig::ViewAction;
  const auto& arr = MouseConfig::viewActionArrays;

  view3_->setMouseActions(MouseAction::LEFT_CLICK, arr.at(ViewAction::PAN_LR_UD));
  view3_->setMouseActions(MouseAction::MIDDLE_CLICK, arr.at(ViewAction::PAN_FORE_BACK));
  view3_->setMouseActions(MouseAction::RIGHT_CLICK, arr.at(ViewAction::PAN_LR_UD));
  view3_->setMouseActions(MouseAction::SHIFT_LEFT_CLICK, arr.at(ViewAction::NONE));
  view3_->setMouseActions(MouseAction::SHIFT_MIDDLE_CLICK, arr.at(ViewAction::ZOOM));
  view3_->setMouseActions(MouseAction::SHIFT_RIGHT_CLICK, arr.at(ViewAction::ZOOM));
  view3_->setMouseActions(MouseAction::CTRL_LEFT_CLICK, arr.at(ViewAction::PAN_LR_UD));
  view3_->setMouseActions(MouseAction::CTRL_MIDDLE_CLICK, arr.at(ViewAction::PAN_FORE_BACK));
  view3_->setMouseActions(MouseAction::CTRL_RIGHT_CLICK, arr.at(ViewAction::PAN_LR_UD));
  view3_->setMouseActions(MouseAction::CTRL_SHIFT_LEFT_CLICK, arr.at(ViewAction::NONE));
  view3_->setMouseActions(MouseAction::CTRL_SHIFT_MIDDLE_CLICK, arr.at(ViewAction::ZOOM));
  view3_->setMouseActions(MouseAction::CTRL_SHIFT_RIGHT_CLICK, arr.at(ViewAction::ZOOM));
}

void ViewportGrid::enforceView3TopOrtho()
{
  if (!view3_ || enforcing_view3_) return;
  enforcing_view3_ = true;
  if (!view3_->orthoMode()) {
    view3_->setOrthoMode(true);
  }
  const Vector3d topRot(90.0, 0.0, 0.0);
  if ((view3_->cam.object_rot - topRot).cwiseAbs().maxCoeff() > 1e-9) {
    view3_->cam.object_rot = topRot;
  }
  enforcing_view3_ = false;
}

void ViewportGrid::resetView3()
{
  if (!view3_) return;
  enforcing_view3_ = true;
  view3_->resetView();
  view3_->setOrthoMode(true);
  view3_->cam.setVpt(0.0, 0.0, 0.0);
  view3_->cam.object_rot << 90.0, 0.0, 0.0;
  view3_->update();
  enforcing_view3_ = false;
}

void ViewportGrid::setFourDMode(bool active)
{
  four_d_active_ = active;
  if (!active) {
    header1_->hide();
    pane2_->hide();
    pane3_->hide();
    if (view1_) {
      view1_->setAxisLabels({"X", "Y", "Z"});
      view1_->update();
    }
    return;
  }

  header1_->show();
  pane2_->show();
  pane3_->show();

  if (!initialized_splitter_sizes_) {
    topSplitter_->setSizes({500, 500});
    mainSplitter_->setSizes({550, 350});
    initialized_splitter_sizes_ = true;
  }
  syncV2FromV1IfLocked();
}

bool ViewportGrid::isCameraLocked() const
{
  return lockCameraCheck_ && lockCameraCheck_->isChecked();
}

void ViewportGrid::setCameraLocked(bool locked)
{
  if (lockCameraCheck_) {
    lockCameraCheck_->setChecked(locked);
  }
}

void ViewportGrid::syncV2FromV1IfLocked()
{
  if (view1_ && view2_ && isCameraLocked() && four_d_active_) {
    syncCamera(view1_, view2_);
  }
}

void ViewportGrid::syncCamera(QGLView *src, QGLView *dst)
{
  if (!src || !dst || syncing_camera_ || !four_d_active_ || !isCameraLocked()) return;
  syncing_camera_ = true;
  dst->cam.object_rot = src->cam.object_rot;
  dst->cam.object_trans = src->cam.object_trans;
  dst->cam.viewer_distance = src->cam.viewer_distance;
  dst->cam.fov = src->cam.fov;
  dst->cam.projection = src->cam.projection;
  dst->update();
  syncing_camera_ = false;
}

void ViewportGrid::setParallel(bool parallel)
{
  is_parallel_ = parallel;
  if (v3Stack_) {
    v3Stack_->setCurrentIndex(parallel ? 1 : 0);
  }
}

QString ViewportGrid::updateHyperplaneInfo(const Hyperplane4& h1, const Hyperplane4& h2,
                                           const four::V3CutParams& v3)
{
  const HyperFrame f1 = four::frame(h1);
  const HyperFrame f2 = four::frame(h2);
  const auto cut = four::cutFrame(h1, h2);

  const auto labels1 = frameAxisLabels(f1);
  const auto labels2 = frameAxisLabels(f2);
  if (view1_) {
    view1_->setAxisLabels(labels1);
    view1_->update();
  }
  if (view2_) {
    view2_->setAxisLabels(labels2);
    view2_->update();
  }

  const QString eq1 = formatEquation(h1);
  const QString eq2 = formatEquation(h2);
  const QString ax1 = formatAxesTuple(labels1, 3);
  const QString ax2 = formatAxesTuple(labels2, 3);

  label1_->setText(tr("V1 — H₁: %1  (%2)").arg(eq1, ax1));
  label2_->setText(tr("V2 — H₂: %1  (%2)").arg(eq2, ax2));

  if (cut.has_value()) {
    const bool effFlip = v3.effectiveFlipView();
    const double effOff = v3.effectiveOffset();
    const auto labels3 = cutAxisLabels(*cut, effFlip);
    if (view3_) {
      view3_->setAxisLabels(labels3);
      view3_->update();
    }
    const QString ax3 = formatAxesTuple(labels3, 2);
    const QString srcName = (v3.effectiveSource() == four::CutSource::H1) ? tr("H₁") : tr("H₂");
    const QString portalTag = v3.crossOver ? QString::fromUtf8(" ⇄") : QString();
    const double dispOff = (std::abs(effOff) < 5e-4) ? 0.0 : effOff;
    const QString offText =
      QString("%1%2").arg(dispOff >= 0.0 ? "+" : "", QString::number(dispOff, 'f', 2));
    const QString flipTag = effFlip ? tr(", flipped") : QString();

    label3_->setText(tr("V3 — P = H₁ ∩ H₂  [in %1%2, offset = %3%4]  (%5)")
                       .arg(srcName, portalTag, offText, flipTag, ax3));
    setParallel(false);
    return tr("H₁: %1 [%2]  |  H₂: %3 [%4]  |  V3 (%5%6, off %7%8): [%9]")
      .arg(eq1, ax1, eq2, ax2, srcName, portalTag, offText, flipTag, ax3);
  }

  label3_->setText(tr("V3 — P = H₁ ∩ H₂  (parallel)"));
  setParallel(true);
  return tr("H₁: %1 [%2]  |  H₂: %3 [%4]  |  H₁ ∥ H₂").arg(eq1, ax1, eq2, ax2);
}

void ViewportGrid::forEachView(const std::function<void(QGLView *)>& fn)
{
  if (view1_) fn(view1_);
  if (view2_) fn(view2_);
  if (view3_) fn(view3_);
}

void ViewportGrid::forEach3DView(const std::function<void(QGLView *)>& fn)
{
  if (view1_) fn(view1_);
  if (view2_) fn(view2_);
}

QImage ViewportGrid::grabMovieFrame(four::MovieView view)
{
  switch (view) {
  case four::MovieView::V1:
    if (view1_) {
      view1_->repaint();
      return view1_->grabFramebuffer();
    }
    return {};
  case four::MovieView::V2:
    if (view2_) {
      view2_->repaint();
      return view2_->grabFramebuffer();
    }
    return {};
  case four::MovieView::V3:
    if (is_parallel_ && v3Stack_) {
      v3Stack_->repaint();
      return v3Stack_->grab().toImage();
    }
    if (view3_) {
      view3_->repaint();
      return view3_->grabFramebuffer();
    }
    return {};
  case four::MovieView::All:
  default: {
    if (view1_) view1_->repaint();
    if (view2_) view2_->repaint();
    if (!is_parallel_ && view3_) view3_->repaint();
    this->repaint();

    const QPixmap basePix = this->grab();
    QImage composite = basePix.toImage().convertToFormat(QImage::Format_ARGB32_Premultiplied);
    composite.setDevicePixelRatio(basePix.devicePixelRatio());

    QPainter painter(&composite);
    auto drawGL = [&](QGLView *v) {
      if (!v || !v->isVisible()) return;
      QImage fb = v->grabFramebuffer();
      if (fb.isNull()) return;
      fb.setDevicePixelRatio(v->devicePixelRatioF());
      painter.drawImage(v->mapTo(this, QPoint(0, 0)), fb);
    };
    drawGL(view1_);
    drawGL(view2_);
    if (!is_parallel_) drawGL(view3_);
    painter.end();
    return composite;
  }
  }
}
