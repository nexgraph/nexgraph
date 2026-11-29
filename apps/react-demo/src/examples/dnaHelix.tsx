import { createRoot } from 'react-dom/client';
import { NexgraphCanvas } from '@nexgraph/react';
import { dnaGraph, mountGpuMeter, EXAMPLE_CONFIG } from '@nexgraph/demo-kit';

mountGpuMeter();

const graph = dnaGraph();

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
      zoomDistance={EXAMPLE_CONFIG.dna.zoomDistance}
      edgeOpacity={EXAMPLE_CONFIG.dna.edgeOpacity}
      autoRotate
      autoRotateSpeed={EXAMPLE_CONFIG.dna.autoRotateSpeed}
      onReady={(renderer) => {
        renderer.camera.state.elevation = EXAMPLE_CONFIG.dna.elevation ?? 0;
        const status = document.getElementById('ex-status');
        if (status) {
          status.textContent = `${graph.positions.length / 3} nodes · ${graph.edgeIndices.length / 2} edges`;
        }
      }}
    />
  );
}

createRoot(document.getElementById('stage')!).render(<App />);
