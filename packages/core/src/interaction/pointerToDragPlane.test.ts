import { describe, expect, it } from 'vitest';
import { Camera } from '../renderer/Camera';
import {
  applyNodeDragDelta,
  pointerToDragPlane,
} from './pointerToDragPlane';

describe('pointerToDragPlane', () => {
  it('maps a pointer to the camera-facing plane through the node', () => {
    const camera = new Camera();
    camera.state.target.set([0, 0, 0]);
    camera.state.distance = 10;
    camera.state.azimuth = 0;
    camera.state.elevation = 0;
    camera.state.fovy = Math.PI / 2;
    camera.state.near = 0.1;
    camera.state.far = 100;
    camera.update(1);

    const start = new Float32Array(3);
    pointerToDragPlane(camera, 100, 100, 50, 50, [1, 2, 0], start);

    const out = new Float32Array(3);
    const hit = pointerToDragPlane(
      camera,
      100,
      100,
      100,
      50,
      [1, 2, 0],
      out,
    );

    expect(hit).toBe(true);
    expect(out[0]! - start[0]!).toBeCloseTo(10, 4);
    expect(out[1]).toBeCloseTo(0, 4);
    expect(out[2]).toBeCloseTo(0, 4);
  });

  it('applies the pointer delta to the dragged node', () => {
    const out = new Float32Array(3);
    applyNodeDragDelta(
      [1, 2, 3],
      [0, 0, 0],
      [4, -1, 2],
      out,
    );
    expect(Array.from(out)).toEqual([5, 1, 5]);
  });
});
