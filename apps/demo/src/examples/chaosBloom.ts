import { Renderer } from '@nexgraph/core';
import {
  EXAMPLE_CONFIG,
  exampleEdgeColors,
  generateBloomGraph,
  mountFpsMeter,
} from '@nexgraph/demo-kit';

mountFpsMeter();

const config = EXAMPLE_CONFIG.bloom;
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
renderer.camera.state.elevation = config.elevation ?? 0;
renderer.start();
renderer.setBeforeFrameCallback((dt) => {
  renderer.camera.state.azimuth += config.autoRotateSpeed * dt;
});

const t0 = performance.now();
const graph = generateBloomGraph(config);
renderer.graph.setNodes(graph.positions, graph.colors, graph.sizes);
renderer.graph.setEdges(
  graph.edgeIndices,
  exampleEdgeColors(graph.edgeIndices.length / 2, config.edgeColor),
);
if (status) {
  status.textContent = `${(graph.positions.length / 3).toLocaleString()} points · ${(graph.edgeIndices.length / 2).toLocaleString()} edges · ${Math.round(performance.now() - t0)}ms`;
}
