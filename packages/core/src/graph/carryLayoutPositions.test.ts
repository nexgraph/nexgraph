import { describe, expect, it } from 'vitest';
import { carryLayoutPositions } from './carryLayoutPositions';

describe('carryLayoutPositions', () => {
  it('keeps world positions for nodes whose labels match', () => {
    const previous = Float32Array.from([
      1, 2, 3,
      10, 20, 30,
    ]);
    const next = Float32Array.from([
      99, 99, 99,
      88, 88, 88,
    ]);

    const result = carryLayoutPositions(
      ['a', 'b'],
      previous,
      ['b', 'c'],
      next,
    );

    expect(Array.from(result)).toEqual([10, 20, 30, 88, 88, 88]);
  });

  it('does not carry when labels are absent', () => {
    const next = Float32Array.from([9, 9, 9]);
    const result = carryLayoutPositions([], new Float32Array(3), ['x'], next);
    expect(Array.from(result)).toEqual([9, 9, 9]);
  });

  it('ignores a stale position buffer that is too short', () => {
    const next = Float32Array.from([9, 9, 9]);
    const result = carryLayoutPositions(
      ['a'],
      new Float32Array(2),
      ['a'],
      next,
    );
    expect(Array.from(result)).toEqual([9, 9, 9]);
  });
});
