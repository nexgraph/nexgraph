import { describe, expect, it } from 'vitest';
import { normalizeGpuName } from './fpsMeter';

describe('normalizeGpuName', () => {
  it('cleans ANGLE/Direct3D Intel strings', () => {
    expect(
      normalizeGpuName(
        'ANGLE (Intel, Intel(R) HD Graphics 520 (0x00001916) Direct3D11 vs_5_0 ps_5_0, D3D11)',
      ),
    ).toBe('Intel HD Graphics 520');
  });

  it('extracts the GPU from ANGLE Metal strings', () => {
    expect(
      normalizeGpuName('ANGLE Metal Renderer: Apple M1 Pro, Unspecified Version'),
    ).toBe('Apple M1 Pro');
  });

  it('keeps a plain NVIDIA name', () => {
    expect(
      normalizeGpuName('NVIDIA GeForce RTX 4070 Laptop GPU Direct3D11 vs_5_0'),
    ).toBe('NVIDIA GeForce RTX 4070 Laptop GPU');
  });
});
