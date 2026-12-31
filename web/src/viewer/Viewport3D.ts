import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import type { ParsedOsc4Mesh } from "../worker/osc4";
import type { Vec3 } from "../worker/protocol";

export interface CameraPose {
  position: THREE.Vector3;
  quaternion: THREE.Quaternion;
  up: THREE.Vector3;
  target: THREE.Vector3;
}

const DEFAULT_FOV = 22.5;
const DEG2RAD = Math.PI / 180;

function makeTextSprite(label: string, color: string): THREE.Sprite {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 64;
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.font = "bold 40px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "rgba(253, 251, 230, 0.8)";
  ctx.fillText(label, 64, 34);
  ctx.lineWidth = 4;
  ctx.strokeStyle = "rgba(253, 251, 230, 0.9)";
  ctx.strokeText(label, 64, 34);
  ctx.fillStyle = color;
  ctx.fillText(label, 64, 34);

  const texture = new THREE.CanvasTexture(canvas);
  texture.minFilter = THREE.LinearFilter;
  const mat = new THREE.SpriteMaterial({ map: texture, depthTest: false, transparent: true });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(0.9, 0.45, 1);
  sprite.renderOrder = 1000;
  return sprite;
}

function makeAxisLine(dir: THREE.Vector3, length: number, color: number): THREE.Line {
  const geom = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(0, 0, 0),
    dir.clone().multiplyScalar(length),
  ]);
  const mat = new THREE.LineBasicMaterial({ color });
  return new THREE.Line(geom, mat);
}

export class Viewport3D {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private headLight: THREE.DirectionalLight;
  private mesh: THREE.Mesh;
  private opaqueMat: THREE.MeshPhongMaterial;
  private translucentMat: THREE.MeshPhongMaterial;
  private axisGroup: THREE.Group;
  private axisSprites: [THREE.Sprite, THREE.Sprite, THREE.Sprite] | null = null;
  private currentLabels: [string, string, string] = ["", "", ""];
  private axisLength = 2.5;
  private resizeObserver: ResizeObserver;
  private rafId = 0;
  private suppressChange = false;
  private onCameraChangeCb?: (pose: CameraPose) => void;
  private lastBboxMin: Vec3 = [-2, -2, -2];
  private lastBboxMax: Vec3 = [2, 2, 2];

  constructor(container: HTMLElement, onCameraChange?: (pose: CameraPose) => void) {
    this.container = container;
    this.onCameraChangeCb = onCameraChange;

    this.renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setClearColor(0xfdfbe6, 1);
    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();

    this.camera = new THREE.PerspectiveCamera(DEFAULT_FOV, 1, 0.1, 500);
    this.camera.up.set(0, 0, 1);

    // Classic OpenSCAD-style lighting: warm ambient + camera-attached key + subtle back fill.
    const ambient = new THREE.AmbientLight(0xffffff, 0.55);
    this.scene.add(ambient);

    this.headLight = new THREE.DirectionalLight(0xffffff, 0.78);
    this.headLight.position.set(0.4, -0.6, 1.0);
    this.scene.add(this.headLight);
    this.scene.add(this.headLight.target);

    const fill = new THREE.DirectionalLight(0xfff6dc, 0.32);
    fill.position.set(-1.0, 1.0, -0.6);
    this.scene.add(fill);

    this.opaqueMat = new THREE.MeshPhongMaterial({
      vertexColors: true,
      flatShading: true,
      shininess: 22,
      side: THREE.DoubleSide,
      depthWrite: true,
      transparent: false,
    });

    this.translucentMat = new THREE.MeshPhongMaterial({
      vertexColors: true,
      flatShading: true,
      shininess: 22,
      side: THREE.DoubleSide,
      depthWrite: false,
      transparent: true,
    });

    this.mesh = new THREE.Mesh(new THREE.BufferGeometry(), [this.opaqueMat, this.translucentMat]);
    this.mesh.frustumCulled = false;
    this.scene.add(this.mesh);

    this.axisGroup = new THREE.Group();
    this.axisGroup.add(makeAxisLine(new THREE.Vector3(1, 0, 0), 1, 0xdc2626));
    this.axisGroup.add(makeAxisLine(new THREE.Vector3(0, 1, 0), 1, 0x16a34a));
    this.axisGroup.add(makeAxisLine(new THREE.Vector3(0, 0, 1), 1, 0x2563eb));
    this.scene.add(this.axisGroup);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = false;
    this.controls.screenSpacePanning = true;
    this.controls.addEventListener("change", () => {
      this.syncHeadLight();
      if (!this.suppressChange && this.onCameraChangeCb) {
        this.onCameraChangeCb(this.getCameraPose());
      }
      this.requestRender();
    });

    this.applyOpenScadCamera([0, 0, 0], [55, 0, 25], 18);
    this.updateAxisLabels(["X", "Y", "Z"]);

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(this.container);
    this.resize();
  }

  private syncHeadLight(): void {
    const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(this.camera.quaternion);
    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(this.camera.quaternion);
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(this.camera.quaternion);
    const offset = right.multiplyScalar(0.35).add(up.multiplyScalar(0.45)).sub(forward);
    this.headLight.position.copy(this.controls.target).add(offset.multiplyScalar(10));
    this.headLight.target.position.copy(this.controls.target);
    this.headLight.target.updateMatrixWorld();
  }

  resize(): void {
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
    this.requestRender();
  }

  requestRender(): void {
    if (this.rafId !== 0) return;
    this.rafId = requestAnimationFrame(() => {
      this.rafId = 0;
      this.renderer.render(this.scene, this.camera);
    });
  }

  renderNow(): void {
    if (this.rafId !== 0) {
      cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
    this.renderer.render(this.scene, this.camera);
  }

  updateMesh(parsed: ParsedOsc4Mesh): void {
    const prevGeom = this.mesh.geometry;
    const geom = new THREE.BufferGeometry();

    if (!parsed.isEmpty && parsed.totalTris > 0) {
      geom.setAttribute("position", new THREE.BufferAttribute(parsed.positions, 3));
      geom.setAttribute("normal", new THREE.BufferAttribute(parsed.normals, 3));
      geom.setAttribute("color", new THREE.BufferAttribute(parsed.colors, 4, true));

      const opaqueVerts = parsed.opaqueTriCount * 3;
      const transVerts = parsed.translucentTriCount * 3;
      if (opaqueVerts > 0) geom.addGroup(0, opaqueVerts, 0);
      if (transVerts > 0) geom.addGroup(opaqueVerts, transVerts, 1);

      this.lastBboxMin = parsed.bboxMin;
      this.lastBboxMax = parsed.bboxMax;

      const dx = parsed.bboxMax[0] - parsed.bboxMin[0];
      const dy = parsed.bboxMax[1] - parsed.bboxMin[1];
      const dz = parsed.bboxMax[2] - parsed.bboxMin[2];
      const diag = Math.max(1.0, Math.hypot(dx, dy, dz));
      this.axisLength = Math.max(1.4, Math.min(8.0, diag * 0.42));
      this.updateAxisTransform();
      this.updateClipPlanes(diag);
    }

    this.mesh.geometry = geom;
    prevGeom.dispose();
    this.updateAxisLabels(parsed.axisLabels);
    this.requestRender();
  }

  private updateAxisTransform(): void {
    this.axisGroup.scale.setScalar(this.axisLength);
    if (this.axisSprites) {
      const s = 0.24;
      this.axisSprites[0].scale.set(s * 2, s, 1);
      this.axisSprites[1].scale.set(s * 2, s, 1);
      this.axisSprites[2].scale.set(s * 2, s, 1);
    }
  }

  private updateClipPlanes(diag: number): void {
    const dist = this.camera.position.distanceTo(this.controls.target);
    const span = Math.max(diag, dist, 1);
    this.camera.near = Math.max(0.01, span * 0.005);
    this.camera.far = Math.max(200, span * 25);
    this.camera.updateProjectionMatrix();
  }

  updateAxisLabels(labels: [string, string, string]): void {
    if (
      labels[0] === this.currentLabels[0] &&
      labels[1] === this.currentLabels[1] &&
      labels[2] === this.currentLabels[2]
    ) {
      return;
    }
    this.currentLabels = [labels[0], labels[1], labels[2]];

    if (this.axisSprites) {
      for (const sp of this.axisSprites) {
        this.axisGroup.remove(sp);
        sp.material.map?.dispose();
        sp.material.dispose();
      }
    }

    const sx = makeTextSprite(labels[0], "#dc2626");
    sx.position.set(1.16, 0, 0);
    const sy = makeTextSprite(labels[1], "#16a34a");
    sy.position.set(0, 1.16, 0);
    const sz = makeTextSprite(labels[2], "#2563eb");
    sz.position.set(0, 0, 1.16);

    this.axisSprites = [sx, sy, sz];
    this.axisGroup.add(sx, sy, sz);
    this.updateAxisTransform();
    this.requestRender();
  }

  /**
   * Exact OpenSCAD gimbal camera transform (Camera::setVpr + GLView::setupCamera):
   *   M = R_x(90 - vpr_x) * R_y(-vpr_y) * R_z(-vpr_z), rows = [r_cam, f_cam, u_cam].
   * Setting the quaternion from makeBasis(r_cam, u_cam, -f_cam) avoids lookAt gimbal flip
   * across 360-degree axial rolls (such as saturn_chase_cam.scad).
   */
  applyOpenScadCamera(vpt: Vec3, vpr: Vec3, vpd: number): void {
    const a = (90 - vpr[0]) * DEG2RAD;
    const b = -vpr[1] * DEG2RAD;
    const g = -vpr[2] * DEG2RAD;

    const rx = new THREE.Matrix4().makeRotationX(a);
    const ry = new THREE.Matrix4().makeRotationY(b);
    const rz = new THREE.Matrix4().makeRotationZ(g);
    const m = new THREE.Matrix4().multiplyMatrices(rx, ry).multiply(rz);
    const e = m.elements; // column-major

    // Row 0 = right, Row 1 = forward, Row 2 = up
    const rCam = new THREE.Vector3(e[0], e[4], e[8]).normalize();
    const fCam = new THREE.Vector3(e[1], e[5], e[9]).normalize();
    const uCam = new THREE.Vector3(e[2], e[6], e[10]).normalize();

    const target = new THREE.Vector3(vpt[0], vpt[1], vpt[2]);
    const dist = Math.max(0.05, vpd);
    const pos = target.clone().addScaledVector(fCam, -dist);

    this.suppressChange = true;
    this.controls.target.copy(target);
    this.camera.position.copy(pos);
    this.camera.up.copy(uCam);
    const basis = new THREE.Matrix4().makeBasis(rCam, uCam, fCam.clone().negate());
    this.camera.quaternion.setFromRotationMatrix(basis);
    this.camera.near = Math.max(0.01, dist * 0.02);
    this.camera.far = Math.max(200, dist * 100);
    this.camera.updateProjectionMatrix();
    this.syncHeadLight();
    this.suppressChange = false;
    this.requestRender();
  }

  frameLastBoundingBox(): void {
    this.frameBoundingBox(this.lastBboxMin, this.lastBboxMax);
  }

  frameBoundingBox(bboxMin: Vec3, bboxMax: Vec3): void {
    const cx = 0.5 * (bboxMin[0] + bboxMax[0]);
    const cy = 0.5 * (bboxMin[1] + bboxMax[1]);
    const cz = 0.5 * (bboxMin[2] + bboxMax[2]);
    const dx = bboxMax[0] - bboxMin[0];
    const dy = bboxMax[1] - bboxMin[1];
    const dz = bboxMax[2] - bboxMin[2];
    const radius = Math.max(0.5, 0.5 * Math.hypot(dx, dy, dz));
    const vpd = (radius / Math.sin((DEFAULT_FOV * 0.5) * DEG2RAD)) * 1.1;
    this.applyOpenScadCamera([cx, cy, cz], [55, 0, 25], vpd);
  }

  getCameraPose(): CameraPose {
    return {
      position: this.camera.position.clone(),
      quaternion: this.camera.quaternion.clone(),
      up: this.camera.up.clone(),
      target: this.controls.target.clone(),
    };
  }

  setCameraPose(pose: CameraPose): void {
    this.suppressChange = true;
    this.camera.position.copy(pose.position);
    this.camera.quaternion.copy(pose.quaternion);
    this.camera.up.copy(pose.up);
    this.controls.target.copy(pose.target);
    this.syncHeadLight();
    this.suppressChange = false;
    this.requestRender();
  }

  getCanvas(): HTMLCanvasElement {
    return this.renderer.domElement;
  }

  /**
   * Renders the current scene crisply at an arbitrary offscreen resolution without
   * permanently altering the interactive viewport size, aspect ratio, or pixel ratio.
   */
  offscreenRenderToCanvas(width: number, height: number, targetCanvas?: HTMLCanvasElement): HTMLCanvasElement {
    const out = targetCanvas ?? document.createElement("canvas");
    if (out.width !== width) out.width = width;
    if (out.height !== height) out.height = height;

    const prevSize = new THREE.Vector2();
    this.renderer.getSize(prevSize);
    const prevPixelRatio = this.renderer.getPixelRatio();
    const prevAspect = this.camera.aspect;

    if (this.rafId !== 0) {
      cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }

    try {
      this.renderer.setPixelRatio(1);
      this.renderer.setSize(width, height, false);
      this.camera.aspect = width / height;
      this.camera.updateProjectionMatrix();
      this.syncHeadLight();
      this.renderer.render(this.scene, this.camera);

      const ctx = out.getContext("2d");
      if (ctx) {
        ctx.clearRect(0, 0, width, height);
        ctx.drawImage(this.renderer.domElement, 0, 0, width, height);
      }
    } finally {
      this.renderer.setPixelRatio(prevPixelRatio);
      this.renderer.setSize(Math.max(1, prevSize.x), Math.max(1, prevSize.y), false);
      this.camera.aspect = prevAspect;
      this.camera.updateProjectionMatrix();
      this.syncHeadLight();
      this.renderer.render(this.scene, this.camera);
    }
    return out;
  }

  dispose(): void {
    if (this.rafId !== 0) cancelAnimationFrame(this.rafId);
    this.resizeObserver.disconnect();
    this.controls.dispose();
    this.mesh.geometry.dispose();
    this.opaqueMat.dispose();
    this.translucentMat.dispose();
    this.renderer.dispose();
  }
}
