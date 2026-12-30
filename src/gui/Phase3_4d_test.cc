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
#include "core/RenderVariables.h"
#include "core/SourceFile.h"
#include "core/Tree.h"
#include "geometry/Polygon2d.h"
#include "geometry/four/PlaneCut4.h"
#include "geometry/four/linalg4.h"
#include "glview/Camera.h"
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

TEST_CASE("Script-driven 4D special variables ($t) evaluate and sync HyperplaneDock",
          "[4d][gui][animate]")
{
  ensureQApp();
  FeatureGuard guard(Feature::Experimental4D, true);

  const std::string code =
    "$h1_n = [0, 0, 0, 2];\n"
    "$h1_d = -1.2 + 2.4 * $t;\n"
    "$h2_n = [cos(90 * $t), 0, 0, sin(90 * $t)];\n"
    "$h2_d = undef;\n"
    "$v3_offset = -1.0 + 2.0 * $t;\n"
    "$v3_source = ($t < 0.5) ? \"h1\" : \"h2\";\n"
    "$v3_crossover = ($t >= 0.5);\n"
    "$v3_flip = ($t >= 0.25 && $t < 0.75);\n"
    "$movie_view = ($t < 0.5) ? \"all\" : \"v3\";\n"
    "hypersphere(r = 2.0, $fn = 48);\n";

  auto evalAtT = [&](double t) {
    EvalContext ctx;
    SourceFile *file = nullptr;
    REQUIRE(parse(file, code, "anim4d_test.scad", "anim4d_test.scad", false));
    REQUIRE(file != nullptr);
    ctx.file.reset(file);

    AbstractNode::resetIndexCounter();
    ctx.session = std::make_unique<EvaluationSession>(".");
    ContextHandle<BuiltinContext> bc{Context::create<BuiltinContext>(ctx.session.get())};
    Camera cam;
    RenderVariables rv{.preview = true, .time = t, .camera = cam};
    rv.applyToContext(bc);
    ctx.root = ctx.file->instantiate(*bc, &ctx.file_context);
    REQUIRE(ctx.root != nullptr);
    ctx.tree = std::make_unique<Tree>(ctx.root, ".");
    return ctx;
  };

  HyperplaneDock dock;
  int hpEmissions = 0;
  int v3Emissions = 0;
  QObject::connect(&dock, &HyperplaneDock::hyperplanesChanged, [&]() { ++hpEmissions; });
  QObject::connect(&dock, &HyperplaneDock::v3CutChanged, [&]() { ++v3Emissions; });

  const auto sliders = dock.findChildren<QSlider *>();
  REQUIRE(sliders.size() == 3);

  auto evalSlice = [&](const EvalContext& ctx, const four::Script4State& s4) {
    Slice4Worker worker;
    QEventLoop loop;
    std::shared_ptr<const Geometry> out1;
    QObject::connect(&worker, &Slice4Worker::done, &loop,
                     [&](std::shared_ptr<const Geometry> g1, std::shared_ptr<const Geometry>,
                         std::shared_ptr<const Polygon2d>) {
                       out1 = std::move(g1);
                       loop.quit();
                     });
    worker.startImmediate(*ctx.tree, s4.h1, s4.h2, s4.v3, true);
    loop.exec();
    return out1;
  };

  // t = 0.0 -> H1: w = -1.2 (radius sqrt(4 - 1.44) = 1.6), H2: x = 0, d untouched (0.0).
  auto ctx0 = evalAtT(0.0);
  four::Script4State s0;
  s0.h2.d = 0.75;  // $h2_d = undef must preserve existing value
  four::updateFromFileContext(ctx0.file_context, s0);
  CHECK(s0.h1Modified);
  CHECK(s0.h2Modified);
  CHECK(s0.v3Modified);
  CHECK(s0.movieViewModified);
  CHECK((s0.h1.n - Vector4d(0, 0, 0, 1)).cwiseAbs().maxCoeff() <= 1e-12);
  CHECK(s0.h1.d == Catch::Approx(-1.2).margin(1e-12));
  CHECK((s0.h2.n - Vector4d(1, 0, 0, 0)).cwiseAbs().maxCoeff() <= 1e-12);
  CHECK(s0.h2.d == Catch::Approx(0.75).margin(1e-12));
  CHECK(s0.v3.offset == Catch::Approx(-1.0).margin(1e-12));
  CHECK(s0.v3.source == four::CutSource::H1);
  CHECK_FALSE(s0.v3.crossOver);
  CHECK_FALSE(s0.v3.flipView);
  CHECK(s0.movieView == four::MovieView::All);

  dock.setHyperplanes(s0.h1, s0.h2, false);
  dock.setV3CutParams(s0.v3, false);
  CHECK(hpEmissions == 0);
  CHECK(v3Emissions == 0);
  CHECK(dock.h1().d == Catch::Approx(-1.2).margin(1e-9));
  CHECK(dock.v3CutParams().offset == Catch::Approx(-1.0).margin(1e-9));
  const int slider0 = sliders[0]->value();
  const int v3Slider0 = sliders[2]->value();

  // t = 0.5 -> H1: w = 0.0 (radius 2.0), H2 rotated 45 deg in XW.
  auto ctx5 = evalAtT(0.5);
  four::Script4State s5;
  four::updateFromFileContext(ctx5.file_context, s5);
  CHECK(s5.h1.d == Catch::Approx(0.0).margin(1e-12));
  const double invSqrt2 = 1.0 / std::sqrt(2.0);
  CHECK((s5.h2.n - Vector4d(invSqrt2, 0, 0, invSqrt2)).cwiseAbs().maxCoeff() <= 1e-12);
  CHECK(s5.v3.offset == Catch::Approx(0.0).margin(1e-12));
  CHECK(s5.v3.source == four::CutSource::H2);
  CHECK(s5.v3.crossOver);
  CHECK(s5.v3.flipView);
  CHECK(s5.movieView == four::MovieView::V3);

  dock.setHyperplanes(s5.h1, s5.h2, false);
  dock.setV3CutParams(s5.v3, false);
  CHECK(hpEmissions == 0);
  CHECK(v3Emissions == 0);
  CHECK(sliders[0]->value() != slider0);
  CHECK(sliders[2]->value() != v3Slider0);

  // Verify Slice4Worker produces expected sphere slice volumes at t=0.0 (r=1.6) and t=0.5 (r=2.0).
  auto g_t0 = evalSlice(ctx0, s0);
  auto g_t5 = evalSlice(ctx5, s5);
  const double v_r16 = (4.0 / 3.0) * M_PI * std::pow(1.6, 3);
  const double v_r20 = (4.0 / 3.0) * M_PI * std::pow(2.0, 3);
  CHECK(volume3D(g_t0) == Catch::Approx(v_r16).margin(0.3));
  CHECK(volume3D(g_t5) == Catch::Approx(v_r20).margin(0.5));
  CHECK(volume3D(g_t5) > 1.8 * volume3D(g_t0));
}

#endif  // defined(ENABLE_4D) && !defined(OPENSCAD_NOGUI)
