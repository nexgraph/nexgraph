import { describe, expect, it } from 'vitest';
import {
  DENSE_FIGURE_EDGE_COLOR,
  EXAMPLE_CONFIG,
  GALAXY_EDGE_COLOR,
  exampleEdgeColors,
} from './exampleConfig';

describe('EXAMPLE_CONFIG node-figure edge presentation', () => {
  it('keeps spiral galaxy arm traces faint and thinner than the default stroke', () => {
    expect(EXAMPLE_CONFIG.galaxy.edgeOpacity).toBe(0.12);
    expect(EXAMPLE_CONFIG.galaxy.edgeWidth).toBe(1);
    expect(EXAMPLE_CONFIG.galaxy.edgeColor).toEqual(GALAXY_EDGE_COLOR);
  });

  it('keeps the 500k GPU galaxy and Sierpinski edges near-invisible', () => {
    expect(EXAMPLE_CONFIG.stress.edgeOpacity).toBe(0.03);
    expect(EXAMPLE_CONFIG.stress.edgeWidth).toBe(1);
    expect(EXAMPLE_CONFIG.stress.edgeColor).toEqual(DENSE_FIGURE_EDGE_COLOR);
    expect(EXAMPLE_CONFIG.bloom.edgeOpacity).toBe(0.04);
    expect(EXAMPLE_CONFIG.bloom.edgeWidth).toBe(1);
    expect(EXAMPLE_CONFIG.bloom.edgeColor).toEqual(DENSE_FIGURE_EDGE_COLOR);
  });

  it('does not change edge defaults on other focused examples', () => {
    expect(EXAMPLE_CONFIG.basic.edgeOpacity).toBe(0.45);
    expect(EXAMPLE_CONFIG.basic.edgeWidth).toBeUndefined();
    expect(EXAMPLE_CONFIG.dna.edgeOpacity).toBe(0.5);
    expect(EXAMPLE_CONFIG.torus.edgeOpacity).toBe(0.5);
    expect(EXAMPLE_CONFIG.hubs.edgeOpacity).toBe(0.22);
  });
});

describe('exampleEdgeColors', () => {
  it('returns undefined when no colour is set', () => {
    expect(exampleEdgeColors(3, undefined)).toBeUndefined();
  });

  it('fills every edge with the given RGBA', () => {
    const colors = exampleEdgeColors(2, [10, 20, 30, 40]);
    expect(colors).toEqual(new Uint8Array([10, 20, 30, 40, 10, 20, 30, 40]));
  });
});
