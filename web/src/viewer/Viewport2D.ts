import type { V3State } from "../worker/protocol";

const SVG_NS = ["http:", "", "www.w3.org", "2000", "svg"].join("/");

export class Viewport2D {
  private svg: SVGSVGElement;
  private pathEl: SVGPathElement;
  private gridGroup: SVGGElement;
  private labelX: SVGTextElement;
  private labelY: SVGTextElement;
  private overlay: HTMLElement;

  private centerX = 0;
  private centerY = 0;
  private span = 8; // world units across the smaller dimension
  private dragging = false;
  private lastClientX = 0;
  private lastClientY = 0;
  private lastBbox = { minX: -3, minY: -3, maxX: 3, maxY: 3 };
  private hasGeometry = false;
  private resizeObserver: ResizeObserver;

  constructor(container: HTMLElement) {
    this.svg = document.createElementNS(SVG_NS, "svg") as SVGSVGElement;
    this.svg.classList.add("v3-svg");

    this.gridGroup = document.createElementNS(SVG_NS, "g") as SVGGElement;
    this.svg.appendChild(this.gridGroup);

    this.pathEl = document.createElementNS(SVG_NS, "path") as SVGPathElement;
    this.pathEl.setAttribute("fill", "#00bf99");
    this.pathEl.setAttribute("fill-rule", "evenodd");
    this.pathEl.setAttribute("stroke", "#ef4444");
    this.pathEl.setAttribute("stroke-width", "1.6");
    this.pathEl.setAttribute("vector-effect", "non-scaling-stroke");
    this.svg.appendChild(this.pathEl);

    this.labelX = document.createElementNS(SVG_NS, "text") as SVGTextElement;
    this.labelX.setAttribute("fill", "#dc2626");
    this.labelX.setAttribute("font-size", "12");
    this.labelX.setAttribute("font-weight", "700");
    this.labelX.setAttribute("font-family", "ui-monospace, monospace");
    this.labelX.textContent = "Y";
    this.svg.appendChild(this.labelX);

    this.labelY = document.createElementNS(SVG_NS, "text") as SVGTextElement;
    this.labelY.setAttribute("fill", "#16a34a");
    this.labelY.setAttribute("font-size", "12");
    this.labelY.setAttribute("font-weight", "700");
    this.labelY.setAttribute("font-family", "ui-monospace, monospace");
    this.labelY.textContent = "Z";
    this.svg.appendChild(this.labelY);

    this.overlay = document.createElement("div");
    this.overlay.className = "v3-parallel-overlay";
    this.overlay.textContent = "H₁ ∥ H₂ — Hyperplanes are parallel (no 2D plane intersection)";

    container.appendChild(this.svg);
    container.appendChild(this.overlay);

    this.svg.addEventListener("pointerdown", (e) => {
      this.dragging = true;
      this.lastClientX = e.clientX;
      this.lastClientY = e.clientY;
      this.svg.setPointerCapture(e.pointerId);
    });
    this.svg.addEventListener("pointermove", (e) => {
      if (!this.dragging) return;
      const w = Math.max(1, this.svg.clientWidth);
      const h = Math.max(1, this.svg.clientHeight);
      const unitsPerPx = this.span / Math.min(w, h);
      this.centerX -= (e.clientX - this.lastClientX) * unitsPerPx;
      this.centerY += (e.clientY - this.lastClientY) * unitsPerPx;
      this.lastClientX = e.clientX;
      this.lastClientY = e.clientY;
      this.applyViewTransform();
    });
    const endDrag = () => {
      this.dragging = false;
    };
    this.svg.addEventListener("pointerup", endDrag);
    this.svg.addEventListener("pointercancel", endDrag);

    this.svg.addEventListener(
      "wheel",
      (e) => {
        e.preventDefault();
        const factor = e.deltaY > 0 ? 1.12 : 1 / 1.12;
        this.span = Math.max(0.05, Math.min(500, this.span * factor));
        this.applyViewTransform();
      },
      { passive: false }
    );

    this.resizeObserver = new ResizeObserver(() => this.applyViewTransform());
    this.resizeObserver.observe(container);
    this.applyViewTransform();
  }

  update(v3: V3State, autoFit = false): void {
    this.overlay.classList.toggle("visible", v3.parallel);
    this.labelX.textContent = v3.axisLabels[0] || "u";
    this.labelY.textContent = v3.axisLabels[1] || "v";

    if (v3.parallel || !v3.svgPathD) {
      this.pathEl.setAttribute("d", "");
      this.hasGeometry = false;
    } else {
      this.pathEl.setAttribute("d", v3.svgPathD);
      this.lastBbox = v3.bbox;
      if (autoFit || !this.hasGeometry) {
        this.hasGeometry = true;
        this.fit();
        return;
      }
      this.hasGeometry = true;
    }
    this.applyViewTransform();
  }

  fit(): void {
    const bw = this.lastBbox.maxX - this.lastBbox.minX;
    const bh = this.lastBbox.maxY - this.lastBbox.minY;
    if (bw > 1e-6 || bh > 1e-6) {
      this.centerX = 0.5 * (this.lastBbox.minX + this.lastBbox.maxX);
      this.centerY = 0.5 * (this.lastBbox.minY + this.lastBbox.maxY);
      const w = Math.max(1, this.svg.clientWidth);
      const h = Math.max(1, this.svg.clientHeight);
      const aspect = w / h;
      const neededMin = aspect >= 1 ? Math.max(bh, bw / aspect) : Math.max(bw, bh * aspect);
      this.span = Math.max(0.2, neededMin * 1.3);
    } else {
      this.centerX = 0;
      this.centerY = 0;
      this.span = 8;
    }
    this.applyViewTransform();
  }

  private applyViewTransform(): void {
    const w = Math.max(1, this.svg.clientWidth);
    const h = Math.max(1, this.svg.clientHeight);
    this.svg.setAttribute("viewBox", `0 0 ${w} ${h}`);

    const scale = Math.min(w, h) / this.span;
    const tx = w * 0.5 - this.centerX * scale;
    const ty = h * 0.5 + this.centerY * scale;

    // Flip Y so +axisLabels[1] points upward in mathematical coordinates.
    this.pathEl.setAttribute("transform", `translate(${tx}, ${ty}) scale(${scale}, ${-scale})`);

    // Origin crosshairs clipped to viewport.
    while (this.gridGroup.firstChild) this.gridGroup.removeChild(this.gridGroup.firstChild);

    const addLine = (x1: number, y1: number, x2: number, y2: number, color: string) => {
      const l = document.createElementNS(SVG_NS, "line");
      l.setAttribute("x1", String(x1));
      l.setAttribute("y1", String(y1));
      l.setAttribute("x2", String(x2));
      l.setAttribute("y2", String(y2));
      l.setAttribute("stroke", color);
      l.setAttribute("stroke-width", "1");
      this.gridGroup.appendChild(l);
    };

    if (ty >= 0 && ty <= h) addLine(0, ty, w, ty, "rgba(220, 38, 38, 0.45)");
    if (tx >= 0 && tx <= w) addLine(tx, 0, tx, h, "rgba(22, 163, 74, 0.45)");

    this.labelX.setAttribute("x", String(w - 22));
    this.labelX.setAttribute("y", String(Math.max(14, Math.min(h - 6, ty - 6))));
    this.labelY.setAttribute("x", String(Math.max(6, Math.min(w - 24, tx + 6))));
    this.labelY.setAttribute("y", "16");
  }

  dispose(): void {
    this.resizeObserver.disconnect();
  }
}
