/// <reference lib="webworker" />

import type { StateJson, WorkerRequest, WorkerResponse } from "./protocol";

interface EmscriptenModule4D {
  FS: {
    mkdir: (path: string) => void;
    writeFile: (path: string, data: Uint8Array) => void;
  };
  ENV: Record<string, string>;
  HEAPU8: Uint8Array;
  lengthBytesUTF8: (str: string) => number;
  stringToUTF8: (str: string, outPtr: number, maxBytesToWrite: number) => void;
  _malloc: (size: number) => number;
  _free: (ptr: number) => void;
  _opensc4d_init: (fontsDirPtr: number) => number;
  _opensc4d_compile: (srcPtr: number, t: number, applyOverrides: number) => number;
  _opensc4d_slice: (
    h1nx: number,
    h1ny: number,
    h1nz: number,
    h1nw: number,
    h1d: number,
    h2nx: number,
    h2ny: number,
    h2nz: number,
    h2nw: number,
    h2d: number,
    v3Source: number,
    v3Offset: number,
    v3CrossOver: number,
    v3EntryBranch: number,
    v3Flip: number,
    v3AutoFlip: number
  ) => number;
  _opensc4d_cut_v3: (
    v3Source: number,
    v3Offset: number,
    v3CrossOver: number,
    v3EntryBranch: number,
    v3Flip: number,
    v3AutoFlip: number
  ) => number;
  _opensc4d_get_mesh_ptr: (view: number) => number;
  _opensc4d_get_mesh_len: (view: number) => number;
  _opensc4d_get_state_json_ptr: () => number;
  _opensc4d_get_state_json_len: () => number;
  _opensc4d_clear_cache: () => void;
}

const FONT_FILES = ["fonts.conf", "LiberationSans-Regular.ttf", "LiberationSans-Bold.ttf"];
const textDecoder = new TextDecoder("utf-8");

let mod: EmscriptenModule4D | null = null;

function post(msg: WorkerResponse, transfer?: Transferable[]): void {
  if (transfer && transfer.length > 0) {
    self.postMessage(msg, transfer);
  } else {
    self.postMessage(msg);
  }
}

function withCString<T>(m: EmscriptenModule4D, str: string, fn: (ptr: number) => T): T {
  const byteLen = m.lengthBytesUTF8(str) + 1;
  const ptr = m._malloc(byteLen);
  if (ptr === 0) throw new Error("WASM _malloc failed");
  try {
    m.stringToUTF8(str, ptr, byteLen);
    return fn(ptr);
  } finally {
    m._free(ptr);
  }
}

function readStateJson(m: EmscriptenModule4D): StateJson {
  const ptr = m._opensc4d_get_state_json_ptr();
  const len = m._opensc4d_get_state_json_len();
  if (ptr === 0 || len === 0) {
    throw new Error("Empty state JSON from opensc4d_wasm");
  }
  const text = textDecoder.decode(m.HEAPU8.subarray(ptr, ptr + len));
  return JSON.parse(text) as StateJson;
}

function copyMeshBuffer(m: EmscriptenModule4D, viewId: number): ArrayBuffer | undefined {
  const ptr = m._opensc4d_get_mesh_ptr(viewId);
  const len = m._opensc4d_get_mesh_len(viewId);
  if (ptr === 0 || len < 64) return undefined;
  return m.HEAPU8.slice(ptr, ptr + len).buffer;
}

function ensureDir(m: EmscriptenModule4D, dir: string): void {
  try {
    m.FS.mkdir(dir);
  } catch {
    // Already exists in MEMFS.
  }
}

async function initEngine(appBaseUrl: string): Promise<void> {
  const base = appBaseUrl.endsWith("/") ? appBaseUrl : `${appBaseUrl}/`;
  const wasmUrl = new URL("wasm/opensc4d_wasm.wasm", base).href;
  const jsUrl = new URL("wasm/opensc4d_wasm.js", base).href;

  // Verify binary exists and has the WebAssembly magic header (\0asm) before importing JS glue.
  let wasmResp: Response;
  try {
    wasmResp = await fetch(wasmUrl);
  } catch {
    post({
      type: "wasmMissing",
      message: "opensc4d_wasm.wasm could not be fetched. Run the Phase 2 Emscripten build to enable live 4D evaluation.",
    });
    return;
  }

  if (!wasmResp.ok) {
    post({
      type: "wasmMissing",
      message: `opensc4d_wasm.wasm not found (HTTP ${wasmResp.status}). Build it with WASM_BUILD_TYPE=worker-4d (-j3) to enable live evaluation.`,
    });
    return;
  }

  const wasmBytes = await wasmResp.arrayBuffer();
  const magic = new Uint8Array(wasmBytes, 0, Math.min(4, wasmBytes.byteLength));
  if (
    magic.length < 4 ||
    magic[0] !== 0x00 ||
    magic[1] !== 0x61 ||
    magic[2] !== 0x73 ||
    magic[3] !== 0x6d
  ) {
    post({
      type: "wasmMissing",
      message: "wasm/opensc4d_wasm.wasm is not a valid WebAssembly binary (likely missing build artifact). Build Phase 2 first.",
    });
    return;
  }

  // Fetch bundled SIL OFL Liberation Sans fonts + minimal Fontconfig XML for MEMFS /fonts.
  const fontPayloads = await Promise.all(
    FONT_FILES.map(async (name) => {
      const url = new URL(`fonts/${name}`, base).href;
      const resp = await fetch(url);
      if (!resp.ok) throw new Error(`Failed to fetch font asset: ${name} (HTTP ${resp.status})`);
      return { name, data: new Uint8Array(await resp.arrayBuffer()) };
    })
  );

  // Runtime dynamic import keeps Vite/Rollup builds green before opensc4d_wasm.js is compiled.
  const glue = (await import(/* @vite-ignore */ jsUrl)) as {
    default: (opts: Record<string, unknown>) => Promise<EmscriptenModule4D>;
  };

  const instance = await glue.default({
    wasmBinary: new Uint8Array(wasmBytes),
    preRun: [
      (m: EmscriptenModule4D) => {
        ensureDir(m, "/fonts");
        ensureDir(m, "/tmp");
        ensureDir(m, "/tmp/fontcache");
        for (const f of fontPayloads) {
          m.FS.writeFile(`/fonts/${f.name}`, f.data);
        }
        m.ENV.FONTCONFIG_PATH = "/fonts";
        m.ENV.FONTCONFIG_FILE = "/fonts/fonts.conf";
      },
    ],
  });

  const initRc = withCString(instance, "/fonts", (ptr) => instance._opensc4d_init(ptr));
  if (initRc !== 0) {
    const st = readStateJson(instance);
    throw new Error(`_opensc4d_init failed (code ${initRc}): ${st.logs.map((l) => l.text).join("; ")}`);
  }

  mod = instance;
  post({ type: "ready" });
}

self.onmessage = async (ev: MessageEvent<WorkerRequest>) => {
  const req = ev.data;
  try {
    if (req.type === "init") {
      await initEngine(req.appBaseUrl);
      return;
    }

    if (!mod) {
      post({
        type: "error",
        genId: req.genId,
        message: "WASM engine is not initialized yet.",
      });
      return;
    }

    if (req.type === "compile") {
      withCString(mod, req.source, (ptr) =>
        mod!._opensc4d_compile(ptr, req.t, req.applyScriptOverrides ? 1 : 0)
      );
      const state = readStateJson(mod);
      const v1Buffer = copyMeshBuffer(mod, 0);
      const v2Buffer = copyMeshBuffer(mod, 1);
      const transfer: Transferable[] = [];
      if (v1Buffer) transfer.push(v1Buffer);
      if (v2Buffer) transfer.push(v2Buffer);
      post({ type: "result", genId: req.genId, kind: "compile", state, v1Buffer, v2Buffer }, transfer);
      return;
    }

    if (req.type === "slice") {
      const { h1, h2, v3 } = req;
      mod._opensc4d_slice(
        h1.n[0],
        h1.n[1],
        h1.n[2],
        h1.n[3],
        h1.d,
        h2.n[0],
        h2.n[1],
        h2.n[2],
        h2.n[3],
        h2.d,
        v3.source === "h2" ? 1 : 0,
        v3.offset,
        v3.crossOver ? 1 : 0,
        v3.entryBranch,
        v3.flipView ? 1 : 0,
        v3.autoFlipTowardPortal ? 1 : 0
      );
      const state = readStateJson(mod);
      const transfer: Transferable[] = [];
      // Only transfer updated 3D slices (timingsMs.slice* > 0 means that mesh changed).
      let v1Buffer: ArrayBuffer | undefined;
      let v2Buffer: ArrayBuffer | undefined;
      if (state.timingsMs.slice1 > 0) {
        v1Buffer = copyMeshBuffer(mod, 0);
        if (v1Buffer) transfer.push(v1Buffer);
      }
      if (state.timingsMs.slice2 > 0) {
        v2Buffer = copyMeshBuffer(mod, 1);
        if (v2Buffer) transfer.push(v2Buffer);
      }
      post({ type: "result", genId: req.genId, kind: "slice", state, v1Buffer, v2Buffer }, transfer);
      return;
    }

    if (req.type === "cutV3") {
      const { v3 } = req;
      mod._opensc4d_cut_v3(
        v3.source === "h2" ? 1 : 0,
        v3.offset,
        v3.crossOver ? 1 : 0,
        v3.entryBranch,
        v3.flipView ? 1 : 0,
        v3.autoFlipTowardPortal ? 1 : 0
      );
      const state = readStateJson(mod);
      post({ type: "result", genId: req.genId, kind: "cutV3", state });
      return;
    }

    if (req.type === "clearCache") {
      mod._opensc4d_clear_cache();
      const state = readStateJson(mod);
      const v1Buffer = copyMeshBuffer(mod, 0);
      const v2Buffer = copyMeshBuffer(mod, 1);
      const transfer: Transferable[] = [];
      if (v1Buffer) transfer.push(v1Buffer);
      if (v2Buffer) transfer.push(v2Buffer);
      post({ type: "result", genId: req.genId, kind: "clearCache", state, v1Buffer, v2Buffer }, transfer);
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    const fatal = err instanceof WebAssembly.RuntimeError;
    post({
      type: "error",
      genId: req.type === "init" ? undefined : req.genId,
      message,
      fatal,
    });
  }
};
