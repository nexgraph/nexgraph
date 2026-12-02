import { useCallback, useEffect, useMemo, useRef, useState, type ReactElement } from 'react';
import { parseGraphAsync, type LabelFontOptions, type Renderer } from '@nexgraph/core';
import {
  NexgraphCanvas,
  type ForceConfig,
  type ForceLayoutPresetId,
  type NexgraphCanvasGraphProps,
  type NexgraphCanvasHandle,
} from '@nexgraph/react';
import {
  AxesGrid,
  DEFAULT_PRESET,
  DEMO_DEFAULTS,
  LABEL_FONT_PRESETS,
  PRESETS,
  SettingsPanel,
  buildPositionedGraphJson,
  generateGraphAsync,
  mountFpsMeter,
  nodeSizeMultiplierFor,
  shapeEdgeColors,
  shapeEdgePresentation,
  shapeGraph,
  triggerGraphJsonDownload,
  type GraphData,
  type NodeSizeMode,
  type SettingsPanelCallbacks,
  type ShapeId,
} from '@nexgraph/demo-kit';

type Generated = GraphData & { elapsedMs: number };
type ImportedGraph = {
  positions: Float32Array;
  edges: Uint32Array;
  colors?: Uint8Array;
  sizes?: Float32Array;
  labels?: string[];
  edgeWeights?: Float32Array | null;
};

function styledSizes(
  base: Float32Array | undefined,
  count: number,
  edges: Uint32Array,
  mode: NodeSizeMode,
): Float32Array {
  if (mode === 'file') return base ?? new Float32Array(count).fill(1);
  const degrees = new Uint16Array(count);
  for (let i = 0; i < edges.length; i += 2) {
    degrees[edges[i]]++;
    degrees[edges[i + 1]]++;
  }
  const sizes = new Float32Array(count);
  let max = 1;
  for (let i = 0; i < count; i++) max = Math.max(max, degrees[i]);
  for (let i = 0; i < count; i++) {
    sizes[i] = 4 * Math.cbrt(Math.max(1, degrees[i] / Math.max(1, max / 10)));
  }
  return sizes;
}

function assembleGraph(
  imported: ImportedGraph | null,
  shapeId: string | null,
  data: Generated | null,
  nodeSizeMode: NodeSizeMode,
): NexgraphCanvasGraphProps | null {
  if (imported) {
    return {
      positions: imported.positions,
      edges: imported.edges,
      colors: imported.colors,
      sizes: styledSizes(imported.sizes, imported.positions.length / 3, imported.edges, nodeSizeMode),
      labels: imported.labels?.length ? imported.labels : undefined,
    };
  }
  if (shapeId) {
    const shape = shapeGraph(shapeId);
    if (!shape) return null;
    return {
      positions: shape.positions,
      edges: shape.edgeIndices,
      colors: shape.colors,
      sizes: styledSizes(shape.sizes, shape.positions.length / 3, shape.edgeIndices, nodeSizeMode),
      labels: shape.labels.length ? shape.labels : undefined,
      edgeColors: shapeEdgeColors(shape.edgeIndices.length / 2, shapeId),
    };
  }
  if (!data) return null;
  return {
    positions: data.positions,
    edges: data.edgeIndices,
    colors: data.colors,
    sizes: styledSizes(data.sizes, data.positions.length / 3, data.edgeIndices, nodeSizeMode),
    labels: data.positions.length / 3 <= 20_000 ? data.labels : undefined,
  };
}

/** One panel class is used by both playgrounds; forward its callbacks to the latest React handlers. */
function forwarders(ref: { current: SettingsPanelCallbacks | null }): SettingsPanelCallbacks {
  const keys: Array<keyof SettingsPanelCallbacks> = [
    'onLoadPreset', 'onLoadShape', 'onLoadFile', 'onLoadURL', 'onExportGraphJson',
    'onGraphFilterChange', 'onEdgeBudgetChange', 'onEdgeSampleChange', 'onEdgeMaxDistChange',
    'onProgressiveToggle', 'onEdgesVisibleToggle', 'onForceLayout', 'onStopLayout',
    'onResetDatasetPositions', 'onLayoutCenterStrengthChange', 'onLabelsToggle',
    'onAxesToggle', 'onMaxVisibleLabelsChange', 'onLabelFontChange', 'onNodeSizeBiasChange',
    'onNodeSizeModeChange', 'onEdgeLengthMultiplierChange', 'onEdgeOpacityChange',
    'onForceLayoutPresetChange', 'onForceLayoutAdvancedChange',
  ];
  const out: Record<string, (...args: unknown[]) => void> = {};
  for (const key of keys) {
    out[key] = (...args: unknown[]) => {
      const fn = ref.current?.[key] as ((...a: unknown[]) => void) | undefined;
      fn?.(...args);
    };
  }
  return out as unknown as SettingsPanelCallbacks;
}

export function App(): ReactElement {
  const hostRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<NexgraphCanvasHandle>(null);
  const panelRef = useRef<SettingsPanel | null>(null);
  const rendererRef = useRef<Renderer | null>(null);
  const axesRef = useRef<AxesGrid | null>(null);
  const handlersRef = useRef<SettingsPanelCallbacks | null>(null);

  const [axes, setAxes] = useState(DEMO_DEFAULTS.axes);
  const [shapeId, setShapeId] = useState<string | null>(null);
  const [presetId, setPresetId] = useState(DEFAULT_PRESET.id);
  const [generationNonce, setGenerationNonce] = useState(0);
  const [data, setData] = useState<Generated | null>(null);
  const [imported, setImported] = useState<ImportedGraph | null>(null);
  const [nodeSizeBias, setNodeSizeBias] = useState(DEMO_DEFAULTS.nodeSizeBias);
  const [nodeSizeMode, setNodeSizeMode] = useState<NodeSizeMode>(DEMO_DEFAULTS.nodeSizeMode);
  const [minDegree, setMinDegree] = useState(DEMO_DEFAULTS.minDegree);
  const [minWeight, setMinWeight] = useState(DEMO_DEFAULTS.minWeight);
  const [edgeOpacity, setEdgeOpacity] = useState(DEMO_DEFAULTS.edgeOpacity);
  const [edgeWidth, setEdgeWidth] = useState(shapeEdgePresentation(null).edgeWidth);
  const [edgesVisible, setEdgesVisible] = useState(DEMO_DEFAULTS.edgesVisible);
  const [edgeBudget, setEdgeBudget] = useState(DEMO_DEFAULTS.edgeBudget);
  const [edgeSampleBudget, setEdgeSampleBudget] = useState(DEMO_DEFAULTS.edgeSampleBudget);
  const [edgeMaxDistance, setEdgeMaxDistance] = useState(DEMO_DEFAULTS.edgeMaxDistance);
  const [progressive, setProgressive] = useState(DEMO_DEFAULTS.progressive);
  const [labels, setLabels] = useState(DEMO_DEFAULTS.labels);
  const [labelBudget, setLabelBudget] = useState(DEMO_DEFAULTS.maxVisibleLabels);
  const [labelFont, setLabelFont] = useState<LabelFontOptions | undefined>(
    () => LABEL_FONT_PRESETS.find((p) => p.id === DEMO_DEFAULTS.labelFontPresetId)?.font,
  );
  const [forcePreset, setForcePreset] = useState<ForceLayoutPresetId>(DEMO_DEFAULTS.forcePreset);
  const [forceConfig, setForceConfig] = useState<Partial<ForceConfig>>({ ...DEMO_DEFAULTS.physics });
  const [edgeLengthMultiplier, setEdgeLengthMultiplier] = useState(DEMO_DEFAULTS.edgeLengthMultiplier);

  const setStatus = useCallback((text: string) => panelRef.current?.setStatus(text), []);

  const applyEdgePresentation = useCallback((id: string | null) => {
    const style = shapeEdgePresentation(id);
    setEdgeOpacity(style.edgeOpacity);
    setEdgeWidth(style.edgeWidth);
    panelRef.current?.syncEdgeOpacity(style.edgeOpacity);
  }, []);

  useEffect(() => {
    const meter = mountFpsMeter();
    return () => meter.dispose();
  }, []);

  function choosePresetId(id: string): void {
    const next = PRESETS.find((item) => item.id === id) ?? DEFAULT_PRESET;
    setPresetId(id);
    setGenerationNonce((value) => value + 1);
    setShapeId(null);
    setImported(null);
    setData(null);
    applyEdgePresentation(null);
    setStatus(`generating ${next.label} graph…`);
    panelRef.current?.showLoader(`Generating ${next.label} edges...`);
  }

  function chooseShape(id: ShapeId): void {
    const shape = shapeGraph(id);
    if (!shape) return;
    setShapeId(id);
    setImported(null);
    applyEdgePresentation(id);
    const label = PRESETS.find((p) => p.id === id)?.label ?? id;
    setStatus(`${label} · ${shape.positions.length / 3} nodes · ${shape.edgeIndices.length / 2} edges`);
  }

  async function loadGraphText(text: string, type: 'json' | 'csv', label: string): Promise<void> {
    try {
      const result = await parseGraphAsync(type, text);
      setImported({
        positions: result.positions,
        edges: result.edgeIndices,
        colors: result.colors,
        sizes: result.sizes,
        labels: result.labels,
        edgeWeights: result.edgeWeights ?? null,
      });
      setShapeId(null);
      applyEdgePresentation(null);
      setStatus(`${label} · ${result.nodeCount} nodes · ${result.edgeCount} edges`);
    } catch (error) {
      setStatus(`import failed: ${String(error)}`);
    }
  }

  const handlers: SettingsPanelCallbacks = {
    onLoadPreset: (preset) => choosePresetId(preset.id),
    onLoadShape: (shape) => chooseShape(shape),
    onLoadFile: (file) => {
      const type = file.name.toLowerCase().endsWith('.csv') ? 'csv' : 'json';
      void file.text().then((text) => loadGraphText(text, type, file.name));
    },
    onLoadURL: (url) => {
      const type = url.toLowerCase().split('?')[0].endsWith('.csv') ? 'csv' : 'json';
      fetch(url)
        .then((response) => response.text())
        .then((text) => loadGraphText(text, type, url))
        .catch((error: unknown) => setStatus(`fetch failed: ${String(error)}`));
    },
    onExportGraphJson: () => {
      if (!graph) return;
      const nodeCount = graph.positions.length / 3;
      const edgeCount = graph.edges.length / 2;
      triggerGraphJsonDownload(
        buildPositionedGraphJson({
          positions: graph.positions,
          nodeCount,
          edgeIndices: graph.edges,
          edgeCount,
          labels: graph.labels ?? [],
          edgeWeights: null,
        }),
        'nexgraph-graph',
      );
      setStatus(
        `Exported ${nodeCount.toLocaleString()} nodes, ${edgeCount.toLocaleString()} edges`,
      );
    },
    onGraphFilterChange: (degree, weight) => {
      setMinDegree(degree);
      setMinWeight(weight);
    },
    onEdgeBudgetChange: setEdgeBudget,
    onEdgeSampleChange: setEdgeSampleBudget,
    onEdgeMaxDistChange: setEdgeMaxDistance,
    onProgressiveToggle: setProgressive,
    onEdgesVisibleToggle: setEdgesVisible,
    onForceLayout: () => {
      canvasRef.current?.startLayout();
      setStatus('layout running…');
    },
    onStopLayout: () => {
      canvasRef.current?.stopLayout();
      setStatus('layout stopped');
    },
    onResetDatasetPositions: () => {
      canvasRef.current?.resetPositions();
      setStatus('positions reset');
    },
    onLayoutCenterStrengthChange: (strength) =>
      setForceConfig((current) => ({ ...current, centerStrength: strength })),
    onLabelsToggle: setLabels,
    onAxesToggle: setAxes,
    onMaxVisibleLabelsChange: setLabelBudget,
    onLabelFontChange: setLabelFont,
    onNodeSizeBiasChange: setNodeSizeBias,
    onNodeSizeModeChange: setNodeSizeMode,
    onEdgeLengthMultiplierChange: setEdgeLengthMultiplier,
    onEdgeOpacityChange: (opacity) => setEdgeOpacity(opacity / 100),
    onForceLayoutPresetChange: setForcePreset,
    onForceLayoutAdvancedChange: (patch) =>
      setForceConfig((current) => ({ ...current, ...patch })),
  };
  useEffect(() => {
    handlersRef.current = handlers;
  });

  useEffect(() => {
    const preset = PRESETS.find((item) => item.id === presetId) ?? DEFAULT_PRESET;
    let cancelled = false;
    generateGraphAsync(preset.nodeCount, 8, preset.edgesPerNode, preset.seed)
      .then((result) => {
        if (cancelled) return;
        setData(result);
        panelRef.current?.setStatus(
          `${(result.positions.length / 3).toLocaleString()} nodes, ${(result.edgeIndices.length / 2).toLocaleString()} edges (${result.elapsedMs.toFixed(0)}ms)`,
        );
        panelRef.current?.hideLoader();
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setStatus(`generation failed: ${String(error)}`);
          panelRef.current?.hideLoader();
        }
      });
    return () => {
      cancelled = true;
    };
  }, [presetId, generationNonce, setStatus]);

  const graph = assembleGraph(imported, shapeId, data, nodeSizeMode);

  const nodeMultiplier = nodeSizeMultiplierFor(graph, nodeSizeBias);

  const lod = useMemo(
    () => ({
      edgeBudget,
      edgeSampleBudget,
      edgeMaxDistance,
      progressiveChunksPerFrame: progressive ? 4 : 0,
    }),
    [edgeBudget, edgeSampleBudget, edgeMaxDistance, progressive],
  );

  return (
    <div style={{ width: '100%', height: '100%', position: 'relative' }}>
      <NexgraphCanvas
        ref={canvasRef}
        graph={graph}
        graphFilters={{
          minDegree,
          minWeight,
          edgeWeights: imported?.edgeWeights ?? null,
        }}
        fitGraph
        nodeSizeMultiplier={nodeMultiplier}
        edgeOpacity={edgesVisible ? edgeOpacity : 0}
        edgeWidth={edgeWidth}
        maxVisibleLabels={labels ? labelBudget : 0}
        labelFont={labelFont}
        backgroundColor={DEMO_DEFAULTS.backgroundColor}
        nodeDragMode="pin"
        lod={lod}
        forceLayoutPreset={forcePreset}
        forceConfig={forceConfig}
        edgeLengthMultiplier={edgeLengthMultiplier}
        onDraw={(_gl, camera) => {
          if (!axes) return;
          const renderer = rendererRef.current;
          if (!renderer) return;
          const { width, height } = renderer.canvas;
          const aspect = height > 0 ? width / height : 1;
          const g = renderer.graph;
          const count = g.nodeCount;
          if (count === 0) return;
          let cx = 0, cy = 0, cz = 0;
          for (let i = 0; i < count; i++) {
            cx += g.positions[i * 3];
            cy += g.positions[i * 3 + 1];
            cz += g.positions[i * 3 + 2];
          }
          axesRef.current?.draw(camera, aspect, [cx / count, cy / count, cz / count]);
        }}
        onReady={(renderer) => {
          rendererRef.current = renderer;
          axesRef.current = new AxesGrid(renderer.gl);
          if (hostRef.current && !panelRef.current) {
            panelRef.current = new SettingsPanel(
              hostRef.current,
              renderer,
              forwarders(handlersRef),
              PRESETS,
            );
            panelRef.current.setStatus('Ready');
            panelRef.current.syncForcePhysicsControls({
              presetId: DEMO_DEFAULTS.forcePreset,
              ...DEMO_DEFAULTS.physics,
            });
          }
        }}
      />
      <div ref={hostRef} />
    </div>
  );
}
