import { describe, expect, it } from 'vitest';
import {
  DEFAULT_EDGE_WIDTH,
  MAX_EDGE_WIDTH,
  clampEdgeWidth,
} from './Renderer';

describe('clampEdgeWidth', () => {
  it('returns the default for invalid or negative values', () => {
    expect(clampEdgeWidth(Number.NaN)).toBe(DEFAULT_EDGE_WIDTH);
    expect(clampEdgeWidth(Number.POSITIVE_INFINITY)).toBe(DEFAULT_EDGE_WIDTH);
    expect(clampEdgeWidth(-1)).toBe(DEFAULT_EDGE_WIDTH);
  });

  it('keeps 0 so a stroke can be disabled', () => {
    expect(clampEdgeWidth(0)).toBe(0);
  });

  it('passes through finite positives up to the cap', () => {
    expect(clampEdgeWidth(1)).toBe(1);
    expect(clampEdgeWidth(2.5)).toBe(2.5);
    expect(clampEdgeWidth(1e6)).toBe(MAX_EDGE_WIDTH);
  });
});
