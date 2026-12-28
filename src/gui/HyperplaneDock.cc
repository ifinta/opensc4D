/*
 *  opensc4D - 4D extension of OpenSCAD
 *
 *  This program is free software; you can redistribute it and/or modify
 *  it under the terms of the GNU General Public License as published by
 *  the Free Software Foundation; either version 2 of the License, or
 *  (at your option) any later version.
 */

#include "gui/HyperplaneDock.h"

#include <QGridLayout>
#include <QGroupBox>
#include <QHBoxLayout>
#include <QPushButton>
#include <QScrollArea>
#include <QVBoxLayout>
#include <algorithm>
#include <cmath>

#include "openscad.h"

namespace {

constexpr int kSliderHalfSteps = 1000;

QString formatHyperplaneEquation(const Hyperplane4& h)
{
  static constexpr const char *kAxes[4] = {"x", "y", "z", "w"};
  QString lhs;
  for (int k = 0; k < 4; ++k) {
    const double coeff = h.n[k];
    if (std::abs(coeff) < 1e-6) continue;
    const bool neg = coeff < 0.0;
    const double mag = std::abs(coeff);
    if (!lhs.isEmpty()) lhs += neg ? " − " : " + ";
    else if (neg) lhs += "−";
    if (std::abs(mag - 1.0) <= 1e-6) lhs += kAxes[k];
    else lhs += QString::number(mag, 'f', 3) + kAxes[k];
  }
  if (lhs.isEmpty()) lhs = "0";
  return QString("%1 = %2").arg(lhs, QString::number(h.d, 'f', 3));
}

QDoubleSpinBox *makeNormalSpin(QWidget *parent)
{
  auto *sb = new QDoubleSpinBox(parent);
  sb->setRange(-1000.0, 1000.0);
  sb->setDecimals(4);
  sb->setSingleStep(0.1);
  return sb;
}

}  // namespace

HyperplaneDock::HyperplaneDock(QWidget *parent) : Dock(parent)
{
  setObjectName("hyperplaneDock");

  if (const Hyperplane4 *h = commandline_h1()) h1_ = *h;
  if (const Hyperplane4 *h = commandline_h2()) h2_ = *h;

  auto *scroll = new QScrollArea(this);
  scroll->setWidgetResizable(true);
  scroll->setFrameShape(QFrame::NoFrame);

  auto *content = new QWidget(scroll);
  auto *layout = new QVBoxLayout(content);
  layout->setContentsMargins(6, 6, 6, 6);
  layout->setSpacing(8);

  layout->addWidget(buildEditorBox(tr("Hyperplane H₁ (Viewport 1)"), 0, ed1_));
  layout->addWidget(buildEditorBox(tr("Hyperplane H₂ (Viewport 2)"), 1, ed2_));

  parallelWarning_ =
    new QLabel(tr("⚠ H₁ ∥ H₂: Hyperplanes are parallel (no 2D plane intersection)"), content);
  parallelWarning_->setWordWrap(true);
  parallelWarning_->setStyleSheet("color: #c0392b; font-weight: bold;");
  parallelWarning_->hide();
  layout->addWidget(parallelWarning_);

  auto *resetBtn = new QPushButton(tr("Reset Defaults (H₁: w=0, H₂: x=0)"), content);
  connect(resetBtn, &QPushButton::clicked, this, &HyperplaneDock::resetDefaults);
  layout->addWidget(resetBtn);

  layout->addStretch(1);

  scroll->setWidget(content);
  setWidget(scroll);

  updating_ui_ = true;
  writeEditorFromHyperplane(ed1_, h1_);
  writeEditorFromHyperplane(ed2_, h2_);
  updating_ui_ = false;
  updateStatusLabels();
}

QWidget *HyperplaneDock::buildEditorBox(const QString& title, int which, Editor& ed)
{
  auto *box = new QGroupBox(title, this);
  auto *vbox = new QVBoxLayout(box);
  vbox->setSpacing(6);

  // Normal components (nx, ny, nz, nw)
  auto *nGrid = new QGridLayout();
  static constexpr const char *kLabels[4] = {"nₓ", "nᵧ", "n_z", "n_w"};
  for (int k = 0; k < 4; ++k) {
    nGrid->addWidget(new QLabel(QString::fromUtf8(kLabels[k]), box), 0, k);
    ed.n[k] = makeNormalSpin(box);
    nGrid->addWidget(ed.n[k], 1, k);
    connect(ed.n[k], QOverload<double>::of(&QDoubleSpinBox::valueChanged), this,
            [this, which](double) { onEditorChanged(which); });
  }
  vbox->addLayout(nGrid);

  // Signed distance d (spinbox + range + slider)
  auto *dRow = new QHBoxLayout();
  dRow->addWidget(new QLabel(tr("d:"), box));
  ed.dSpin = new QDoubleSpinBox(box);
  ed.dSpin->setRange(-10000.0, 10000.0);
  ed.dSpin->setDecimals(3);
  ed.dSpin->setSingleStep(0.05);
  dRow->addWidget(ed.dSpin, 1);

  dRow->addWidget(new QLabel(tr("±Range:"), box));
  ed.dRange = new QDoubleSpinBox(box);
  ed.dRange->setRange(0.1, 10000.0);
  ed.dRange->setDecimals(1);
  ed.dRange->setSingleStep(1.0);
  ed.dRange->setValue(5.0);
  dRow->addWidget(ed.dRange);
  vbox->addLayout(dRow);

  ed.dSlider = new QSlider(Qt::Horizontal, box);
  ed.dSlider->setRange(-kSliderHalfSteps, kSliderHalfSteps);
  ed.dSlider->setValue(0);
  vbox->addWidget(ed.dSlider);

  connect(ed.dSpin, QOverload<double>::of(&QDoubleSpinBox::valueChanged), this,
          [this, which](double) { onEditorChanged(which); });
  connect(ed.dSlider, &QSlider::valueChanged, this, [this, which](int) { syncSpinFromSlider(which); });
  connect(ed.dRange, QOverload<double>::of(&QDoubleSpinBox::valueChanged), this, [this, which](double) {
    if (updating_ui_) return;
    updating_ui_ = true;
    syncSliderFromSpin(which == 0 ? ed1_ : ed2_);
    updating_ui_ = false;
  });

  // Equation readout + Normalize button
  auto *eqRow = new QHBoxLayout();
  ed.equationLabel = new QLabel(box);
  ed.equationLabel->setWordWrap(true);
  eqRow->addWidget(ed.equationLabel, 1);
  auto *normBtn = new QPushButton(tr("Normalize"), box);
  connect(normBtn, &QPushButton::clicked, this, [this, which]() { normalizeEditor(which); });
  eqRow->addWidget(normBtn);
  vbox->addLayout(eqRow);

  // Quick axis presets
  auto *presetRow = new QHBoxLayout();
  static constexpr const char *kPresetNames[4] = {"w=0", "x=0", "y=0", "z=0"};
  static constexpr int kPresetAxes[4] = {3, 0, 1, 2};
  for (int i = 0; i < 4; ++i) {
    auto *btn = new QPushButton(kPresetNames[i], box);
    const int axis = kPresetAxes[i];
    connect(btn, &QPushButton::clicked, this, [this, which, axis]() { applyPresetAxis(which, axis); });
    presetRow->addWidget(btn);
  }
  vbox->addLayout(presetRow);

  // Tilt preset
  auto *tiltRow = new QHBoxLayout();
  tiltRow->addWidget(new QLabel(tr("Tilt:"), box));
  ed.tiltPlane = new QComboBox(box);
  ed.tiltPlane->addItems({"xw", "yw", "zw", "xy", "xz", "yz"});
  ed.tiltPlane->setCurrentText("xw");
  tiltRow->addWidget(ed.tiltPlane);

  ed.tiltAngle = new QDoubleSpinBox(box);
  ed.tiltAngle->setRange(-180.0, 180.0);
  ed.tiltAngle->setDecimals(1);
  ed.tiltAngle->setSingleStep(5.0);
  ed.tiltAngle->setSuffix(QString::fromUtf8("°"));
  ed.tiltAngle->setValue(30.0);
  tiltRow->addWidget(ed.tiltAngle);

  auto *tiltBtn = new QPushButton(tr("Tilt"), box);
  connect(tiltBtn, &QPushButton::clicked, this, [this, which]() { applyTiltPreset(which); });
  tiltRow->addWidget(tiltBtn);
  vbox->addLayout(tiltRow);

  return box;
}

void HyperplaneDock::setHyperplanes(const Hyperplane4& h1, const Hyperplane4& h2, bool emitSignal)
{
  if (const auto nh1 = Hyperplane4::make(h1.n, h1.d)) h1_ = *nh1;
  if (const auto nh2 = Hyperplane4::make(h2.n, h2.d)) h2_ = *nh2;

  updating_ui_ = true;
  writeEditorFromHyperplane(ed1_, h1_);
  writeEditorFromHyperplane(ed2_, h2_);
  updating_ui_ = false;
  updateStatusLabels();

  if (emitSignal) {
    emit hyperplanesChanged(h1_, h2_);
  }
}

void HyperplaneDock::writeEditorFromHyperplane(Editor& ed, const Hyperplane4& h)
{
  for (int k = 0; k < 4; ++k) {
    ed.n[k]->setValue(h.n[k]);
  }
  ed.dSpin->setValue(h.d);
  syncSliderFromSpin(ed);
}

void HyperplaneDock::syncSliderFromSpin(Editor& ed)
{
  const double d = ed.dSpin->value();
  double range = ed.dRange->value();
  if (std::abs(d) > range) {
    range = std::min(10000.0, std::ceil(std::abs(d)));
    ed.dRange->setValue(range);
  }
  const int pos = std::clamp(static_cast<int>(std::llround((d / range) * kSliderHalfSteps)),
                             -kSliderHalfSteps, kSliderHalfSteps);
  ed.dSlider->setValue(pos);
}

void HyperplaneDock::syncSpinFromSlider(int which)
{
  if (updating_ui_) return;
  Editor& ed = (which == 0) ? ed1_ : ed2_;
  const double range = ed.dRange->value();
  const double d = (static_cast<double>(ed.dSlider->value()) / kSliderHalfSteps) * range;
  updating_ui_ = true;
  ed.dSpin->setValue(d);
  updating_ui_ = false;
  onEditorChanged(which);
}

void HyperplaneDock::onEditorChanged(int which)
{
  if (updating_ui_) return;
  Editor& ed = (which == 0) ? ed1_ : ed2_;
  Hyperplane4& target = (which == 0) ? h1_ : h2_;

  const Vector4d raw_n(ed.n[0]->value(), ed.n[1]->value(), ed.n[2]->value(), ed.n[3]->value());
  const double len = raw_n.norm();
  if (!std::isfinite(len) || len <= 0.0) {
    ed.equationLabel->setText(tr("Invalid normal (|n| = 0)"));
    ed.equationLabel->setStyleSheet("color: #c0392b; font-weight: bold;");
    return;
  }

  // Treat dSpin directly as the signed distance from the origin so tilting n preserves d.
  target.n = raw_n / len;
  target.d = ed.dSpin->value();

  updating_ui_ = true;
  syncSliderFromSpin(ed);
  updating_ui_ = false;

  updateStatusLabels();
  emit hyperplanesChanged(h1_, h2_);
}

void HyperplaneDock::normalizeEditor(int which)
{
  Editor& ed = (which == 0) ? ed1_ : ed2_;
  const Vector4d raw_n(ed.n[0]->value(), ed.n[1]->value(), ed.n[2]->value(), ed.n[3]->value());
  const double len = raw_n.norm();
  if (!std::isfinite(len) || len <= 0.0) return;

  Hyperplane4& target = (which == 0) ? h1_ : h2_;
  target.n = raw_n / len;
  target.d = ed.dSpin->value();

  updating_ui_ = true;
  writeEditorFromHyperplane(ed, target);
  updating_ui_ = false;

  updateStatusLabels();
  emit hyperplanesChanged(h1_, h2_);
}

void HyperplaneDock::applyPresetAxis(int which, int axisIndex)
{
  Hyperplane4& target = (which == 0) ? h1_ : h2_;
  Editor& ed = (which == 0) ? ed1_ : ed2_;
  target.n = Vector4d::Unit(axisIndex);
  target.d = 0.0;

  updating_ui_ = true;
  writeEditorFromHyperplane(ed, target);
  updating_ui_ = false;

  updateStatusLabels();
  emit hyperplanesChanged(h1_, h2_);
}

void HyperplaneDock::applyTiltPreset(int which)
{
  Editor& ed = (which == 0) ? ed1_ : ed2_;
  Hyperplane4& target = (which == 0) ? h1_ : h2_;

  const auto plane = four::parsePlane(ed.tiltPlane->currentText().toStdString());
  if (!plane) return;
  const Transform4d R = four::rotation4(ed.tiltAngle->value(), *plane);
  target.n = (R.linear() * Vector4d::UnitW()).normalized();
  target.d = ed.dSpin->value();

  updating_ui_ = true;
  writeEditorFromHyperplane(ed, target);
  updating_ui_ = false;

  updateStatusLabels();
  emit hyperplanesChanged(h1_, h2_);
}

void HyperplaneDock::resetDefaults()
{
  setHyperplanes(Hyperplane4{Vector4d(0, 0, 0, 1), 0.0}, Hyperplane4{Vector4d(1, 0, 0, 0), 0.0}, true);
}

void HyperplaneDock::updateStatusLabels()
{
  ed1_.equationLabel->setStyleSheet("");
  ed1_.equationLabel->setText(formatHyperplaneEquation(h1_));
  ed2_.equationLabel->setStyleSheet("");
  ed2_.equationLabel->setText(formatHyperplaneEquation(h2_));

  const bool parallel = !four::cutFrame(h1_, h2_).has_value();
  parallelWarning_->setVisible(parallel);
}
