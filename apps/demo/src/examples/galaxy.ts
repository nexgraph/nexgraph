import { Renderer } from '@nexgraph/core';
import { galaxyGraph, mountFpsMeter, EXAMPLE_CONFIG } from '@nexgraph/demo-kit';

mountFpsMeter();

const stage = document.getElementById('stage');
if (!stage) throw new Error('#stage element not found');
const status = document.getElementById('ex-status');

const renderer = new Renderer({ parent: stage, edgeOpacity: EXAMPLE_CONFIG.galaxy.edgeOpacity });
const graph = galaxyGraph();
renderer.graph.setNodes(graph.positions, graph.colors, graph.sizes);
renderer.graph.setEdges(graph.edgeIndices);

renderer.camera.state.elevation = EXAMPLE_CONFIG.galaxy.elevation ?? 0;
renderer.camera.state.distance = EXAMPLE_CONFIG.galaxy.zoomDistance;
renderer.start();
renderer.setBeforeFrameCallback((dt) => {
  renderer.camera.state.azimuth += EXAMPLE_CONFIG.galaxy.autoRotateSpeed * dt;
});

if (status) {
  status.textContent = `${graph.positions.length / 3} nodes · ${graph.edgeIndices.length / 2} edges`;
}
