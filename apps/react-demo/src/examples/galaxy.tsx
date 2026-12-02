import { createRoot } from 'react-dom/client';
import { NexgraphCanvas } from '@nexgraph/react';
import {
  galaxyGraph,
  mountFpsMeter,
  EXAMPLE_CONFIG,
  exampleEdgeColors,
} from '@nexgraph/demo-kit';

mountFpsMeter();

const config = EXAMPLE_CONFIG.galaxy;
const graph = galaxyGraph();
const edgeColors = exampleEdgeColors(graph.edgeIndices.length / 2, config.edgeColor);

export function App() {
  return (
    <NexgraphCanvas
      graph={{
        positions: graph.positions,
        edges: graph.edgeIndices,
        colors: graph.colors,
        sizes: graph.sizes,
        edgeColors,
      }}
      fitGraph={false}
      zoomDistance={config.zoomDistance}
      edgeOpacity={config.edgeOpacity}
      edgeWidth={config.edgeWidth}
      autoRotate
      autoRotateSpeed={config.autoRotateSpeed}
      onReady={(renderer) => {
        renderer.camera.state.elevation = config.elevation ?? 0;
        const status = document.getElementById('ex-status');
        if (status) {
          status.textContent = `${graph.positions.length / 3} nodes · ${graph.edgeIndices.length / 2} edges`;
        }
      }}
    />
  );
}

createRoot(document.getElementById('stage')!).render(<App />);
