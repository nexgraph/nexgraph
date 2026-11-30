import { performance } from 'node:perf_hooks';
import {
  computeNodeDegrees,
  degreeCentrality,
  FORCE_LAYOUT_DEFAULTS,
  ForceSimulation,
} from '../packages/core/src/index';
import {
  packLabelInstances,
  selectLabelIndices,
} from '../packages/core/src/renderer/LabelRenderer';

function measure(name: string, fn: () => void, runs = 3): void {
  const times: number[] = [];
  for (let i = 0; i < runs; i++) {
    const start = performance.now();
    fn();
    times.push(performance.now() - start);
  }
  times.sort((a, b) => a - b);
  const median = times[Math.floor(times.length / 2)]!;
  console.log(
    `${name.padEnd(46)} ${median.toFixed(2).padStart(9)} ms  (${(1000 / median).toFixed(2)} ops/s)`,
  );
}

const nodes = 500_000;
const edges = 2_000_000;
const edgeIndices = new Uint32Array(edges * 2);
let seed = 0x9e3779b9;
for (let e = 0; e < edges; e++) {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  const u = seed % nodes;
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  edgeIndices[e * 2] = u;
  edgeIndices[e * 2 + 1] = seed % nodes;
}

const forceNodes = 2_000;
const forcePositions = new Float32Array(forceNodes * 3);
const forceEdges = new Uint32Array(forceNodes * 3 * 2);
for (let i = 0; i < forceNodes; i++) {
  forcePositions[i * 3] = Math.cos(i * 0.37) * 50;
  forcePositions[i * 3 + 1] = Math.sin(i * 0.37) * 50;
  forceEdges[i * 2] = i;
  forceEdges[i * 2 + 1] = (i + 1) % forceNodes;
  forceEdges[forceNodes * 2 + i * 2] = i;
  forceEdges[forceNodes * 2 + i * 2 + 1] = (i + 7) % forceNodes;
}
const forceStart = {
  type: 'start' as const,
  positions: forcePositions,
  edgeIndices: forceEdges,
  nodeCount: forceNodes,
  edgeCount: forceNodes * 3,
  config: {
    ...FORCE_LAYOUT_DEFAULTS,
    maxIterations: 1000,
    alphaDecay: 0.05,
  },
};

const labelCount = 200_000;
const labels = Array.from({ length: labelCount }, (_, i) => `n${i}`);
const labelSizes = new Float32Array(labelCount).fill(2);
const atlas = {
  width: 1024,
  height: 1024,
  glyphs: new Map([[110, { char: 110, x: 0, y: 0, w: 16, h: 16, advance: 0.5 }]]),
};
const emptyPositions = new Float32Array(labelCount * 3);

console.log('Nexgraph core benchmarks (median of 3)');
console.log('─'.repeat(70));
measure('degree counts: 500k nodes / 2M edges', () => {
  const degrees = computeNodeDegrees(edgeIndices, nodes, edges);
  degreeCentrality(degrees, nodes);
});
measure('force layout: 2k nodes / 10 ticks', () => {
  const sim = new ForceSimulation(forceStart, () => {});
  for (let i = 0; i < 10; i++) sim.tick();
});
measure('label rank + pack: 200k labels', () => {
  const selected = selectLabelIndices(labels, labelSizes, null, 500);
  packLabelInstances(atlas, emptyPositions, labelSizes, labels, selected);
});
