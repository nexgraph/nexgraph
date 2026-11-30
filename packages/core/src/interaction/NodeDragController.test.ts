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

function setup(mode: 'pin' | 'snapBack') {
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
  const updates: Float32Array[] = [];
  const pins: Array<[number[], boolean]> = [];
  const target: NodeDragTarget = {
    camera,
    graph: { positions, nodeCount: 2 },
    updatePositions: (p) => updates.push(new Float32Array(p)),
    setPinned: (indices, pinned) => pins.push([indices, pinned]),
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
    expect(pins).toEqual([[[0], true], [[0], true]]);
    expect(updates.at(-1)?.[0]).toBeCloseTo(11, 3);
    expect(updates.at(-1)?.[3]).toBe(5);
  });

  it('restores the original position when mode is snapBack', () => {
    const { canvas, controller, updates, pins } = setup('snapBack');
    canvas.dispatch('pointerdown', 50, 50, 1);
    canvas.dispatch('pointermove', 100, 50, 1);
    canvas.dispatch('pointerup', 100, 50, 0);

    expect(controller.dragging).toBe(false);
    expect(pins.at(-1)).toEqual([[0], false]);
    expect(updates.at(-1)?.[0]).toBeCloseTo(1, 4);
    expect(updates.at(-1)?.[1]).toBeCloseTo(2, 4);
  });
});
