/*
 *  opensc4D - unit tests for 4D linear algebra and 4D transform syntax (Phase 1)
 *
 *  This program is free software; you can redistribute it and/or modify
 *  it under the terms of the GNU General Public License as published by
 *  the Free Software Foundation; either version 2 of the License, or
 *  (at your option) any later version.
 */

// The test glob picks up this file in every build, so it is compiled only with ENABLE_4D.
#ifdef ENABLE_4D

#include "geometry/four/linalg4.h"

#include <catch2/catch_all.hpp>
#include <cmath>
#include <memory>
#include <optional>
#include <random>
#include <string>
#include <utility>
#include <vector>

#include "Feature.h"
#include "core/BuiltinContext.h"
#include "core/Builtins.h"
#include "core/Context.h"
#include "core/EvaluationSession.h"
#include "core/SourceFile.h"
#include "core/TransformNode.h"
#include "core/node.h"
#include "openscad.h"

namespace {

constexpr double kTol = 1e-12;

using four::RotationPlane;

RotationPlane plane(const char *s)
{
  const auto p = four::parsePlane(s);
  REQUIRE(p.has_value());
  return *p;
}

const std::vector<std::string>& allPlanes()
{
  static const std::vector<std::string> planes = {"xy", "xz", "xw", "yz", "yw", "zw",
                                                  "yx", "zx", "wx", "zy", "wy", "wz"};
  return planes;
}

bool approxEqual(const Eigen::MatrixXd& a, const Eigen::MatrixXd& b, double tol = kTol)
{
  return a.rows() == b.rows() && a.cols() == b.cols() && (a - b).cwiseAbs().maxCoeff() <= tol;
}

Vector4d randomUnit4(std::mt19937& rng)
{
  std::normal_distribution<double> nd(0.0, 1.0);
  Vector4d v;
  do {
    v = Vector4d(nd(rng), nd(rng), nd(rng), nd(rng));
  } while (v.norm() < 1e-3);
  return v.normalized();
}

// --- Parse + instantiate helper (for toString round-trip tests) ---

struct FeatureGuard {
  const Feature& feature;
  bool previous;
  FeatureGuard(const Feature& f, bool enable) : feature(f), previous(f.is_enabled())
  {
    const_cast<Feature&>(feature).enable(enable);
  }
  ~FeatureGuard() { const_cast<Feature&>(feature).enable(previous); }
};

struct ScadResult {
  // Declared first so reverse-order destruction frees file_context before session.
  std::unique_ptr<EvaluationSession> session;
  std::unique_ptr<SourceFile> file;
  std::shared_ptr<const FileContext> file_context;
  std::shared_ptr<AbstractNode> root;
};

ScadResult instantiateScad(const std::string& code)
{
  static const bool builtins_initialized = [] {
    Builtins::initialize();
    return true;
  }();
  (void)builtins_initialized;

  ScadResult result;
  SourceFile *file = nullptr;
  REQUIRE(parse(file, code, "linalg4_test.scad", "linalg4_test.scad", false));
  REQUIRE(file != nullptr);
  result.file.reset(file);

  result.session = std::make_unique<EvaluationSession>(".");
  ContextHandle<BuiltinContext> builtin_context{Context::create<BuiltinContext>(result.session.get())};
  result.root = result.file->instantiate(*builtin_context, &result.file_context);
  return result;
}

std::shared_ptr<const TransformNode> findTransform(const std::shared_ptr<const AbstractNode>& node)
{
  if (!node) return nullptr;
  if (auto t = std::dynamic_pointer_cast<const TransformNode>(node)) return t;
  for (const auto& child : node->getChildren()) {
    if (auto t = findTransform(child)) return t;
  }
  return nullptr;
}

}  // namespace

// ---------------------------------------------------------------------------------------------
// Planes and rotations
// ---------------------------------------------------------------------------------------------

TEST_CASE("parsePlane accepts distinct axis pairs only", "[4d][linalg4]")
{
  for (const auto& name : allPlanes()) {
    const auto p = four::parsePlane(name);
    REQUIRE(p.has_value());
    CHECK(four::planeName(*p) == name);
  }
  CHECK(four::parsePlane("XW") == four::parsePlane("xw"));
  for (const char *bad : {"", "x", "xx", "ww", "xyz", "ab", "x w", "1w"}) {
    INFO("plane = '" << bad << "'");
    CHECK_FALSE(four::parsePlane(bad).has_value());
  }
}

TEST_CASE("Plane rotations are proper orthogonal", "[4d][linalg4]")
{
  const double angle = GENERATE(0.0, 17.5, 30.0, -45.0, 90.0, 180.0, 270.0, 1234.5);
  for (const auto& name : allPlanes()) {
    INFO("plane = " << name << ", angle = " << angle);
    const Transform4d r = four::rotation4(angle, plane(name.c_str()));
    const Eigen::Matrix4d L = r.linear();
    CHECK(approxEqual(L * L.transpose(), Eigen::Matrix4d::Identity()));
    CHECK(L.determinant() == Catch::Approx(1.0).margin(kTol));
    CHECK(r.translation().isZero(0.0));
    CHECK(approxEqual(r.matrix().row(4), Eigen::Matrix<double, 1, 5>(0, 0, 0, 0, 1)));
  }
}

TEST_CASE("Plane rotation turns e_i towards e_j", "[4d][linalg4]")
{
  const double a = 30.0;
  const double c = std::cos(a * M_PI / 180.0);
  const double s = std::sin(a * M_PI / 180.0);
  const Transform4d r = four::rotation4(a, plane("xw"));
  CHECK(approxEqual(r.linear() * Vector4d::UnitX(), Vector4d(c, 0, 0, s)));
  CHECK(approxEqual(r.linear() * Vector4d::UnitW(), Vector4d(-s, 0, 0, c)));
  // The two axes orthogonal to the plane are fixed.
  CHECK(approxEqual(r.linear() * Vector4d::UnitY(), Vector4d::UnitY()));
  CHECK(approxEqual(r.linear() * Vector4d::UnitZ(), Vector4d::UnitZ()));
}

TEST_CASE("R(a, ji) == R(-a, ij)", "[4d][linalg4]")
{
  const double angle = GENERATE(10.0, 30.0, 90.0, -123.0);
  for (const char *ij : {"xy", "xz", "xw", "yz", "yw", "zw"}) {
    const std::string ji{ij[1], ij[0]};
    INFO("plane = " << ij << ", angle = " << angle);
    CHECK(approxEqual(four::rotation4(angle, plane(ji.c_str())).matrix(),
                      four::rotation4(-angle, plane(ij)).matrix()));
  }
}

TEST_CASE("w-free planes match OpenSCAD 3D rotations", "[4d][linalg4]")
{
  const double a = 37.0;
  const double rad = a * M_PI / 180.0;
  // rotate([0,0,a]) == "xy", rotate([a,0,0]) == "yz", rotate([0,a,0]) == "zx"
  const std::vector<std::pair<const char *, Vector3d>> cases = {
    {"xy", Vector3d::UnitZ()}, {"yz", Vector3d::UnitX()}, {"zx", Vector3d::UnitY()}};
  for (const auto& [name, axis] : cases) {
    INFO("plane = " << name);
    const Transform4d r = four::rotation4(a, plane(name));
    CHECK(four::isWPreserving(r));
    const Eigen::Matrix3d expected = Eigen::AngleAxisd(rad, axis).toRotationMatrix();
    CHECK(approxEqual(four::block3(r).linear(), expected));
  }
}

TEST_CASE("Rotation lists compose in order (first entry applied first)", "[4d][linalg4]")
{
  const auto xw = plane("xw");
  const auto yz = plane("yz");
  const auto xy = plane("xy");
  const auto yw = plane("yw");

  SECTION("matrix product order")
  {
    const Transform4d m = four::rotation4({{30.0, xw}, {45.0, xy}});
    const Transform4d expected = four::rotation4(45.0, xy) * four::rotation4(30.0, xw);
    CHECK(approxEqual(m.matrix(), expected.matrix()));
    // Planes sharing an axis don't commute, so the order really matters here.
    const Transform4d reversed = four::rotation4(30.0, xw) * four::rotation4(45.0, xy);
    CHECK_FALSE(approxEqual(m.matrix(), reversed.matrix(), 1e-6));
  }
  SECTION("completely orthogonal planes commute (double rotation)")
  {
    CHECK(approxEqual(four::rotation4({{30.0, xw}, {45.0, yz}}).matrix(),
                      four::rotation4({{45.0, yz}, {30.0, xw}}).matrix()));
  }
  SECTION("concrete: [[90,xy],[90,yw]] maps e_x -> e_y -> e_w")
  {
    const Transform4d m = four::rotation4({{90.0, xy}, {90.0, yw}});
    CHECK(approxEqual(m.linear() * Vector4d::UnitX(), Vector4d::UnitW()));
  }
  SECTION("empty list is the identity")
  {
    CHECK(approxEqual(four::rotation4({}).matrix(), Matrix5d::Identity()));
  }
}

TEST_CASE("mirror4 is an involutive reflection", "[4d][linalg4]")
{
  const Vector4d n(1, 2, -3, 4);
  const Transform4d m = four::mirror4(n);
  CHECK(m.linear().determinant() == Catch::Approx(-1.0).margin(kTol));
  CHECK(approxEqual((m * m).matrix(), Matrix5d::Identity()));
  CHECK(approxEqual(m.linear() * n, -n));
  CHECK(approxEqual(four::mirror4(Vector4d::Zero()).matrix(), Matrix5d::Identity()));
}

TEST_CASE("embed3 / block3 / isWPreserving", "[4d][linalg4]")
{
  Transform3d t3 = Transform3d::Identity();
  t3.rotate(Eigen::AngleAxisd(0.3, Vector3d(1, 2, 3).normalized()));
  t3.translate(Vector3d(4, -5, 6));
  t3.scale(Vector3d(1, 2, 3));

  const Transform4d t4 = four::embed3(t3);
  CHECK(four::isWPreserving(t4));
  CHECK(approxEqual(four::block3(t4).matrix(), t3.matrix()));
  CHECK(t4.matrix()(3, 3) == 1.0);

  Transform4d tw = Transform4d::Identity();
  tw.translation() = Vector4d(1, 2, 3, 0);
  CHECK(four::isWPreserving(tw));
  tw.translation()[3] = 0.5;
  CHECK_FALSE(four::isWPreserving(tw));

  // Scaling w only does not move objects embedded at w=0.
  Transform4d sw = Transform4d::Identity();
  sw.linear() = Vector4d(1, 1, 1, 2).asDiagonal();
  CHECK(four::isWPreserving(sw));

  CHECK_FALSE(four::isWPreserving(four::rotation4(30.0, plane("xw"))));
  CHECK_FALSE(four::isWPreserving(four::rotation4(30.0, plane("zw"))));
  CHECK(four::isWPreserving(four::rotation4(30.0, plane("zx"))));

  Transform4d bad = Transform4d::Identity();
  bad.matrix()(3, 3) = std::nan("");
  CHECK(four::containsNonFinite(bad));
  CHECK_FALSE(four::containsNonFinite(Transform4d::Identity()));
}

// ---------------------------------------------------------------------------------------------
// Hyperplanes, frames, cut frames
// ---------------------------------------------------------------------------------------------

TEST_CASE("Hyperplane4::make normalizes", "[4d][linalg4]")
{
  const auto h = Hyperplane4::make(Vector4d(0, 0, 0, 2), 3);
  REQUIRE(h.has_value());
  CHECK(approxEqual(h->n, Vector4d::UnitW()));
  CHECK(h->d == Catch::Approx(1.5));
  CHECK_FALSE(Hyperplane4::make(Vector4d::Zero(), 1).has_value());
  CHECK_FALSE(Hyperplane4::make(Vector4d(0, 0, 0, std::nan("")), 1).has_value());
}

TEST_CASE("frame(H) is orthonormal, lies in H and follows the canonical axis rule", "[4d][linalg4]")
{
  SECTION("w = 2 -> XYZ frame")
  {
    const auto f = four::frame(*Hyperplane4::make(Vector4d::UnitW(), 2));
    CHECK(approxEqual(f.o, Vector4d(0, 0, 0, 2)));
    Matrix43d expected;
    expected << 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0;
    CHECK(approxEqual(f.E, expected));
  }
  SECTION("x = 0 -> YZW frame (Monge naming)")
  {
    const auto f = four::frame(*Hyperplane4::make(Vector4d::UnitX(), 0));
    Matrix43d expected;
    expected << 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1;
    CHECK(approxEqual(f.E, expected));
  }
  SECTION("hyperplane rotated with the object: n = R e_w -> E = R [e_x e_y e_z]")
  {
    const Transform4d r = four::rotation4(30.0, plane("xw"));
    const auto f = four::frame(*Hyperplane4::make(r.linear() * Vector4d::UnitW(), 0));
    const Matrix43d expected = r.linear().leftCols<3>();
    CHECK(approxEqual(f.E, expected));
  }
  SECTION("random hyperplanes")
  {
    std::mt19937 rng(4242);
    for (int i = 0; i < 200; ++i) {
      const auto h = *Hyperplane4::make(randomUnit4(rng), 3.0 * (i % 7) - 9.0);
      const auto f = four::frame(h);
      INFO("n = " << h.n.transpose() << ", d = " << h.d);
      CHECK(approxEqual(f.E.transpose() * f.E, Eigen::Matrix3d::Identity(), 1e-12));
      CHECK(approxEqual(f.E.transpose() * h.n, Vector3d::Zero(), 1e-12));
      CHECK(h.signedDistance(f.o) == Catch::Approx(0.0).margin(1e-12));
      // Round trip world <-> local for a point on H.
      const Vector3d p(0.3, -1.2, 2.5);
      CHECK(approxEqual(f.toLocal(f.toWorld(p)), p, 1e-12));
      CHECK(h.signedDistance(f.toWorld(p)) == Catch::Approx(0.0).margin(1e-12));
    }
  }
}

TEST_CASE("cutFrame(H1, H2) spans H1 ∩ H2", "[4d][linalg4]")
{
  SECTION("w = 1 and x = 0.5 -> F = [e_y e_z]")
  {
    const auto c = four::cutFrame(*Hyperplane4::make(Vector4d::UnitW(), 1),
                                  *Hyperplane4::make(Vector4d::UnitX(), 0.5));
    REQUIRE(c.has_value());
    CHECK(approxEqual(c->o, Vector4d(0.5, 0, 0, 1)));
    Matrix42d expected;
    expected << 0, 0, 1, 0, 0, 1, 0, 0;
    CHECK(approxEqual(c->F, expected));
  }
  SECTION("parallel hyperplanes have no cut frame")
  {
    const auto h1 = *Hyperplane4::make(Vector4d(1, 2, 3, 4), 0);
    CHECK_FALSE(four::cutFrame(h1, *Hyperplane4::make(Vector4d(1, 2, 3, 4), 5)).has_value());
    CHECK_FALSE(four::cutFrame(h1, *Hyperplane4::make(Vector4d(-1, -2, -3, -4), 1)).has_value());
  }
  SECTION("random pairs: orthonormal, in both hyperplanes, consistent cut transforms")
  {
    std::mt19937 rng(777);
    std::uniform_real_distribution<double> ud(-3.0, 3.0);
    int tested = 0;
    for (int i = 0; i < 300; ++i) {
      const auto h1 = *Hyperplane4::make(randomUnit4(rng), ud(rng));
      const auto h2 = *Hyperplane4::make(randomUnit4(rng), ud(rng));
      const auto c = four::cutFrame(h1, h2);
      if (!c) continue;
      ++tested;
      INFO("n1 = " << h1.n.transpose() << ", n2 = " << h2.n.transpose());
      // Accuracy degrades as H1 and H2 approach parallel; random pairs stay well-conditioned.
      const double tol = 1e-9;
      CHECK(approxEqual(c->F.transpose() * c->F, Eigen::Matrix2d::Identity(), tol));
      CHECK(approxEqual(c->F.transpose() * h1.n, Eigen::Vector2d::Zero(), tol));
      CHECK(approxEqual(c->F.transpose() * h2.n, Eigen::Vector2d::Zero(), tol));
      CHECK(h1.signedDistance(c->o) == Catch::Approx(0.0).margin(tol));
      CHECK(h2.signedDistance(c->o) == Catch::Approx(0.0).margin(tol));
      // o12 is the point of P closest to the origin -> orthogonal to P's directions.
      CHECK(approxEqual(c->F.transpose() * c->o, Eigen::Vector2d::Zero(), tol));

      // Cut transforms from both sides are rigid and agree on P.
      const auto f1 = four::frame(h1);
      const auto f2 = four::frame(h2);
      const Transform3d t1 = four::sliceToCutTransform(f1, *c);
      const Transform3d t2 = four::sliceToCutTransform(f2, *c);
      CHECK(approxEqual(t1.linear() * t1.linear().transpose(), Eigen::Matrix3d::Identity(), tol));
      CHECK(approxEqual(t2.linear() * t2.linear().transpose(), Eigen::Matrix3d::Identity(), tol));
      CHECK(t1.linear().determinant() == Catch::Approx(1.0).margin(tol));
      CHECK(t2.linear().determinant() == Catch::Approx(1.0).margin(tol));

      const Eigen::Vector2d q(ud(rng), ud(rng));
      const Vector4d x = c->toWorld(q);  // a point on P
      const Vector3d a = t1 * f1.toLocal(x);
      const Vector3d b = t2 * f2.toLocal(x);
      CHECK(approxEqual(a, Vector3d(q[0], q[1], 0.0), tol));
      CHECK(approxEqual(b, Vector3d(q[0], q[1], 0.0), tol));

      // A point of H1 off P: |z| is its distance from the trace of P inside H1.
      const Vector3d p(ud(rng), ud(rng), ud(rng));
      const Vector4d y = f1.toWorld(p);
      const Vector3d tp = t1 * p;
      const Vector4d foot = c->toWorld(tp.head<2>());
      CHECK(std::abs(tp[2]) == Catch::Approx((y - foot).norm()).margin(tol));
    }
    CHECK(tested > 250);
  }
}

// ---------------------------------------------------------------------------------------------
// Language: 4D transform syntax and toString() round trip
// ---------------------------------------------------------------------------------------------

TEST_CASE("4D transforms dump as 5x5 multmatrix and round-trip through the parser", "[4d][TransformNode]")
{
  FeatureGuard guard(Feature::Experimental4D, true);

  const std::vector<std::string> sources = {
    "rotate(30, plane=\"xw\") cube(1);",
    "rotate([[30, \"xw\"], [45, \"yz\"], [-20, \"zw\"]]) cube(1);",
    "translate([1, 2, 3, 4]) cube(1);",
    "scale([1, 2, 3, 4]) cube(1);",
    "mirror([1, 0, 0, 1]) cube(1);",
    "multmatrix([[1,0,0,0,1],[0,1,0,0,2],[0,0,1,0,3],[0,0,0,2,4],[0,0,0,0,1]]) cube(1);",
  };
  for (const auto& src : sources) {
    INFO("source: " << src);
    const auto first = instantiateScad(src);
    const auto t1 = findTransform(first.root);
    REQUIRE(t1 != nullptr);
    CHECK(t1->is4d);
    const std::string dump1 = t1->toString();
    INFO("dump: " << dump1);
    CHECK(dump1.rfind("multmatrix([[", 0) == 0);
    // 5 rows of 5 entries -> 25 numbers -> 20 ", " inside rows + 4 between rows.
    CHECK(std::count(dump1.begin(), dump1.end(), ',') == 24);

    const auto second = instantiateScad(dump1 + " cube(1);");
    const auto t2 = findTransform(second.root);
    REQUIRE(t2 != nullptr);
    CHECK(t2->is4d);
    CHECK(t2->toString() == dump1);  // fixed point of dump -> parse -> dump
    CHECK(approxEqual(t2->matrix4.matrix(), t1->matrix4.matrix(), 1e-5));  // dump uses 6 digits
  }
}

TEST_CASE("4D rotate syntax produces the expected matrices", "[4d][TransformNode]")
{
  FeatureGuard guard(Feature::Experimental4D, true);

  SECTION("plane list order: [[90,xy],[90,yw]] maps e_x to e_w")
  {
    const auto r = instantiateScad("rotate([[90, \"xy\"], [90, \"yw\"]]) cube(1);");
    const auto t = findTransform(r.root);
    REQUIRE(t != nullptr);
    CHECK(approxEqual(t->matrix4.linear() * Vector4d::UnitX(), Vector4d::UnitW()));
  }
  SECTION("w-free plane equals legacy rotate and keeps the 3D matrix in sync")
  {
    const auto r4 = instantiateScad("rotate(25, plane=\"xy\") cube(1);");
    const auto r3 = instantiateScad("rotate([0, 0, 25]) cube(1);");
    const auto t4 = findTransform(r4.root);
    const auto t3 = findTransform(r3.root);
    REQUIRE(t4 != nullptr);
    REQUIRE(t3 != nullptr);
    CHECK(t4->is4d);
    CHECK_FALSE(t3->is4d);
    CHECK(four::isWPreserving(t4->matrix4));
    CHECK(approxEqual(t4->matrix.matrix(), t3->matrix.matrix()));
  }
  SECTION("legacy 3D syntax stays 3D with the feature enabled")
  {
    for (const char *src :
         {"rotate([10, 20, 30]) cube(1);", "translate([1, 2, 3]) cube(1);", "scale(2) cube(1);"}) {
      INFO("source: " << src);
      const auto r = instantiateScad(src);
      const auto t = findTransform(r.root);
      REQUIRE(t != nullptr);
      CHECK_FALSE(t->is4d);
      const std::string dump = t->toString();
      CHECK(dump.rfind("multmatrix([[", 0) == 0);
      CHECK(std::count(dump.begin(), dump.end(), ',') == 15);  // 4x4
    }
  }
  SECTION("invalid plane gives the identity")
  {
    const auto r = instantiateScad("rotate(30, plane=\"xx\") cube(1);");
    const auto t = findTransform(r.root);
    REQUIRE(t != nullptr);
    CHECK(approxEqual(t->matrix.matrix(), Eigen::Matrix4d::Identity()));
  }
}

TEST_CASE("4D syntax is gated by the 4d experimental feature", "[4d][TransformNode]")
{
  FeatureGuard guard(Feature::Experimental4D, false);

  SECTION("plane= throws ExperimentalFeatureException (evaluation aborts)")
  {
    const auto r = instantiateScad("rotate(30, plane=\"xw\") cube(1);");
    CHECK(r.file_context == nullptr);  // SourceFile::instantiate swallowed the exception
    CHECK(findTransform(r.root) == nullptr);
  }
  SECTION("overloaded legacy syntax keeps its legacy (3D) meaning")
  {
    const auto r = instantiateScad("translate([1, 2, 3, 4]) cube(1);");
    REQUIRE(r.file_context != nullptr);
    const auto t = findTransform(r.root);
    REQUIRE(t != nullptr);
    CHECK_FALSE(t->is4d);
    CHECK(approxEqual(t->matrix.matrix(), Eigen::Matrix4d::Identity()));  // legacy: warning only
  }
}

#endif  // ENABLE_4D
