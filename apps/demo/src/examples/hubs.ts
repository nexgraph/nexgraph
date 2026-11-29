import { Renderer } from '@nexgraph/core';
import { hubGraph, mountGpuMeter, EXAMPLE_CONFIG } from '@nexgraph/demo-kit';

mountGpuMeter();

const stage = document.getElementById('stage');
if (!stage) throw new Error('#stage element not found');
const status = document.getElementById('ex-status');

const renderer = new Renderer({ parent: stage, edgeOpacity: EXAMPLE_CONFIG.hubs.edgeOpacity });
const graph = hubGraph();
renderer.graph.setNodes(graph.positions, graph.colors, graph.sizes);
renderer.graph.setEdges(graph.edgeIndices);
renderer.camera.state.elevation = EXAMPLE_CONFIG.hubs.elevation ?? 0;
renderer.camera.state.distance = EXAMPLE_CONFIG.hubs.zoomDistance;
renderer.start();
renderer.setBeforeFrameCallback((dt) => {
  renderer.camera.state.azimuth += EXAMPLE_CONFIG.hubs.autoRotateSpeed * dt;
});

renderer.picking.setCallbacks({
  onHover: (index) => {
    if (status) {
      status.textContent =
        index === null ? `click a node… · ${graph.degrees.length} nodes` : `node ${index} · degree ${graph.degrees[index]}`;
    }
  },
  onSelect: (index) => {
    if (status) {
      status.textContent =
        index === null
          ? 'selection cleared'
          : `selected node ${index} · degree ${graph.degrees[index]}`;
    }
  },
});
