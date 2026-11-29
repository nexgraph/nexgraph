import { makeRandom } from './generateGraph';
import type { ExampleConfig } from './exampleConfig';

export interface BloomGraphData {
  positions: Float32Array;
  colors: Uint8Array;
  sizes: Float32Array;
  edgeIndices: Uint32Array;
  labels: string[];
}

const VERTICES: ReadonlyArray<readonly [number, number, number]> = [
  [1, 1, 1],
  [1, -1, -1],
  [-1, 1, -1],
  [-1, -1, 1],
];

const PALETTE: ReadonlyArray<readonly [number, number, number]> = [
  [89, 216, 232],
  [244, 114, 182],
  [246, 199, 122],
  [167, 139, 250],
];

/**
 * Chaos-game Sierpinski tetrahedron. Every point halves its distance to a
 * randomly chosen corner, so 500k iterations trace the fractal in O(n).
 * Edges follow the same corner branch plus a short cross-link, making the
 * recursive structure legible while still stressing the GPU.
 */
export function generateBloomGraph(config: ExampleConfig): BloomGraphData {
  const { nodeCount, seed } = config.generation!;
  const radius = config.radius ?? 20;
  const random = makeRandom(seed);
  const scale = radius / 1.65;

  const positions = new Float32Array(nodeCount * 3);
  const colors = new Uint8Array(nodeCount * 4);
  const sizes = new Float32Array(nodeCount);
  const edgeIndices = new Uint32Array(nodeCount * 4);
  const lastForCorner = [-1, -1, -1, -1];

  let x = 0;
  let y = 0;
  let z = 0;
  for (let i = 0; i < nodeCount; i++) {
    const corner = Math.floor(random() * 4);
    const [vx, vy, vz] = VERTICES[corner];
    x = (x + vx) / 2;
    y = (y + vy) / 2;
    z = (z + vz) / 2;

    const o3 = i * 3;
    positions[o3] = x * scale;
    positions[o3 + 1] = y * scale;
    positions[o3 + 2] = z * scale;

    const fade = 0.72 + 0.28 * (i / nodeCount);
    const [cr, cg, cb] = PALETTE[corner];
    const o4 = i * 4;
    colors[o4] = Math.round(cr * fade);
    colors[o4 + 1] = Math.round(cg * fade);
    colors[o4 + 2] = Math.round(cb * fade);
    colors[o4 + 3] = 255;
    sizes[i] = 0.13 + random() * 0.18;

    const branch = lastForCorner[corner];
    edgeIndices[i * 4] = i;
    edgeIndices[i * 4 + 1] = branch >= 0 ? branch : i;
    edgeIndices[i * 4 + 2] = i;
    edgeIndices[i * 4 + 3] = i > 0 ? i - 1 : i;
    lastForCorner[corner] = i;
  }

  return { positions, colors, sizes, edgeIndices, labels: [] };
}
