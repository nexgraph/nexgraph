import { afterEach, describe, expect, it, vi } from 'vitest';
import { ForceLayout } from './ForceLayout';

class FakeWorker {
  static instances: FakeWorker[] = [];
  messages: unknown[] = [];
  onmessage: ((e: MessageEvent) => void) | null = null;
  onerror: (() => void) | null = null;
  constructor() {
    FakeWorker.instances.push(this);
  }
  postMessage(msg: unknown): void {
    this.messages.push(msg);
  }
  terminate(): void {}
}

function startLayout(): { layout: ForceLayout; worker: FakeWorker } {
  vi.stubGlobal('Worker', FakeWorker);
  FakeWorker.instances = [];
  const layout = new ForceLayout();
  layout.start(
    Float32Array.from([0, 0, 0, 1, 0, 0]),
    Uint32Array.from([0, 1]),
    2,
    1,
  );
  return { layout, worker: FakeWorker.instances[0]! };
}

describe('ForceLayout.setPinned', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('forwards dragged positions to the worker', () => {
    const { layout, worker } = startLayout();
    layout.setPinned([1], true, [4, 5, 6]);

    const msg = worker.messages.at(-1) as {
      type: string;
      indices: Uint32Array;
      pinned: boolean;
      positions?: Float32Array;
    };
    expect(msg.type).toBe('pin');
    expect(Array.from(msg.indices)).toEqual([1]);
    expect(msg.pinned).toBe(true);
    expect(Array.from(msg.positions!)).toEqual([4, 5, 6]);
  });

  it('omits positions when none are given or the array is too short', () => {
    const { layout, worker } = startLayout();
    layout.pin(0);
    layout.setPinned([0, 1], true, [1, 2, 3]);

    for (const raw of worker.messages.slice(1)) {
      expect((raw as { positions?: Float32Array }).positions).toBeUndefined();
    }
  });
});

describe('ForceLayout in-flight tick reconciliation', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  const tick = (worker: FakeWorker, positions: number[], pinAck: number): void => {
    worker.onmessage?.({
      data: {
        type: 'tick',
        positions: Float32Array.from(positions),
        energy: 1,
        iteration: 1,
        pinAck,
      },
    } as MessageEvent);
  };

  it('patches a dragged node into ticks the worker computed before it saw the pin', () => {
    const { layout, worker } = startLayout();
    const seen: Float32Array[] = [];
    layout.onTick = (p) => seen.push(p);

    layout.setPinned([1], true, [9, 8, 7]);
    tick(worker, [0, 0, 0, 1, 0, 0], 0);

    expect(Array.from(seen[0]!)).toEqual([0, 0, 0, 9, 8, 7]);
  });

  it('stops patching once the worker acknowledges the pin', () => {
    const { layout, worker } = startLayout();
    const seen: Float32Array[] = [];
    layout.onTick = (p) => seen.push(p);

    layout.setPinned([1], true, [9, 8, 7]);
    tick(worker, [0, 0, 0, 1, 0, 0], 0);
    tick(worker, [0, 0, 0, 9, 8, 7], 1);
    tick(worker, [0, 0, 0, 5, 5, 5], 1);

    expect(Array.from(seen[1]!)).toEqual([0, 0, 0, 9, 8, 7]);
    expect(Array.from(seen[2]!)).toEqual([0, 0, 0, 5, 5, 5]);
  });

  it('keeps only the newest unacknowledged position per node', () => {
    const { layout, worker } = startLayout();
    const seen: Float32Array[] = [];
    layout.onTick = (p) => seen.push(p);

    layout.setPinned([1], true, [1, 1, 1]);
    layout.setPinned([1], true, [2, 2, 2]);
    tick(worker, [0, 0, 0, 0, 0, 0], 1);

    expect(Array.from(seen[0]!)).toEqual([0, 0, 0, 2, 2, 2]);
  });

  it('forgets unacknowledged moves when the layout restarts', () => {
    const { layout } = startLayout();
    layout.setPinned([1], true, [9, 8, 7]);
    layout.start(Float32Array.from([0, 0, 0, 1, 0, 0]), Uint32Array.from([0, 1]), 2, 1);
    const worker = FakeWorker.instances.at(-1)!;
    const seen: Float32Array[] = [];
    layout.onTick = (p) => seen.push(p);
    tick(worker, [0, 0, 0, 1, 0, 0], 0);

    expect(Array.from(seen[0]!)).toEqual([0, 0, 0, 1, 0, 0]);
  });
});

describe('ForceLayout.onStabilized', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('forwards the view target when the worker offers one', () => {
    const { layout, worker } = startLayout();
    const calls: Array<[number, number, number] | undefined> = [];
    layout.onStabilized = (_p, _i, viewTarget) => calls.push(viewTarget);

    const stabilized = (viewTarget?: [number, number, number]): void => {
      worker.onmessage?.({
        data: {
          type: 'stabilized',
          positions: Float32Array.from([0, 0, 0, 1, 0, 0]),
          iteration: 5,
          pinAck: 0,
          ...(viewTarget ? { viewTarget } : {}),
        },
      } as MessageEvent);
    };
    stabilized([1, 2, 3]);
    stabilized();

    expect(calls).toEqual([[1, 2, 3], undefined]);
    expect(layout.running).toBe(false);
  });
});
