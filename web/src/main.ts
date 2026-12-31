import "./styles.css";
import { BUILTIN_SAMPLES, type ScadSample } from "./samples";
import { ExportModal } from "./ui/ExportModal";
import { HyperplaneDrawer } from "./ui/HyperplaneDrawer";
import { Viewport2D } from "./viewer/Viewport2D";
import { Viewport3D, type CameraPose } from "./viewer/Viewport3D";
import { Opensc4dWorkerClient, type EvalResult } from "./worker/client";
import {
  formatHyperplaneEquation,
  OPENSC4D_STATUS_EVAL_ERROR,
  OPENSC4D_STATUS_OOM,
  OPENSC4D_STATUS_PARSE_ERROR,
  type LogEntry,
  type MovieView,
  type ScriptCameraOverrides,
} from "./worker/protocol";

const app = document.getElementById("app")!;
app.innerHTML = `
  <div class="shell">
    <header class="toolbar">
      <span class="brand">opensc4D</span>
      <select id="sample-select" title="Built-in 4D examples"></select>
      <button id="btn-compile" class="primary" title="Compile & Render (F5)">Compile (F5)</button>
      <button id="btn-fit" title="Reset/Fit V1, V2, V3 cameras">Fit All</button>
      <button id="btn-export" title="Export MP4 (WebCodecs) or Lossless PNG ZIP">Export…</button>
      <button id="btn-toggle-editor" class="active">Editor</button>
      <button id="btn-toggle-drawer" class="active">Hyperplanes</button>
      <span class="spacer"></span>
      <span id="timings-readout" class="mono" style="font-size:11px;color:var(--text-muted)"></span>
      <span class="status-pill">
        <span id="status-dot" class="status-dot"></span>
        <span id="status-text">Initializing…</span>
      </span>
    </header>

    <div id="wasm-banner" class="banner">
      <span id="wasm-banner-text"></span>
      <code>node web/scripts/smoke_node.mjs</code>
    </div>

    <div class="workspace">
      <aside id="editor-pane" class="editor-pane">
        <div class="pane-header">
          <span id="active-filename">saturn_4d_rings.scad</span>
          <label><input id="chk-follow-vp" type="checkbox" checked /> Follow $vp*</label>
        </div>
        <textarea id="code-editor" class="code-editor" spellcheck="false"></textarea>
        <div class="console-pane">
          <div class="pane-header">
            <span>Console</span>
            <button id="btn-clear-log" class="small-btn">Clear</button>
          </div>
          <div id="console-log" class="console-log"></div>
        </div>
      </aside>

      <main class="center-pane">
        <div class="viewport-grid">
          <div class="top-views">
            <section class="viewport-card">
              <div class="pane-header">
                <span id="label-v1">V1 — H₁: w = 0 (X, Y, Z)</span>
                <label><input id="chk-lock-cam" type="checkbox" checked /> Lock V1↔V2</label>
              </div>
              <div id="view-v1" class="viewport-body"></div>
            </section>
            <section class="viewport-card">
              <div class="pane-header">
                <span id="label-v2">V2 — H₂: x = 0 (Y, Z, W)</span>
                <span id="v2-tri-count" class="mono"></span>
              </div>
              <div id="view-v2" class="viewport-body"></div>
            </section>
          </div>
          <div class="bottom-view">
            <section class="viewport-card" style="flex:1">
              <div class="pane-header">
                <span id="label-v3">V3 — P = H₁ ∩ H₂ (Y, Z)</span>
                <button id="btn-fit-v3" class="small-btn">Fit 2D</button>
              </div>
              <div id="view-v3" class="viewport-body"></div>
            </section>
          </div>
        </div>

        <footer class="transport-bar">
          <button id="btn-play">Play</button>
          <label style="display:inline-flex;align-items:center;gap:4px">
            <input id="chk-loop" type="checkbox" checked /> Loop
          </label>
          <span class="mono" style="width:74px">$t = <span id="t-readout">0.000</span></span>
          <button id="btn-t-prev" class="small-btn step-btn" title="Step back 1 frame">−</button>
          <input id="t-slider" type="range" min="0" max="1000" value="0" />
          <button id="btn-t-next" class="small-btn step-btn" title="Step forward 1 frame">+</button>
          <label style="display:inline-flex;align-items:center;gap:4px" title="Pause between sequential frames (auto-filled to first frame time + 30% until manually edited)">
            Wait (s) <input id="inp-wait" type="number" min="0" max="60" step="0.05" placeholder="auto" />
          </label>
          <button id="btn-wait-auto" class="small-btn" title="Reset Wait (s) to auto-detect">Auto</button>
          <label style="display:inline-flex;align-items:center;gap:4px">
            Steps <input id="inp-steps" type="number" min="2" max="1000" value="120" />
          </label>
        </footer>
      </main>

      <aside id="drawer-pane" class="drawer-pane"></aside>
    </div>
  </div>
`;

const sampleSelect = document.getElementById("sample-select") as HTMLSelectElement;
const codeEditor = document.getElementById("code-editor") as HTMLTextAreaElement;
const activeFilename = document.getElementById("active-filename") as HTMLElement;
const consoleLog = document.getElementById("console-log") as HTMLElement;
const statusDot = document.getElementById("status-dot") as HTMLElement;
const statusText = document.getElementById("status-text") as HTMLElement;
const timingsReadout = document.getElementById("timings-readout") as HTMLElement;
const wasmBanner = document.getElementById("wasm-banner") as HTMLElement;
const wasmBannerText = document.getElementById("wasm-banner-text") as HTMLElement;
const labelV1 = document.getElementById("label-v1") as HTMLElement;
const labelV2 = document.getElementById("label-v2") as HTMLElement;
const labelV3 = document.getElementById("label-v3") as HTMLElement;
const v2TriCount = document.getElementById("v2-tri-count") as HTMLElement;
const chkLockCam = document.getElementById("chk-lock-cam") as HTMLInputElement;
const chkFollowVp = document.getElementById("chk-follow-vp") as HTMLInputElement;
const btnPlay = document.getElementById("btn-play") as HTMLButtonElement;
const chkLoop = document.getElementById("chk-loop") as HTMLInputElement;
const tSlider = document.getElementById("t-slider") as HTMLInputElement;
const tReadout = document.getElementById("t-readout") as HTMLElement;
const btnTPrev = document.getElementById("btn-t-prev") as HTMLButtonElement;
const btnTNext = document.getElementById("btn-t-next") as HTMLButtonElement;
const inpWait = document.getElementById("inp-wait") as HTMLInputElement;
const btnWaitAuto = document.getElementById("btn-wait-auto") as HTMLButtonElement;
const inpSteps = document.getElementById("inp-steps") as HTMLInputElement;
const editorPane = document.getElementById("editor-pane") as HTMLElement;
const drawerPane = document.getElementById("drawer-pane") as HTMLElement;

function findSampleFromQuery(raw: string | null): ScadSample | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  const lower = trimmed.toLowerCase();
  const stem = lower.endsWith(".scad") ? lower.slice(0, -5) : lower;
  return BUILTIN_SAMPLES.find(
    (s) =>
      s.filename === trimmed ||
      s.id === trimmed ||
      s.filename.toLowerCase() === lower ||
      s.id.toLowerCase() === stem ||
      s.filename.toLowerCase().replace(/\.scad$/, "") === stem
  );
}

for (const s of BUILTIN_SAMPLES) {
  const opt = document.createElement("option");
  opt.value = s.id;
  opt.textContent = s.label;
  sampleSelect.appendChild(opt);
}
const initialSample =
  findSampleFromQuery(new URLSearchParams(window.location.search).get("sample")) ??
  BUILTIN_SAMPLES[0];
sampleSelect.value = initialSample.id;
activeFilename.textContent = initialSample.filename;
codeEditor.value = initialSample.source;

let currentT = 0;
let autoFitNext = true;
let playing = false;
let playRunToken = 0;
let playWaitTimer: number | null = null;
let playWaitResolve: (() => void) | null = null;
let userOverriddenWait = false;
let autoWaitPopulated = false;
let activeWaitSec = 0;
let syncingCam = false;
let lastMovieView: MovieView = "all";
let v1Labels: [string, string, string] = ["X", "Y", "Z"];
let v2Labels: [string, string, string] = ["Y", "Z", "W"];

function setStatus(cls: "" | "ready" | "busy" | "warn" | "err", text: string): void {
  statusDot.className = cls ? `status-dot ${cls}` : "status-dot";
  statusText.textContent = text;
}

function appendLogs(entries: LogEntry[], replace = false): void {
  if (replace) consoleLog.innerHTML = "";
  for (const e of entries) {
    const line = document.createElement("div");
    line.className = `log-line ${e.group.toUpperCase()}`;
    line.textContent = e.text;
    consoleLog.appendChild(line);
  }
  consoleLog.scrollTop = consoleLog.scrollHeight;
}

function syncPose(source: Viewport3D, target: Viewport3D, pose: CameraPose): void {
  if (!chkLockCam.checked || syncingCam) return;
  void source;
  syncingCam = true;
  target.setCameraPose(pose);
  syncingCam = false;
}

const view1 = new Viewport3D(document.getElementById("view-v1")!, (pose) =>
  syncPose(view1, view2, pose)
);
const view2 = new Viewport3D(document.getElementById("view-v2")!, (pose) =>
  syncPose(view2, view1, pose)
);
const view3 = new Viewport2D(document.getElementById("view-v3")!);

const drawer = new HyperplaneDrawer(drawerPane, {
  onHyperplanesChange: (h1, h2, v3) => {
    if (client.isReady) client.requestSlice(h1, h2, v3);
  },
  onV3Change: (v3) => {
    if (client.isReady) client.requestCutV3(v3);
  },
  onResetDefaults: (h1, h2, v3) => {
    if (client.isReady) client.requestSlice(h1, h2, v3);
  },
});

function applyScriptCamera(cam: ScriptCameraOverrides): boolean {
  if (!chkFollowVp.checked) return false;
  if (!cam.vpt && !cam.vpr && cam.vpd === null) return false;
  const vpt = cam.vpt ?? [0, 0, 0];
  const vpr = cam.vpr ?? [55, 0, 25];
  const vpd = cam.vpd ?? 18;
  syncingCam = true;
  view1.applyOpenScadCamera(vpt, vpr, vpd);
  if (chkLockCam.checked) {
    view2.applyOpenScadCamera(vpt, vpr, vpd);
  }
  syncingCam = false;
  return true;
}

function updateViewportHeaders(res: EvalResult): void {
  const { h1, h2 } = drawer.getState();
  labelV1.textContent = `V1 — H₁: ${formatHyperplaneEquation(h1)} (${v1Labels.join(",")})`;
  labelV2.textContent = `V2 — H₂: ${formatHyperplaneEquation(h2)} (${v2Labels.join(",")})`;
  const v3 = res.state.v3;
  if (v3.parallel) {
    labelV3.textContent = "V3 — H₁ ∥ H₂ (parallel)";
  } else {
    const src = v3.effectiveSource === "h1" ? "H₁" : "H₂";
    const off = Math.abs(v3.effectiveOffset) < 5e-4 ? 0 : v3.effectiveOffset;
    const offStr = `${off >= 0 ? "+" : ""}${off.toFixed(3)}`;
    labelV3.textContent = `V3 — ${src} cut ${offStr} (${v3.axisLabels.join(",")})${v3.effectiveFlip ? " [flipped]" : ""}`;
  }
  const tm = res.state.timingsMs;
  timingsReadout.textContent = `T1:${tm.compile.toFixed(0)}ms H1:${tm.slice1.toFixed(0)}ms H2:${tm.slice2.toFixed(0)}ms V3:${tm.cutV3.toFixed(1)}ms`;
}

function handleResult(res: EvalResult): void {
  const st = res.state;
  if (st.logs.length > 0 || res.kind === "compile") {
    appendLogs(st.logs, res.kind === "compile");
  }

  if (st.status & OPENSC4D_STATUS_PARSE_ERROR) {
    setStatus("err", "Parse error");
  } else if (st.status & OPENSC4D_STATUS_OOM) {
    setStatus("err", "Out of memory");
  } else if (st.status & OPENSC4D_STATUS_EVAL_ERROR) {
    setStatus("err", "Eval error");
  } else {
    setStatus("ready", "Ready");
  }

  if (res.kind === "compile") {
    lastMovieView = st.scriptOverrides.movieView;
    drawer.syncFromScriptOverrides(st.scriptOverrides, st.v3);
  } else {
    drawer.updateStatusReadouts(st.v3);
  }

  if (res.v1) {
    view1.updateMesh(res.v1);
    v1Labels = res.v1.axisLabels;
  }
  if (res.v2) {
    view2.updateMesh(res.v2);
    v2Labels = res.v2.axisLabels;
    v2TriCount.textContent = `${res.v2.totalTris.toLocaleString()} △`;
  }

  const appliedScriptCam = res.kind === "compile" && applyScriptCamera(st.scriptOverrides.camera);
  if (autoFitNext && !appliedScriptCam && res.v1 && !res.v1.isEmpty) {
    view1.frameBoundingBox(res.v1.bboxMin, res.v1.bboxMax);
    if (res.v2 && !res.v2.isEmpty) {
      view2.frameBoundingBox(res.v2.bboxMin, res.v2.bboxMax);
    } else if (chkLockCam.checked) {
      view2.setCameraPose(view1.getCameraPose());
    }
    autoFitNext = false;
  }

  view3.update(st.v3, res.kind === "compile");
  updateViewportHeaders(res);
}

const appBaseUrl = new URL("./", window.location.href).href;
const client = new Opensc4dWorkerClient(appBaseUrl, {
  onReady: () => {
    wasmBanner.classList.remove("visible");
    setStatus("ready", "Ready");
    autoFitNext = true;
    client.requestCompile(codeEditor.value, currentT, true);
  },
  onWasmMissing: (message) => {
    wasmBannerText.textContent = message;
    wasmBanner.classList.add("visible");
    setStatus("warn", "WASM not built");
    appendLogs([{ group: "WARNING", text: message }], true);
  },
  onResult: handleResult,
  onError: (message, fatal) => {
    setStatus("err", fatal ? "Worker crashed — restarting" : "Error");
    appendLogs([{ group: "ERROR", text: message }]);
  },
  onBusyChange: (busy) => {
    if (busy) setStatus("busy", "Evaluating…");
  },
});

function setTime(t: number, compileNow = true): void {
  currentT = Math.max(0, Math.min(1, t));
  tReadout.textContent = currentT.toFixed(3);
  tSlider.value = String(Math.round(currentT * 1000));
  if (compileNow && client.isReady) {
    client.requestCompile(codeEditor.value, currentT, true);
  }
}

function resetAutoWait(): void {
  userOverriddenWait = false;
  autoWaitPopulated = false;
  activeWaitSec = 0;
  inpWait.value = "";
}

function getEffectiveSteps(): number {
  return Math.max(2, Math.min(1000, Number(inpSteps.value) || 120));
}

function stopPlayback(): void {
  playing = false;
  playRunToken += 1;
  btnPlay.textContent = "Play";
  if (playWaitTimer !== null) {
    window.clearTimeout(playWaitTimer);
    playWaitTimer = null;
  }
  if (playWaitResolve) {
    const r = playWaitResolve;
    playWaitResolve = null;
    r();
  }
}

function sleepCancellable(ms: number): Promise<void> {
  if (ms <= 0 || !playing) return Promise.resolve();
  return new Promise((resolve) => {
    playWaitResolve = resolve;
    playWaitTimer = window.setTimeout(() => {
      playWaitTimer = null;
      playWaitResolve = null;
      resolve();
    }, ms);
  });
}

function startPlayback(): void {
  if (!client.isReady) return;
  const token = ++playRunToken;
  playing = true;
  btnPlay.textContent = "Pause";

  if (inpWait.value.trim() !== "") {
    const parsed = Number(inpWait.value);
    if (Number.isFinite(parsed) && parsed >= 0) {
      activeWaitSec = parsed;
    }
  }

  void (async () => {
    while (playing && token === playRunToken) {
      const t0 = performance.now();
      let res: EvalResult;
      try {
        res = await client.compileFrameAsync(codeEditor.value, currentT, true);
      } catch (err) {
        if (!playing || token !== playRunToken) return;
        appendLogs([{ group: "ERROR", text: err instanceof Error ? err.message : String(err) }]);
        stopPlayback();
        return;
      }
      if (!playing || token !== playRunToken) return;

      // Guarantee synchronous GPU & 2D render before measuring elapsed frame time.
      view1.renderNow();
      view2.renderNow();
      view3.update(res.state.v3, false);
      updateViewportHeaders(res);

      const elapsedSec = (performance.now() - t0) / 1000;
      if (!userOverriddenWait && !autoWaitPopulated) {
        const suggested = Math.round(elapsedSec * 1.3 * 100) / 100;
        activeWaitSec = suggested;
        inpWait.value = suggested.toFixed(2);
        autoWaitPopulated = true;
      }

      const waitMs = Math.max(0, Math.round(activeWaitSec * 1000));
      await sleepCancellable(waitMs);
      if (!playing || token !== playRunToken) return;

      const steps = getEffectiveSteps();
      let next = currentT + 1 / (steps - 1);
      if (next > 1 + 1e-9) {
        if (chkLoop.checked) {
          next = 0;
        } else {
          setTime(1, false);
          try {
            await client.compileFrameAsync(codeEditor.value, 1, true);
            view1.renderNow();
            view2.renderNow();
          } catch {
            // ignore final frame error on stop
          }
          stopPlayback();
          return;
        }
      }
      setTime(Math.min(1, next), false);
    }
  })();
}

// --- Event wiring ---
sampleSelect.addEventListener("change", () => {
  const sample = BUILTIN_SAMPLES.find((s) => s.id === sampleSelect.value);
  if (!sample) return;
  stopPlayback();
  resetAutoWait();
  activeFilename.textContent = sample.filename;
  codeEditor.value = sample.source;
  const nextUrl = new URL(window.location.href);
  nextUrl.searchParams.set("sample", sample.id);
  window.history.replaceState(null, "", nextUrl.toString());
  autoFitNext = true;
  setTime(0, true);
});

document.getElementById("btn-compile")!.addEventListener("click", () => {
  if (!client.isReady) return;
  autoFitNext = false;
  client.requestCompile(codeEditor.value, currentT, true);
});

document.getElementById("btn-fit")!.addEventListener("click", () => {
  view1.frameLastBoundingBox();
  view2.frameLastBoundingBox();
  view3.fit();
});

document.getElementById("btn-fit-v3")!.addEventListener("click", () => view3.fit());

document.getElementById("btn-clear-log")!.addEventListener("click", () => {
  consoleLog.innerHTML = "";
});

document.getElementById("btn-toggle-editor")!.addEventListener("click", (e) => {
  editorPane.classList.toggle("collapsed");
  (e.currentTarget as HTMLButtonElement).classList.toggle(
    "active",
    !editorPane.classList.contains("collapsed")
  );
  view1.resize();
  view2.resize();
});

document.getElementById("btn-toggle-drawer")!.addEventListener("click", (e) => {
  drawerPane.classList.toggle("collapsed");
  (e.currentTarget as HTMLButtonElement).classList.toggle(
    "active",
    !drawerPane.classList.contains("collapsed")
  );
  view1.resize();
  view2.resize();
});

btnPlay.addEventListener("click", () => {
  if (playing) stopPlayback();
  else startPlayback();
});

tSlider.addEventListener("input", () => {
  setTime(Number(tSlider.value) / 1000, true);
});

btnTPrev.addEventListener("click", () => {
  stopPlayback();
  const step = 1 / (getEffectiveSteps() - 1);
  setTime(Math.max(0, currentT - step), true);
});

btnTNext.addEventListener("click", () => {
  stopPlayback();
  const step = 1 / (getEffectiveSteps() - 1);
  setTime(Math.min(1, currentT + step), true);
});

inpWait.addEventListener("input", () => {
  const raw = inpWait.value.trim();
  if (raw === "") {
    userOverriddenWait = false;
    activeWaitSec = 0;
    return;
  }
  const parsed = Number(raw);
  if (Number.isFinite(parsed) && parsed >= 0) {
    userOverriddenWait = true;
    activeWaitSec = parsed;
  }
});

btnWaitAuto.addEventListener("click", () => {
  resetAutoWait();
});

window.addEventListener("keydown", (e) => {
  if (e.key === "F5") {
    e.preventDefault();
    if (client.isReady) client.requestCompile(codeEditor.value, currentT, true);
  }
});

const exportModal = new ExportModal({
  getScadSource: () => codeEditor.value,
  getSampleSlug: () => sampleSelect.value || "opensc4d",
  getScriptMovieView: () => lastMovieView,
  client,
  view1,
  view2,
  applyFrameResult: (res) => {
    setTime(res.state.t, false);
    if (res.v1) {
      view1.updateMesh(res.v1);
      v1Labels = res.v1.axisLabels;
    }
    if (res.v2) {
      view2.updateMesh(res.v2);
      v2Labels = res.v2.axisLabels;
    }
    const cam = res.state.scriptOverrides.camera;
    if (cam.vpt || cam.vpr || cam.vpd !== null) {
      const vpt = cam.vpt ?? [0, 0, 0];
      const vpr = cam.vpr ?? [55, 0, 25];
      const vpd = cam.vpd ?? 18;
      syncingCam = true;
      view1.applyOpenScadCamera(vpt, vpr, vpd);
      if (chkLockCam.checked) view2.applyOpenScadCamera(vpt, vpr, vpd);
      syncingCam = false;
    }
    view1.renderNow();
    view2.renderNow();
    view3.update(res.state.v3, false);
    updateViewportHeaders(res);
  },
  onExportStart: () => stopPlayback(),
});

document.getElementById("btn-export")!.addEventListener("click", () => exportModal.open());

window.addEventListener("beforeunload", () => {
  stopPlayback();
  client.terminate();
  view1.dispose();
  view2.dispose();
  view3.dispose();
});

if ("serviceWorker" in navigator && window.isSecureContext) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js", { scope: "./" }).catch(() => {
      // Non-fatal in dev or restricted browsing modes.
    });
  });
}
