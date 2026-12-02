import { describe, expect, it } from 'vitest';
import { computeSdf, planGlyphCells, type GlyphExtent } from './SdfAtlas';

/** Reference implementation: plain brute force without the summed-area shortcut. */
function bruteForce(
  rgba: Uint8ClampedArray,
  w: number,
  h: number,
  radius: number,
): Uint8Array {
  const out = new Uint8Array(w * h);
  const isIn = (x: number, y: number): boolean => rgba[(y * w + x) * 4 + 3]! > 127;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const inside = isIn(x, y);
      let minDist = radius;
      for (let sy = Math.max(0, y - radius); sy <= Math.min(h - 1, y + radius); sy++) {
        for (let sx = Math.max(0, x - radius); sx <= Math.min(w - 1, x + radius); sx++) {
          if (isIn(sx, sy) !== inside) {
            const d = Math.hypot(sx - x, sy - y);
            if (d < minDist) minDist = d;
          }
        }
      }
      const n = minDist / radius;
      const v = inside ? 0.5 + n * 0.5 : 0.5 - n * 0.5;
      out[y * w + x] = (Math.min(1, Math.max(0, v)) * 255 + 0.5) | 0;
    }
  }
  return out;
}

function image(w: number, h: number, on: (x: number, y: number) => boolean) {
  const rgba = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) rgba[(y * w + x) * 4 + 3] = on(x, y) ? 255 : 0;
  }
  return rgba;
}

describe('computeSdf', () => {
  it('is 0.5 at the outline, above inside and below outside', () => {
    const w = 40;
    const h = 40;
    const rgba = image(w, h, (x, y) => x >= 15 && x < 25 && y >= 15 && y < 25);
    const sdf = computeSdf(rgba, w, h, 8);
    const at = (x: number, y: number): number => sdf[y * w + x]! / 255;

    expect(at(20, 20)).toBeGreaterThan(0.5);
    expect(at(15, 20)).toBeGreaterThan(0.5); // first inside pixel
    expect(at(14, 20)).toBeLessThan(0.5); // first outside pixel
    expect(at(14, 20)).toBeGreaterThan(0.4);
    expect(at(0, 0)).toBe(0); // far outside: clamped to 0
    expect(at(14, 20) + at(15, 20)).toBeCloseTo(1, 1);
  });

  it('matches the brute-force result exactly', () => {
    const w = 37;
    const h = 29;
    let seed = 12345;
    const rnd = (): number => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 2 ** 32;
    };
    // Blobs on an empty background, so both uniform and mixed windows occur.
    const blobs = Array.from({ length: 4 }, () => ({
      x: rnd() * w,
      y: rnd() * h,
      r: 2 + rnd() * 5,
    }));
    const rgba = image(w, h, (x, y) =>
      blobs.some((b) => Math.hypot(x - b.x, y - b.y) < b.r),
    );
    expect(Array.from(computeSdf(rgba, w, h, 6))).toEqual(
      Array.from(bruteForce(rgba, w, h, 6)),
    );
  });

  it('handles fully empty and fully filled images', () => {
    expect(Array.from(computeSdf(image(6, 6, () => false), 6, 6, 4))).toEqual(
      new Array(36).fill(0),
    );
    expect(Array.from(computeSdf(image(6, 6, () => true), 6, 6, 4))).toEqual(
      new Array(36).fill(255),
    );
  });
});

describe('planGlyphCells', () => {
  const opts = { padding: 8, cellHeight: 70, rowWidth: 100, fontSize: 48 };
  const plan = (extents: Record<number, GlyphExtent>, o = opts) =>
    planGlyphCells(
      Object.keys(extents).map(Number),
      (code) => extents[code]!,
      o,
    );

  it('sizes a cell from the advance plus padding on both sides', () => {
    const { glyphs } = plan({ 65: { advance: 24.4, inkLeft: 0, inkRight: 24 } });
    const g = glyphs.get(65)!;
    expect(g.w).toBe(8 + 25 + 8);
    expect(g.h).toBe(70);
    expect(g.originX).toBe(8);
    expect(g.advance).toBeCloseTo(24.4 / 48, 6);
  });

  it('widens the cell and moves the origin for ink that overhangs to the left', () => {
    const { glyphs } = plan({ 102: { advance: 14, inkLeft: 3.2, inkRight: 14 } });
    const g = glyphs.get(102)!;
    expect(g.originX).toBe(8 + 4);
    expect(g.w).toBe(8 + 4 + 14 + 8);
  });

  it('widens the cell for ink that runs past the advance on the right', () => {
    const { glyphs } = plan({ 106: { advance: 10, inkLeft: 0, inkRight: 13.5 } });
    expect(glyphs.get(106)!.w).toBe(8 + 14 + 8);
  });

  it('ignores negative or non-finite ink metrics (spaces, odd fonts)', () => {
    const { glyphs } = plan({
      32: { advance: 12, inkLeft: -2, inkRight: -2 },
      33: { advance: 12, inkLeft: NaN, inkRight: NaN },
    });
    for (const code of [32, 33]) {
      expect(glyphs.get(code)!.originX).toBe(8);
      expect(glyphs.get(code)!.w).toBe(8 + 12 + 8);
    }
  });

  it('wraps to a new row instead of crossing the row width and reports the atlas size', () => {
    const { glyphs, width, height } = plan({
      65: { advance: 30, inkLeft: 0, inkRight: 30 },
      66: { advance: 30, inkLeft: 0, inkRight: 30 },
      67: { advance: 30, inkLeft: 0, inkRight: 30 },
    });
    // cells are 46 px wide: two would need 92 ≤ 100, the third wraps.
    expect([glyphs.get(65)!.x, glyphs.get(65)!.y]).toEqual([0, 0]);
    expect([glyphs.get(66)!.x, glyphs.get(66)!.y]).toEqual([46, 0]);
    expect([glyphs.get(67)!.x, glyphs.get(67)!.y]).toEqual([0, 70]);
    expect(width).toBe(100);
    expect(height).toBe(140);
  });

  it('never lets two cells overlap', () => {
    const extents: Record<number, GlyphExtent> = {};
    for (let c = 33; c < 60; c++) {
      extents[c] = { advance: 8 + (c % 7) * 3, inkLeft: c % 3, inkRight: 9 + (c % 5) * 3 };
    }
    const { glyphs } = plan(extents, { ...opts, rowWidth: 200 });
    const cells = [...glyphs.values()];
    for (let i = 0; i < cells.length; i++) {
      for (let j = i + 1; j < cells.length; j++) {
        const a = cells[i]!;
        const b = cells[j]!;
        const overlap =
          a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
        expect(overlap).toBe(false);
      }
    }
  });
});
