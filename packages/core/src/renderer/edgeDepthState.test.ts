import { describe, expect, it } from 'vitest';
import { beginEdgeDepthState, endEdgeDepthState } from './EdgeRenderer';

describe('edge depth state', () => {
  it('disables depth writes for translucent edges and restores them', () => {
    const calls: boolean[] = [];
    const gl = {
      depthMask: (enabled: boolean) => calls.push(enabled),
    } as unknown as WebGL2RenderingContext;

    beginEdgeDepthState(gl);
    endEdgeDepthState(gl);

    expect(calls).toEqual([false, true]);
  });
});
