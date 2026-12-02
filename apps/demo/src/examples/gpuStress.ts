import { Renderer } from '@nexgraph/core';
import {
  EXAMPLE_CONFIG,
  exampleEdgeColors,
  generateStressGraph,
  mountFpsMeter,
} from '@nexgraph/demo-kit';

mountFpsMeter();

const config = EXAMPLE_CONFIG.stress;
const stage = document.getElementById('stage');
if (!stage) throw new Error('#stage element not found');
const status = document.getElementById('ex-status');

const renderer = new Renderer({
  parent: stage,
  edgeOpacity: config.edgeOpacity,
  edgeWidth: config.edgeWidth,
  nodeSizeMultiplier: config.nodeSizeMultiplier ?? 1,
});
renderer.camera.state.distance = config.zoomDistance;
renderer.start();
renderer.setBeforeFrameCallback((dt) => {
  renderer.camera.state.azimuth += config.autoRotateSpeed * dt;
});

const t0 = performance.now();
const graph = generateStressGraph(config);
renderer.graph.setNodes(
  graph.positions,
  graph.colors,
  graph.sizes,
  graph.labels.length ? graph.labels : undefined,
);
renderer.graph.setEdges(
  graph.edgeIndices,
  exampleEdgeColors(graph.edgeIndices.length / 2, config.edgeColor),
);
if (status) {
  status.textContent = `${(graph.positions.length / 3).toLocaleString()} nodes · ${(graph.edgeIndices.length / 2).toLocaleString()} edges · ${Math.round(performance.now() - t0)}ms`;
}
