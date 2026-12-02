import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  FORCE_LAYOUT_DEFAULTS,
  ForceSimulation,
  TickScheduler,
  type ForceResponse,
  type ForceStabilizedResult,
  type ForceStartMsg,
} from './ForceWorker';

const config = {
  ...FORCE_LAYOUT_DEFAULTS,
  alphaDecay: 0.05,
  alphaMin: 0.01,
  maxIterations: 50,
  extentBudgetFactor: 0,
};

const makeStart = (): ForceStartMsg => ({
  type: 'start',
  positions: Float32Array.from([
    0, 0, 0,
    10, 0, 0,
    0, 10, 0,
    10, 10, 0,
  ]),
  edgeIndices: Uint32Array.from([0, 1, 0, 2, 1, 3, 2, 3]),
  nodeCount: 4,
  edgeCount: 4,
  config,
});

describe('ForceSimulation', () => {
  it('replays the same graph to identical positions', () => {
    const a = new ForceSimulation(makeStart(), () => {});
    const b = new ForceSimulation(makeStart(), () => {});
    for (let i = 0; i < 20; i++) {
      a.tick();
      b.tick();
    }
    expect(Array.from(a.positions)).toEqual(Array.from(b.positions));
  });

  it('stabilizes and stops emitting ticks once alpha cools', () => {
    const emitted: string[] = [];
    const sim = new ForceSimulation(makeStart(), (result) => {
      emitted.push(result.type);
    });
    let ticks = 0;
    while (sim.running && ticks < 200) {
      sim.tick();
      ticks++;
    }

    expect(sim.running).toBe(false);
    expect(ticks).toBeLessThan(200);
    expect(emitted.at(-1)).toBe('stabilized');
    expect(Array.from(sim.positions).every(Number.isFinite)).toBe(true);
  });

  it('reports nonzero kinetic energy after a tick', () => {
    const sim = new ForceSimulation(makeStart(), () => {});
    sim.tick();
    expect(sim.energy).toBeGreaterThan(0);
  });

  it('keeps pinned nodes fixed while the rest of the graph moves', () => {
    const sim = new ForceSimulation(makeStart(), () => {});
    sim.setPinned([0], true);
    const before = Array.from(sim.positions.slice(0, 3));

    sim.tick();

    expect(Array.from(sim.positions.slice(0, 3))).toEqual(before);
    expect(Array.from(sim.positions.slice(3, 6))).not.toEqual([
      10, 0, 0,
    ]);
  });

  it('holds a node at the coordinates it was pinned to', () => {
    const sim = new ForceSimulation(makeStart(), () => {});
    sim.tick();
    sim.setPinned([1], true, [42, -7, 3]);

    for (let i = 0; i < 5; i++) sim.tick();

    expect(Array.from(sim.positions.slice(3, 6))).toEqual([42, -7, 3]);
  });

  it('keeps moving a pinned node when new coordinates arrive', () => {
    const sim = new ForceSimulation(makeStart(), () => {});
    sim.setPinned([1], true, [20, 0, 0]);
    sim.tick();
    sim.setPinned([1], true, [30, 5, 0]);
    sim.tick();

    expect(Array.from(sim.positions.slice(3, 6))).toEqual([30, 5, 0]);
  });

  it('moves a node on release without pinning it when positions are given', () => {
    const sim = new ForceSimulation(makeStart(), () => {});
    sim.setPinned([1], true, [20, 0, 0]);
    sim.setPinned([1], false, [10, 0, 0]);

    expect(Array.from(sim.positions.slice(3, 6))).toEqual([10, 0, 0]);
    sim.tick();
    expect(Array.from(sim.positions.slice(3, 6))).not.toEqual([10, 0, 0]);
  });

  it('acknowledges the latest pin sequence number in every result', () => {
    const emitted: number[] = [];
    const sim = new ForceSimulation(makeStart(), (r) => emitted.push(r.pinAck));
    sim.tick();
    sim.setPinned([1], true, [20, 0, 0], 3);
    sim.setPinned([1], true, [21, 0, 0], 2);
    sim.tick();

    expect(emitted).toEqual([0, 3]);
  });

  it('recenters the centroid on finish when nothing is pinned', () => {
    const start: ForceStartMsg = {
      ...makeStart(),
      config: { ...config, recenterOnFinish: true },
    };
    const sim = new ForceSimulation(start, () => {});
    let ticks = 0;
    while (sim.running && ticks < 200) {
      sim.tick();
      ticks++;
    }

    const p = sim.positions;
    let cx = 0;
    let cy = 0;
    let cz = 0;
    for (let i = 0; i < 4; i++) {
      cx += p[i * 3]!;
      cy += p[i * 3 + 1]!;
      cz += p[i * 3 + 2]!;
    }
    expect(cx / 4).toBeCloseTo(0, 3);
    expect(cy / 4).toBeCloseTo(0, 3);
    expect(cz / 4).toBeCloseTo(0, 3);
  });

  it('leaves pinned nodes in place when recenterOnFinish runs', () => {
    const start: ForceStartMsg = {
      ...makeStart(),
      config: { ...config, recenterOnFinish: true },
    };
    const sim = new ForceSimulation(start, () => {});
    sim.setPinned([3], true);
    const before = Array.from(sim.positions.slice(9, 12));
    let ticks = 0;
    while (sim.running && ticks < 200) {
      sim.tick();
      ticks++;
    }

    expect(sim.running).toBe(false);
    expect(Array.from(sim.positions.slice(9, 12))).toEqual(before);
  });

  const runToEnd = (
    recenterOnFinish: boolean,
    pinned: number[],
  ): { positions: number[]; last: ForceResponse } => {
    let last!: ForceResponse;
    const sim = new ForceSimulation(
      { ...makeStart(), config: { ...config, recenterOnFinish } },
      (r) => {
        last = r;
      },
    );
    sim.setPinned(pinned, true);
    let ticks = 0;
    while (sim.running && ticks < 200) {
      sim.tick();
      ticks++;
    }
    return { positions: Array.from(sim.positions), last };
  };

  it('offers the centroid as a view target instead of moving nodes when pinned', () => {
    const withRecenter = runToEnd(true, [3]);
    const without = runToEnd(false, [3]);

    // Same positions as a run without recenterOnFinish: nothing was shifted.
    expect(withRecenter.positions).toEqual(without.positions);
    expect(withRecenter.last.type).toBe('stabilized');
    const target = (withRecenter.last as ForceStabilizedResult).viewTarget;
    expect(target).toBeDefined();
    const p = withRecenter.positions;
    const n = p.length / 3;
    for (let axis = 0; axis < 3; axis++) {
      let sum = 0;
      for (let i = 0; i < n; i++) sum += p[i * 3 + axis]!;
      expect(target![axis]).toBeCloseTo(sum / n, 4);
    }
    expect((without.last as ForceStabilizedResult).viewTarget).toBeUndefined();
  });

  it('does not offer a view target when nothing is pinned or recenter is off', () => {
    expect((runToEnd(true, []).last as ForceStabilizedResult).viewTarget).toBeUndefined();
    expect((runToEnd(false, [0]).last as ForceStabilizedResult).viewTarget).toBeUndefined();
  });

  it('separates overlapping nodes when collisionRadius is set', () => {
    const start: ForceStartMsg = {
      ...makeStart(),
      positions: Float32Array.from([
        0, 0, 0,
        0.1, 0, 0,
        0, 0.1, 0,
        0.1, 0.1, 0,
      ]),
      edgeIndices: new Uint32Array(0),
      edgeCount: 0,
      config: {
        ...config,
        chargeStrength: 0,
        centerStrength: 0,
        collisionRadius: 5,
      },
    };
    const sim = new ForceSimulation(start, () => {});
    sim.tick();

    let minDistance = Infinity;
    for (let i = 0; i < 4; i++) {
      for (let j = i + 1; j < 4; j++) {
        const dx = sim.positions[i * 3]! - sim.positions[j * 3]!;
        const dy = sim.positions[i * 3 + 1]! - sim.positions[j * 3 + 1]!;
        const dz = sim.positions[i * 3 + 2]! - sim.positions[j * 3 + 2]!;
        minDistance = Math.min(minDistance, Math.hypot(dx, dy, dz));
      }
    }
    expect(minDistance).toBeGreaterThanOrEqual(9.99);
  });

  it('repels nodes outward through the Barnes-Hut octree', () => {
    const start: ForceStartMsg = {
      ...makeStart(),
      edgeIndices: new Uint32Array(0),
      edgeCount: 0,
      config: { ...config, centerStrength: 0, chargeStrength: -60 },
    };
    const sim = new ForceSimulation(start, () => {});
    sim.tick();

    const p = sim.positions;
    expect(p[0]).toBeLessThan(0);
    expect(p[1]).toBeLessThan(0);
    expect(p[9]).toBeGreaterThan(10);
    expect(p[10]).toBeGreaterThan(10);
  });

  it('clamps the bounding box to the topology-derived budget', () => {
    const start = makeStart();
    start.positions = Float32Array.from([
      0, 0, 0,
      1000, 0, 0,
      0, 1000, 0,
      1000, 1000, 0,
    ]);
    start.config = { ...config, extentBudgetFactor: 0.2 };
    const sim = new ForceSimulation(start, () => {});
    sim.tick();

    let extent = 0;
    for (let axis = 0; axis < 3; axis++) {
      let min = Infinity;
      let max = -Infinity;
      for (let i = axis; i < sim.positions.length; i += 3) {
        min = Math.min(min, sim.positions[i]!);
        max = Math.max(max, sim.positions[i]!);
      }
      extent = Math.max(extent, max - min);
    }
    expect(extent).toBeLessThanOrEqual(90 + 1e-3);
  });
});

describe('TickScheduler', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('does not stack tick chains when scheduled repeatedly', () => {
    vi.useFakeTimers();
    const sim = new ForceSimulation(
      { ...makeStart(), config: { ...config, maxIterations: 1000, alphaMin: 0 } },
      () => {},
    );
    const tick = vi.spyOn(sim, 'tick');
    const scheduler = new TickScheduler(() => sim);

    scheduler.schedule();
    scheduler.schedule();
    scheduler.schedule();
    vi.advanceTimersToNextTimer();

    expect(tick).toHaveBeenCalledTimes(1);
    expect(scheduler.pending).toBe(true);
    vi.advanceTimersToNextTimer();
    expect(tick).toHaveBeenCalledTimes(2);
    scheduler.cancel();
  });

  it('stops ticking after cancel', () => {
    vi.useFakeTimers();
    const sim = new ForceSimulation(makeStart(), () => {});
    const tick = vi.spyOn(sim, 'tick');
    const scheduler = new TickScheduler(() => sim);

    scheduler.schedule();
    scheduler.cancel();
    vi.runAllTimers();

    expect(tick).not.toHaveBeenCalled();
    expect(scheduler.pending).toBe(false);
  });

  it('ends the chain once the simulation stops running', () => {
    vi.useFakeTimers();
    const sim = new ForceSimulation(makeStart(), () => {});
    const scheduler = new TickScheduler(() => sim);

    scheduler.schedule();
    vi.runAllTimers();

    expect(sim.running).toBe(false);
    expect(scheduler.pending).toBe(false);
  });
});
