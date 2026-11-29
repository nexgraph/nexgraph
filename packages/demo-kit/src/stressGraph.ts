import { makeRandom } from './generateGraph';
import type { ExampleConfig } from './exampleConfig';

export interface StressGraphData {
  positions: Float32Array;
  colors: Uint8Array;
  sizes: Float32Array;
  edgeIndices: Uint32Array;
  labels: string[];
}

const TAU = Math.PI * 2;

/**
 * Deterministic spiral galaxy built in O(n): four logarithmically wound arms,
 * a dense warm core and cool outer arms. Edges link neighbours along each arm,
 * giving ~4n connections without spatial hashing or BigInt keys.
 */
export function generateStressGraph(config: ExampleConfig): StressGraphData {
  const { nodeCount, seed, edgesPerNode } = config.generation!;
  const random = makeRandom(seed);
  const arms = 4;
  const radius = config.radius ?? 8;
  const twist = config.twist ?? 0.42;

  const positions = new Float32Array(nodeCount * 3);
  const colors = new Uint8Array(nodeCount * 4);
  const sizes = new Float32Array(nodeCount);

  for (let i = 0; i < nodeCount; i++) {
    const arm = i % arms;
    const r = Math.pow(random(), 0.62) * radius;
    const spread = 0.03 + 0.12 * (1 - r / radius);
    const noise = (random() + random() + random() - 1.5) * spread;
    const angle = arm * (TAU / arms) + r * twist + noise;
    const thickness =
      (random() + random() + random() - 1.5) *
      (0.12 + 0.55 * (1 - r / radius));

    const o3 = i * 3;
    positions[o3] = Math.cos(angle) * r;
    positions[o3 + 1] = thickness;
    positions[o3 + 2] = Math.sin(angle) * r;

    const core = Math.max(0, 1 - r / 2.4);
    const outer = Math.min(1, Math.max(0, (r - 2.4) / (radius - 2.4)));
    const cr = Math.round(255 * core + 89 * (1 - core));
    const cg = Math.round(245 * core + (216 - outer * 70) * (1 - core));
    const cb = Math.round(180 * core + (255 - outer * 10) * (1 - core));
    const o4 = i * 4;
    colors[o4] = cr;
    colors[o4 + 1] = cg;
    colors[o4 + 2] = cb;
    colors[o4 + 3] = 255;

    sizes[i] = 0.12 + random() * 0.24 + core * 0.32;
  }

  const strides = [4, 16, 128, 4096].slice(0, edgesPerNode);
  const edgeIndices = new Uint32Array(nodeCount * strides.length * 2);
  let w = 0;
  for (let i = 0; i < nodeCount; i++) {
    const row = i % 997 === 0 ? [1, 16, 128, 4096] : strides;
    for (const stride of row) {
      edgeIndices[w++] = i;
      edgeIndices[w++] = (i + stride) % nodeCount;
    }
  }

  return { positions, colors, sizes, edgeIndices, labels: [] };
}
