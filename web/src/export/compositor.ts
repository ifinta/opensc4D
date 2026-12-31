import type { Viewport3D } from "../viewer/Viewport3D";
import { formatHyperplaneEquation, type HyperplaneSpec, type V3State } from "../worker/protocol";

export type ExportLayoutMode = "v1" | "v1_v2" | "all";
export type ExportResolution = "720p" | "1080p";
export type ExportFormat = "mp4" | "webm" | "zip";

export interface CompositeFrameInput {
  targetCanvas: HTMLCanvasElement;
  scratchV1: HTMLCanvasElement;
  scratchV2: HTMLCanvasElement;
  view1: Viewport3D;
  view2: Viewport3D;
  v3: V3State;
  h1: HyperplaneSpec;
  h2: HyperplaneSpec;
  t: number;
  layout: ExportLayoutMode;
  showHud: boolean;
}

export function resolutionToSize(res: ExportResolution): { width: number; height: number } {
  return res === "1080p" ? { width: 1920, height: 1080 } : { width: 1280, height: 720 };
}

function drawV3Canvas2D(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  v3: V3State
): void {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();

  // Cornfield background matching interactive V3 viewport.
  ctx.fillStyle = "#fdfbe6";
  ctx.fillRect(x, y, w, h);

  if (v3.parallel) {
    ctx.fillStyle = "#991b1b";
    ctx.font = "bold 20px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("H₁ ∥ H₂ — Hyperplanes are parallel", x + w * 0.5, y + h * 0.5);
    ctx.restore();
    return;
  }

  const bw = v3.bbox.maxX - v3.bbox.minX;
  const bh = v3.bbox.maxY - v3.bbox.minY;
  const cx = bw > 1e-6 ? 0.5 * (v3.bbox.minX + v3.bbox.maxX) : 0;
  const cy = bh > 1e-6 ? 0.5 * (v3.bbox.minY + v3.bbox.maxY) : 0;
  const aspect = w / Math.max(1, h);
  const span =
    bw > 1e-6 || bh > 1e-6
      ? Math.max(0.2, (aspect >= 1 ? Math.max(bh, bw / aspect) : Math.max(bw, bh * aspect)) * 1.3)
      : 8;

  const scale = Math.min(w, h) / span;
  const ox = x + w * 0.5 - cx * scale;
  const oy = y + h * 0.5 + cy * scale;

  // Origin crosshairs
  ctx.lineWidth = 1;
  if (oy >= y && oy <= y + h) {
    ctx.strokeStyle = "rgba(220, 38, 38, 0.45)";
    ctx.beginPath();
    ctx.moveTo(x, oy);
    ctx.lineTo(x + w, oy);
    ctx.stroke();
  }
  if (ox >= x && ox <= x + w) {
    ctx.strokeStyle = "rgba(22, 163, 74, 0.45)";
    ctx.beginPath();
    ctx.moveTo(ox, y);
    ctx.lineTo(ox, y + h);
    ctx.stroke();
  }

  if (v3.svgPathD) {
    ctx.save();
    ctx.translate(ox, oy);
    ctx.scale(scale, -scale);
    const path = new Path2D(v3.svgPathD);
    ctx.fillStyle = "#00bf99";
    ctx.fill(path, "evenodd");
    ctx.strokeStyle = "#ef4444";
    ctx.lineWidth = 1.6 / scale;
    ctx.stroke(path);
    ctx.restore();
  }

  // Axis labels
  ctx.font = "bold 14px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
  ctx.fillStyle = "#dc2626";
  ctx.textAlign = "right";
  ctx.textBaseline = "bottom";
  ctx.fillText(v3.axisLabels[0] || "u", x + w - 10, Math.max(y + 18, Math.min(y + h - 8, oy - 6)));
  ctx.fillStyle = "#16a34a";
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.fillText(v3.axisLabels[1] || "v", Math.max(x + 8, Math.min(x + w - 26, ox + 6)), y + 8);

  ctx.restore();
}

function drawHudStrip(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  t: number,
  h1: HyperplaneSpec,
  h2: HyperplaneSpec,
  v3: V3State
): void {
  const barH = Math.max(26, Math.round(height * 0.04));
  const y = height - barH;
  ctx.save();
  ctx.fillStyle = "rgba(17, 19, 24, 0.80)";
  ctx.fillRect(0, y, width, barH);

  const entryStr = v3.entryBranch > 0 ? "+m" : "-m";
  const exitStr = v3.exitBranch > 0 ? "+m" : "-m";
  const offDisp = Math.abs(v3.effectiveOffset) < 5e-4 ? 0 : v3.effectiveOffset;
  const offStr = `${offDisp >= 0 ? "+" : ""}${offDisp.toFixed(3)}`;
  const srcStr = v3.effectiveSource === "h1" ? "H₁" : "H₂";
  const label = `opensc4D  |  $t = ${t.toFixed(3)}  |  H₁: ${formatHyperplaneEquation(h1)}  |  H₂: ${formatHyperplaneEquation(h2)}  |  V3: ${srcStr} off=${offStr} (${entryStr} → ${exitStr})`;

  ctx.fillStyle = "#e6e9ef";
  ctx.font = `${Math.max(11, Math.round(barH * 0.44))}px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(label, 12, y + barH * 0.5);
  ctx.restore();
}

function drawPaneBadge(ctx: CanvasRenderingContext2D, x: number, y: number, text: string): void {
  ctx.save();
  ctx.font = "bold 12px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
  const metrics = ctx.measureText(text);
  const padX = 8;
  const boxW = metrics.width + padX * 2;
  const boxH = 20;
  ctx.fillStyle = "rgba(30, 33, 39, 0.78)";
  ctx.fillRect(x + 8, y + 8, boxW, boxH);
  ctx.fillStyle = "#e6e9ef";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(text, x + 8 + padX, y + 8 + boxH * 0.5);
  ctx.restore();
}

export function renderCompositeFrame(input: CompositeFrameInput): void {
  const { targetCanvas, scratchV1, scratchV2, view1, view2, v3, h1, h2, t, layout, showHud } = input;
  const W = targetCanvas.width;
  const H = targetCanvas.height;
  const ctx = targetCanvas.getContext("2d");
  if (!ctx) return;

  ctx.fillStyle = "#111318";
  ctx.fillRect(0, 0, W, H);

  const divider = 2;

  if (layout === "v1") {
    view1.offscreenRenderToCanvas(W, H, scratchV1);
    ctx.drawImage(scratchV1, 0, 0, W, H);
    if (showHud) {
      drawPaneBadge(ctx, 0, 0, `V1 — H₁: ${formatHyperplaneEquation(h1)}`);
      drawHudStrip(ctx, W, H, t, h1, h2, v3);
    }
    return;
  }

  if (layout === "v1_v2") {
    const w1 = Math.floor((W - divider) / 2);
    const w2 = W - divider - w1;
    view1.offscreenRenderToCanvas(w1, H, scratchV1);
    view2.offscreenRenderToCanvas(w2, H, scratchV2);
    ctx.drawImage(scratchV1, 0, 0, w1, H);
    ctx.drawImage(scratchV2, w1 + divider, 0, w2, H);
    if (showHud) {
      drawPaneBadge(ctx, 0, 0, `V1 — H₁: ${formatHyperplaneEquation(h1)}`);
      drawPaneBadge(ctx, w1 + divider, 0, `V2 — H₂: ${formatHyperplaneEquation(h2)}`);
      drawHudStrip(ctx, W, H, t, h1, h2, v3);
    }
    return;
  }

  // "all": Top 60% split evenly between V1 | V2; bottom 40% full-width V3 (+ optional HUD strip).
  const topH = Math.floor((H - divider) * 0.6);
  const botH = H - divider - topH;
  const w1 = Math.floor((W - divider) / 2);
  const w2 = W - divider - w1;

  view1.offscreenRenderToCanvas(w1, topH, scratchV1);
  view2.offscreenRenderToCanvas(w2, topH, scratchV2);
  ctx.drawImage(scratchV1, 0, 0, w1, topH);
  ctx.drawImage(scratchV2, w1 + divider, 0, w2, topH);
  drawV3Canvas2D(ctx, 0, topH + divider, W, botH, v3);

  if (showHud) {
    drawPaneBadge(ctx, 0, 0, `V1 — H₁: ${formatHyperplaneEquation(h1)}`);
    drawPaneBadge(ctx, w1 + divider, 0, `V2 — H₂: ${formatHyperplaneEquation(h2)}`);
    drawPaneBadge(
      ctx,
      0,
      topH + divider,
      v3.parallel ? "V3 — H₁ ∥ H₂" : `V3 — P = H₁ ∩ H₂ (${v3.axisLabels.join(",")})`
    );
    drawHudStrip(ctx, W, H, t, h1, h2, v3);
  }
}

export function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 5000);
}
