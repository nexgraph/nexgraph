import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { NexgraphCanvas } from '@nexgraph/react';
import {
  EXAMPLE_CONFIG,
  exampleEdgeColors,
  generateStressGraph,
  mountFpsMeter,
} from '@nexgraph/demo-kit';

mountFpsMeter();

const config = EXAMPLE_CONFIG.stress;

export function App() {
  const [graph] = useState(() => generateStressGraph(config));
  const edgeColors = exampleEdgeColors(graph.edgeIndices.length / 2, config.edgeColor);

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
      nodeSizeMultiplier={config.nodeSizeMultiplier ?? 1}
      autoRotate
      autoRotateSpeed={config.autoRotateSpeed}
      onReady={() => {
        const status = document.getElementById('ex-status');
        if (status) {
          status.textContent = `${(graph.positions.length / 3).toLocaleString()} nodes · ${(graph.edgeIndices.length / 2).toLocaleString()} edges`;
        }
      }}
    />
  );
}

createRoot(document.getElementById('stage')!).render(<App />);
