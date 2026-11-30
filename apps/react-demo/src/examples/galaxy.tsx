import { createRoot } from 'react-dom/client';
import { NexgraphCanvas } from '@nexgraph/react';
import { galaxyGraph, mountFpsMeter, EXAMPLE_CONFIG } from '@nexgraph/demo-kit';

mountFpsMeter();

const graph = galaxyGraph();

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
      zoomDistance={EXAMPLE_CONFIG.galaxy.zoomDistance}
      edgeOpacity={EXAMPLE_CONFIG.galaxy.edgeOpacity}
      autoRotate
      autoRotateSpeed={EXAMPLE_CONFIG.galaxy.autoRotateSpeed}
      onReady={(renderer) => {
        renderer.camera.state.elevation = EXAMPLE_CONFIG.galaxy.elevation ?? 0;
        const status = document.getElementById('ex-status');
        if (status) {
          status.textContent = `${graph.positions.length / 3} nodes · ${graph.edgeIndices.length / 2} edges`;
        }
      }}
    />
  );
}

createRoot(document.getElementById('stage')!).render(<App />);
