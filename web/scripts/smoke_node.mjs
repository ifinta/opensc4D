#!/usr/bin/env node
// Node smoke test for the single-threaded Emscripten opensc4d_wasm worker bundle.
// Usage: node web/scripts/smoke_node.mjs

import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "../..");

const candidateDirs = [
  path.join(repoRoot, "web/public/wasm"),
  path.join(repoRoot, "build-wasm-4d"),
];

let wasmDir = null;
for (const dir of candidateDirs) {
  if (
    fs.existsSync(path.join(dir, "opensc4d_wasm.js")) &&
    fs.existsSync(path.join(dir, "opensc4d_wasm.wasm"))
  ) {
    wasmDir = dir;
    break;
  }
}

if (!wasmDir) {
  console.error(
    "ERROR: opensc4d_wasm.js / opensc4d_wasm.wasm not found in web/public/wasm/ or build-wasm-4d/.\n" +
      "Build them first with:\n" +
      "  ./scripts/wasm-base-docker-run.sh emcmake cmake -B build-wasm-4d \\\n" +
      "    -DWASM_BUILD_TYPE=worker-4d -DCMAKE_BUILD_TYPE=Release \\\n" +
      "    -DENABLE_4D=ON -DEXPERIMENTAL=1 -DENABLE_CGAL=OFF -DENABLE_MANIFOLD=ON\n" +
      "  ./scripts/wasm-base-docker-run.sh cmake --build build-wasm-4d -j3"
  );
  process.exit(2);
}

const wasmJsPath = path.join(wasmDir, "opensc4d_wasm.js");
const wasmBinPath = path.join(wasmDir, "opensc4d_wasm.wasm");
const wasmBytes = fs.readFileSync(wasmBinPath);
const wasmMB = (wasmBytes.byteLength / (1024 * 1024)).toFixed(2);
console.log(`Loaded WASM bundle: ${wasmBinPath} (${wasmBytes.byteLength} bytes / ${wasmMB} MiB)`);

const fontsDir = path.join(repoRoot, "web/public/fonts");
const fontFiles = ["fonts.conf", "LiberationSans-Regular.ttf", "LiberationSans-Bold.ttf"];
const fontPayloads = fontFiles.map((name) => ({
  name,
  data: new Uint8Array(fs.readFileSync(path.join(fontsDir, name))),
}));

// Provide `self` so the pure -sENVIRONMENT=web,worker ES6 module initializes cleanly in Node.
globalThis.self ??= globalThis;

const { default: OpenSCAD4D } = await import(pathToFileURL(wasmJsPath).href);

const Module = await OpenSCAD4D({
  wasmBinary: wasmBytes,
  preRun: [
    (mod) => {
      try {
        mod.FS.mkdir("/fonts");
      } catch {
        // already exists
      }
      try {
        mod.FS.mkdir("/tmp");
      } catch {
        // already exists
      }
      try {
        mod.FS.mkdir("/tmp/fontcache");
      } catch {
        // already exists
      }
      for (const { name, data } of fontPayloads) {
        mod.FS.writeFile(`/fonts/${name}`, data);
      }
      mod.ENV.FONTCONFIG_PATH = "/fonts";
      mod.ENV.FONTCONFIG_FILE = "/fonts/fonts.conf";
    },
  ],
});

function withCString(str, fn) {
  const byteLen = Module.lengthBytesUTF8(str) + 1;
  const ptr = Module._malloc(byteLen);
  assert.ok(ptr !== 0, "_malloc failed for C string");
  try {
    Module.stringToUTF8(str, ptr, byteLen);
    return fn(ptr);
  } finally {
    Module._free(ptr);
  }
}

function readStateJson() {
  const ptr = Module._opensc4d_get_state_json_ptr();
  const len = Module._opensc4d_get_state_json_len();
  assert.ok(ptr !== 0 && len > 0, "Empty state JSON");
  const slice = Module.HEAPU8.subarray(ptr, ptr + len);
  const text = new TextDecoder("utf-8").decode(slice);
  return JSON.parse(text);
}

function readOsc4Header(viewId) {
  const ptr = Module._opensc4d_get_mesh_ptr(viewId);
  const len = Module._opensc4d_get_mesh_len(viewId);
  assert.ok(ptr !== 0 && len >= 64, `Invalid OSC4 buffer for view ${viewId} (len=${len})`);
  const buf = Module.HEAPU8.slice(ptr, ptr + len).buffer;
  const dv = new DataView(buf);
  const magic = dv.getUint32(0, true);
  const version = dv.getUint16(4, true);
  const id = dv.getUint8(6);
  const flags = dv.getUint8(7);
  const opaqueTriCount = dv.getUint32(8, true);
  const translucentTriCount = dv.getUint32(12, true);
  const totalTris = opaqueTriCount + translucentTriCount;
  assert.equal(magic, 0x3443534f, `Bad OSC4 magic for view ${viewId}`);
  assert.equal(version, 1, `Bad OSC4 version for view ${viewId}`);
  assert.equal(id, viewId, `Mismatched OSC4 viewId`);
  assert.equal(len, 64 + totalTris * 84, `Unexpected OSC4 byte length for view ${viewId}`);
  return { len, flags, opaqueTriCount, translucentTriCount, totalTris };
}

function assertNoFontIssues(logs, label) {
  for (const entry of logs) {
    const txt = `${entry.group}: ${entry.text}`;
    assert.ok(
      !/fontconfig|cannot load font|no fonts|font.*warning|font.*error/i.test(txt),
      `Unexpected font issue in ${label}: ${txt}`
    );
  }
}

const initRc = withCString("/fonts", (ptr) => Module._opensc4d_init(ptr));
assert.equal(initRc, 0, `_opensc4d_init failed with status ${initRc}`);

// --- 1. Compile examples/4D/tesseract_mvp.scad ---
const tesseractSrc = fs.readFileSync(path.join(repoRoot, "examples/4D/tesseract_mvp.scad"), "utf8");
const tessRc = withCString(tesseractSrc, (ptr) => Module._opensc4d_compile(ptr, 0.0, 1));
assert.equal(tessRc, 0, `tesseract_mvp.scad failed with status ${tessRc}`);
const tessState = readStateJson();
const tessV1 = readOsc4Header(0);
const tessV2 = readOsc4Header(1);
assertNoFontIssues(tessState.logs, "tesseract_mvp.scad");
assert.ok(tessV1.totalTris > 0 && tessV2.totalTris > 0, "Expected non-empty tesseract slices");
console.log(
  `[tesseract_mvp.scad] V1 opaque=${tessV1.opaqueTriCount} trans=${tessV1.translucentTriCount} | ` +
    `V2 opaque=${tessV2.opaqueTriCount} trans=${tessV2.translucentTriCount} | ` +
    `V3 svgPathD=${tessState.v3.svgPathD.length} chars | ` +
    `timings(ms)=${JSON.stringify(tessState.timingsMs)}`
);

// --- 2. Compile examples/4D/saturn_4d_rings.scad (includes Liberation Sans Bold "-> TITAN" text) ---
const saturnSrc = fs.readFileSync(path.join(repoRoot, "examples/4D/saturn_4d_rings.scad"), "utf8");
const satRc = withCString(saturnSrc, (ptr) => Module._opensc4d_compile(ptr, 0.0, 1));
assert.equal(satRc, 0, `saturn_4d_rings.scad failed with status ${satRc}`);
const satState = readStateJson();
const satV1 = readOsc4Header(0);
const satV2 = readOsc4Header(1);
assertNoFontIssues(satState.logs, "saturn_4d_rings.scad");
assert.ok(satV1.totalTris > 0 && satV2.totalTris > 0, "Expected non-empty Saturn slices");
console.log(
  `[saturn_4d_rings.scad T1] V1 opaque=${satV1.opaqueTriCount} trans=${satV1.translucentTriCount} | ` +
    `V2 opaque=${satV2.opaqueTriCount} trans=${satV2.translucentTriCount} | ` +
    `V3 svgPathD=${satState.v3.svgPathD.length} chars | ` +
    `timings(ms)=${JSON.stringify(satState.timingsMs)} | logs=${satState.logs.length}`
);

// --- 3. Tier 2: move only H2 (x = 0 -> x = 0.25); H1 slice must be reused (slice1 === 0) ---
const t2Rc = Module._opensc4d_slice(0, 0, 0, 1, 0.0, 1, 0, 0, 0, 0.25, 0, 0.0, 0, 1, 0, 1);
assert.equal(t2Rc, 0, `Tier 2 _opensc4d_slice failed with status ${t2Rc}`);
const t2State = readStateJson();
assert.equal(t2State.timingsMs.slice1, 0, "Expected H1 cache reuse (slice1 === 0) in Tier 2");
console.log(
  `[saturn_4d_rings.scad T2] slice1=${t2State.timingsMs.slice1.toFixed(3)}ms ` +
    `slice2=${t2State.timingsMs.slice2.toFixed(3)}ms cutV3=${t2State.timingsMs.cutV3.toFixed(3)}ms`
);

// Restore H2 to x = 0.0 before Tier 3 portal hinge cut.
assert.equal(
  Module._opensc4d_slice(0, 0, 0, 1, 0.0, 1, 0, 0, 0, 0.0, 0, 0.0, 0, 1, 0, 1),
  0,
  "Failed restoring H2 to x=0"
);

// --- 4. Tier 3: cut through H2's -W "-> TITAN" bulkhead at offset = +0.23 (crossOver=1, entryBranch=+1) ---
const t3Rc = Module._opensc4d_cut_v3(0, 0.23, 1, 1, 0, 1);
assert.equal(t3Rc, 0, `Tier 3 _opensc4d_cut_v3 failed with status ${t3Rc}`);
const t3State = readStateJson();
assert.equal(t3State.timingsMs.slice1, 0);
assert.equal(t3State.timingsMs.slice2, 0);
assert.equal(t3State.v3.effectiveSource, "h2");
assert.equal(t3State.v3.exitBranch, -1);
assert.ok(Math.abs(t3State.v3.effectiveOffset - -0.23) < 1e-6);
assert.ok(t3State.v3.svgPathD.length > 0, "Expected non-empty V3 svgPathD at -W bulkhead");
console.log(
  `[saturn_4d_rings.scad T3] source=${t3State.v3.effectiveSource} offset=${t3State.v3.effectiveOffset} ` +
    `exitBranch=${t3State.v3.exitBranch} flip=${t3State.v3.effectiveFlip} ` +
    `svgPathD=${t3State.v3.svgPathD.length} chars area=${t3State.v3.area.toFixed(4)} ` +
    `cutV3=${t3State.timingsMs.cutV3.toFixed(3)}ms`
);

Module._opensc4d_clear_cache();
console.log("ALL PHASE 2 WASM SMOKE CHECKS PASSED.");
