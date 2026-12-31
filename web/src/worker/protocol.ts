export type Vec3 = [number, number, number];
export type Vec4 = [number, number, number, number];
export type RotationPlaneName = "xw" | "yw" | "zw" | "xy" | "xz" | "yz";
export type CutSource = "h1" | "h2";
export type MovieView = "all" | "v1" | "v2" | "v3";

export interface HyperplaneSpec {
  n: Vec4;
  d: number;
}

export interface V3CutSpec {
  source: CutSource;
  offset: number;
  crossOver: boolean;
  entryBranch: 1 | -1;
  flipView: boolean;
  autoFlipTowardPortal: boolean;
}

export interface ScriptCameraOverrides {
  vpt: Vec3 | null;
  vpr: Vec3 | null;
  vpd: number | null;
}

export interface ScriptOverrides {
  h1Modified: boolean;
  h1: HyperplaneSpec;
  h2Modified: boolean;
  h2: HyperplaneSpec;
  v3Modified: boolean;
  movieView: MovieView;
  camera: ScriptCameraOverrides;
}

export interface V3Outline {
  positive: boolean;
  pts: [number, number][];
}

export interface V3State {
  parallel: boolean;
  effectiveSource: CutSource;
  effectiveOffset: number;
  crossOver: boolean;
  entryBranch: 1 | -1;
  exitBranch: 1 | -1;
  effectiveFlip: boolean;
  axisLabels: [string, string];
  bbox: { minX: number; minY: number; maxX: number; maxY: number };
  area: number;
  svgPathD: string;
  outlines: V3Outline[];
}

export interface LogEntry {
  group: string;
  text: string;
}

export interface StateJson {
  status: number;
  t: number;
  is4D: boolean;
  scriptOverrides: ScriptOverrides;
  v3: V3State;
  timingsMs: {
    compile: number;
    slice1: number;
    slice2: number;
    cutV3: number;
  };
  logs: LogEntry[];
}

export const OPENSC4D_STATUS_OK = 0;
export const OPENSC4D_STATUS_PARSE_ERROR = 1;
export const OPENSC4D_STATUS_EVAL_ERROR = 2;
export const OPENSC4D_STATUS_OOM = 4;
export const OPENSC4D_STATUS_PARALLEL_H1_H2 = 8;

export type WorkerRequest =
  | { type: "init"; appBaseUrl: string }
  | {
      type: "compile";
      genId: number;
      source: string;
      t: number;
      applyScriptOverrides: boolean;
    }
  | {
      type: "slice";
      genId: number;
      h1: HyperplaneSpec;
      h2: HyperplaneSpec;
      v3: V3CutSpec;
    }
  | {
      type: "cutV3";
      genId: number;
      v3: V3CutSpec;
    }
  | { type: "clearCache"; genId: number };

export type WorkerResponse =
  | { type: "ready" }
  | { type: "wasmMissing"; message: string }
  | {
      type: "result";
      genId: number;
      kind: "compile" | "slice" | "cutV3" | "clearCache";
      state: StateJson;
      v1Buffer?: ArrayBuffer;
      v2Buffer?: ArrayBuffer;
    }
  | { type: "error"; genId?: number; message: string; fatal?: boolean };

// --- Pure 4D math helpers mirroring C++ linalg4 / V3CutParams ---

export function defaultH1(): HyperplaneSpec {
  return { n: [0, 0, 0, 1], d: 0 };
}

export function defaultH2(): HyperplaneSpec {
  return { n: [1, 0, 0, 0], d: 0 };
}

export function defaultV3(): V3CutSpec {
  return {
    source: "h1",
    offset: 0,
    crossOver: false,
    entryBranch: 1,
    flipView: false,
    autoFlipTowardPortal: true,
  };
}

export function norm4(v: Vec4): number {
  return Math.hypot(v[0], v[1], v[2], v[3]);
}

export function normalize4(v: Vec4): Vec4 | null {
  const len = norm4(v);
  if (!Number.isFinite(len) || len <= 0) return null;
  return [v[0] / len, v[1] / len, v[2] / len, v[3] / len];
}

export function dot4(a: Vec4, b: Vec4): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3];
}

function subScaled4(v: Vec4, u: Vec4, s: number): Vec4 {
  return [v[0] - u[0] * s, v[1] - u[1] * s, v[2] - u[2] * s, v[3] - u[3] * s];
}

export function unitAxis4(idx: number): Vec4 {
  const v: Vec4 = [0, 0, 0, 0];
  v[idx] = 1;
  return v;
}

export function rotateVec4(v: Vec4, angleDeg: number, plane: RotationPlaneName): Vec4 {
  const axisMap: Record<string, number> = { x: 0, y: 1, z: 2, w: 3 };
  const i = axisMap[plane[0]];
  const j = axisMap[plane[1]];
  const rad = (angleDeg * Math.PI) / 180;
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  const out: Vec4 = [v[0], v[1], v[2], v[3]];
  out[i] = c * v[i] - s * v[j];
  out[j] = s * v[i] + c * v[j];
  return out;
}

export function formatHyperplaneEquation(h: HyperplaneSpec): string {
  const axes = ["x", "y", "z", "w"];
  let lhs = "";
  for (let k = 0; k < 4; k++) {
    const coeff = h.n[k];
    if (Math.abs(coeff) < 1e-6) continue;
    const neg = coeff < 0;
    const mag = Math.abs(coeff);
    if (lhs.length > 0) lhs += neg ? " − " : " + ";
    else if (neg) lhs += "−";
    lhs += Math.abs(mag - 1) <= 1e-6 ? axes[k] : `${mag.toFixed(3)}${axes[k]}`;
  }
  if (!lhs) lhs = "0";
  return `${lhs} = ${h.d.toFixed(3)}`;
}

function canonicalFrame4(n: Vec4): [Vec4, Vec4, Vec4] {
  let k = 0;
  for (let a = 1; a < 4; a++) {
    if (Math.abs(n[a]) >= Math.abs(n[k])) k = a;
  }
  const cols: Vec4[] = [];
  for (let a = 0; a < 4; a++) {
    if (a === k) continue;
    let v = unitAxis4(a);
    v = subScaled4(v, n, dot4(n, v));
    for (const prev of cols) {
      v = subScaled4(v, prev, dot4(prev, v));
    }
    const vn = normalize4(v);
    cols.push(vn ?? unitAxis4(a));
  }
  return [cols[0], cols[1], cols[2]];
}

function cutFrameAxes4(n1: Vec4, n2: Vec4, parallelEps = 1e-9): [Vec4, Vec4] | null {
  const c12 = dot4(n1, n2);
  if (Math.abs(c12) > 1 - parallelEps) return null;
  const q0 = n1;
  const q1 = normalize4(subScaled4(n2, n1, c12));
  if (!q1) return null;
  const cols: Vec4[] = [];
  while (cols.length < 2) {
    let accepted = false;
    let bestNorm = -1;
    let bestV: Vec4 = [1, 0, 0, 0];
    for (let a = 0; a < 4; a++) {
      let v = unitAxis4(a);
      v = subScaled4(v, q0, dot4(q0, v));
      v = subScaled4(v, q1, dot4(q1, v));
      for (const prev of cols) v = subScaled4(v, prev, dot4(prev, v));
      const len = norm4(v);
      if (len > 0.1) {
        cols.push([v[0] / len, v[1] / len, v[2] / len, v[3] / len]);
        accepted = true;
        break;
      }
      if (len > bestNorm) {
        bestNorm = len;
        bestV = v;
      }
    }
    if (!accepted) {
      if (bestNorm <= 0) return null;
      cols.push([bestV[0] / bestNorm, bestV[1] / bestNorm, bestV[2] / bestNorm, bestV[3] / bestNorm]);
    }
  }
  return [cols[0], cols[1]];
}

function cross3(a: Vec3, b: Vec3): Vec3 {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}

function mat43MulVec3(E: [Vec4, Vec4, Vec4], m: Vec3): Vec4 {
  return [
    E[0][0] * m[0] + E[1][0] * m[1] + E[2][0] * m[2],
    E[0][1] * m[0] + E[1][1] * m[1] + E[2][1] * m[2],
    E[0][2] * m[0] + E[1][2] * m[1] + E[2][2] * m[2],
    E[0][3] * m[0] + E[1][3] * m[1] + E[2][3] * m[2],
  ];
}

/**
 * Mirrors C++ V3CutParams::exitBranch(h1, h2) so the UI displays the exact
 * derived H2 exit branch even before WASM is loaded.
 */
export function deriveExitBranch(
  h1: HyperplaneSpec,
  h2: HyperplaneSpec,
  entryBranch: 1 | -1
): 1 | -1 {
  const s1: 1 | -1 = entryBranch < 0 ? -1 : 1;
  const n1 = normalize4(h1.n);
  const n2 = normalize4(h2.n);
  if (!n1 || !n2) return (s1 * -1) as 1 | -1;
  const cut = cutFrameAxes4(n1, n2);
  if (!cut) return (s1 * -1) as 1 | -1;
  const e1 = canonicalFrame4(n1);
  const e2 = canonicalFrame4(n2);
  const g1a: Vec3 = [dot4(e1[0], cut[0]), dot4(e1[1], cut[0]), dot4(e1[2], cut[0])];
  const g1b: Vec3 = [dot4(e1[0], cut[1]), dot4(e1[1], cut[1]), dot4(e1[2], cut[1])];
  const g2a: Vec3 = [dot4(e2[0], cut[0]), dot4(e2[1], cut[0]), dot4(e2[2], cut[0])];
  const g2b: Vec3 = [dot4(e2[0], cut[1]), dot4(e2[1], cut[1]), dot4(e2[2], cut[1])];
  const m1 = cross3(g1a, g1b);
  const m2 = cross3(g2a, g2b);
  const em1 = mat43MulVec3(e1, m1);
  const em2 = mat43MulVec3(e2, m2);
  const prod = dot4(n2, em1) * dot4(n1, em2);
  if (!Number.isFinite(prod) || Math.abs(prod) <= 1e-12) return (s1 * -1) as 1 | -1;
  return (prod > 0 ? -s1 : s1) as 1 | -1;
}
