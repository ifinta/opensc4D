import { Zip, ZipPassThrough } from "fflate";
import { renderCompositeFrame, resolutionToSize } from "./compositor";
import type { MovieExportOptions } from "./movieExporter";

function canvasToPngBytes(canvas: HTMLCanvasElement): Promise<Uint8Array> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      async (blob) => {
        if (!blob) {
          reject(new Error("Failed to encode canvas frame to PNG"));
          return;
        }
        try {
          const buf = await blob.arrayBuffer();
          resolve(new Uint8Array(buf));
        } catch (err) {
          reject(err);
        }
      },
      "image/png"
    );
  });
}

export async function exportPngZip(opts: MovieExportOptions): Promise<Blob | null> {
  const { width, height } = resolutionToSize(opts.resolution);
  const fps = Math.max(1, Math.min(60, Math.round(opts.fps)));
  const totalFrames = Math.max(1, Math.round(fps * opts.durationSec));

  const chunks: Uint8Array[] = [];
  let zipErr: Error | null = null;
  let zipDone!: () => void;
  const zipFinished = new Promise<void>((resolve) => {
    zipDone = resolve;
  });

  const zip = new Zip((err, data, final) => {
    if (err) {
      zipErr = err;
      zipDone();
      return;
    }
    if (data && data.byteLength > 0) {
      chunks.push(data);
    }
    if (final) zipDone();
  });

  const compositeCanvas = document.createElement("canvas");
  compositeCanvas.width = width;
  compositeCanvas.height = height;
  const scratchV1 = document.createElement("canvas");
  const scratchV2 = document.createElement("canvas");

  const startMs = performance.now();

  for (let i = 0; i < totalFrames; i++) {
    if (opts.signal.aborted) {
      zip.terminate();
      return null;
    }
    if (zipErr) throw zipErr;

    const t = totalFrames > 1 ? i / (totalFrames - 1) : 0;
    const res = await opts.client.compileFrameAsync(opts.scadSource, t, true);
    if (opts.signal.aborted) {
      zip.terminate();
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

    const pngBytes = await canvasToPngBytes(compositeCanvas);
    // PNG payloads are already deflate-compressed; store mode (ZipPassThrough) avoids wasted CPU.
    const entry = new ZipPassThrough(`frame_${String(i).padStart(5, "0")}.png`);
    zip.add(entry);
    entry.push(pngBytes, true);

    const elapsedMs = performance.now() - startMs;
    const done = i + 1;
    const etaMs = (elapsedMs / done) * (totalFrames - done);
    opts.onProgress({
      frame: done,
      totalFrames,
      elapsedMs,
      etaMs,
      stage: "Packing lossless PNG ZIP",
    });
  }

  zip.end();
  await zipFinished;
  if (zipErr) throw zipErr;
  return new Blob(chunks as BlobPart[], { type: "application/zip" });
}
