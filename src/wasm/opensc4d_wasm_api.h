/*
 *  opensc4D - 4D extension of OpenSCAD
 *
 *  This program is free software; you can redistribute it and/or modify
 *  it under the terms of the GNU General Public License as published by
 *  the Free Software Foundation; either version 2 of the License, or
 *  (at your option) any later version.
 */

#pragma once

#include <stdint.h>

#ifdef __cplusplus
extern "C" {
#endif

// Status bitmask returned by opensc4d_compile / opensc4d_slice / opensc4d_cut_v3.
enum Opensc4dStatusBits {
  OPENSC4D_STATUS_OK = 0,
  OPENSC4D_STATUS_PARSE_ERROR = 1,
  OPENSC4D_STATUS_EVAL_ERROR = 2,
  OPENSC4D_STATUS_OOM = 4,
  OPENSC4D_STATUS_PARALLEL_H1_H2 = 8
};

// Binary mesh header ("OSC4", little-endian, exactly 64 bytes).
enum Osc4HeaderConstants {
  OSC4_MAGIC = 0x3443534Fu,  // "OSC4"
  OSC4_VERSION = 1u,
  OSC4_FLAG_EMPTY = 1u << 0,
  OSC4_FLAG_IS_4D = 1u << 1,
  OSC4_FLAG_HAS_TRANSLUCENT = 1u << 2
};

// Layout of the binary buffer returned by opensc4d_get_mesh_ptr(view):
//   [0 .. 63]                            Osc4MeshHeader
//   [64 .. 64 + 36*N - 1]                float32 positions[9 * N] (flat-shaded triangles)
//   [64 + 36*N .. 64 + 72*N - 1]         float32 normals[9 * N]   (unit face normals)
//   [64 + 72*N .. 64 + 84*N - 1]         uint8_t colors[12 * N]   (RGBA per vertex, 0..255)
// where N = opaqueTriCount + translucentTriCount.
// Opaque triangles occupy [0 .. opaqueTriCount) and translucent triangles occupy
// [opaqueTriCount .. N).
struct Osc4MeshHeader {
  uint32_t magic;                // 0..3:   OSC4_MAGIC
  uint16_t version;              // 4..5:   OSC4_VERSION
  uint8_t viewId;                // 6:      0 = V1 (H1), 1 = V2 (H2)
  uint8_t flags;                 // 7:      OSC4_FLAG_*
  uint32_t opaqueTriCount;       // 8..11:  [0 .. opaqueTriCount)
  uint32_t translucentTriCount;  // 12..15: [opaqueTriCount .. N)
  float bboxMin[3];              // 16..27
  float bboxMax[3];              // 28..39
  char axisLabels[3][4];         // 40..51: null-padded ASCII labels
  uint8_t reserved[12];          // 52..63: zero-filled
};

// Initialize OpenSCAD builtins, Experimental4D + ExperimentalLazyUnion feature flags,
// Manifold backend, 64 MB GeometryCache cap, and optional Fontconfig/font directory.
// Returns 0 on success, non-zero status code on failure.
int opensc4d_init(const char *fonts_dir);

// Tier 1: Parse + instantiate SCAD source at time `t` ($t = t), evaluate script 4D overrides
// ($h1_n, $h1_d, $h2_n, $h2_d, $v3_*, $movie_view, $vpt, $vpr, $vpd), slice H1/H2, and cut V3.
int opensc4d_compile(const char *scad_src, double t, int apply_script_overrides);

// Tier 2: Re-slice only H1 and/or H2 that moved beyond 1e-12, then recompute V3.
int opensc4d_slice(double h1_nx, double h1_ny, double h1_nz, double h1_nw, double h1_d,
                   double h2_nx, double h2_ny, double h2_nz, double h2_nw, double h2_d,
                   int v3_source, double v3_offset, int v3_crossover, int v3_entry_branch,
                   int v3_flip, int v3_auto_flip);

// Tier 3: Reuse cached g1 & g2; recompute only the V3 2D cross-section.
int opensc4d_cut_v3(int v3_source, double v3_offset, int v3_crossover, int v3_entry_branch,
                    int v3_flip, int v3_auto_flip);

// Binary mesh buffer accessors (view: 0 = V1/H1, 1 = V2/H2). Valid until next API call.
const uint8_t *opensc4d_get_mesh_ptr(int view);
uint32_t opensc4d_get_mesh_len(int view);

// UTF-8 JSON payload (script overrides, V3 outlines + SVG path, timings, logs).
const char *opensc4d_get_state_json_ptr(void);
uint32_t opensc4d_get_state_json_len(void);

// Release cached 3D slices, AST, GeometryCache, and output buffers.
void opensc4d_clear_cache(void);

#ifdef __cplusplus
}  // extern "C"

static_assert(sizeof(Osc4MeshHeader) == 64, "Osc4MeshHeader must be exactly 64 bytes");
#endif
