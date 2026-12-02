import { Renderer } from '@nexgraph/core';
import {
  galaxyGraph,
  mountFpsMeter,
  EXAMPLE_CONFIG,
  exampleEdgeColors,
} from '@nexgraph/demo-kit';

mountFpsMeter();

const stage = document.getElementById('stage');
if (!stage) throw new Error('#stage element not found');
const status = document.getElementById('ex-status');

const config = EXAMPLE_CONFIG.galaxy;
const renderer = new Renderer({
  parent: stage,
  edgeOpacity: config.edgeOpacity,
  edgeWidth: config.edgeWidth,
});
const graph = galaxyGraph();
renderer.graph.setNodes(graph.positions, graph.colors, graph.sizes);
renderer.graph.setEdges(
  graph.edgeIndices,
  exampleEdgeColors(graph.edgeIndices.length / 2, config.edgeColor),
);

renderer.camera.state.elevation = config.elevation ?? 0;
renderer.camera.state.distance = config.zoomDistance;
renderer.start();
renderer.setBeforeFrameCallback((dt) => {
  renderer.camera.state.azimuth += config.autoRotateSpeed * dt;
});

if (status) {
  status.textContent = `${graph.positions.length / 3} nodes · ${graph.edgeIndices.length / 2} edges`;
}
