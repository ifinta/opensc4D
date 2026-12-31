import type { Vec3 } from "./protocol";

export const OSC4_MAGIC = 0x3443534f; // "OSC4"
export const OSC4_VERSION = 1;
export const OSC4_HEADER_BYTES = 64;

export const OSC4_FLAG_EMPTY = 1 << 0;
export const OSC4_FLAG_IS_4D = 1 << 1;
export const OSC4_FLAG_HAS_TRANSLUCENT = 1 << 2;

export interface ParsedOsc4Mesh {
  viewId: number;
  flags: number;
  isEmpty: boolean;
  is4D: boolean;
  hasTranslucent: boolean;
  opaqueTriCount: number;
  translucentTriCount: number;
  totalTris: number;
  bboxMin: Vec3;
  bboxMax: Vec3;
  axisLabels: [string, string, string];
  positions: Float32Array;
  normals: Float32Array;
  colors: Uint8Array;
}

function readAxisLabel(bytes: Uint8Array, offset: number): string {
  let out = "";
  for (let i = 0; i < 4; i++) {
    const ch = bytes[offset + i];
    if (ch === 0) break;
    out += String.fromCharCode(ch);
  }
  return out || "?";
}

/**
 * Parses a transferred little-endian OSC4 binary mesh buffer using zero-copy typed array views.
 */
export function parseOsc4Buffer(buffer: ArrayBuffer): ParsedOsc4Mesh {
  if (buffer.byteLength < OSC4_HEADER_BYTES) {
    throw new Error(`OSC4 buffer too short (${buffer.byteLength} bytes)`);
  }
  const dv = new DataView(buffer);
  const magic = dv.getUint32(0, true);
  if (magic !== OSC4_MAGIC) {
    throw new Error(`Invalid OSC4 magic: 0x${magic.toString(16)}`);
  }
  const version = dv.getUint16(4, true);
  if (version !== OSC4_VERSION) {
    throw new Error(`Unsupported OSC4 version: ${version}`);
  }

  const viewId = dv.getUint8(6);
  const flags = dv.getUint8(7);
  const opaqueTriCount = dv.getUint32(8, true);
  const translucentTriCount = dv.getUint32(12, true);
  const totalTris = opaqueTriCount + translucentTriCount;

  const expectedBytes = OSC4_HEADER_BYTES + totalTris * 84;
  if (buffer.byteLength < expectedBytes) {
    throw new Error(
      `Truncated OSC4 payload: expected ${expectedBytes} bytes, got ${buffer.byteLength}`
    );
  }

  const bboxMin: Vec3 = [dv.getFloat32(16, true), dv.getFloat32(20, true), dv.getFloat32(24, true)];
  const bboxMax: Vec3 = [dv.getFloat32(28, true), dv.getFloat32(32, true), dv.getFloat32(36, true)];

  const rawBytes = new Uint8Array(buffer, 40, 12);
  const axisLabels: [string, string, string] = [
    readAxisLabel(rawBytes, 0),
    readAxisLabel(rawBytes, 4),
    readAxisLabel(rawBytes, 8),
  ];

  const posOffset = OSC4_HEADER_BYTES;
  const nrmOffset = posOffset + totalTris * 36;
  const colOffset = nrmOffset + totalTris * 36;

  return {
    viewId,
    flags,
    isEmpty: (flags & OSC4_FLAG_EMPTY) !== 0 || totalTris === 0,
    is4D: (flags & OSC4_FLAG_IS_4D) !== 0,
    hasTranslucent: (flags & OSC4_FLAG_HAS_TRANSLUCENT) !== 0,
    opaqueTriCount,
    translucentTriCount,
    totalTris,
    bboxMin,
    bboxMax,
    axisLabels,
    positions: new Float32Array(buffer, posOffset, totalTris * 9),
    normals: new Float32Array(buffer, nrmOffset, totalTris * 9),
    colors: new Uint8Array(buffer, colOffset, totalTris * 12),
  };
}
