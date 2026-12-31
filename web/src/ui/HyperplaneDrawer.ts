import {
  defaultH1,
  defaultH2,
  defaultV3,
  deriveExitBranch,
  formatHyperplaneEquation,
  normalize4,
  rotateVec4,
  unitAxis4,
  type HyperplaneSpec,
  type RotationPlaneName,
  type ScriptOverrides,
  type V3CutSpec,
  type V3State,
  type Vec4,
} from "../worker/protocol";

export interface HyperplaneDrawerCallbacks {
  onHyperplanesChange: (h1: HyperplaneSpec, h2: HyperplaneSpec, v3: V3CutSpec) => void;
  onV3Change: (v3: V3CutSpec) => void;
  onResetDefaults: (h1: HyperplaneSpec, h2: HyperplaneSpec, v3: V3CutSpec) => void;
}

interface EditorRefs {
  n: [HTMLInputElement, HTMLInputElement, HTMLInputElement, HTMLInputElement];
  dSpin: HTMLInputElement;
  dRange: HTMLInputElement;
  dSlider: HTMLInputElement;
  eqLabel: HTMLElement;
  tiltPlane: HTMLSelectElement;
  tiltAngle: HTMLInputElement;
}

const SLIDER_HALF = 1000;
const V3_STEPS = 2000;
const MICRO_STEP = 0.01;
const SHIFT_MICRO_STEP = 0.001;

function wrapSliderWithSteppers(
  slider: HTMLInputElement,
  onStep: (delta: number) => void
): HTMLElement {
  const row = document.createElement("div");
  row.className = "slider-step-row";

  const minusBtn = document.createElement("button");
  minusBtn.type = "button";
  minusBtn.className = "small-btn step-btn";
  minusBtn.textContent = "−";
  minusBtn.title = "Decrease by 0.01 (Shift: 0.001)";
  minusBtn.addEventListener("click", (e) => {
    onStep(-(e.shiftKey ? SHIFT_MICRO_STEP : MICRO_STEP));
  });

  const plusBtn = document.createElement("button");
  plusBtn.type = "button";
  plusBtn.className = "small-btn step-btn";
  plusBtn.textContent = "+";
  plusBtn.title = "Increase by 0.01 (Shift: 0.001)";
  plusBtn.addEventListener("click", (e) => {
    onStep(e.shiftKey ? SHIFT_MICRO_STEP : MICRO_STEP);
  });

  row.append(minusBtn, slider, plusBtn);
  return row;
}

export class HyperplaneDrawer {
  private root: HTMLElement;
  private cb: HyperplaneDrawerCallbacks;
  private h1: HyperplaneSpec = defaultH1();
  private h2: HyperplaneSpec = defaultH2();
  private v3: V3CutSpec = defaultV3();
  private updatingUi = false;

  private ed1!: EditorRefs;
  private ed2!: EditorRefs;
  private v3Group!: HTMLElement;
  private v3H1Radio!: HTMLInputElement;
  private v3H2Radio!: HTMLInputElement;
  private v3FlipCheck!: HTMLInputElement;
  private v3AutoFlipCheck!: HTMLInputElement;
  private v3CrossOverCheck!: HTMLInputElement;
  private v3EntryPosRadio!: HTMLInputElement;
  private v3EntryNegRadio!: HTMLInputElement;
  private v3EntryPosLabel!: HTMLElement;
  private v3EntryNegLabel!: HTMLElement;
  private v3OffsetSpin!: HTMLInputElement;
  private v3OffsetSlider!: HTMLInputElement;
  private v3MinSpin!: HTMLInputElement;
  private v3MaxSpin!: HTMLInputElement;
  private v3StatusEl!: HTMLElement;
  private parallelWarnEl!: HTMLElement;

  constructor(root: HTMLElement, callbacks: HyperplaneDrawerCallbacks) {
    this.root = root;
    this.cb = callbacks;
    this.build();
    this.syncEditorsFromState();
  }

  getState(): { h1: HyperplaneSpec; h2: HyperplaneSpec; v3: V3CutSpec } {
    return {
      h1: { n: [...this.h1.n] as Vec4, d: this.h1.d },
      h2: { n: [...this.h2.n] as Vec4, d: this.h2.d },
      v3: { ...this.v3 },
    };
  }

  private build(): void {
    this.root.innerHTML = "";
    this.ed1 = this.buildEditor("Hyperplane H₁ (Viewport 1)", 0);
    this.ed2 = this.buildEditor("Hyperplane H₂ (Viewport 2)", 1);
    this.buildV3Box();

    this.parallelWarnEl = document.createElement("div");
    this.parallelWarnEl.className = "v3-status";
    this.parallelWarnEl.style.color = "#fca5a5";
    this.parallelWarnEl.style.display = "none";
    this.parallelWarnEl.textContent = "⚠ H₁ ∥ H₂: parallel hyperplanes (no 2D intersection)";
    this.root.appendChild(this.parallelWarnEl);

    const resetBtn = document.createElement("button");
    resetBtn.textContent = "Reset Defaults (H₁: w=0, H₂: x=0)";
    resetBtn.addEventListener("click", () => {
      this.h1 = defaultH1();
      this.h2 = defaultH2();
      this.v3 = defaultV3();
      this.v3MinSpin.value = "-5";
      this.v3MaxSpin.value = "5";
      this.syncEditorsFromState();
      this.cb.onResetDefaults(this.getState().h1, this.getState().h2, this.getState().v3);
    });
    this.root.appendChild(resetBtn);
  }

  private buildEditor(title: string, which: 0 | 1): EditorRefs {
    const group = document.createElement("div");
    group.className = "hp-group";
    const h = document.createElement("div");
    h.className = "hp-group-title";
    h.textContent = title;
    group.appendChild(h);

    const nGrid = document.createElement("div");
    nGrid.className = "n-grid";
    const labels = ["nₓ", "nᵧ", "n_z", "n_w"];
    const nInputs: HTMLInputElement[] = [];
    for (let k = 0; k < 4; k++) {
      const cell = document.createElement("label");
      cell.className = "n-cell";
      cell.textContent = labels[k];
      const inp = document.createElement("input");
      inp.type = "number";
      inp.step = "0.1";
      inp.addEventListener("change", () => this.onEditorChanged(which));
      inp.addEventListener("input", () => this.onEditorChanged(which));
      cell.appendChild(inp);
      nGrid.appendChild(cell);
      nInputs.push(inp);
    }
    group.appendChild(nGrid);

    const dRow = document.createElement("div");
    dRow.className = "row";
    const dLbl = document.createElement("span");
    dLbl.textContent = "d:";
    const dSpin = document.createElement("input");
    dSpin.type = "number";
    dSpin.step = "0.05";
    const rLbl = document.createElement("span");
    rLbl.textContent = "±Range:";
    const dRange = document.createElement("input");
    dRange.type = "number";
    dRange.min = "0.1";
    dRange.step = "1";
    dRange.value = "5";
    dRange.style.width = "54px";
    dRow.append(dLbl, dSpin, rLbl, dRange);
    group.appendChild(dRow);

    const dSlider = document.createElement("input");
    dSlider.type = "range";
    dSlider.min = String(-SLIDER_HALF);
    dSlider.max = String(SLIDER_HALF);
    dSlider.value = "0";
    group.appendChild(
      wrapSliderWithSteppers(dSlider, (delta) => {
        const cur = Number(dSpin.value) || 0;
        const next = Math.round((cur + delta) * 1000) / 1000;
        dSpin.value = next.toFixed(3);
        this.onEditorChanged(which);
      })
    );

    const eqRow = document.createElement("div");
    eqRow.className = "row";
    const eqLabel = document.createElement("span");
    eqLabel.className = "eq-label";
    const normBtn = document.createElement("button");
    normBtn.className = "small-btn";
    normBtn.textContent = "Normalize";
    normBtn.addEventListener("click", () => this.normalizeEditor(which));
    eqRow.append(eqLabel, normBtn);
    group.appendChild(eqRow);

    const presets = document.createElement("div");
    presets.className = "preset-row";
    const presetDefs: [string, number][] = [
      ["w=0", 3],
      ["x=0", 0],
      ["y=0", 1],
      ["z=0", 2],
    ];
    for (const [label, axis] of presetDefs) {
      const btn = document.createElement("button");
      btn.textContent = label;
      btn.addEventListener("click", () => {
        const target = which === 0 ? this.h1 : this.h2;
        target.n = unitAxis4(axis);
        target.d = 0;
        this.syncEditorsFromState();
        this.cb.onHyperplanesChange(this.getState().h1, this.getState().h2, this.getState().v3);
      });
      presets.appendChild(btn);
    }
    group.appendChild(presets);

    const tiltRow = document.createElement("div");
    tiltRow.className = "row";
    const tiltLbl = document.createElement("span");
    tiltLbl.textContent = "Tilt:";
    const tiltPlane = document.createElement("select");
    for (const p of ["xw", "yw", "zw", "xy", "xz", "yz"]) {
      const opt = document.createElement("option");
      opt.value = p;
      opt.textContent = p;
      tiltPlane.appendChild(opt);
    }
    const tiltAngle = document.createElement("input");
    tiltAngle.type = "number";
    tiltAngle.step = "5";
    tiltAngle.value = "30";
    tiltAngle.style.width = "54px";
    const tiltBtn = document.createElement("button");
    tiltBtn.className = "small-btn";
    tiltBtn.textContent = "Apply °";
    tiltBtn.addEventListener("click", () => {
      const plane = tiltPlane.value as RotationPlaneName;
      const angle = Number(tiltAngle.value) || 0;
      const target = which === 0 ? this.h1 : this.h2;
      const rotated = normalize4(rotateVec4([0, 0, 0, 1], angle, plane));
      if (rotated) {
        target.n = rotated;
        this.syncEditorsFromState();
        this.cb.onHyperplanesChange(this.getState().h1, this.getState().h2, this.getState().v3);
      }
    });
    tiltRow.append(tiltLbl, tiltPlane, tiltAngle, tiltBtn);
    group.appendChild(tiltRow);

    dSpin.addEventListener("input", () => this.onEditorChanged(which));
    dRange.addEventListener("change", () => {
      if (this.updatingUi) return;
      this.updatingUi = true;
      this.syncSlider(which === 0 ? this.ed1 : this.ed2);
      this.updatingUi = false;
    });
    dSlider.addEventListener("input", () => {
      if (this.updatingUi) return;
      const range = Math.max(0.1, Number(dRange.value) || 5);
      const d = (Number(dSlider.value) / SLIDER_HALF) * range;
      this.updatingUi = true;
      dSpin.value = d.toFixed(3);
      this.updatingUi = false;
      this.onEditorChanged(which);
    });

    this.root.appendChild(group);
    return {
      n: nInputs as [HTMLInputElement, HTMLInputElement, HTMLInputElement, HTMLInputElement],
      dSpin,
      dRange,
      dSlider,
      eqLabel,
      tiltPlane,
      tiltAngle,
    };
  }

  private buildV3Box(): void {
    const group = document.createElement("div");
    group.className = "hp-group";
    this.v3Group = group;

    const title = document.createElement("div");
    title.className = "hp-group-title";
    title.textContent = "V3 Intersection Plane (Viewport 3)";
    group.appendChild(title);

    // Base space + Flip
    const srcRow = document.createElement("div");
    srcRow.className = "row";
    const srcLbl = document.createElement("span");
    srcLbl.textContent = "Base:";
    const h1Lbl = document.createElement("label");
    this.v3H1Radio = document.createElement("input");
    this.v3H1Radio.type = "radio";
    this.v3H1Radio.name = "v3-source";
    this.v3H1Radio.checked = true;
    h1Lbl.append(this.v3H1Radio, "H₁");

    const h2Lbl = document.createElement("label");
    this.v3H2Radio = document.createElement("input");
    this.v3H2Radio.type = "radio";
    this.v3H2Radio.name = "v3-source";
    h2Lbl.append(this.v3H2Radio, "H₂");

    const flipLbl = document.createElement("label");
    this.v3FlipCheck = document.createElement("input");
    this.v3FlipCheck.type = "checkbox";
    flipLbl.append(this.v3FlipCheck, "Flip view");
    srcRow.append(srcLbl, h1Lbl, h2Lbl, flipLbl);
    group.appendChild(srcRow);

    // Cross over toggle
    const crossRow = document.createElement("div");
    crossRow.className = "row";
    const crossLbl = document.createElement("label");
    this.v3CrossOverCheck = document.createElement("input");
    this.v3CrossOverCheck.type = "checkbox";
    crossLbl.append(this.v3CrossOverCheck, "Cross into other world at 0");
    crossRow.appendChild(crossLbl);
    group.appendChild(crossRow);

    // Single Entry branch selector (H1)
    const entryRow = document.createElement("div");
    entryRow.className = "row";
    const entryTxt = document.createElement("span");
    entryTxt.textContent = "Entry branch (H₁):";
    this.v3EntryPosLabel = document.createElement("label");
    this.v3EntryPosRadio = document.createElement("input");
    this.v3EntryPosRadio.type = "radio";
    this.v3EntryPosRadio.name = "v3-entry-branch";
    this.v3EntryPosRadio.checked = true;
    this.v3EntryPosLabel.append(this.v3EntryPosRadio, "+m");

    this.v3EntryNegLabel = document.createElement("label");
    this.v3EntryNegRadio = document.createElement("input");
    this.v3EntryNegRadio.type = "radio";
    this.v3EntryNegRadio.name = "v3-entry-branch";
    this.v3EntryNegLabel.append(this.v3EntryNegRadio, "-m");
    entryRow.append(entryTxt, this.v3EntryPosLabel, this.v3EntryNegLabel);
    group.appendChild(entryRow);

    // Auto-flip toggle
    const autoRow = document.createElement("div");
    autoRow.className = "row";
    const autoLbl = document.createElement("label");
    this.v3AutoFlipCheck = document.createElement("input");
    this.v3AutoFlipCheck.type = "checkbox";
    this.v3AutoFlipCheck.checked = true;
    autoLbl.append(this.v3AutoFlipCheck, "Auto-flip view toward portal (< 0)");
    autoRow.appendChild(autoLbl);
    group.appendChild(autoRow);

    // Offset input + 0 reset
    const offRow = document.createElement("div");
    offRow.className = "row";
    const offLbl = document.createElement("span");
    offLbl.textContent = "Offset:";
    this.v3OffsetSpin = document.createElement("input");
    this.v3OffsetSpin.type = "number";
    this.v3OffsetSpin.step = "0.05";
    this.v3OffsetSpin.value = "0";
    this.v3OffsetSpin.style.flex = "1";
    const zeroBtn = document.createElement("button");
    zeroBtn.className = "small-btn";
    zeroBtn.textContent = "0";
    zeroBtn.addEventListener("click", () => {
      this.v3OffsetSpin.value = "0";
      this.onV3Changed();
    });
    offRow.append(offLbl, this.v3OffsetSpin, zeroBtn);
    group.appendChild(offRow);

    this.v3OffsetSlider = document.createElement("input");
    this.v3OffsetSlider.type = "range";
    this.v3OffsetSlider.min = "0";
    this.v3OffsetSlider.max = String(V3_STEPS);
    this.v3OffsetSlider.value = String(V3_STEPS / 2);
    group.appendChild(
      wrapSliderWithSteppers(this.v3OffsetSlider, (delta) => {
        const cur = Number(this.v3OffsetSpin.value) || 0;
        const next = Math.round((cur + delta) * 1000) / 1000;
        this.v3OffsetSpin.value = next.toFixed(3);
        this.onV3Changed();
      })
    );

    const limRow = document.createElement("div");
    limRow.className = "row";
    const minLbl = document.createElement("span");
    minLbl.textContent = "Min:";
    this.v3MinSpin = document.createElement("input");
    this.v3MinSpin.type = "number";
    this.v3MinSpin.step = "0.5";
    this.v3MinSpin.value = "-5";
    const maxLbl = document.createElement("span");
    maxLbl.textContent = "Max:";
    this.v3MaxSpin = document.createElement("input");
    this.v3MaxSpin.type = "number";
    this.v3MaxSpin.step = "0.5";
    this.v3MaxSpin.value = "5";
    limRow.append(minLbl, this.v3MinSpin, maxLbl, this.v3MaxSpin);
    group.appendChild(limRow);

    this.v3StatusEl = document.createElement("div");
    this.v3StatusEl.className = "v3-status";
    group.appendChild(this.v3StatusEl);

    const bind = (el: HTMLElement, ev: string, fn: () => void) => el.addEventListener(ev, fn);
    bind(this.v3H1Radio, "change", () => this.onV3Changed());
    bind(this.v3H2Radio, "change", () => this.onV3Changed());
    bind(this.v3FlipCheck, "change", () => this.onV3Changed());
    bind(this.v3AutoFlipCheck, "change", () => this.onV3Changed());
    bind(this.v3CrossOverCheck, "change", () => this.onV3Changed());
    bind(this.v3EntryPosRadio, "change", () => this.onV3Changed());
    bind(this.v3EntryNegRadio, "change", () => this.onV3Changed());
    bind(this.v3OffsetSpin, "input", () => this.onV3Changed());
    bind(this.v3OffsetSlider, "input", () => {
      if (this.updatingUi) return;
      const lo = Number(this.v3MinSpin.value);
      const hi = Math.max(lo + 0.1, Number(this.v3MaxSpin.value));
      const t = Number(this.v3OffsetSlider.value) / V3_STEPS;
      const val = lo + t * (hi - lo);
      this.updatingUi = true;
      this.v3OffsetSpin.value = val.toFixed(3);
      this.updatingUi = false;
      this.onV3Changed();
    });
    bind(this.v3MinSpin, "change", () => this.syncV3SliderFromSpin());
    bind(this.v3MaxSpin, "change", () => this.syncV3SliderFromSpin());

    this.root.appendChild(group);
  }

  private onEditorChanged(which: 0 | 1): void {
    if (this.updatingUi) return;
    const ed = which === 0 ? this.ed1 : this.ed2;
    const target = which === 0 ? this.h1 : this.h2;
    const raw: Vec4 = [
      Number(ed.n[0].value) || 0,
      Number(ed.n[1].value) || 0,
      Number(ed.n[2].value) || 0,
      Number(ed.n[3].value) || 0,
    ];
    const norm = normalize4(raw);
    if (!norm) {
      ed.eqLabel.textContent = "Invalid normal (|n| = 0)";
      ed.eqLabel.classList.add("invalid");
      return;
    }
    target.n = norm;
    target.d = Number(ed.dSpin.value) || 0;
    this.updatingUi = true;
    this.syncSlider(ed);
    this.updatingUi = false;
    this.updateStatusReadouts();
    this.cb.onHyperplanesChange(this.getState().h1, this.getState().h2, this.getState().v3);
  }

  private normalizeEditor(which: 0 | 1): void {
    const ed = which === 0 ? this.ed1 : this.ed2;
    const target = which === 0 ? this.h1 : this.h2;
    const raw: Vec4 = [
      Number(ed.n[0].value) || 0,
      Number(ed.n[1].value) || 0,
      Number(ed.n[2].value) || 0,
      Number(ed.n[3].value) || 0,
    ];
    const norm = normalize4(raw);
    if (!norm) return;
    target.n = norm;
    target.d = Number(ed.dSpin.value) || 0;
    this.syncEditorsFromState();
    this.cb.onHyperplanesChange(this.getState().h1, this.getState().h2, this.getState().v3);
  }

  private onV3Changed(): void {
    if (this.updatingUi) return;
    this.v3.source = this.v3H2Radio.checked ? "h2" : "h1";
    this.v3.flipView = this.v3FlipCheck.checked;
    this.v3.autoFlipTowardPortal = this.v3AutoFlipCheck.checked;
    this.v3.crossOver = this.v3CrossOverCheck.checked;
    this.v3.entryBranch = this.v3EntryNegRadio.checked ? -1 : 1;
    this.v3.offset = Number(this.v3OffsetSpin.value) || 0;
    this.syncV3EnableStates();
    this.syncV3SliderFromSpin();
    this.updateStatusReadouts();
    this.cb.onV3Change(this.getState().v3);
  }

  private syncSlider(ed: EditorRefs): void {
    const d = Number(ed.dSpin.value) || 0;
    let range = Math.max(0.1, Number(ed.dRange.value) || 5);
    if (Math.abs(d) > range) {
      range = Math.ceil(Math.abs(d));
      ed.dRange.value = String(range);
    }
    const pos = Math.max(-SLIDER_HALF, Math.min(SLIDER_HALF, Math.round((d / range) * SLIDER_HALF)));
    ed.dSlider.value = String(pos);
  }

  private syncV3SliderFromSpin(): void {
    const val = Number(this.v3OffsetSpin.value) || 0;
    let lo = Number(this.v3MinSpin.value);
    let hi = Number(this.v3MaxSpin.value);
    if (!Number.isFinite(lo)) lo = -5;
    if (!Number.isFinite(hi)) hi = 5;
    if (val < lo) {
      lo = Math.floor(val);
      this.v3MinSpin.value = String(lo);
    }
    if (val > hi) {
      hi = Math.ceil(val);
      this.v3MaxSpin.value = String(hi);
    }
    const span = Math.max(0.1, hi - lo);
    const t = Math.max(0, Math.min(1, (val - lo) / span));
    this.v3OffsetSlider.value = String(Math.round(t * V3_STEPS));
  }

  private syncV3EnableStates(): void {
    this.v3H1Radio.disabled = this.v3.crossOver;
    this.v3H2Radio.disabled = this.v3.crossOver;
    this.v3EntryPosRadio.disabled = !this.v3.crossOver;
    this.v3EntryNegRadio.disabled = !this.v3.crossOver;
    this.v3EntryPosLabel.classList.toggle("disabled", !this.v3.crossOver);
    this.v3EntryNegLabel.classList.toggle("disabled", !this.v3.crossOver);
  }

  private syncEditorsFromState(): void {
    this.updatingUi = true;
    const write = (ed: EditorRefs, h: HyperplaneSpec) => {
      for (let k = 0; k < 4; k++) ed.n[k].value = h.n[k].toFixed(4);
      ed.dSpin.value = h.d.toFixed(3);
      this.syncSlider(ed);
    };
    write(this.ed1, this.h1);
    write(this.ed2, this.h2);

    this.v3H1Radio.checked = this.v3.source === "h1";
    this.v3H2Radio.checked = this.v3.source === "h2";
    this.v3FlipCheck.checked = this.v3.flipView;
    this.v3AutoFlipCheck.checked = this.v3.autoFlipTowardPortal;
    this.v3CrossOverCheck.checked = this.v3.crossOver;
    this.v3EntryPosRadio.checked = this.v3.entryBranch > 0;
    this.v3EntryNegRadio.checked = this.v3.entryBranch < 0;
    this.v3OffsetSpin.value = this.v3.offset.toFixed(3);
    this.syncV3EnableStates();
    this.syncV3SliderFromSpin();
    this.updatingUi = false;
    this.updateStatusReadouts();
  }

  syncFromScriptOverrides(overrides: ScriptOverrides, v3State?: V3State): void {
    if (overrides.h1Modified) {
      const n = normalize4(overrides.h1.n);
      if (n) this.h1 = { n, d: overrides.h1.d };
    }
    if (overrides.h2Modified) {
      const n = normalize4(overrides.h2.n);
      if (n) this.h2 = { n, d: overrides.h2.d };
    }
    if (overrides.v3Modified && v3State) {
      this.v3.crossOver = v3State.crossOver;
      this.v3.entryBranch = v3State.entryBranch;
      if (!v3State.crossOver) {
        this.v3.source = v3State.effectiveSource;
        this.v3.offset = v3State.effectiveOffset;
      }
    }
    this.syncEditorsFromState();
    this.updateStatusReadouts(v3State);
  }

  updateStatusReadouts(v3State?: V3State): void {
    this.ed1.eqLabel.classList.remove("invalid");
    this.ed1.eqLabel.textContent = formatHyperplaneEquation(this.h1);
    this.ed2.eqLabel.classList.remove("invalid");
    this.ed2.eqLabel.textContent = formatHyperplaneEquation(this.h2);

    const exitB = v3State?.exitBranch ?? deriveExitBranch(this.h1, this.h2, this.v3.entryBranch);
    const parallel = v3State ? v3State.parallel : Math.abs(this.h1.n[0] * this.h2.n[0] + this.h1.n[1] * this.h2.n[1] + this.h1.n[2] * this.h2.n[2] + this.h1.n[3] * this.h2.n[3]) > 1 - 1e-9;

    this.parallelWarnEl.style.display = parallel ? "block" : "none";
    this.v3Group.classList.toggle("disabled", parallel);

    const effSrc = v3State?.effectiveSource ?? (this.v3.crossOver ? (this.v3.offset <= 0 ? "h1" : "h2") : this.v3.source);
    const effBranch = this.v3.offset <= 0 ? this.v3.entryBranch : exitB;
    const effOff =
      v3State?.effectiveOffset ?? (this.v3.crossOver ? effBranch * Math.abs(this.v3.offset) : this.v3.offset);
    const dispOff = Math.abs(effOff) < 5e-4 ? 0 : effOff;
    const offStr = `${dispOff >= 0 ? "+" : ""}${dispOff.toFixed(3)}`;
    const entryStr = this.v3.entryBranch > 0 ? "+m" : "-m";
    const exitStr = exitB > 0 ? "→ +m" : "→ -m";
    const srcStr = effSrc === "h1" ? "H₁" : "H₂";
    const effFlip = v3State?.effectiveFlip ?? (this.v3.flipView !== (this.v3.autoFlipTowardPortal && effOff < 0));

    let msg = this.v3.crossOver
      ? `Active: ${srcStr} (portal: H₁ ${entryStr} ${exitStr} H₂), off=${offStr}`
      : `Active: ${srcStr}, off=${offStr} (H₂ exit: ${exitStr})`;
    if (effFlip) msg += ", flipped";
    this.v3StatusEl.textContent = msg;
  }
}
