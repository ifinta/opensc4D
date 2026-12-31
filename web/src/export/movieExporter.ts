import { ArrayBufferTarget, Muxer } from "mp4-muxer";
import type { Viewport3D } from "../viewer/Viewport3D";
import type { EvalResult, Opensc4dWorkerClient } from "../worker/client";
import {
  renderCompositeFrame,
  resolutionToSize,
  type ExportLayoutMode,
  type ExportResolution,
} from "./compositor";

export interface ExportProgress {
  frame: number;
  totalFrames: number;
  elapsedMs: number;
  etaMs: number;
  stage: string;
}

export interface MovieExportOptions {
  scadSource: string;
  fps: number;
  durationSec: number;
  resolution: ExportResolution;
  layout: ExportLayoutMode;
  showHud: boolean;
  client: Opensc4dWorkerClient;
  view1: Viewport3D;
  view2: Viewport3D;
  applyFrameResult: (res: EvalResult) => void;
  signal: AbortSignal;
  onProgress: (p: ExportProgress) => void;
}

// Ordered OpenH264 / Baseline-friendly profiles first for maximum Firefox Linux compatibility.
const AVC_CANDIDATES = [
  "avc1.42001f",
  "avc1.42e01f",
  "avc1.4d001f",
  "avc1.4d002a",
  "avc1.640028",
] as const;

const HW_ACCEL_CANDIDATES: readonly HardwareAcceleration[] = ["no-preference", "prefer-software"];

export interface WorkingH264Result {
  config: VideoEncoderConfig;
  label: string;
}

async function preflightH264Config(
  cfg: VideoEncoderConfig,
  dummyCanvas: HTMLCanvasElement,
  frameDurationUs: number
): Promise<boolean> {
  let err: Error | null = null;
  let emitted = 0;
  let enc: VideoEncoder | null = null;
  try {
    enc = new VideoEncoder({
      output: () => {
        emitted += 1;
      },
      error: (e) => {
        err = e instanceof Error ? e : new Error(String(e));
      },
    });
    enc.configure(cfg);
    // Yield once so asynchronous configure failures (Firefox OpenH264/FFmpeg) surface.
    await new Promise((r) => window.setTimeout(r, 0));
    if (err || enc.state !== "configured") {
      return false;
    }

    const dummyFrame = new VideoFrame(dummyCanvas, {
      timestamp: 0,
      duration: frameDurationUs,
    });
    try {
      enc.encode(dummyFrame, { keyFrame: true });
    } finally {
      dummyFrame.close();
    }

    await enc.flush();
    return !err && emitted > 0;
  } catch {
    return false;
  } finally {
    try {
      if (enc && enc.state !== "closed") enc.close();
    } catch {
      // ignore close errors during probe cleanup
    }
  }
}

export async function detectWebCodecsH264Codec(
  width: number,
  height: number,
  fps: number,
  runPreflight = false
): Promise<WorkingH264Result | null> {
  if (typeof VideoEncoder === "undefined" || typeof VideoFrame === "undefined") {
    return null;
  }
  const bitrate = width >= 1920 ? 10_000_000 : 5_000_000;
  const frameDurationUs = Math.round(1_000_000 / Math.max(1, fps));
  let dummyCanvas: HTMLCanvasElement | null = null;

  try {
    for (const hardwareAcceleration of HW_ACCEL_CANDIDATES) {
      for (const codec of AVC_CANDIDATES) {
        const candidate: VideoEncoderConfig = {
          codec,
          width,
          height,
          bitrate,
          framerate: fps,
          hardwareAcceleration,
          avc: { format: "avc" },
        };
        let support: VideoEncoderSupport;
        try {
          support = await VideoEncoder.isConfigSupported(candidate);
        } catch {
          continue;
        }
        if (!support.supported) continue;

        const resolvedConfig: VideoEncoderConfig = {
          ...(support.config ?? candidate),
          avc: { format: "avc" },
        };

        if (runPreflight) {
          if (!dummyCanvas) {
            dummyCanvas = document.createElement("canvas");
            dummyCanvas.width = width;
            dummyCanvas.height = height;
            const ctx = dummyCanvas.getContext("2d");
            if (ctx) {
              ctx.fillStyle = "#000";
              ctx.fillRect(0, 0, width, height);
            }
          }
          const ok = await preflightH264Config(resolvedConfig, dummyCanvas, frameDurationUs);
          if (!ok) continue;
        }

        const hwTag = hardwareAcceleration === "prefer-software" ? ", sw" : "";
        return { config: resolvedConfig, label: `${resolvedConfig.codec}${hwTag}` };
      }
    }
    return null;
  } finally {
    if (dummyCanvas) {
      dummyCanvas.width = 0;
      dummyCanvas.height = 0;
    }
  }
}

export async function exportMovieMp4(opts: MovieExportOptions): Promise<Blob | null> {
  const { width, height } = resolutionToSize(opts.resolution);
  const fps = Math.max(1, Math.min(60, Math.round(opts.fps)));
  const totalFrames = Math.max(1, Math.round(fps * opts.durationSec));

  const working = await detectWebCodecsH264Codec(width, height, fps, true);
  if (!working) {
    throw new Error(
      `No working WebCodecs H.264 encoder found for ${width}×${height} @ ${fps} fps (tried ${AVC_CANDIDATES.join(", ")} across default & software). Please switch to Lossless PNG Sequence (.zip).`
    );
  }

  const target = new ArrayBufferTarget();
  const muxer = new Muxer({
    target,
    video: { codec: "avc", width, height },
    fastStart: "in-memory",
  });

  let encodeError: Error | null = null;
  const encoder = new VideoEncoder({
    output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
    error: (err) => {
      encodeError = err instanceof Error ? err : new Error(String(err));
    },
  });

  encoder.configure(working.config);
  await new Promise((r) => window.setTimeout(r, 0));
  if (encodeError) throw encodeError;
  if (encoder.state !== "configured") {
    throw new Error(
      `WebCodecs H.264 encoder (${working.label}) entered state "${encoder.state}" after configure(). Switch to Lossless PNG Sequence (.zip).`
    );
  }

  const compositeCanvas = document.createElement("canvas");
  compositeCanvas.width = width;
  compositeCanvas.height = height;
  const scratchV1 = document.createElement("canvas");
  const scratchV2 = document.createElement("canvas");

  const startMs = performance.now();
  const frameDurationUs = Math.round(1_000_000 / fps);
  const keyFrameInterval = Math.max(1, fps * 2);

  try {
    for (let i = 0; i < totalFrames; i++) {
      if (opts.signal.aborted) {
        encoder.close();
        return null;
      }
      if (encodeError) throw encodeError;

      const t = totalFrames > 1 ? i / (totalFrames - 1) : 0;
      const res = await opts.client.compileFrameAsync(opts.scadSource, t, true);
      if (opts.signal.aborted) {
        encoder.close();
        return null;
      }

      opts.applyFrameResult(res);

      const h1 = res.state.scriptOverrides.h1Modified
        ? res.state.scriptOverrides.h1
        : { n: [0, 0, 0, 1] as [number, number, number, number], d: 0 };
      const h2 = res.state.scriptOverrides.h2Modified
        ? res.state.scriptOverrides.h2
        : { n: [1, 0, 0, 0] as [number, number, number, number], d: 0 };

      renderCompositeFrame({
        targetCanvas: compositeCanvas,
        scratchV1,
        scratchV2,
        view1: opts.view1,
        view2: opts.view2,
        v3: res.state.v3,
        h1,
        h2,
        t,
        layout: opts.layout,
        showHud: opts.showHud,
      });

      while (encoder.encodeQueueSize > 2) {
        if (opts.signal.aborted) {
          encoder.close();
          return null;
        }
        if (encodeError) throw encodeError;
        await new Promise((r) => window.setTimeout(r, 8));
      }

      if (encodeError) throw encodeError;
      if (encoder.state !== "configured") {
        throw new Error(
          `VideoEncoder (${working.label}) is no longer configured (state: "${encoder.state}"). Switch to Lossless PNG Sequence (.zip).`
        );
      }

      const frame = new VideoFrame(compositeCanvas, {
        timestamp: Math.round((i * 1_000_000) / fps),
        duration: frameDurationUs,
      });
      try {
        encoder.encode(frame, { keyFrame: i % keyFrameInterval === 0 });
      } finally {
        frame.close();
      }

      const elapsedMs = performance.now() - startMs;
      const done = i + 1;
      const etaMs = (elapsedMs / done) * (totalFrames - done);
      opts.onProgress({
        frame: done,
        totalFrames,
        elapsedMs,
        etaMs,
        stage: `Encoding MP4 (${working.label})`,
      });
    }

    await encoder.flush();
    if (encodeError) throw encodeError;
    encoder.close();
    muxer.finalize();
    return new Blob([target.buffer], { type: "video/mp4" });
  } catch (err) {
    try {
      // Cast because TS control-flow narrowing assumes encoder.state cannot change asynchronously.
      if ((encoder.state as CodecState) !== "closed") encoder.close();
    } catch {
      // ignore close error on abort/failure
    }
    throw err;
  }
}
