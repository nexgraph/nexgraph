import { createRoot } from 'react-dom/client';
import { NexgraphCanvas } from '@nexgraph/react';
import { mountFpsMeter, EXAMPLE_CONFIG } from '@nexgraph/demo-kit';

mountFpsMeter();

// Topology only: no xyz in the source data. The parser seeds positions.
const NODE_COUNT = 32;
const edges: Array<{ source: number; target: number }> = [];
for (let i = 1; i < NODE_COUNT; i++) {
  edges.push({ source: i, target: Math.floor((i - 1) / 2) });
}
for (let i = 0; i < 5; i++) {
  edges.push({ source: i + 1, target: 1 + ((i + 1) % 5) });
}

const dataset = {
  nodeCount: NODE_COUNT,
  labels: Array.from({ length: NODE_COUNT }, (_, i) => `n${i}`),
  edges,
};

export function App() {
  return (
    <NexgraphCanvas
      dataset={dataset}
      autoForceLayout
      forceLayoutPreset="interoperability"
      fitGraph={false}
      zoomDistance={EXAMPLE_CONFIG.force.zoomDistance} edgeOpacity={EXAMPLE_CONFIG.force.edgeOpacity}
      nodeSizeMultiplier={EXAMPLE_CONFIG.force.nodeSizeMultiplier ?? 1}
      onDatasetLoaded={(result) => {
        const status = document.getElementById('ex-status');
        if (status) {
          status.textContent = `parsed ${result.nodeCount} nodes · simulating…`;
        }
      }}
    />
  );
}

createRoot(document.getElementById('stage')!).render(<App />);
