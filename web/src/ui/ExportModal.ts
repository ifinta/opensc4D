import {
  resolutionToSize,
  triggerDownload,
  type ExportFormat,
  type ExportLayoutMode,
  type ExportResolution,
} from "../export/compositor";
import {
  detectWebCodecsH264Codec,
  detectWebCodecsWebmCodec,
  exportMovieMp4,
  exportMovieWebm,
} from "../export/movieExporter";
import { exportPngZip } from "../export/zipExporter";
import type { Viewport3D } from "../viewer/Viewport3D";
import type { EvalResult, Opensc4dWorkerClient } from "../worker/client";
import type { MovieView } from "../worker/protocol";

export interface ExportModalDeps {
  getScadSource: () => string;
  getSampleSlug: () => string;
  getScriptMovieView: () => MovieView;
  client: Opensc4dWorkerClient;
  view1: Viewport3D;
  view2: Viewport3D;
  applyFrameResult: (res: EvalResult) => void;
  onExportStart: () => void;
}

function formatDurationMs(ms: number): string {
  const s = Math.max(0, Math.round(ms / 1000));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return m > 0 ? `${m}m ${String(rem).padStart(2, "0")}s` : `${rem}s`;
}

export class ExportModal {
  private backdrop: HTMLElement;
  private layoutSelect: HTMLSelectElement;
  private resSelect: HTMLSelectElement;
  private fpsSelect: HTMLSelectElement;
  private durationInput: HTMLInputElement;
  private hudCheck: HTMLInputElement;
  private formatSelect: HTMLSelectElement;
  private codecNote: HTMLElement;
  private progressBar: HTMLProgressElement;
  private progressText: HTMLElement;
  private startBtn: HTMLButtonElement;
  private cancelBtn: HTMLButtonElement;
  private closeBtn: HTMLButtonElement;

  private deps: ExportModalDeps;
  private abortController: AbortController | null = null;
  private exporting = false;
  private autoSelectFormat = true;
  private probeToken = 0;

  constructor(deps: ExportModalDeps) {
    this.deps = deps;

    this.backdrop = document.createElement("div");
    this.backdrop.className = "modal-backdrop";
    this.backdrop.innerHTML = `
      <div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="export-modal-title">
        <div class="modal-header">
          <strong id="export-modal-title">Deterministic Movie / PNG-ZIP Export</strong>
          <button id="exp-close" class="small-btn">✕</button>
        </div>
        <div class="modal-body">
          <label class="modal-field">
            <span>Composite Layout</span>
            <select id="exp-layout">
              <option value="all">All 3 Views + HUD (V1 | V2 / V3)</option>
              <option value="v1_v2">V1 + V2 Split (Side-by-Side 3D)</option>
              <option value="v1">V1 Only (Full Frame)</option>
            </select>
          </label>
          <div class="modal-row-2">
            <label class="modal-field">
              <span>Resolution</span>
              <select id="exp-res">
                <option value="720p">1280 × 720 (720p)</option>
                <option value="1080p">1920 × 1080 (1080p)</option>
              </select>
            </label>
            <label class="modal-field">
              <span>Frame Rate</span>
              <select id="exp-fps">
                <option value="24">24 fps</option>
                <option value="30" selected>30 fps</option>
                <option value="60">60 fps</option>
              </select>
            </label>
          </div>
          <div class="modal-row-2">
            <label class="modal-field">
              <span>Duration (seconds)</span>
              <input id="exp-duration" type="number" min="0.5" max="60" step="0.5" value="6" />
            </label>
            <label class="modal-field">
              <span>Output Format</span>
              <select id="exp-format">
                <option value="mp4">MP4 (WebCodecs H.264)</option>
                <option value="webm">WebM (WebCodecs VP9/VP8)</option>
                <option value="zip">Lossless PNG Sequence (.zip)</option>
              </select>
            </label>
          </div>
          <label class="modal-check">
            <input id="exp-hud" type="checkbox" checked />
            <span>Overlay parameter HUD ($t, H₁, H₂, V3, entryBranch → exitBranch)</span>
          </label>
          <div id="exp-codec-note" class="modal-note">Checking WebCodecs H.264 / VP9 / VP8 support…</div>
          <progress id="exp-progress" value="0" max="100"></progress>
          <div id="exp-progress-text" class="modal-note mono">Idle</div>
        </div>
        <div class="modal-footer">
          <button id="exp-cancel">Close</button>
          <button id="exp-start" class="primary">Start Export</button>
        </div>
      </div>
    `;
    document.body.appendChild(this.backdrop);

    this.layoutSelect = this.backdrop.querySelector("#exp-layout")!;
    this.resSelect = this.backdrop.querySelector("#exp-res")!;
    this.fpsSelect = this.backdrop.querySelector("#exp-fps")!;
    this.durationInput = this.backdrop.querySelector("#exp-duration")!;
    this.hudCheck = this.backdrop.querySelector("#exp-hud")!;
    this.formatSelect = this.backdrop.querySelector("#exp-format")!;
    this.codecNote = this.backdrop.querySelector("#exp-codec-note")!;
    this.progressBar = this.backdrop.querySelector("#exp-progress")!;
    this.progressText = this.backdrop.querySelector("#exp-progress-text")!;
    this.startBtn = this.backdrop.querySelector("#exp-start")!;
    this.cancelBtn = this.backdrop.querySelector("#exp-cancel")!;
    this.closeBtn = this.backdrop.querySelector("#exp-close")!;

    this.closeBtn.addEventListener("click", () => this.close());
    this.cancelBtn.addEventListener("click", () => {
      if (this.exporting) {
        this.abortController?.abort();
      } else {
        this.close();
      }
    });
    this.startBtn.addEventListener("click", () => void this.runExport());
    this.formatSelect.addEventListener("change", () => {
      this.autoSelectFormat = false;
    });
    this.resSelect.addEventListener("change", () => void this.refreshCodecNote(false));
    this.fpsSelect.addEventListener("change", () => void this.refreshCodecNote(false));
  }

  open(): void {
    // Pre-select layout mode from scriptOverrides.movieView while allowing user override.
    const mv = this.deps.getScriptMovieView();
    if (mv === "v1") {
      this.layoutSelect.value = "v1";
    } else if (mv === "all") {
      this.layoutSelect.value = "all";
    }
    this.progressBar.value = 0;
    this.progressText.textContent = "Ready";
    this.cancelBtn.textContent = "Close";
    this.cancelBtn.disabled = false;
    this.autoSelectFormat = true;
    this.backdrop.classList.add("visible");
    void this.refreshCodecNote(true);
  }

  close(): void {
    if (this.exporting) return;
    this.backdrop.classList.remove("visible");
  }

  private async refreshCodecNote(forceAutoSelect: boolean): Promise<void> {
    const token = ++this.probeToken;
    const res = this.resSelect.value as ExportResolution;
    const fps = Number(this.fpsSelect.value) || 30;
    const { width, height } = resolutionToSize(res);

    this.codecNote.textContent = `Probing WebCodecs encoders (${width}×${height} @ ${fps} fps)…`;
    this.codecNote.style.color = "";

    const mp4 = await detectWebCodecsH264Codec(width, height, fps, true);
    if (token !== this.probeToken) return;
    const webm = await detectWebCodecsWebmCodec(width, height, fps, true);
    if (token !== this.probeToken) return;

    if (mp4) {
      this.codecNote.textContent = webm
        ? `Ready: MP4 (${mp4.label}) & WebM (${webm.label}) passed pre-flight (${width}×${height} @ ${fps} fps).`
        : `Ready: MP4 (${mp4.label}) passed pre-flight (${width}×${height} @ ${fps} fps).`;
      this.codecNote.style.color = "#86efac";
      if (forceAutoSelect || this.autoSelectFormat) {
        this.formatSelect.value = "mp4";
      }
    } else if (webm) {
      this.codecNote.textContent = `H.264 unavailable — WebM (${webm.label}) passed pre-flight (${width}×${height} @ ${fps} fps).`;
      this.codecNote.style.color = "#86efac";
      if (forceAutoSelect || this.autoSelectFormat || this.formatSelect.value === "mp4") {
        this.formatSelect.value = "webm";
      }
    } else {
      this.codecNote.textContent =
        "No working WebCodecs H.264 or VP9/VP8 encoder — auto-selecting Lossless PNG ZIP.";
      this.codecNote.style.color = "#fde68a";
      this.formatSelect.value = "zip";
    }
  }

  private async runExport(): Promise<void> {
    if (this.exporting) return;
    if (!this.deps.client.isReady) {
      this.progressText.textContent = "ERROR: WASM engine is not ready yet.";
      return;
    }

    const format = this.formatSelect.value as ExportFormat;
    const layout = this.layoutSelect.value as ExportLayoutMode;
    const resolution = this.resSelect.value as ExportResolution;
    const fps = Math.max(1, Math.min(60, Number(this.fpsSelect.value) || 30));
    const durationSec = Math.max(0.5, Math.min(60, Number(this.durationInput.value) || 6));
    const showHud = this.hudCheck.checked;

    this.deps.onExportStart();
    this.exporting = true;
    this.abortController = new AbortController();
    this.startBtn.disabled = true;
    this.closeBtn.disabled = true;
    this.cancelBtn.textContent = "Cancel";
    this.cancelBtn.disabled = false;
    this.progressBar.value = 0;

    try {
      const opts = {
        scadSource: this.deps.getScadSource(),
        fps,
        durationSec,
        resolution,
        layout,
        showHud,
        client: this.deps.client,
        view1: this.deps.view1,
        view2: this.deps.view2,
        applyFrameResult: this.deps.applyFrameResult,
        signal: this.abortController.signal,
        onProgress: (p: { frame: number; totalFrames: number; elapsedMs: number; etaMs: number; stage: string }) => {
          this.progressBar.value = Math.round((p.frame / p.totalFrames) * 100);
          this.progressText.textContent = `${p.stage}: ${p.frame}/${p.totalFrames} · elapsed ${formatDurationMs(p.elapsedMs)} · ETA ${formatDurationMs(p.etaMs)}`;
        },
      };

      const slug = this.deps.getSampleSlug();
      const { width, height } = resolutionToSize(resolution);

      const blob =
        format === "mp4"
          ? await exportMovieMp4(opts)
          : format === "webm"
            ? await exportMovieWebm(opts)
            : await exportPngZip(opts);
      if (!blob) {
        this.progressText.textContent = "Export cancelled.";
        return;
      }

      const ext = format;
      const filename = `${slug}_${layout}_${width}x${height}_${fps}fps.${ext}`;
      triggerDownload(blob, filename);
      const mb = (blob.size / (1024 * 1024)).toFixed(2);
      this.progressBar.value = 100;
      this.progressText.textContent = `Done: ${filename} (${mb} MiB)`;
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      this.progressText.textContent = `Export failed: ${msg}`;
    } finally {
      this.exporting = false;
      this.abortController = null;
      this.startBtn.disabled = false;
      this.closeBtn.disabled = false;
      this.cancelBtn.textContent = "Close";
      this.cancelBtn.disabled = false;
    }
  }
}
