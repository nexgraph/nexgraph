import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { NexgraphCanvas } from '@nexgraph/react';
import {
  EXAMPLE_CONFIG,
  exampleEdgeColors,
  generateBloomGraph,
  mountFpsMeter,
} from '@nexgraph/demo-kit';

mountFpsMeter();

const config = EXAMPLE_CONFIG.bloom;

export function App() {
  const [graph] = useState(() => generateBloomGraph(config));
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
      onReady={(renderer) => {
        renderer.camera.state.elevation = config.elevation ?? 0;
        const status = document.getElementById('ex-status');
        if (status) {
          status.textContent = `${(graph.positions.length / 3).toLocaleString()} points · ${(graph.edgeIndices.length / 2).toLocaleString()} edges`;
        }
      }}
    />
  );
}

createRoot(document.getElementById('stage')!).render(<App />);
