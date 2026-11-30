import { describe, expect, it, vi } from 'vitest';
import { gpuLoadPercent, gpuTiming } from './gpuTiming';

describe('gpuLoadPercent', () => {
  it('converts GPU frame time into a busy fraction of wall time', () => {
    expect(gpuLoadPercent(5, 20)).toBeCloseTo(25);
  });

  it('clamps invalid and over-budget values', () => {
    expect(gpuLoadPercent(30, 20)).toBe(100);
    expect(gpuLoadPercent(Number.NaN, 20)).toBe(0);
    expect(gpuLoadPercent(5, 0)).toBe(0);
  });
});

describe('gpuTiming', () => {
  it('publishes timestamped samples to subscribers', () => {
    const listener = vi.fn();
    const unsubscribe = gpuTiming.subscribe(listener);
    gpuTiming.publish(4.5);
    const sample = gpuTiming.sample();
    unsubscribe();
    gpuTiming.publish(9);

    expect(listener).toHaveBeenCalledTimes(1);
    expect(sample?.ms).toBe(4.5);
    expect(typeof sample?.at).toBe('number');
    expect(gpuTiming.sample()?.ms).toBe(9);
  });
});
