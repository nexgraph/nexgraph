import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { NexgraphCanvas } from '@nexgraph/react';
import { ringGraph, mountGpuMeter, EXAMPLE_CONFIG } from '@nexgraph/demo-kit';

mountGpuMeter();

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

export function App() {
  const [budget, setBudget] = useState(20);

  function changeBudget(value: number): void {
    setBudget(value);
    const status = document.getElementById('ex-status');
    if (status) {
      status.textContent = `labels: ${value} / ${graph.labels.length} · prop-driven`;
    }
  }

  return (
    <>
      <NexgraphCanvas
        graph={{
          positions: graph.positions,
          edges: graph.edgeIndices,
          labels: graph.labels,
          colors,
          sizes,
        }}
        maxVisibleLabels={budget}
        fitGraph={false}
        zoomDistance={EXAMPLE_CONFIG.labels.zoomDistance}
        edgeOpacity={EXAMPLE_CONFIG.labels.edgeOpacity}
        onReady={() => changeBudget(budget)}
      />
      <label
        style={{
          position: 'fixed',
          right: 16,
          top: 56,
          zIndex: 5,
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          padding: '10px 12px',
          border: '1px solid #203640',
          borderRadius: 6,
          background: 'linear-gradient(150deg,rgba(15,27,34,.96),rgba(8,15,20,.98))',
          color: '#91a6af',
          font: '10px ui-monospace, Consolas, monospace',
          letterSpacing: '.08em',
          textTransform: 'uppercase',
          pointerEvents: 'auto',
        }}
      >
        <span>Label budget</span>
        <input
          type="range"
          min={0}
          max={graph.labels.length}
          value={budget}
          onChange={(event) => changeBudget(Number(event.target.value))}
          style={{ width: 150, accentColor: '#59d8e8' }}
        />
      </label>
    </>
  );
}

createRoot(document.getElementById('stage')!).render(<App />);
