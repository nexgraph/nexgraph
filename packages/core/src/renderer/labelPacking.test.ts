import { describe, expect, it } from 'vitest';
import type { GlyphMetrics } from './SdfAtlas';
import {
  MAX_CHARS,
  packLabelInstances,
} from './LabelRenderer';

const glyph = (char: string, x: number, advance: number): GlyphMetrics => ({
  char: char.charCodeAt(0),
  x,
  y: 10,
  w: 12,
  h: 14,
  advance,
});

const atlas = {
  width: 100,
  height: 50,
  glyphs: new Map([
    [65, glyph('A', 4, 0.5)],
    [66, glyph('B', 20, 0.25)],
    [120, glyph('x', 36, 0.5)],
  ]),
};

describe('packLabelInstances', () => {
  it('packs one 11-float instance per glyph', () => {
    const positions = new Float32Array([1, 2, 3]);
    const sizes = new Float32Array([2]);
    const labels = ['AB'];
    const selected = new Uint32Array([0]);

    const { data, charCount } = packLabelInstances(
      atlas,
      positions,
      sizes,
      labels,
      selected,
    );

    expect(charCount).toBe(2);
    expect(Array.from(data.slice(0, 22))).toEqual(
      Array.from(
        new Float32Array([
          1, 2, 3,
          4 / 100, 10 / 50, 12 / 100, 14 / 50,
          -0.375, 0.38,
          0.5, 2,
          1, 2, 3,
          20 / 100, 10 / 50, 12 / 100, 14 / 50,
          0.125, 0.38,
          0.25, 2,
        ]),
      ),
    );
  });

  it('reuses a sufficiently large target buffer', () => {
    const target = new Float32Array(64);
    const { data, charCount } = packLabelInstances(
      atlas,
      new Float32Array([0, 0, 0]),
      new Float32Array([1]),
      ['AB'],
      new Uint32Array([0]),
      target,
    );

    expect(data).toBe(target);
    expect(charCount).toBe(2);
  });

  it('never packs more glyphs than the GPU buffer holds', () => {
    const longLabel = 'x'.repeat(MAX_CHARS + 10);
    const { charCount } = packLabelInstances(
      atlas,
      new Float32Array([0, 0, 0]),
      new Float32Array([1]),
      [longLabel],
      new Uint32Array([0]),
    );

    expect(charCount).toBe(MAX_CHARS);
  });

  it('does not reserve buffer slots for glyphs missing from the atlas', () => {
    const { data, charCount } = packLabelInstances(
      atlas,
      new Float32Array([0, 0, 0]),
      new Float32Array([1]),
      ['????'],
      new Uint32Array([0]),
    );

    expect(charCount).toBe(0);
    expect(data.length).toBe(0);
  });
});
