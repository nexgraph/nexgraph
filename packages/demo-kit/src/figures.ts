/** Tiny graphs shared by the examples — deliberately plain TypedArrays. */

export interface ExampleGraph {
  positions: Float32Array;
  labels: string[];
  edgeIndices: Uint32Array;
}

/** Eight cube corners and twelve edges. */
export function cubeGraph(): ExampleGraph {
  const positions = new Float32Array([
    -1, -1, -1, 1, -1, -1, 1, 1, -1, -1, 1, -1,
    -1, -1, 1, 1, -1, 1, 1, 1, 1, -1, 1, 1,
  ]);
  const pairs = [
    [0, 1], [1, 2], [2, 3], [3, 0],
    [4, 5], [5, 6], [6, 7], [7, 4],
    [0, 4], [1, 5], [2, 6], [3, 7],
  ];
  const edgeIndices = new Uint32Array(pairs.length * 2);
  pairs.forEach(([a, b], i) => {
    edgeIndices[i * 2] = a;
    edgeIndices[i * 2 + 1] = b;
  });
  return { positions, labels: cubeLabels(), edgeIndices };
}

function cubeLabels(): string[] {
  return Array.from({ length: 8 }, (_, i) => `node ${i}`);
}

/** Ring plus a few chords — handy for labels and picking. */
export function ringGraph(count: number): ExampleGraph {
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    positions[i * 3] = Math.cos(a) * 10;
    positions[i * 3 + 1] = Math.sin(a) * 10;
    positions[i * 3 + 2] = 0;
  }
  const pairs: Array<[number, number]> = [];
  for (let i = 0; i < count; i++) pairs.push([i, (i + 1) % count]);
  for (let i = 0; i < count; i += 3) pairs.push([i, (i + Math.floor(count / 3)) % count]);
  const edgeIndices = new Uint32Array(pairs.length * 2);
  pairs.forEach(([a, b], i) => {
    edgeIndices[i * 2] = a;
    edgeIndices[i * 2 + 1] = b;
  });
  return {
    positions,
    labels: Array.from({ length: count }, (_, i) => `n${i}`),
    edgeIndices,
  };
}

/** Graph with presentation arrays baked in — used by the figure examples. */
export interface FigureGraph extends ExampleGraph {
  colors: Uint8Array;
  sizes: Float32Array;
}

/** Double helix: two strands plus base-pair rungs. */
export function dnaGraph(): FigureGraph {
  const perTurn = 12;
  const rows = 6 * perTurn;
  const count = rows * 2;
  const positions = new Float32Array(count * 3);
  const colors = new Uint8Array(count * 4);
  const sizes = new Float32Array(count);
  const edges: number[] = [];
  const strandA: readonly [number, number, number] = [89, 216, 232];
  const strandB: readonly [number, number, number] = [246, 199, 122];

  for (let i = 0; i < rows; i++) {
    const angle = (i / perTurn) * Math.PI * 2;
    const y = (i / (rows - 1) - 0.5) * 60;
    const x = Math.cos(angle) * 8;
    const z = Math.sin(angle) * 8;
    for (let s = 0; s < 2; s++) {
      const index = i * 2 + s;
      const sign = s === 0 ? 1 : -1;
      positions[index * 3] = x * sign;
      positions[index * 3 + 1] = y;
      positions[index * 3 + 2] = z * sign;
      const c = s === 0 ? strandA : strandB;
      colors[index * 4] = c[0];
      colors[index * 4 + 1] = c[1];
      colors[index * 4 + 2] = c[2];
      colors[index * 4 + 3] = 255;
      sizes[index] = 1.1;
    }
    if (i > 0) {
      edges.push((i - 1) * 2, i * 2, (i - 1) * 2 + 1, i * 2 + 1);
    }
    if (i % 2 === 0) edges.push(i * 2, i * 2 + 1);
  }

  return {
    positions,
    labels: Array.from({ length: count }, (_, i) =>
      i % 2 === 0 ? `A${i / 2}` : `B${(i - 1) / 2}`,
    ),
    edgeIndices: new Uint32Array(edges),
    colors,
    sizes,
  };
}

/** Four-arm spiral galaxy with a bright core. */
export function galaxyGraph(): FigureGraph {
  const arms = 4;
  const perArm = 450;
  const count = arms * perArm;
  const positions = new Float32Array(count * 3);
  const colors = new Uint8Array(count * 4);
  const sizes = new Float32Array(count);
  const edges: number[] = [];
  let seed = 0x2f6e2b1;
  const rand = (): number => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 0x100000000;
  };

  for (let arm = 0; arm < arms; arm++) {
    const base = (arm / arms) * Math.PI * 2;
    for (let j = 0; j < perArm; j++) {
      const i = arm * perArm + j;
      const t = j / (perArm - 1);
      const radius = 3 + t * 58;
      const theta = base + t * 3.2 + (rand() - 0.5) * 0.3;
      positions[i * 3] = Math.cos(theta) * radius + (rand() - 0.5) * 2;
      positions[i * 3 + 1] = (rand() - 0.5) * (3 + t * 3);
      positions[i * 3 + 2] = Math.sin(theta) * radius + (rand() - 0.5) * 2;

      const warm = Math.min(1, t * 1.1);
      const r = Math.round(110 + (246 - 110) * warm);
      const g = Math.round(231 + (199 - 231) * warm);
      const b = Math.round(183 + (122 - 183) * warm);
      colors[i * 4] = radius < 10 ? 220 : r;
      colors[i * 4 + 1] = radius < 10 ? 245 : g;
      colors[i * 4 + 2] = radius < 10 ? 255 : b;
      colors[i * 4 + 3] = 255;
      sizes[i] = j % 23 === 0 ? 1.9 : 0.6 + rand() * 0.35;

      if (j > 0) edges.push(i - 1, i);
    }
  }

  return {
    positions,
    labels: [],
    edgeIndices: new Uint32Array(edges),
    colors,
    sizes,
  };
}

/** Lorenz attractor trajectory, mapped so the butterfly reads upright. */
export function lorenzGraph(): FigureGraph {
  const steps = 2600;
  const warmup = 200;
  const count = steps - warmup;
  const positions = new Float32Array(count * 3);
  const colors = new Uint8Array(count * 4);
  const sizes = new Float32Array(count);
  const edges: number[] = [];
  let x = 0.1,
    y = 0,
    z = 0;
  const dt = 0.006;

  for (let i = 0; i < steps; i++) {
    const dx = 10 * (y - x);
    const dy = x * (28 - z) - y;
    const dz = x * y - (8 / 3) * z;
    x += dx * dt;
    y += dy * dt;
    z += dz * dt;
    if (i < warmup) continue;
    const k = i - warmup;
    positions[k * 3] = x * 1.5;
    positions[k * 3 + 1] = (z - 25) * 1.2;
    positions[k * 3 + 2] = (y - 25) * 1.5;
    const t = k / (count - 1);
    colors[k * 4] = Math.round(89 + (246 - 89) * t);
    colors[k * 4 + 1] = Math.round(216 + (199 - 216) * t);
    colors[k * 4 + 2] = Math.round(232 + (122 - 232) * t);
    colors[k * 4 + 3] = 255;
    sizes[k] = k % 37 === 0 ? 1.8 : 0.55;
    if (k > 0) edges.push(k - 1, k);
  }

  // The attractor wanders; re-centre it so the camera target (origin) frames it.
  let cx = 0;
  let cy = 0;
  let cz = 0;
  for (let i = 0; i < count; i++) {
    cx += positions[i * 3];
    cy += positions[i * 3 + 1];
    cz += positions[i * 3 + 2];
  }
  cx /= count;
  cy /= count;
  cz /= count;
  for (let i = 0; i < count; i++) {
    positions[i * 3] -= cx;
    positions[i * 3 + 1] -= cy;
    positions[i * 3 + 2] -= cz;
  }

  return {
    positions,
    labels: [],
    edgeIndices: new Uint32Array(edges),
    colors,
    sizes,
  };
}

/** A (2,3) torus knot — a compact mathematical figure. */
export function torusKnotGraph(): FigureGraph {
  const steps = 900;
  const positions = new Float32Array(steps * 3);
  const colors = new Uint8Array(steps * 4);
  const sizes = new Float32Array(steps);
  const edges: number[] = [];
  const ring = 15;
  const tube = 5;

  for (let i = 0; i < steps; i++) {
    const t = (i / steps) * Math.PI * 2;
    const r = ring + tube * Math.cos(3 * t);
    positions[i * 3] = r * Math.cos(2 * t);
    positions[i * 3 + 1] = tube * Math.sin(3 * t);
    positions[i * 3 + 2] = r * Math.sin(2 * t);
    colors[i * 4] = Math.round(89 + (246 - 89) * (i / steps));
    colors[i * 4 + 1] = Math.round(216 + (199 - 216) * (i / steps));
    colors[i * 4 + 2] = Math.round(232 + (122 - 232) * (i / steps));
    colors[i * 4 + 3] = 255;
    sizes[i] = i % 43 === 0 ? 1.6 : 0.8;
    if (i > 0) edges.push(i - 1, i);
  }

  return {
    positions,
    labels: [],
    edgeIndices: new Uint32Array(edges),
    colors,
    sizes,
  };
}

/** Preferential-attachment network with hub degrees exposed for interaction. */
export interface HubGraph extends FigureGraph {
  degrees: Uint16Array;
}

export function hubGraph(): HubGraph {
  const n = 260;
  const positions = new Float32Array(n * 3);
  const colors = new Uint8Array(n * 4);
  const sizes = new Float32Array(n);
  const degrees = new Uint16Array(n);
  const edges: number[] = [];
  const stubs: number[] = [];
  let seed = 0x51f15e;
  const rand = (): number => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 0x100000000;
  };

  const addEdge = (a: number, b: number): void => {
    edges.push(a, b);
    degrees[a]++;
    degrees[b]++;
    stubs.push(a, b);
  };

  for (let i = 0; i < n; i++) {
    const a = rand() * Math.PI * 2;
    const b = Math.acos(2 * ((i + 0.5) / n) - 1);
    const r = 26 + (rand() - 0.5) * 4;
    positions[i * 3] = r * Math.sin(b) * Math.cos(a);
    positions[i * 3 + 1] = r * Math.cos(b);
    positions[i * 3 + 2] = r * Math.sin(b) * Math.sin(a);
  }
  addEdge(0, 1);
  addEdge(1, 2);
  addEdge(2, 0);

  for (let i = 3; i < n; i++) {
    const targets = new Set<number>();
    for (let k = 0; k < 3; k++) {
      const candidate = stubs[Math.floor(rand() * stubs.length)];
      if (candidate !== i) targets.add(candidate);
    }
    for (const target of targets) addEdge(i, target);
  }

  let maxDegree = 1;
  for (let i = 0; i < n; i++) maxDegree = Math.max(maxDegree, degrees[i]);
  for (let i = 0; i < n; i++) {
    const t = degrees[i] / maxDegree;
    colors[i * 4] = Math.round(110 + (246 - 110) * t);
    colors[i * 4 + 1] = Math.round(231 + (199 - 231) * t);
    colors[i * 4 + 2] = Math.round(183 + (122 - 183) * t);
    colors[i * 4 + 3] = 255;
    sizes[i] = 0.8 + t * 4;
  }

  return {
    positions,
    labels: [],
    edgeIndices: new Uint32Array(edges),
    colors,
    sizes,
    degrees,
  };
}
