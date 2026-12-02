import { describe, expect, it } from 'vitest';
import { Camera } from '../renderer/Camera';
import { NodeDragController, type NodeDragTarget } from './NodeDragController';
import type { PickingSystem } from './PickingSystem';

class FakeCanvas {
  width = 100;
  height = 100;
  private listeners = new Map<string, Set<(e: unknown) => void>>();

  addEventListener(type: string, fn: (e: unknown) => void): void {
    const set = this.listeners.get(type) ?? new Set();
    set.add(fn);
    this.listeners.set(type, set);
  }

  removeEventListener(type: string, fn: (e: unknown) => void): void {
    this.listeners.get(type)?.delete(fn);
  }

  getBoundingClientRect(): DOMRect {
    return { left: 0, top: 0, width: 100, height: 100 } as DOMRect;
  }

  setPointerCapture(): void {}
  releasePointerCapture(): void {}

  dispatch(type: string, x: number, y: number, buttons = 0): void {
    const event = {
      type,
      pointerId: 1,
      clientX: x,
      clientY: y,
      button: buttons ? 0 : 0,
      buttons,
      preventDefault() {},
      stopImmediatePropagation() {},
    };
    for (const fn of this.listeners.get(type) ?? []) fn(event);
  }
}

interface UpdateCall {
  positions: Float32Array;
  range?: { start: number; count: number };
}
interface PinCall {
  indices: number[];
  pinned: boolean;
  positions?: Float32Array;
}

function setup(mode: 'pin' | 'snapBack' | 'off') {
  const canvas = new FakeCanvas();
  const camera = new Camera();
  camera.state.target.set([0, 0, 0]);
  camera.state.distance = 10;
  camera.state.azimuth = 0;
  camera.state.elevation = 0;
  camera.state.fovy = Math.PI / 2;
  camera.state.near = 0.1;
  camera.state.far = 100;
  camera.update(1);

  const positions = Float32Array.from([1, 2, 0, 5, 6, 0]);
  const updates: UpdateCall[] = [];
  const pins: PinCall[] = [];
  const target: NodeDragTarget = {
    camera,
    graph: { positions, nodeCount: 2 },
    updatePositions: (p, range) =>
      updates.push({ positions: new Float32Array(p), range }),
    setPinned: (indices, pinned, p) =>
      pins.push({
        indices,
        pinned,
        positions: p ? Float32Array.from(p) : undefined,
      }),
  };
  const picking = { hoveredNode: 0 } as unknown as PickingSystem;
  const controller = new NodeDragController(
    canvas as unknown as HTMLElement,
    target,
    picking,
  );
  controller.mode = mode;
  return { canvas, controller, positions, updates, pins, target };
}

describe('NodeDragController', () => {
  it('moves the hovered node with the pointer and pins it on release', () => {
    const { canvas, controller, updates, pins } = setup('pin');
    canvas.dispatch('pointerdown', 50, 50, 1);
    canvas.dispatch('pointermove', 100, 50, 1);
    canvas.dispatch('pointerup', 100, 50, 0);

    expect(controller.dragging).toBe(false);
    expect(pins.map((p) => [p.indices, p.pinned])).toEqual([
      [[0], true],
      [[0], true],
      [[0], true],
    ]);
    expect(updates.at(-1)?.range).toEqual({ start: 0, count: 1 });
    expect(updates.at(-1)?.positions[0]).toBeCloseTo(11, 3);
    expect(updates.at(-1)?.positions[1]).toBeCloseTo(2, 3);
  });

  it('sends dragged coordinates to the layout on every move', () => {
    const { canvas, pins } = setup('pin');
    canvas.dispatch('pointerdown', 50, 50, 1);
    expect(Array.from(pins.at(-1)!.positions!)).toEqual([1, 2, 0]);

    canvas.dispatch('pointermove', 75, 50, 1);
    expect(pins.at(-1)?.pinned).toBe(true);
    expect(pins.at(-1)!.positions![0]).toBeCloseTo(6, 3);

    canvas.dispatch('pointermove', 100, 50, 1);
    expect(pins.at(-1)!.positions![0]).toBeCloseTo(11, 3);
    canvas.dispatch('pointerup', 100, 50, 0);
    expect(pins.at(-1)!.positions![0]).toBeCloseTo(11, 3);
  });

  it('uploads only the dragged node so other positions are not overwritten', () => {
    const { canvas, updates } = setup('pin');
    canvas.dispatch('pointerdown', 50, 50, 1);
    canvas.dispatch('pointermove', 100, 50, 1);
    canvas.dispatch('pointerup', 100, 50, 0);

    expect(updates.length).toBeGreaterThan(0);
    for (const u of updates) {
      expect(u.range).toEqual({ start: 0, count: 1 });
      expect(u.positions.length).toBe(3);
    }
  });

  it('restores the original position when mode is snapBack', () => {
    const { canvas, controller, updates, pins } = setup('snapBack');
    canvas.dispatch('pointerdown', 50, 50, 1);
    canvas.dispatch('pointermove', 100, 50, 1);
    canvas.dispatch('pointerup', 100, 50, 0);

    expect(controller.dragging).toBe(false);
    expect(pins.at(-1)?.pinned).toBe(false);
    expect(Array.from(pins.at(-1)!.positions!)).toEqual([1, 2, 0]);
    expect(updates.at(-1)?.positions[0]).toBeCloseTo(1, 4);
    expect(updates.at(-1)?.positions[1]).toBeCloseTo(2, 4);
  });

  it('honours a mode change after construction', () => {
    const { canvas, controller, pins } = setup('off');
    canvas.dispatch('pointerdown', 50, 50, 1);
    expect(controller.dragging).toBe(false);
    expect(pins).toEqual([]);

    controller.mode = 'pin';
    canvas.dispatch('pointerdown', 50, 50, 1);
    expect(controller.dragging).toBe(true);
    canvas.dispatch('pointerup', 50, 50, 0);

    controller.mode = 'off';
    canvas.dispatch('pointerdown', 50, 50, 1);
    expect(controller.dragging).toBe(false);
  });
});
