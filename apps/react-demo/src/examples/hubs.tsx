import { createRoot } from 'react-dom/client';
import { NexgraphCanvas } from '@nexgraph/react';
import { hubGraph, mountGpuMeter, EXAMPLE_CONFIG } from '@nexgraph/demo-kit';

mountGpuMeter();

const graph = hubGraph();
const degrees = Array.from(graph.degrees);

export function App() {
  return (
    <NexgraphCanvas
      graph={{
        positions: graph.positions,
        edges: graph.edgeIndices,
        colors: graph.colors,
        sizes: graph.sizes,
      }}
      fitGraph={false}
      zoomDistance={EXAMPLE_CONFIG.hubs.zoomDistance}
      edgeOpacity={EXAMPLE_CONFIG.hubs.edgeOpacity}
      autoRotate
      autoRotateSpeed={EXAMPLE_CONFIG.hubs.autoRotateSpeed}
      nodeColorData={degrees}
      onNodeClick={(node) => {
        const status = document.getElementById('ex-status');
        if (status) {
          status.textContent = node
            ? `selected node ${node.nodeIndex} · degree ${node.data as number}`
            : 'selection cleared';
        }
      }}
      onReady={(renderer) => {
        renderer.camera.state.elevation = EXAMPLE_CONFIG.hubs.elevation ?? 0;
        const status = document.getElementById('ex-status');
        if (status) status.textContent = `click a node… · ${degrees.length} nodes`;
      }}
    />
  );
}

createRoot(document.getElementById('stage')!).render(<App />);
