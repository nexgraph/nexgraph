import { describe, expect, it } from 'vitest';
import { computeNodeDegrees, degreeCentrality } from './degreeCentrality';

describe('degreeCentrality', () => {
  it('counts both endpoints of every edge', () => {
    const edges = Uint32Array.from([0, 1, 0, 2, 1, 2]);

    expect(Array.from(computeNodeDegrees(edges, 4))).toEqual([2, 2, 2, 0]);
  });

  it('normalizes by n-1 and keeps isolated nodes at zero', () => {
    const degrees = Uint32Array.from([2, 2, 2, 0]);

    expect(Array.from(degreeCentrality(degrees, 4))).toEqual(
      Array.from(new Float32Array([2 / 3, 2 / 3, 2 / 3, 0])),
    );
  });

  it('counts a self-loop twice', () => {
    expect(Array.from(computeNodeDegrees(Uint32Array.from([1, 1]), 2))).toEqual([0, 2]);
  });
});
