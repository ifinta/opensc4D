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

const AVC_CANDIDATES = ["avc1.4d002a", "avc1.42001f"] as const;

export async function detectWebCodecsH264Codec(
  width: number,
  height: number,
  fps: number
): Promise<string | null> {
  if (typeof VideoEncoder === "undefined" || typeof VideoFrame === "undefined") {
    return null;
  }
  const bitrate = width >= 1920 ? 10_000_000 : 5_000_000;
  for (const codec of AVC_CANDIDATES) {
    try {
      const support = await VideoEncoder.isConfigSupported({
        codec,
        width,
        height,
        bitrate,
        framerate: fps,
      });
      if (support.supported) return codec;
    } catch {
      // Try next candidate profile.
    }
  }
  return null;
}

export async function exportMovieMp4(opts: MovieExportOptions): Promise<Blob | null> {
  const { width, height } = resolutionToSize(opts.resolution);
  const fps = Math.max(1, Math.min(60, Math.round(opts.fps)));
  const totalFrames = Math.max(1, Math.round(fps * opts.durationSec));
  const bitrate = width >= 1920 ? 10_000_000 : 5_000_000;

  const codec = await detectWebCodecsH264Codec(width, height, fps);
  if (!codec) {
    throw new Error(
      "WebCodecs H.264 (avc1.4d002a / avc1.42001f) is unavailable in this browser. Switch to Lossless PNG ZIP export."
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

  encoder.configure({
    codec,
    width,
    height,
    bitrate,
    framerate: fps,
    avc: { format: "avc" },
  });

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
        await new Promise((r) => window.setTimeout(r, 8));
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
        stage: `Encoding MP4 (${codec})`,
      });
    }

    await encoder.flush();
    if (encodeError) throw encodeError;
    encoder.close();
    muxer.finalize();
    return new Blob([target.buffer], { type: "video/mp4" });
  } catch (err) {
    try {
      if (encoder.state !== "closed") encoder.close();
    } catch {
      // ignore close error on abort/failure
    }
    throw err;
  }
}
