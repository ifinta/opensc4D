/*
 *  opensc4D - unit tests for Phase 1 headless WASM C API adapter
 *
 *  This program is free software; you can redistribute it and/or modify
 *  it under the terms of the GNU General Public License as published by
 *  the Free Software Foundation; either version 2 of the License, or
 *  (at your option) any later version.
 */

#ifdef ENABLE_4D

#include "wasm/opensc4d_wasm_api.h"

#include <catch2/catch_all.hpp>
#include <cstdint>
#include <cstring>
#include <fstream>
#include <sstream>
#include <string>

#include "Feature.h"
#include "geometry/GeometryCache.h"

namespace {

struct FeatureStateGuard {
  bool prev_4d;
  bool prev_lazy;
  size_t prev_cache_mb;

  FeatureStateGuard()
    : prev_4d(Feature::Experimental4D.is_enabled()),
      prev_lazy(Feature::ExperimentalLazyUnion.is_enabled()),
      prev_cache_mb(GeometryCache::instance()->maxSizeMB())
  {
  }

  ~FeatureStateGuard()
  {
    opensc4d_clear_cache();
    const_cast<Feature&>(Feature::Experimental4D).enable(prev_4d);
    const_cast<Feature&>(Feature::ExperimentalLazyUnion).enable(prev_lazy);
    GeometryCache::instance()->setMaxSizeMB(prev_cache_mb);
  }
};

Osc4MeshHeader readHeader(int view)
{
  const uint8_t *ptr = opensc4d_get_mesh_ptr(view);
  const uint32_t len = opensc4d_get_mesh_len(view);
  REQUIRE(ptr != nullptr);
  REQUIRE(len >= sizeof(Osc4MeshHeader));
  Osc4MeshHeader hdr{};
  std::memcpy(&hdr, ptr, sizeof(Osc4MeshHeader));
  return hdr;
}

std::string readJson()
{
  const char *ptr = opensc4d_get_state_json_ptr();
  const uint32_t len = opensc4d_get_state_json_len();
  REQUIRE(ptr != nullptr);
  REQUIRE(len > 0);
  return std::string(ptr, len);
}

}  // namespace

TEST_CASE("opensc4d_wasm_api: init, OSC4 mesh partitioning, 3-tier cache, and V3 hinge",
          "[4d][wasm]")
{
  const FeatureStateGuard guard;

  REQUIRE(opensc4d_init(nullptr) == OPENSC4D_STATUS_OK);
  CHECK(Feature::Experimental4D.is_enabled());
  CHECK(Feature::ExperimentalLazyUnion.is_enabled());
  CHECK(GeometryCache::instance()->maxSizeMB() == 64u);

  SECTION("Tier 1 compile packs opaque then translucent triangles and script overrides")
  {
    const char *scad =
      "$h1_n = [0, 0, 0, 1];\n"
      "$h1_d = 0.0;\n"
      "$h2_n = [1, 0, 0, 0];\n"
      "$h2_d = 0.0;\n"
      "$movie_view = \"v1\";\n"
      "$vpt = [1, 2, 3];\n"
      "$vpr = [60, 0, 45];\n"
      "$vpd = 10 + 5 * $t;\n"
      "echo(\"wasm-smoke\");\n"
      "color([0.9, 0.2, 0.1, 1.0])\n"
      "  translate([0.4, 0, 0, 0]) cube([0.4, 1.0, 1.0, 1.0], center = true);\n"
      "color([0.2, 0.6, 0.9, 0.3])\n"
      "  translate([0, 0, 0, -0.2]) cube([1.0, 1.2, 1.2, 0.8], center = true);\n";

    const int rc1 = opensc4d_compile(scad, 0.5, 1);
    INFO(readJson());
    REQUIRE(rc1 == OPENSC4D_STATUS_OK);

    const Osc4MeshHeader h1_hdr = readHeader(0);
    const uint32_t h1_len = opensc4d_get_mesh_len(0);
    CHECK(h1_hdr.magic == OSC4_MAGIC);
    CHECK(h1_hdr.version == OSC4_VERSION);
    CHECK(h1_hdr.viewId == 0);
    CHECK((h1_hdr.flags & OSC4_FLAG_IS_4D) != 0);
    CHECK((h1_hdr.flags & OSC4_FLAG_EMPTY) == 0);
    CHECK((h1_hdr.flags & OSC4_FLAG_HAS_TRANSLUCENT) != 0);
    CHECK(h1_hdr.opaqueTriCount > 0u);
    CHECK(h1_hdr.translucentTriCount > 0u);

    const uint32_t total_tris = h1_hdr.opaqueTriCount + h1_hdr.translucentTriCount;
    CHECK(h1_len == sizeof(Osc4MeshHeader) + total_tris * 84u);
    CHECK(std::string(h1_hdr.axisLabels[0]) == "X");
    CHECK(std::string(h1_hdr.axisLabels[1]) == "Y");
    CHECK(std::string(h1_hdr.axisLabels[2]) == "Z");

    // Verify all opaque alphas (255) precede all translucent alphas (< 255).
    const uint8_t *col_base = opensc4d_get_mesh_ptr(0) + sizeof(Osc4MeshHeader) + total_tris * 72u;
    for (uint32_t ti = 0; ti < h1_hdr.opaqueTriCount; ++ti) {
      CHECK(col_base[ti * 12u + 3u] == 255u);
    }
    for (uint32_t ti = h1_hdr.opaqueTriCount; ti < total_tris; ++ti) {
      CHECK(col_base[ti * 12u + 3u] < 255u);
    }

    const Osc4MeshHeader h2_hdr = readHeader(1);
    CHECK(h2_hdr.magic == OSC4_MAGIC);
    CHECK(h2_hdr.viewId == 1);
    CHECK(std::string(h2_hdr.axisLabels[0]) == "Y");
    CHECK(std::string(h2_hdr.axisLabels[1]) == "Z");
    CHECK(std::string(h2_hdr.axisLabels[2]) == "W");

    const std::string json = readJson();
    CHECK(json.find("\"movieView\":\"v1\"") != std::string::npos);
    CHECK(json.find("\"vpd\":12.5") != std::string::npos);
    CHECK(json.find("\"vpt\":[1,2,3]") != std::string::npos);
    CHECK(json.find("wasm-smoke") != std::string::npos);
    CHECK(json.find("\"entryBranch\":1") != std::string::npos);
    CHECK(json.find("\"exitBranch\":-1") != std::string::npos);

    // Tier 2: move only H2 (x = 0 -> x = 0.4); H1 must be reused (slice1 == 0).
    const int s2 = opensc4d_slice(0, 0, 0, 1, 0.0, 1, 0, 0, 0, 0.4, 0, 0.0, 0, 1, 0, 1);
    CHECK(s2 == OPENSC4D_STATUS_OK);
    const std::string json2 = readJson();
    CHECK(json2.find("\"slice1\":0,") != std::string::npos);

    // Restore H2 to x = 0.0 for V3 hinge tests.
    REQUIRE(opensc4d_slice(0, 0, 0, 1, 0.0, 1, 0, 0, 0, 0.0, 0, 0.0, 0, 1, 0, 1) ==
            OPENSC4D_STATUS_OK);

    // Tier 3: crossOver with entryBranch = +1 across offset = +0.4 -> H2 at -0.4 (auto-flipped).
    REQUIRE(opensc4d_cut_v3(0, 0.4, 1, 1, 0, 1) == OPENSC4D_STATUS_OK);
    const std::string json3 = readJson();
    CHECK(json3.find("\"slice1\":0,\"slice2\":0") != std::string::npos);
    CHECK(json3.find("\"effectiveSource\":\"h2\"") != std::string::npos);
    CHECK(json3.find("\"effectiveOffset\":-0.4") != std::string::npos);
    CHECK(json3.find("\"entryBranch\":1") != std::string::npos);
    CHECK(json3.find("\"exitBranch\":-1") != std::string::npos);
    CHECK(json3.find("\"effectiveFlip\":true") != std::string::npos);
    CHECK(json3.find("\"svgPathD\":\"M ") != std::string::npos);
    CHECK(json3.find(" Z\"") != std::string::npos);

    // Tier 3: crossOver with entryBranch = +1 at offset = -0.4 -> H1 at +0.4 (unflipped).
    REQUIRE(opensc4d_cut_v3(0, -0.4, 1, 1, 0, 1) == OPENSC4D_STATUS_OK);
    const std::string json4 = readJson();
    CHECK(json4.find("\"effectiveSource\":\"h1\"") != std::string::npos);
    CHECK(json4.find("\"effectiveOffset\":0.4") != std::string::npos);
    CHECK(json4.find("\"effectiveFlip\":false") != std::string::npos);
    CHECK(json4.find("\"svgPathD\":\"M ") != std::string::npos);
  }

  SECTION("Parse error, parallel hyperplanes, and clear_cache")
  {
    const int bad = opensc4d_compile("cube([1, 2, );", 0.0, 1);
    CHECK((bad & OPENSC4D_STATUS_PARSE_ERROR) != 0);
    CHECK(readHeader(0).flags & OSC4_FLAG_EMPTY);

    const int rc_cube = opensc4d_compile("cube([2, 2, 2, 2], center = true);", 0.0, 0);
    INFO(readJson());
    REQUIRE(rc_cube == OPENSC4D_STATUS_OK);
    const int par = opensc4d_slice(0, 0, 0, 1, 0.0, 0, 0, 0, 1, 0.5, 0, 0.0, 0, 1, 0, 1);
    CHECK((par & OPENSC4D_STATUS_PARALLEL_H1_H2) != 0);
    CHECK(readJson().find("\"parallel\":true") != std::string::npos);

    opensc4d_clear_cache();
    CHECK((readHeader(0).flags & OSC4_FLAG_EMPTY) != 0);
    CHECK((readHeader(1).flags & OSC4_FLAG_EMPTY) != 0);
  }

  SECTION("Font bundle + tesseract_mvp.scad and saturn_4d_rings.scad")
  {
    auto loadText = [](const char *path) {
      std::ifstream in(path);
      REQUIRE(in.is_open());
      std::ostringstream ss;
      ss << in.rdbuf();
      return ss.str();
    };

    REQUIRE(opensc4d_init("web/public/fonts") == OPENSC4D_STATUS_OK);

    const std::string tess_src = loadText("examples/4D/tesseract_mvp.scad");
    REQUIRE(opensc4d_compile(tess_src.c_str(), 0.0, 0) != OPENSC4D_STATUS_PARSE_ERROR);
    const int tess_rc = opensc4d_slice(0, 0, 0, 1, 0.0, 1, 0, 0, 0, 0.0, 0, 0.0, 0, 1, 0, 1);
    INFO(readJson());
    REQUIRE(tess_rc == OPENSC4D_STATUS_OK);
    CHECK(readHeader(0).opaqueTriCount > 0u);
    CHECK(readHeader(1).opaqueTriCount > 0u);

    const std::string sat_src = loadText("examples/4D/saturn_4d_rings.scad");
    const int sat_rc = opensc4d_compile(sat_src.c_str(), 0.0, 1);
    const std::string sat_json = readJson();
    INFO(sat_json);
    REQUIRE(sat_rc == OPENSC4D_STATUS_OK);
    CHECK(sat_json.find("Fontconfig") == std::string::npos);
    CHECK(sat_json.find("FONT_WARNING") == std::string::npos);
    CHECK(readHeader(0).opaqueTriCount > 0u);
    CHECK(readHeader(1).opaqueTriCount > 0u);

    // Tier 3 cut through H2's -W "-> TITAN" bulkhead at offset = +0.23 (entryBranch = +1).
    REQUIRE(opensc4d_cut_v3(0, 0.23, 1, 1, 0, 1) == OPENSC4D_STATUS_OK);
    const std::string t3_json = readJson();
    INFO(t3_json);
    CHECK(t3_json.find("\"effectiveSource\":\"h2\"") != std::string::npos);
    CHECK(t3_json.find("\"effectiveOffset\":-0.23") != std::string::npos);
    CHECK(t3_json.find("\"exitBranch\":-1") != std::string::npos);
    CHECK(t3_json.find("\"svgPathD\":\"M ") != std::string::npos);
  }
}

#endif  // ENABLE_4D
