import { describe, expect, it } from 'vitest';
import { DEMO_DEFAULTS } from './defaults';
import {
  DENSE_FIGURE_EDGE_COLOR,
  EXAMPLE_CONFIG,
  GALAXY_EDGE_COLOR,
} from './exampleConfig';
import {
  DEFAULT_PLAYGROUND_EDGE_WIDTH,
  shapeEdgeColors,
  shapeEdgePresentation,
} from './shapes';

describe('shapeEdgePresentation', () => {
  it('applies the focused spiral-galaxy stroke to the playground Galaxy shape', () => {
    const style = shapeEdgePresentation('galaxy');
    expect(style.edgeOpacity).toBe(EXAMPLE_CONFIG.galaxy.edgeOpacity);
    expect(style.edgeOpacity).toBe(0.12);
    expect(style.edgeWidth).toBe(1);
    expect(style.edgeColor).toEqual(GALAXY_EDGE_COLOR);
    expect(style.edgeColor).not.toEqual(DENSE_FIGURE_EDGE_COLOR);
  });

  it('keeps playground defaults for other shapes and when no shape is selected', () => {
    for (const id of ['cube', 'ring', 'dna', 'lorenz', 'torus', 'hubs', null, undefined] as const) {
      const style = shapeEdgePresentation(id);
      expect(style.edgeOpacity).toBe(DEMO_DEFAULTS.edgeOpacity);
      expect(style.edgeWidth).toBe(DEFAULT_PLAYGROUND_EDGE_WIDTH);
      expect(style.edgeColor).toBeUndefined();
    }
  });

  it('only emits packed colours for the Galaxy shape', () => {
    expect(shapeEdgeColors(1, 'cube')).toBeUndefined();
    expect(shapeEdgeColors(2, 'galaxy')).toEqual(
      new Uint8Array([...GALAXY_EDGE_COLOR, ...GALAXY_EDGE_COLOR]),
    );
  });
});
