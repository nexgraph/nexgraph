import {
  Renderer,
  ForceLayout,
  parseGraphAsync,
  createForceConfigPreset,
} from '@nexgraph/core';
import { mountFpsMeter, EXAMPLE_CONFIG } from '@nexgraph/demo-kit';

mountFpsMeter();

const stage = document.getElementById('stage');
if (!stage) throw new Error('#stage element not found');
const status = document.getElementById('ex-status');

const renderer = new Renderer({
  parent: stage,
  edgeOpacity: EXAMPLE_CONFIG.force.edgeOpacity,
  nodeSizeMultiplier: EXAMPLE_CONFIG.force.nodeSizeMultiplier ?? 1,
  showOverlay: false,
});
// Seeded positions are tiny; frame for the settled layout up front instead
// of refitting when it finishes (which caused a sudden zoom-out).
renderer.camera.state.distance = EXAMPLE_CONFIG.force.zoomDistance;
renderer.start();

const layout = new ForceLayout();
layout.onTick = (positions) => {
  renderer.graph.updatePositions(positions);
};
layout.onStabilized = (positions, iteration) => {
  renderer.graph.updatePositions(positions);
  // Camera deliberately stays put — no jump when the simulation settles.
  if (status) status.textContent = `converged · ${iteration} ticks`;
};

// Topology only: no xyz in the source data. The worker seeds positions.
const NODE_COUNT = 32;
const edges: Array<{ source: number; target: number }> = [];
for (let i = 1; i < NODE_COUNT; i++) {
  edges.push({ source: i, target: Math.floor((i - 1) / 2) });
}
for (let i = 0; i < 5; i++) {
  edges.push({ source: i + 1, target: 1 + ((i + 1) % 5) });
}

const dataset = {
  nodeCount: NODE_COUNT,
  labels: Array.from({ length: NODE_COUNT }, (_, i) => `n${i}`),
  edges,
};

try {
  const result = await parseGraphAsync('json', JSON.stringify(dataset));
  renderer.graph.setNodes(result.positions, undefined, undefined, result.labels);
  renderer.graph.setEdges(result.edgeIndices);
  if (status) status.textContent = `simulating ${result.nodeCount} nodes…`;

  layout.start(
    result.positions,
    result.edgeIndices,
    result.nodeCount,
    result.edgeCount,
    createForceConfigPreset('interoperability'),
  );
} catch (error) {
  if (status) status.textContent = `parse failed: ${String(error)}`;
}
