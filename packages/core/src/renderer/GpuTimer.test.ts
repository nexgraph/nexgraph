import { describe, expect, it } from 'vitest';
import { GpuTimer } from './GpuTimer';

const ext = {
  TIME_ELAPSED_EXT: 35007,
  GPU_DISJOINT_EXT: 36795,
};

function fakeGl(available: boolean) {
  const calls: string[] = [];
  let queryResultAvailable = available;
  const gl = {
    createQuery: () => ({ id: 1 }),
    deleteQuery: () => calls.push('delete'),
    beginQuery: (target: number) => calls.push(`begin:${target}`),
    endQuery: (target: number) => calls.push(`end:${target}`),
    getQueryParameter: (_query: unknown, pname: number) =>
      pname === 34918 ? queryResultAvailable : 5_000_000,
    getParameter: () => false,
    QUERY_RESULT_AVAILABLE: 34918,
    QUERY_RESULT: 34919,
  } as unknown as WebGL2RenderingContext;
  return { gl, calls, setAvailable: (v: boolean) => (queryResultAvailable = v) };
}

describe('GpuTimer', () => {
  it('is disabled when the timer-query extension is unavailable', () => {
    const { gl, calls } = {
      ...fakeGl(false),
      gl: Object.assign(fakeGl(false).gl, { getExtension: () => null }),
    };
    const timer = new GpuTimer(gl);
    timer.begin();
    timer.end();

    expect(timer.supported).toBe(false);
    expect(timer.poll()).toBeNull();
    expect(calls).toEqual([]);
  });

  it('returns elapsed GPU milliseconds when the query resolves', () => {
    const base = fakeGl(false);
    const gl = Object.assign(base.gl, { getExtension: () => ext });
    const timer = new GpuTimer(gl);

    expect(timer.supported).toBe(true);
    timer.begin();
    timer.end();
    expect(timer.poll()).toBeNull();
    base.setAvailable(true);
    expect(timer.poll()).toBe(5);
    expect(base.calls).toEqual([
      `begin:${ext.TIME_ELAPSED_EXT}`,
      `end:${ext.TIME_ELAPSED_EXT}`,
      'delete',
    ]);
  });
});
