import { createRoot } from 'react-dom/client';
import { NexgraphCanvas } from '@nexgraph/react';
import { torusKnotGraph, mountFpsMeter, EXAMPLE_CONFIG } from '@nexgraph/demo-kit';

mountFpsMeter();

const graph = torusKnotGraph();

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
      zoomDistance={EXAMPLE_CONFIG.torus.zoomDistance}
      edgeOpacity={EXAMPLE_CONFIG.torus.edgeOpacity}
      autoRotate
      autoRotateSpeed={EXAMPLE_CONFIG.torus.autoRotateSpeed}
      onReady={(renderer) => {
        renderer.camera.state.elevation = EXAMPLE_CONFIG.torus.elevation ?? 0;
        const status = document.getElementById('ex-status');
        if (status) {
          status.textContent = `${graph.positions.length / 3} nodes · ${graph.edgeIndices.length / 2} edges`;
        }
      }}
    />
  );
}

createRoot(document.getElementById('stage')!).render(<App />);
