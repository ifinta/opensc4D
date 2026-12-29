/*
 *  opensc4D - unit tests for Phase 3 GUI components (HyperplaneDock, ViewportGrid, Slice4Worker)
 *
 *  This program is free software; you can redistribute it and/or modify
 *  it under the terms of the GNU General Public License as published by
 *  the Free Software Foundation; either version 2 of the License, or
 *  (at your option) any later version.
 */

#if defined(ENABLE_4D) && !defined(OPENSCAD_NOGUI)

#include "gui/ViewportGrid.h"

#include <QApplication>
#include <QDoubleSpinBox>
#include <QEventLoop>
#include <QPushButton>
#include <QSlider>
#include <QTimer>
#include <catch2/catch_all.hpp>
#include <cmath>
#include <filesystem>
#include <memory>
#include <string>

#include "Feature.h"
#include "core/BuiltinContext.h"
#include "core/Builtins.h"
#include "core/Context.h"
#include "core/EvaluationSession.h"
#include "core/SourceFile.h"
#include "core/Tree.h"
#include "geometry/Polygon2d.h"
#include "geometry/four/linalg4.h"
#include "gui/HyperplaneDock.h"
#include "gui/Slice4Worker.h"
#include "openscad.h"
#include "platform/PlatformUtils.h"
#ifdef ENABLE_MANIFOLD
#include "geometry/manifold/manifoldutils.h"
#endif

namespace {

QApplication& ensureQApp()
{
  static const bool path_init = [] {
    const auto repo_root =
      std::filesystem::path(OPENSCAD_TEST_DATA_DIR).parent_path().parent_path().string();
    PlatformUtils::registerApplicationPath(repo_root);
    return true;
  }();
  (void)path_init;

  if (auto *existing = qobject_cast<QApplication *>(QCoreApplication::instance())) {
    return *existing;
  }
  qputenv("QT_QPA_PLATFORM", "offscreen");
  static int argc = 1;
  static char appName[] = "OpenSCADUnitTests";
  static char *argv[] = {appName, nullptr};
  // Intentionally heap-allocated so Qt plugin/TLS teardown (e.g. from CaCerts tests)
  // does not run out of order against a function-local static QApplication destructor.
  static QApplication *app = new QApplication(argc, argv);
  return *app;
}

struct FeatureGuard {
  const Feature& feature;
  bool previous;
  FeatureGuard(const Feature& f, bool enable) : feature(f), previous(f.is_enabled())
  {
    const_cast<Feature&>(feature).enable(enable);
  }
  ~FeatureGuard() { const_cast<Feature&>(feature).enable(previous); }
};

struct EvalContext {
  std::unique_ptr<EvaluationSession> session;
  std::unique_ptr<SourceFile> file;
  std::shared_ptr<const FileContext> file_context;
  std::shared_ptr<AbstractNode> root;
  std::unique_ptr<Tree> tree;
};

EvalContext parseScadForGuiTest(const std::string& code)
{
  static const bool builtins_initialized = [] {
    Builtins::initialize();
    return true;
  }();
  (void)builtins_initialized;

  EvalContext ctx;
  SourceFile *file = nullptr;
  REQUIRE(parse(file, code, "phase3_4d_test.scad", "phase3_4d_test.scad", false));
  REQUIRE(file != nullptr);
  ctx.file.reset(file);

  AbstractNode::resetIndexCounter();
  ctx.session = std::make_unique<EvaluationSession>(".");
  ContextHandle<BuiltinContext> builtin_context{Context::create<BuiltinContext>(ctx.session.get())};
  ctx.root = ctx.file->instantiate(*builtin_context, &ctx.file_context);
  REQUIRE(ctx.root != nullptr);
  ctx.tree = std::make_unique<Tree>(ctx.root, ".");
  return ctx;
}

double volume3D(const std::shared_ptr<const Geometry>& geom)
{
  REQUIRE(geom != nullptr);
  REQUIRE_FALSE(geom->isEmpty());
#ifdef ENABLE_MANIFOLD
  auto mani = ManifoldUtils::createManifoldFromGeometry(geom);
  REQUIRE(mani != nullptr);
  return mani->getManifold().Volume();
#else
  FAIL("Manifold required for exact volume check in test");
  return 0.0;
#endif
}

}  // namespace

TEST_CASE("HyperplaneDock defaults, presets, slider sync, normalize, and parallel detection",
          "[4d][gui][HyperplaneDock]")
{
  ensureQApp();

  HyperplaneDock dock;

  // Defaults: H1 is w=0, H2 is x=0.
  CHECK((dock.h1().n - Vector4d(0, 0, 0, 1)).cwiseAbs().maxCoeff() <= 1e-12);
  CHECK(dock.h1().d == Catch::Approx(0.0).margin(1e-12));
  CHECK((dock.h2().n - Vector4d(1, 0, 0, 0)).cwiseAbs().maxCoeff() <= 1e-12);
  CHECK(dock.h2().d == Catch::Approx(0.0).margin(1e-12));

  int emissions = 0;
  Hyperplane4 last_h1, last_h2;
  QObject::connect(&dock, &HyperplaneDock::hyperplanesChanged,
                   [&](const Hyperplane4& h1, const Hyperplane4& h2) {
                     ++emissions;
                     last_h1 = h1;
                     last_h2 = h2;
                   });

  // Slider sync updates d on H1 and emits hyperplanesChanged.
  const auto sliders = dock.findChildren<QSlider *>();
  REQUIRE(sliders.size() == 3);  // H1 d, H2 d, and V3 intersection plane offset
  sliders[0]->setValue(200);  // 200/1000 * 5.0 = 1.0
  CHECK(dock.h1().d == Catch::Approx(1.0).margin(1e-9));
  CHECK(emissions >= 1);
  CHECK(last_h1.d == Catch::Approx(1.0).margin(1e-9));

  // Tilt preset rotates e_w by 30 deg in XW plane (preserving d).
  const auto buttons = dock.findChildren<QPushButton *>();
  QPushButton *tiltBtn1 = nullptr;
  QPushButton *w0Btn2 = nullptr;
  QPushButton *normBtn1 = nullptr;
  for (auto *btn : buttons) {
    if (btn->text() == "Tilt" && !tiltBtn1) tiltBtn1 = btn;
    else if (btn->text() == "w=0") w0Btn2 = btn;  // second one belongs to H2
    else if (btn->text() == "Normalize" && !normBtn1) normBtn1 = btn;
  }
  REQUIRE(tiltBtn1 != nullptr);
  REQUIRE(w0Btn2 != nullptr);
  REQUIRE(normBtn1 != nullptr);

  tiltBtn1->click();
  const Vector4d expectedTilt =
    four::rotation4(30.0, *four::parsePlane("xw")).linear() * Vector4d::UnitW();
  CHECK((dock.h1().n - expectedTilt).cwiseAbs().maxCoeff() <= 1e-4);
  CHECK(dock.h1().d == Catch::Approx(1.0).margin(1e-9));

  // Setting non-unit normal normalizes internally and Normalize button writes unit vector back.
  const auto spins = dock.findChildren<QDoubleSpinBox *>();
  REQUIRE(spins.size() >= 4);
  spins[0]->setValue(3.0);
  spins[1]->setValue(4.0);
  spins[2]->setValue(0.0);
  spins[3]->setValue(0.0);
  CHECK((dock.h1().n - Vector4d(0.6, 0.8, 0.0, 0.0)).cwiseAbs().maxCoeff() <= 1e-12);
  normBtn1->click();
  CHECK(spins[0]->value() == Catch::Approx(0.6).margin(1e-4));
  CHECK(spins[1]->value() == Catch::Approx(0.8).margin(1e-4));

  // Parallel detection when H1 and H2 share the same normal.
  dock.setHyperplanes(Hyperplane4{Vector4d(0, 0, 0, 1), 0.0}, Hyperplane4{Vector4d(0, 0, 0, 1), 0.5},
                      true);
  CHECK_FALSE(four::cutFrame(last_h1, last_h2).has_value());
  w0Btn2->click();
  CHECK_FALSE(four::cutFrame(dock.h1(), dock.h2()).has_value());
}

TEST_CASE("ViewportGrid reparents V1, locks V3 to 2D ortho top, syncs camera, and toggles mode",
          "[4d][gui][ViewportGrid]")
{
  ensureQApp();

  auto *primary = new QGLView();
  ViewportGrid grid(primary);

  CHECK(grid.view1() == primary);
  REQUIRE(grid.view2() != nullptr);
  REQUIRE(grid.view3() != nullptr);

  // Classic single-view mode by default.
  CHECK_FALSE(grid.isFourDMode());
  CHECK(grid.view2()->parentWidget()->isHidden());
  CHECK(grid.view3()->parentWidget()->parentWidget()->isHidden());

  // V3 starts ortho top view.
  CHECK(grid.view3()->orthoMode());
  CHECK((grid.view3()->cam.object_rot - Vector3d(90, 0, 0)).cwiseAbs().maxCoeff() <= 1e-9);

  // Attempting to rotate V3 is clamped back to top view ortho.
  grid.view3()->rotate(15.0, 20.0, 30.0, true);
  grid.view3()->setOrthoMode(false);
  emit grid.view3()->cameraChanged();
  CHECK(grid.view3()->orthoMode());
  CHECK((grid.view3()->cam.object_rot - Vector3d(90, 0, 0)).cwiseAbs().maxCoeff() <= 1e-9);

  // Enable 4D mode -> panes become visible (not hidden).
  grid.setFourDMode(true);
  CHECK(grid.isFourDMode());
  CHECK_FALSE(grid.view2()->parentWidget()->isHidden());
  CHECK_FALSE(grid.view3()->parentWidget()->parentWidget()->isHidden());

  // Camera lock syncs V1 -> V2 and V2 -> V1.
  CHECK(grid.isCameraLocked());
  grid.view1()->cam.object_rot << 42, 0, 17;
  grid.view1()->cam.object_trans << 1, 2, 3;
  grid.view1()->cam.viewer_distance = 77.0;
  emit grid.view1()->cameraChanged();
  CHECK((grid.view2()->cam.object_rot - Vector3d(42, 0, 17)).cwiseAbs().maxCoeff() <= 1e-9);
  CHECK((grid.view2()->cam.object_trans - Vector3d(1, 2, 3)).cwiseAbs().maxCoeff() <= 1e-9);
  CHECK(grid.view2()->cam.viewer_distance == Catch::Approx(77.0));

  // Unlocking stops syncing.
  grid.setCameraLocked(false);
  grid.view1()->cam.object_rot << 10, 0, 20;
  emit grid.view1()->cameraChanged();
  CHECK((grid.view2()->cam.object_rot - Vector3d(42, 0, 17)).cwiseAbs().maxCoeff() <= 1e-9);

  // Axis labels: aligned H1=w=0, H2=x=0 -> XYZ, YZW, YZ.
  const auto h1 = *Hyperplane4::make(Vector4d(0, 0, 0, 1), 0.0);
  const auto h2 = *Hyperplane4::make(Vector4d(1, 0, 0, 0), 0.0);
  grid.updateHyperplaneInfo(h1, h2);
  CHECK(grid.view1()->axisLabels() == std::array<std::string, 3>{"X", "Y", "Z"});
  CHECK(grid.view2()->axisLabels() == std::array<std::string, 3>{"Y", "Z", "W"});
  CHECK(grid.view3()->axisLabels() == std::array<std::string, 3>{"Y", "Z", ""});
  CHECK_FALSE(grid.isParallel());

  // Oblique hyperplane gets u,v,t labels.
  const auto hob = *Hyperplane4::make(Vector4d(1, 0, 0, 1), 0.0);
  grid.updateHyperplaneInfo(hob, h2);
  CHECK(grid.view1()->axisLabels() == std::array<std::string, 3>{"u", "v", "t"});

  // Parallel hyperplanes switch V3 to parallel message page.
  grid.updateHyperplaneInfo(h1, *Hyperplane4::make(Vector4d(0, 0, 0, 1), 0.5));
  CHECK(grid.isParallel());

  // Disabling 4D mode restores classic single-view labels and hides V2/V3.
  grid.setFourDMode(false);
  CHECK(grid.view1()->axisLabels() == std::array<std::string, 3>{"X", "Y", "Z"});
  CHECK(grid.view2()->parentWidget()->isHidden());
}

TEST_CASE("Slice4Worker evaluates H1, H2, and cut async (immediate and debounced)",
          "[4d][gui][Slice4Worker]")
{
  ensureQApp();
  FeatureGuard guard(Feature::Experimental4D, true);

  auto ctx = parseScadForGuiTest("rotate(30, plane=\"xw\") cube([2,2,2,2], center=true);");
  const double c30 = std::cos(30.0 * M_PI / 180.0);
  const double expected_vol = 8.0 / c30;

  const auto h1 = *Hyperplane4::make(Vector4d(0, 0, 0, 1), 0.0);
  const auto h2 = *Hyperplane4::make(Vector4d(1, 0, 0, 0), 0.0);
  const auto h1_par = *Hyperplane4::make(Vector4d(0, 0, 0, 1), 0.5);

  Slice4Worker worker;

  auto runAndWait = [&](auto&& trigger) {
    QEventLoop loop;
    bool timedOut = false;
    std::shared_ptr<const Geometry> out1, out2;
    std::shared_ptr<const Polygon2d> outCut;
    QObject::connect(&worker, &Slice4Worker::done, &loop,
                     [&](std::shared_ptr<const Geometry> g1, std::shared_ptr<const Geometry> g2,
                         std::shared_ptr<const Polygon2d> poly2d) {
                       out1 = std::move(g1);
                       out2 = std::move(g2);
                       outCut = std::move(poly2d);
                       loop.quit();
                     });
    QTimer timeout;
    timeout.setSingleShot(true);
    QObject::connect(&timeout, &QTimer::timeout, &loop, [&]() {
      timedOut = true;
      loop.quit();
    });
    timeout.start(10000);
    trigger();
    loop.exec();
    REQUIRE_FALSE(timedOut);
    return std::tuple(out1, out2, outCut);
  };

  // Immediate F6 evaluation.
  const auto [g1, g2, cut] =
    runAndWait([&]() { worker.startImmediate(*ctx.tree, h1, h2, four::V3CutParams{}, true); });
  CHECK(volume3D(g1) == Catch::Approx(expected_vol).margin(1e-6));
  CHECK(volume3D(g2) == Catch::Approx(expected_vol).margin(1e-6));
  REQUIRE(cut != nullptr);
  CHECK(cut->area() == Catch::Approx(4.0).margin(1e-6));

  // Debounced parallel update emits poly2d == nullptr.
  const auto [pg1, pg2, pcut] = runAndWait([&]() { worker.requestDebounced(*ctx.tree, h1, h1_par); });
  CHECK(volume3D(pg1) == Catch::Approx(expected_vol).margin(1e-6));
  REQUIRE(pg2 != nullptr);
  CHECK(pcut == nullptr);
}

#endif  // defined(ENABLE_4D) && !defined(OPENSCAD_NOGUI)
