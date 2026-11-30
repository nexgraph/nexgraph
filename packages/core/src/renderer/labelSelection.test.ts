import { describe, expect, it } from 'vitest';
import {
  LABEL_MAX_NODES_PER_BUILD,
  selectLabelIndices,
} from './LabelRenderer';

describe('selectLabelIndices', () => {
  it('picks the largest stored radii first', () => {
    const labels = ['a', 'b', 'c', 'd', 'e'];
    const sizes = new Float32Array([1, 5, 3, 4, 2]);

    const selected = selectLabelIndices(labels, sizes, null, 2);

    expect(Array.from(selected)).toEqual([1, 3]);
  });

  it('skips hidden nodes and empty labels', () => {
    const labels = ['a', '', 'c', 'd'];
    const sizes = new Float32Array([1, 9, 5, 7]);
    const visibility = new Uint8Array([1, 1, 0, 1]);

    const selected = selectLabelIndices(labels, sizes, null, 2, visibility);

    expect(Array.from(selected)).toEqual([3, 0]);
  });

  it('only considers nodes in the visibleIndices list', () => {
    const labels = ['a', 'b', 'c', 'd'];
    const sizes = new Float32Array([1, 9, 5, 7]);
    const visible = new Uint32Array([0, 2]);

    const selected = selectLabelIndices(labels, sizes, visible, 2);

    expect(Array.from(selected)).toEqual([2, 0]);
  });

  it('breaks equal-radius ties by node index, not LOD order', () => {
    const labels = ['a', 'b', 'c'];
    const sizes = new Float32Array([2, 2, 2]);
    const visible = new Uint32Array([2, 1, 0]);

    const selected = selectLabelIndices(labels, sizes, visible, 2);

    expect(Array.from(selected)).toEqual([0, 1]);
  });

  it('clamps the budget to the per-build glyph cap', () => {
    const labels = Array.from(
      { length: LABEL_MAX_NODES_PER_BUILD + 5 },
      (_, i) => `n${i}`,
    );
    const sizes = new Float32Array(labels.length).fill(1);

    const selected = selectLabelIndices(labels, sizes, null, Infinity);

    expect(selected.length).toBe(LABEL_MAX_NODES_PER_BUILD);
  });

  it('uses the default radius when a size entry is missing', () => {
    const labels = ['tiny', 'missing'];
    const sizes = new Float32Array([0.5]);

    const selected = selectLabelIndices(labels, sizes, null, 1);

    expect(Array.from(selected)).toEqual([1]);
  });
});
