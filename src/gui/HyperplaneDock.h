/*
 *  opensc4D - 4D extension of OpenSCAD
 *
 *  This program is free software; you can redistribute it and/or modify
 *  it under the terms of the GNU General Public License as published by
 *  the Free Software Foundation; either version 2 of the License, or
 *  (at your option) any later version.
 */

#pragma once

#include <QCheckBox>
#include <QComboBox>
#include <QDoubleSpinBox>
#include <QGroupBox>
#include <QLabel>
#include <QRadioButton>
#include <QSlider>

#include "geometry/four/PlaneCut4.h"
#include "geometry/four/linalg4.h"
#include "gui/Dock.h"

class HyperplaneDock : public Dock
{
  Q_OBJECT

public:
  EIGEN_MAKE_ALIGNED_OPERATOR_NEW

  explicit HyperplaneDock(QWidget *parent = nullptr);
  ~HyperplaneDock() override = default;

  [[nodiscard]] Hyperplane4 h1() const { return h1_; }
  [[nodiscard]] Hyperplane4 h2() const { return h2_; }
  [[nodiscard]] four::V3CutParams v3CutParams() const { return v3_; }

  void setHyperplanes(const Hyperplane4& h1, const Hyperplane4& h2, bool emitSignal = false);
  void setV3CutParams(const four::V3CutParams& params, bool emitSignal = false);

signals:
  void hyperplanesChanged(const Hyperplane4& h1, const Hyperplane4& h2);
  void v3CutChanged(const four::V3CutParams& params);

private:
  struct Editor {
    QDoubleSpinBox *n[4]{nullptr, nullptr, nullptr, nullptr};
    QDoubleSpinBox *dSpin{nullptr};
    QSlider *dSlider{nullptr};
    QDoubleSpinBox *dRange{nullptr};
    QComboBox *tiltPlane{nullptr};
    QDoubleSpinBox *tiltAngle{nullptr};
    QLabel *equationLabel{nullptr};
  };

  QWidget *buildEditorBox(const QString& title, int which, Editor& ed);
  QWidget *buildV3CutBox();
  void writeEditorFromHyperplane(Editor& ed, const Hyperplane4& h);
  void syncSliderFromSpin(Editor& ed);
  void syncSpinFromSlider(int which);
  void onEditorChanged(int which);
  void normalizeEditor(int which);
  void applyPresetAxis(int which, int axisIndex);
  void applyTiltPreset(int which);
  void syncV3SliderFromSpin();
  void onV3SliderChanged(int pos);
  void onV3LimitsChanged(bool editedMin);
  void onV3ControlsChanged();
  void resetDefaults();
  void updateStatusLabels();

  Hyperplane4 h1_{Vector4d(0, 0, 0, 1), 0.0};
  Hyperplane4 h2_{Vector4d(1, 0, 0, 0), 0.0};
  four::V3CutParams v3_{};
  Editor ed1_;
  Editor ed2_;
  QGroupBox *v3GroupBox_{nullptr};
  QRadioButton *v3SourceH1Radio_{nullptr};
  QRadioButton *v3SourceH2Radio_{nullptr};
  QCheckBox *v3FlipCheck_{nullptr};
  QCheckBox *v3AutoFlipCheck_{nullptr};
  QCheckBox *v3CrossOverCheck_{nullptr};
  QRadioButton *v3EntryPosRadio_{nullptr};
  QRadioButton *v3EntryNegRadio_{nullptr};
  QDoubleSpinBox *v3OffsetSpin_{nullptr};
  QSlider *v3OffsetSlider_{nullptr};
  QDoubleSpinBox *v3MinSpin_{nullptr};
  QDoubleSpinBox *v3MaxSpin_{nullptr};
  QLabel *v3StatusLabel_{nullptr};
  QLabel *parallelWarning_{nullptr};
  bool updating_ui_{false};
};
