import { createRoot } from 'react-dom/client';
import { NexgraphCanvas } from '@nexgraph/react';
import { cubeGraph, mountGpuMeter, EXAMPLE_CONFIG } from '@nexgraph/demo-kit';

mountGpuMeter();

const { positions, edgeIndices, labels } = cubeGraph();
const sizes = new Float32Array(labels.length).fill(EXAMPLE_CONFIG.basic.nodeSize ?? 1);
const colors = new Uint8Array(labels.length * 4);
for (let i = 0; i < labels.length; i++) {
  colors[i * 4] = i < 4 ? 89 : 110;
  colors[i * 4 + 1] = i < 4 ? 216 : 231;
  colors[i * 4 + 2] = i < 4 ? 232 : 183;
  colors[i * 4 + 3] = 255;
}

export function App() {
  return (
    <NexgraphCanvas
      graph={{ positions, edges: edgeIndices, colors, sizes }}
      autoForceLayout={false}
      fitGraph={false}
      zoomDistance={EXAMPLE_CONFIG.basic.zoomDistance} edgeOpacity={EXAMPLE_CONFIG.basic.edgeOpacity}
    />
  );
}

createRoot(document.getElementById('stage')!).render(<App />);
