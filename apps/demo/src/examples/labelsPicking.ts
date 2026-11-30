import { Renderer } from '@nexgraph/core';
import { ringGraph, mountFpsMeter, EXAMPLE_CONFIG } from '@nexgraph/demo-kit';

mountFpsMeter();

const stage = document.getElementById('stage');
if (!stage) throw new Error('#stage element not found');
const status = document.getElementById('ex-status');

const renderer = new Renderer({ parent: stage, edgeOpacity: EXAMPLE_CONFIG.labels.edgeOpacity });
const graph = ringGraph(80);
const colors = new Uint8Array(graph.labels.length * 4);
const sizes = new Float32Array(graph.labels.length);
for (let i = 0; i < graph.labels.length; i++) {
  const t = i / graph.labels.length;
  colors[i * 4] = Math.round(89 + (246 - 89) * t);
  colors[i * 4 + 1] = Math.round(216 + (199 - 216) * t);
  colors[i * 4 + 2] = Math.round(232 + (122 - 232) * t);
  colors[i * 4 + 3] = 255;
  sizes[i] = i % 7 === 0 ? 1.6 : 1;
}
renderer.graph.setNodes(graph.positions, colors, sizes, graph.labels);
renderer.graph.setEdges(graph.edgeIndices);
renderer.start();
renderer.fitToData();
renderer.camera.state.distance = EXAMPLE_CONFIG.labels.zoomDistance;

// A plain-DOM slider — core's label budget is a live knob.
const control = document.createElement('label');
control.style.cssText =
  'position:fixed;right:16px;top:56px;z-index:5;display:flex;align-items:center;gap:10px;padding:10px 12px;border:1px solid #203640;border-radius:6px;background:linear-gradient(150deg,rgba(15,27,34,.96),rgba(8,15,20,.98));color:#91a6af;font:10px ui-monospace,Consolas,monospace;letter-spacing:.08em;text-transform:uppercase;pointer-events:auto;';
control.innerHTML =
  '<span>Label budget</span><input type="range" min="0" max="80" value="20" style="width:150px;accent-color:#59d8e8">';
document.body.appendChild(control);
const slider = control.querySelector('input') as HTMLInputElement;

function syncLabels(): void {
  renderer.maxVisibleLabels = Number(slider.value);
  if (status) {
    status.textContent = `labels: ${slider.value} / ${graph.labels.length} · SDF atlas`;
  }
}
slider.addEventListener('input', syncLabels);
syncLabels();
