import { Renderer } from '@nexgraph/core';

const config = EXAMPLE_CONFIG.basic;
import { cubeGraph, mountGpuMeter, EXAMPLE_CONFIG } from '@nexgraph/demo-kit';

mountGpuMeter();

const stage = document.getElementById('stage');
if (!stage) throw new Error('#stage element not found');
const status = document.getElementById('ex-status');

const renderer = new Renderer({
  parent: stage,
  edgeOpacity: config.edgeOpacity,
});

const { positions, edgeIndices, labels } = cubeGraph();
const colors = new Uint8Array(labels.length * 4);
for (let i = 0; i < labels.length; i++) {
  colors[i * 4] = i < 4 ? 89 : 110;
  colors[i * 4 + 1] = i < 4 ? 216 : 231;
  colors[i * 4 + 2] = i < 4 ? 232 : 183;
  colors[i * 4 + 3] = 255;
}
const sizes = new Float32Array(labels.length).fill(config.nodeSize ?? 1);

renderer.graph.setNodes(positions, colors, sizes);
renderer.graph.setEdges(edgeIndices);
renderer.start();
renderer.fitToData();
// fitToData uses radius * 2.5 — too tight for a small graph. Back off.
renderer.camera.state.distance = config.zoomDistance;

if (status) {
  status.textContent = `${labels.length} nodes · ${edgeIndices.length / 2} edges`;
}
