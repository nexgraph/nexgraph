import { describe, expect, it } from 'vitest';
import { Camera } from '../renderer/Camera';
import { pickClosestNodeScreen, pickHoverStable } from './cpuPick';

describe('pickClosestNodeScreen', () => {
  it('picks the billboard in front, not a larger sphere behind it', () => {
    const camera = new Camera();
    camera.state.target.set([0, 0, 0]);
    camera.state.distance = 10;
    camera.state.azimuth = 0;
    camera.state.elevation = 0;
    camera.state.fovy = Math.PI / 2;
    camera.state.near = 0.1;
    camera.state.far = 100;
    camera.update(1);

    const hit = pickClosestNodeScreen({
      view: camera.view,
      proj: camera.projection,
      eyeX: camera.position[0],
      eyeY: camera.position[1],
      eyeZ: camera.position[2],
      positions: Float32Array.from([
        0, 0, 0,
        0, 0, -2,
      ]),
      sizes: Float32Array.from([0.4, 6]),
      visibility: Uint8Array.from([1, 1]),
      nodeCount: 2,
      cursorFbX: 50,
      cursorFbY: 50,
      viewportWidth: 100,
      viewportHeight: 100,
      minScreenSize: 2,
      nodeSizeMultiplier: 1,
    });

    expect(hit).toBe(0);
  });

  it('does not let hover hysteresis resurrect the node behind', () => {
    const camera = new Camera();
    camera.state.target.set([0, 0, 0]);
    camera.state.distance = 10;
    camera.state.azimuth = 0;
    camera.state.elevation = 0;
    camera.state.fovy = Math.PI / 2;
    camera.state.near = 0.1;
    camera.state.far = 100;
    camera.update(1);

    const hit = pickHoverStable(
      {
        view: camera.view,
        proj: camera.projection,
        eyeX: camera.position[0],
        eyeY: camera.position[1],
        eyeZ: camera.position[2],
        positions: Float32Array.from([0, 0, 0, 0, 0, -2]),
        sizes: Float32Array.from([0.4, 6]),
        visibility: Uint8Array.from([1, 1]),
        nodeCount: 2,
        cursorFbX: 50,
        cursorFbY: 50,
        viewportWidth: 100,
        viewportHeight: 100,
        minScreenSize: 2,
        nodeSizeMultiplier: 1,
      },
      1,
    );

    expect(hit).toBe(0);
  });
});
