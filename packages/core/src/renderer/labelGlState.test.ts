import { describe, expect, it } from 'vitest';
import { beginLabelDrawState, endLabelDrawState } from './LabelRenderer';

/** Records every state-changing call, with the GL constants it needs as plain strings. */
function recordingGl() {
  const calls: string[] = [];
  const gl = {
    BLEND: 'BLEND',
    DEPTH_TEST: 'DEPTH_TEST',
    SRC_ALPHA: 'SRC_ALPHA',
    ONE_MINUS_SRC_ALPHA: 'ONE_MINUS_SRC_ALPHA',
    ONE: 'ONE',
    LEQUAL: 'LEQUAL',
    enable: (cap: string) => calls.push(`enable ${cap}`),
    blendFuncSeparate: (...args: string[]) => calls.push(`blendFuncSeparate ${args.join(',')}`),
    depthFunc: (fn: string) => calls.push(`depthFunc ${fn}`),
    depthMask: (on: boolean) => calls.push(`depthMask ${on}`),
  } as unknown as WebGL2RenderingContext;
  return { gl, calls };
}

const BASELINE = [
  'enable BLEND',
  'blendFuncSeparate SRC_ALPHA,ONE_MINUS_SRC_ALPHA,ONE,ONE_MINUS_SRC_ALPHA',
  'enable DEPTH_TEST',
  'depthFunc LEQUAL',
  'depthMask true',
];

describe('label draw state', () => {
  it('draws with the baseline blend and depth test but without depth writes', () => {
    const { gl, calls } = recordingGl();
    beginLabelDrawState(gl);
    expect(calls).toEqual([...BASELINE, 'depthMask false']);
  });

  it('hands blend, depth func and depth writes back at the baseline', () => {
    const { gl, calls } = recordingGl();
    endLabelDrawState(gl);
    expect(calls).toEqual(BASELINE);
  });
});
