import { parseOsc4Buffer, type ParsedOsc4Mesh } from "./osc4";
import type {
  HyperplaneSpec,
  StateJson,
  V3CutSpec,
  WorkerRequest,
  WorkerResponse,
} from "./protocol";

export interface EvalResult {
  genId: number;
  kind: "compile" | "slice" | "cutV3" | "clearCache";
  state: StateJson;
  v1?: ParsedOsc4Mesh;
  v2?: ParsedOsc4Mesh;
}

export interface ClientCallbacks {
  onReady: () => void;
  onWasmMissing: (message: string) => void;
  onResult: (result: EvalResult) => void;
  onError: (message: string, fatal: boolean) => void;
  onBusyChange: (busy: boolean) => void;
}

interface DeferredResult {
  resolve: (r: EvalResult) => void;
  reject: (err: Error) => void;
}

export class Opensc4dWorkerClient {
  private worker: Worker | null = null;
  private ready = false;
  private wasmMissing = false;
  private inFlight = false;
  private nextGenId = 1;
  private pendingCoalesced: Exclude<WorkerRequest, { type: "init" }> | null = null;
  private waiters = new Map<number, DeferredResult>();
  private callbacks: ClientCallbacks;
  private appBaseUrl: string;

  constructor(appBaseUrl: string, callbacks: ClientCallbacks) {
    this.appBaseUrl = appBaseUrl;
    this.callbacks = callbacks;
    this.spawn();
  }

  get isReady(): boolean {
    return this.ready;
  }

  get isWasmMissing(): boolean {
    return this.wasmMissing;
  }

  private spawn(): void {
    this.terminate();
    this.ready = false;
    this.inFlight = false;
    this.pendingCoalesced = null;

    const worker = new Worker(new URL("./opensc4d.worker.ts", import.meta.url), {
      type: "module",
    });
    worker.onmessage = (ev: MessageEvent<WorkerResponse>) => this.handleMessage(ev.data);
    worker.onerror = (ev) => {
      this.inFlight = false;
      this.callbacks.onBusyChange(false);
      this.callbacks.onError(ev.message || "Worker runtime error", true);
    };
    this.worker = worker;
    worker.postMessage({ type: "init", appBaseUrl: this.appBaseUrl } satisfies WorkerRequest);
  }

  private handleMessage(msg: WorkerResponse): void {
    if (msg.type === "ready") {
      this.ready = true;
      this.wasmMissing = false;
      this.callbacks.onReady();
      this.flushPending();
      return;
    }

    if (msg.type === "wasmMissing") {
      this.ready = false;
      this.wasmMissing = true;
      this.callbacks.onWasmMissing(msg.message);
      this.rejectAllWaiters(new Error(msg.message));
      return;
    }

    if (msg.type === "error") {
      this.inFlight = false;
      this.callbacks.onBusyChange(false);
      if (msg.genId !== undefined) {
        const w = this.waiters.get(msg.genId);
        if (w) {
          this.waiters.delete(msg.genId);
          w.reject(new Error(msg.message));
        }
      }
      this.callbacks.onError(msg.message, Boolean(msg.fatal));
      if (msg.fatal) {
        this.spawn();
      } else {
        this.flushPending();
      }
      return;
    }

    // WorkerResponse type === "result"
    this.inFlight = false;
    const parsed: EvalResult = {
      genId: msg.genId,
      kind: msg.kind,
      state: msg.state,
      v1: msg.v1Buffer ? parseOsc4Buffer(msg.v1Buffer) : undefined,
      v2: msg.v2Buffer ? parseOsc4Buffer(msg.v2Buffer) : undefined,
    };

    const waiter = this.waiters.get(msg.genId);
    if (waiter) {
      this.waiters.delete(msg.genId);
      waiter.resolve(parsed);
    }

    const isLatest = !this.pendingCoalesced || msg.genId >= this.pendingCoalesced.genId;
    if (waiter || isLatest) {
      this.callbacks.onResult(parsed);
    }

    if (this.pendingCoalesced) {
      this.flushPending();
    } else {
      this.callbacks.onBusyChange(false);
    }
  }

  private dispatchCoalesced(req: Exclude<WorkerRequest, { type: "init" }>): void {
    if (!this.worker || !this.ready) {
      this.pendingCoalesced = req;
      return;
    }
    if (this.inFlight) {
      // Drop stale intermediate slider/cut requests by keeping only the newest pending message.
      this.pendingCoalesced = req;
      return;
    }
    this.inFlight = true;
    this.callbacks.onBusyChange(true);
    this.worker.postMessage(req);
  }

  private flushPending(): void {
    if (!this.worker || !this.ready || this.inFlight || !this.pendingCoalesced) return;
    const next = this.pendingCoalesced;
    this.pendingCoalesced = null;
    this.inFlight = true;
    this.callbacks.onBusyChange(true);
    this.worker.postMessage(next);
  }

  private rejectAllWaiters(err: Error): void {
    for (const w of this.waiters.values()) w.reject(err);
    this.waiters.clear();
  }

  requestCompile(source: string, t: number, applyScriptOverrides: boolean): number {
    const genId = this.nextGenId++;
    this.dispatchCoalesced({ type: "compile", genId, source, t, applyScriptOverrides });
    return genId;
  }

  requestSlice(h1: HyperplaneSpec, h2: HyperplaneSpec, v3: V3CutSpec): number {
    const genId = this.nextGenId++;
    this.dispatchCoalesced({ type: "slice", genId, h1, h2, v3 });
    return genId;
  }

  requestCutV3(v3: V3CutSpec): number {
    const genId = this.nextGenId++;
    this.dispatchCoalesced({ type: "cutV3", genId, v3 });
    return genId;
  }

  requestClearCache(): number {
    const genId = this.nextGenId++;
    this.dispatchCoalesced({ type: "clearCache", genId });
    return genId;
  }

  /**
   * Non-coalesced deterministic frame evaluation (used for $t movie export in Phase 5).
   */
  compileFrameAsync(
    source: string,
    t: number,
    applyScriptOverrides = true
  ): Promise<EvalResult> {
    if (!this.worker || !this.ready) {
      return Promise.reject(new Error("WASM engine is not ready"));
    }
    const genId = this.nextGenId++;
    return new Promise<EvalResult>((resolve, reject) => {
      this.waiters.set(genId, { resolve, reject });
      this.inFlight = true;
      this.callbacks.onBusyChange(true);
      this.worker!.postMessage({
        type: "compile",
        genId,
        source,
        t,
        applyScriptOverrides,
      } satisfies WorkerRequest);
    });
  }

  terminate(): void {
    if (this.worker) {
      this.worker.terminate();
      this.worker = null;
    }
    this.rejectAllWaiters(new Error("Worker terminated"));
  }
}
