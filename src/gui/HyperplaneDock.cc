/*
 *  opensc4D - 4D extension of OpenSCAD
 *
 *  This program is free software; you can redistribute it and/or modify
 *  it under the terms of the GNU General Public License as published by
 *  the Free Software Foundation; either version 2 of the License, or
 *  (at your option) any later version.
 */

#include "gui/HyperplaneDock.h"

#include <QButtonGroup>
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
constexpr int kV3SliderSteps = 2000;
constexpr double kV3MinSpan = 0.1;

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
  layout->addWidget(buildV3CutBox());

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
  setV3CutParams(v3_, false);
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
  updating_ui_ = true;
  v3_ = four::V3CutParams{};
  if (v3MinSpin_) v3MinSpin_->setValue(-5.0);
  if (v3MaxSpin_) v3MaxSpin_->setValue(5.0);
  if (v3SourceH1Radio_) v3SourceH1Radio_->setChecked(true);
  if (v3SourceH2Radio_) v3SourceH2Radio_->setChecked(false);
  if (v3SourceH1Radio_) v3SourceH1Radio_->setEnabled(true);
  if (v3SourceH2Radio_) v3SourceH2Radio_->setEnabled(true);
  if (v3FlipCheck_) v3FlipCheck_->setChecked(false);
  if (v3AutoFlipCheck_) v3AutoFlipCheck_->setChecked(true);
  if (v3CrossOverCheck_) v3CrossOverCheck_->setChecked(false);
  if (v3EntryPosRadio_) v3EntryPosRadio_->setChecked(true);
  if (v3EntryNegRadio_) v3EntryNegRadio_->setChecked(false);
  if (v3EntryPosRadio_) v3EntryPosRadio_->setEnabled(false);
  if (v3EntryNegRadio_) v3EntryNegRadio_->setEnabled(false);
  if (v3OffsetSpin_) v3OffsetSpin_->setValue(0.0);
  syncV3SliderFromSpin();
  updating_ui_ = false;

  setHyperplanes(Hyperplane4{Vector4d(0, 0, 0, 1), 0.0}, Hyperplane4{Vector4d(1, 0, 0, 0), 0.0}, true);
  emit v3CutChanged(v3_);
}

QWidget *HyperplaneDock::buildV3CutBox()
{
  v3GroupBox_ = new QGroupBox(tr("V3 Intersection Plane (Viewport 3)"), this);
  auto *vbox = new QVBoxLayout(v3GroupBox_);
  vbox->setSpacing(6);

  // Row 1: Base space selector (H1 / H2) + Flip view side
  auto *srcRow = new QHBoxLayout();
  srcRow->addWidget(new QLabel(tr("Base space:"), v3GroupBox_));
  v3SourceH1Radio_ = new QRadioButton(tr("H₁"), v3GroupBox_);
  v3SourceH2Radio_ = new QRadioButton(tr("H₂"), v3GroupBox_);
  v3SourceH1Radio_->setChecked(true);
  auto *srcGroup = new QButtonGroup(v3GroupBox_);
  srcGroup->addButton(v3SourceH1Radio_);
  srcGroup->addButton(v3SourceH2Radio_);
  srcRow->addWidget(v3SourceH1Radio_);
  srcRow->addWidget(v3SourceH2Radio_);
  srcRow->addStretch(1);

  v3FlipCheck_ = new QCheckBox(tr("Flip view side"), v3GroupBox_);
  v3FlipCheck_->setToolTip(tr("View the 2D intersection plane from the opposite side (mirrors f₁ axis)."));
  srcRow->addWidget(v3FlipCheck_);
  vbox->addLayout(srcRow);

  // Row 2: Portal cross-over, H₁ entry branch selector, & auto-flip toggle
  v3CrossOverCheck_ = new QCheckBox(tr("Cross into other world at 0"), v3GroupBox_);
  v3CrossOverCheck_->setToolTip(
    tr("Continuous 90° hinge pivot across P = H₁ ∩ H₂: offset ≤ 0 cuts H₁ on the selected "
       "entry branch (±m), and offset > 0 automatically exits into H₂ on the derived "
       "momentum-continuous branch."));
  vbox->addWidget(v3CrossOverCheck_);

  auto *entryRow = new QHBoxLayout();
  entryRow->addWidget(new QLabel(tr("Entry branch (H₁):"), v3GroupBox_));
  v3EntryPosRadio_ = new QRadioButton(tr("+m"), v3GroupBox_);
  v3EntryNegRadio_ = new QRadioButton(tr("-m"), v3GroupBox_);
  v3EntryPosRadio_->setChecked(true);
  v3EntryPosRadio_->setEnabled(false);
  v3EntryNegRadio_->setEnabled(false);
  auto *entryGroup = new QButtonGroup(v3GroupBox_);
  entryGroup->addButton(v3EntryPosRadio_);
  entryGroup->addButton(v3EntryNegRadio_);
  entryRow->addWidget(v3EntryPosRadio_);
  entryRow->addWidget(v3EntryNegRadio_);
  entryRow->addStretch(1);
  vbox->addLayout(entryRow);

  v3AutoFlipCheck_ = new QCheckBox(tr("Auto-flip view toward portal (< 0)"), v3GroupBox_);
  v3AutoFlipCheck_->setChecked(true);
  v3AutoFlipCheck_->setToolTip(
    tr("When effective offset < 0, automatically views from the −m approach side toward the "
       "portal (effectiveFlipView = flipView ⊕ (effectiveOffset < 0))."));
  vbox->addWidget(v3AutoFlipCheck_);

  // Row 3: Offset spinbox + snap-to-zero button
  auto *offRow = new QHBoxLayout();
  offRow->addWidget(new QLabel(tr("Offset:"), v3GroupBox_));
  v3OffsetSpin_ = new QDoubleSpinBox(v3GroupBox_);
  v3OffsetSpin_->setRange(-10000.0, 10000.0);
  v3OffsetSpin_->setDecimals(3);
  v3OffsetSpin_->setSingleStep(0.05);
  v3OffsetSpin_->setValue(0.0);
  offRow->addWidget(v3OffsetSpin_, 1);

  auto *zeroBtn = new QPushButton(tr("0"), v3GroupBox_);
  zeroBtn->setToolTip(tr("Reset intersection plane offset to 0 (H₁ ∩ H₂)."));
  zeroBtn->setFixedWidth(32);
  connect(zeroBtn, &QPushButton::clicked, this, [this]() { v3OffsetSpin_->setValue(0.0); });
  offRow->addWidget(zeroBtn);
  vbox->addLayout(offRow);

  // Row 4: Offset slider
  v3OffsetSlider_ = new QSlider(Qt::Horizontal, v3GroupBox_);
  v3OffsetSlider_->setRange(0, kV3SliderSteps);
  v3OffsetSlider_->setValue(kV3SliderSteps / 2);
  vbox->addWidget(v3OffsetSlider_);

  // Row 5: Min / Max limit spinboxes
  auto *limRow = new QHBoxLayout();
  limRow->addWidget(new QLabel(tr("Min:"), v3GroupBox_));
  v3MinSpin_ = new QDoubleSpinBox(v3GroupBox_);
  v3MinSpin_->setRange(-10000.0, 10000.0);
  v3MinSpin_->setDecimals(2);
  v3MinSpin_->setSingleStep(0.5);
  v3MinSpin_->setValue(-5.0);
  limRow->addWidget(v3MinSpin_, 1);

  limRow->addWidget(new QLabel(tr("Max:"), v3GroupBox_));
  v3MaxSpin_ = new QDoubleSpinBox(v3GroupBox_);
  v3MaxSpin_->setRange(-10000.0, 10000.0);
  v3MaxSpin_->setDecimals(2);
  v3MaxSpin_->setSingleStep(0.5);
  v3MaxSpin_->setValue(5.0);
  limRow->addWidget(v3MaxSpin_, 1);
  vbox->addLayout(limRow);

  // Row 6: Active status readout
  v3StatusLabel_ = new QLabel(v3GroupBox_);
  v3StatusLabel_->setWordWrap(true);
  vbox->addWidget(v3StatusLabel_);

  connect(v3SourceH1Radio_, &QRadioButton::toggled, this, [this](bool) { onV3ControlsChanged(); });
  connect(v3SourceH2Radio_, &QRadioButton::toggled, this, [this](bool) { onV3ControlsChanged(); });
  connect(v3FlipCheck_, &QCheckBox::toggled, this, [this](bool) { onV3ControlsChanged(); });
  connect(v3AutoFlipCheck_, &QCheckBox::toggled, this, [this](bool) { onV3ControlsChanged(); });
  connect(v3CrossOverCheck_, &QCheckBox::toggled, this, [this](bool) { onV3ControlsChanged(); });
  connect(v3EntryPosRadio_, &QRadioButton::toggled, this, [this](bool) { onV3ControlsChanged(); });
  connect(v3EntryNegRadio_, &QRadioButton::toggled, this, [this](bool) { onV3ControlsChanged(); });
  connect(v3OffsetSpin_, QOverload<double>::of(&QDoubleSpinBox::valueChanged), this,
          [this](double) { onV3ControlsChanged(); });
  connect(v3OffsetSlider_, &QSlider::valueChanged, this, &HyperplaneDock::onV3SliderChanged);
  connect(v3MinSpin_, QOverload<double>::of(&QDoubleSpinBox::valueChanged), this,
          [this](double) { onV3LimitsChanged(true); });
  connect(v3MaxSpin_, QOverload<double>::of(&QDoubleSpinBox::valueChanged), this,
          [this](double) { onV3LimitsChanged(false); });

  return v3GroupBox_;
}

void HyperplaneDock::setV3CutParams(const four::V3CutParams& params, bool emitSignal)
{
  v3_ = params;
  const bool prev = updating_ui_;
  updating_ui_ = true;
  if (v3SourceH1Radio_) v3SourceH1Radio_->setChecked(v3_.source == four::CutSource::H1);
  if (v3SourceH2Radio_) v3SourceH2Radio_->setChecked(v3_.source == four::CutSource::H2);
  if (v3SourceH1Radio_) v3SourceH1Radio_->setEnabled(!v3_.crossOver);
  if (v3SourceH2Radio_) v3SourceH2Radio_->setEnabled(!v3_.crossOver);
  if (v3FlipCheck_) v3FlipCheck_->setChecked(v3_.flipView);
  if (v3AutoFlipCheck_) v3AutoFlipCheck_->setChecked(v3_.autoFlipTowardPortal);
  if (v3CrossOverCheck_) v3CrossOverCheck_->setChecked(v3_.crossOver);
  if (v3EntryPosRadio_) v3EntryPosRadio_->setChecked(v3_.normalizedEntryBranch() > 0);
  if (v3EntryNegRadio_) v3EntryNegRadio_->setChecked(v3_.normalizedEntryBranch() < 0);
  if (v3EntryPosRadio_) v3EntryPosRadio_->setEnabled(v3_.crossOver);
  if (v3EntryNegRadio_) v3EntryNegRadio_->setEnabled(v3_.crossOver);
  if (v3OffsetSpin_) v3OffsetSpin_->setValue(v3_.offset);
  syncV3SliderFromSpin();
  updating_ui_ = prev;

  updateStatusLabels();
  if (emitSignal) {
    emit v3CutChanged(v3_);
  }
}

void HyperplaneDock::syncV3SliderFromSpin()
{
  if (!v3OffsetSpin_ || !v3OffsetSlider_ || !v3MinSpin_ || !v3MaxSpin_) return;
  const double val = v3OffsetSpin_->value();
  double lo = v3MinSpin_->value();
  double hi = v3MaxSpin_->value();
  if (val < lo) {
    lo = std::max(-10000.0, std::floor(val));
    v3MinSpin_->setValue(lo);
  }
  if (val > hi) {
    hi = std::min(10000.0, std::ceil(val));
    v3MaxSpin_->setValue(hi);
  }
  const double span = std::max(kV3MinSpan, hi - lo);
  const double t = std::clamp((val - lo) / span, 0.0, 1.0);
  v3OffsetSlider_->setValue(static_cast<int>(std::llround(t * kV3SliderSteps)));
}

void HyperplaneDock::onV3SliderChanged(int pos)
{
  if (updating_ui_ || !v3OffsetSpin_ || !v3MinSpin_ || !v3MaxSpin_) return;
  const double lo = v3MinSpin_->value();
  const double hi = v3MaxSpin_->value();
  const double t = static_cast<double>(pos) / static_cast<double>(kV3SliderSteps);
  const double val = lo + t * (hi - lo);

  updating_ui_ = true;
  v3OffsetSpin_->setValue(val);
  updating_ui_ = false;
  onV3ControlsChanged();
}

void HyperplaneDock::onV3LimitsChanged(bool editedMin)
{
  if (updating_ui_ || !v3MinSpin_ || !v3MaxSpin_ || !v3OffsetSpin_) return;

  updating_ui_ = true;
  double lo = v3MinSpin_->value();
  double hi = v3MaxSpin_->value();
  if (hi - lo < kV3MinSpan) {
    if (editedMin) {
      hi = std::min(10000.0, lo + kV3MinSpan);
      if (hi - lo < kV3MinSpan) lo = hi - kV3MinSpan;
    } else {
      lo = std::max(-10000.0, hi - kV3MinSpan);
      if (hi - lo < kV3MinSpan) hi = lo + kV3MinSpan;
    }
    v3MinSpin_->setValue(lo);
    v3MaxSpin_->setValue(hi);
  }

  const double oldOff = v3OffsetSpin_->value();
  const double clamped = std::clamp(oldOff, lo, hi);
  const bool offsetChanged = std::abs(clamped - oldOff) > 1e-12;
  if (offsetChanged) {
    v3OffsetSpin_->setValue(clamped);
    v3_.offset = clamped;
  }
  syncV3SliderFromSpin();
  updating_ui_ = false;

  if (offsetChanged) {
    updateStatusLabels();
    emit v3CutChanged(v3_);
  }
}

void HyperplaneDock::onV3ControlsChanged()
{
  if (updating_ui_) return;
  if (v3SourceH2Radio_) {
    v3_.source = v3SourceH2Radio_->isChecked() ? four::CutSource::H2 : four::CutSource::H1;
  }
  if (v3FlipCheck_) v3_.flipView = v3FlipCheck_->isChecked();
  if (v3AutoFlipCheck_) v3_.autoFlipTowardPortal = v3AutoFlipCheck_->isChecked();
  if (v3CrossOverCheck_) v3_.crossOver = v3CrossOverCheck_->isChecked();
  if (v3EntryNegRadio_) v3_.entryBranch = v3EntryNegRadio_->isChecked() ? -1 : 1;
  if (v3OffsetSpin_) v3_.offset = v3OffsetSpin_->value();

  updating_ui_ = true;
  if (v3SourceH1Radio_) v3SourceH1Radio_->setEnabled(!v3_.crossOver);
  if (v3SourceH2Radio_) v3SourceH2Radio_->setEnabled(!v3_.crossOver);
  if (v3EntryPosRadio_) v3EntryPosRadio_->setEnabled(v3_.crossOver);
  if (v3EntryNegRadio_) v3EntryNegRadio_->setEnabled(v3_.crossOver);
  syncV3SliderFromSpin();
  updating_ui_ = false;

  updateStatusLabels();
  emit v3CutChanged(v3_);
}

void HyperplaneDock::updateStatusLabels()
{
  ed1_.equationLabel->setStyleSheet("");
  ed1_.equationLabel->setText(formatHyperplaneEquation(h1_));
  ed2_.equationLabel->setStyleSheet("");
  ed2_.equationLabel->setText(formatHyperplaneEquation(h2_));

  const bool parallel = !four::cutFrame(h1_, h2_).has_value();
  parallelWarning_->setVisible(parallel);
  if (v3GroupBox_) v3GroupBox_->setEnabled(!parallel);

  if (v3StatusLabel_) {
    const four::CutSource eff = v3_.effectiveSource();
    const QString srcText = (eff == four::CutSource::H1) ? tr("H₁") : tr("H₂");
    const double effOff = v3_.effectiveOffset(h1_, h2_);
    const double dispOff = (std::abs(effOff) < 5e-4) ? 0.0 : effOff;
    const QString offText =
      QString("%1%2").arg(dispOff >= 0.0 ? "+" : "", QString::number(dispOff, 'f', 3));
    const QString entryText =
      (v3_.normalizedEntryBranch() > 0) ? QStringLiteral("+m") : QStringLiteral("-m");
    const QString exitText =
      (v3_.exitBranch(h1_, h2_) > 0) ? QStringLiteral("→ +m") : QStringLiteral("→ -m");
    QString text = v3_.crossOver
                     ? tr("Active: %1 (portal: H₁ %2 %3 H₂), offset = %4")
                         .arg(srcText, entryText, exitText, offText)
                     : tr("Active: %1, offset = %2 (H₂ exit: %3)")
                         .arg(srcText, offText, exitText);
    if (v3_.effectiveFlipView(h1_, h2_)) text += tr(", flipped");
    v3StatusLabel_->setText(text);
  }
}
