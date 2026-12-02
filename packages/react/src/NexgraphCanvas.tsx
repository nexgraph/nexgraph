import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type CSSProperties,
  type ReactElement,
} from 'react';
import {
  Renderer,
  clampPresentationScale,
  clampEdgeOpacity,
  clampEdgeWidth,
  clampNodeOpacity,
  clampVisibleLabelCount,
  MAX_VISIBLE_LABELS_UNLIMITED,
  DEFAULT_EDGE_WIDTH,
  DEFAULT_LABEL_OUTLINE_WIDTH,
  ForceLayout,
  applyDegreeWeightFilters,
  carryLayoutPositions,
  createForceConfigPreset,
  parseGraphAsync,
  type ForceConfig,
  type DrawCallback,
  type ForceLayoutPresetId,
  type GraphJsonDocument,
  type GraphStore,
  type LabelFontOptions,
  type ParseResult,
  type RendererOptions,
} from '@nexgraph/core';

/** RGB triple **0–255** returned by {@link NexgraphNodeColorFn} / {@link NexgraphEdgeColorFn}; alpha is filled as **255** on the GPU (use **`nodeOpacity`** / **`edgeOpacity`**). */
export type NexgraphRgb = readonly [number, number, number];

/** Context for {@link NexgraphNodeColorFn} (aligned with ForceGraph **`nodeColor`**). */
export type NexgraphNodeColorContext = {
  nodeIndex: number;
  /** From {@link GraphStore.labels} when that entry exists. */
  label?: string;
  /** `nodeColorData[nodeIndex]` when {@link NexgraphCanvasProps.nodeColorData} is long enough. */
  data?: unknown;
};

/** Same shape as {@link NexgraphNodeColorContext} — passed to **`onNodeClick`**; **`null`** means background click. */
export type NexgraphNodeClickContext = NexgraphNodeColorContext;

/** Imperative API (e.g. **`zoomToFit`** like steam-group-joiner **`ForceGraph`** ref). */
export interface NexgraphCanvasHandle {
  /** Fits orbit camera to current node bounds ({@link Renderer.fitToData}). */
  zoomToFit: () => void;
  /** Sets orbit distance from target (preserves azimuth / elevation). */
  setZoomDistance: (distance: number) => void;
  getZoomDistance: () => number;
  /** Start force layout on the currently uploaded graph (same worker path as `graphForceLayout`). */
  startLayout: () => void;
  /** Stop the running force layout without changing positions. */
  stopLayout: () => void;
  /** Restore the positions captured at the last graph/dataset upload. */
  resetPositions: () => void;
  /**
   * Live node position buffer from the renderer (**`nodeCount × 3`** floats, xyz…).
   * Do not mutate; **`null`** before mount / after dispose.
   */
  getGraphPositions: () => Float32Array | null;
}

const MIN_ORBIT_DISTANCE = 0.5;
const MAX_ORBIT_DISTANCE = 50_000_000;

/** Match {@link OrbitControls} default clamp range. */
export function clampOrbitDistance(distance: number): number {
  if (!Number.isFinite(distance)) return MIN_ORBIT_DISTANCE;
  return Math.min(MAX_ORBIT_DISTANCE, Math.max(MIN_ORBIT_DISTANCE, distance));
}

/** Default auto-rotate angular speed (rad/s), ~4.6°/s. */
export const DEFAULT_AUTO_ROTATE_SPEED = 0.08;

/** Per-node tint callback; closure can carry selection / search state like **`react-force-graph`** **`nodeColor`**. */
export type NexgraphNodeColorFn = (
  ctx: NexgraphNodeColorContext,
) => NexgraphRgb;

/** Context for {@link NexgraphEdgeColorFn} (aligned with ForceGraph **`linkColor`**). */
export type NexgraphEdgeColorContext = {
  edgeIndex: number;
  sourceIndex: number;
  targetIndex: number;
  /** `edgeColorData[edgeIndex]` when {@link NexgraphCanvasProps.edgeColorData} is long enough. */
  data?: unknown;
};

/** Per-edge tint callback; closure can carry selection / match state like **`linkColor`**. */
export type NexgraphEdgeColorFn = (
  ctx: NexgraphEdgeColorContext,
) => NexgraphRgb;

function applyNexgraphNodeColors(
  graph: GraphStore,
  nodeColors: Uint8Array | null | undefined,
  nodeColorFn: NexgraphNodeColorFn | undefined,
  nodeColorData: readonly unknown[] | undefined,
): void {
  const n = graph.nodeCount;
  if (n <= 0) return;

  if (
    nodeColors !== undefined &&
    nodeColors !== null &&
    nodeColors.length >= n * 4
  ) {
    graph.updateColors(nodeColors.subarray(0, n * 4));
    return;
  }

  if (nodeColorFn) {
    const labels = graph.labels;
    const buf = new Uint8Array(n * 4);
    const dataArr = nodeColorData;
    const hasData = dataArr !== undefined && dataArr.length >= n;
    for (let i = 0; i < n; i++) {
      const c = nodeColorFn({
        nodeIndex: i,
        label: labels[i],
        data: hasData ? dataArr[i] : undefined,
      });
      const o = i * 4;
      buf[o] = c[0];
      buf[o + 1] = c[1];
      buf[o + 2] = c[2];
      buf[o + 3] = 255;
    }
    graph.updateColors(buf);
  }
}

function applyNexgraphEdgeColors(
  graph: GraphStore,
  edgeColors: Uint8Array | null | undefined,
  edgeColorFn: NexgraphEdgeColorFn | undefined,
  edgeColorData: readonly unknown[] | undefined,
): void {
  const e = graph.edgeCount;
  if (e <= 0) return;

  if (
    edgeColors !== undefined &&
    edgeColors !== null &&
    edgeColors.length >= e * 4
  ) {
    graph.updateEdgeColors(edgeColors.subarray(0, e * 4));
    return;
  }

  if (edgeColorFn) {
    const idx = graph.edgeIndices;
    const buf = new Uint8Array(e * 4);
    const dataArr = edgeColorData;
    const hasData = dataArr !== undefined && dataArr.length >= e;
    for (let i = 0; i < e; i++) {
      const c = edgeColorFn({
        edgeIndex: i,
        sourceIndex: idx[i * 2]!,
        targetIndex: idx[i * 2 + 1]!,
        data: hasData ? dataArr[i] : undefined,
      });
      const o = i * 4;
      buf[o] = c[0];
      buf[o + 1] = c[1];
      buf[o + 2] = c[2];
      buf[o + 3] = 255;
    }
    graph.updateEdgeColors(buf);
  }
}

/** Stable identity of a label font request (object identity changes every render when passed inline). */
function labelFontKeyOf(font: LabelFontOptions | undefined): string {
  return JSON.stringify([font?.family ?? null, font?.weight ?? null, font?.url ?? null]);
}

/** JSON object passed to {@link parseGraphAsync} (`'json'`), or pre-serialized UTF-8 text. */
export type NexgraphCanvasDataset = GraphJsonDocument | string;

/** Input text for {@link parseGraphAsync} in JSON mode, or `null` to skip loading. */
function datasetPayloadForWorker(
  dataset: NexgraphCanvasDataset | null | undefined,
): string | null {
  if (dataset === undefined || dataset === null) return null;
  if (typeof dataset === 'string') {
    return dataset.trim() === '' ? null : dataset;
  }
  try {
    return JSON.stringify(dataset);
  } catch {
    return null;
  }
}

/**
 * Optional graph payload applied whenever these references change (identity counts — reuse stable buffers).
 * Omit when using **`dataset`** only.
 */
export type NexgraphCanvasGraphProps = {
  positions: Float32Array;
  colors?: Uint8Array;
  sizes?: Float32Array;
  labels?: string[];
  edges: Uint32Array;
  edgeColors?: Uint8Array;
  /**
   * Per-edge scalar weights (**length ≥ edge pair count**) for {@link ForceLayout}
   * when **`graphForceLayout`** is enabled (same order as **`edges`** pairs).
   */
  edgeWeights?: Float32Array;
};

export type NexgraphCanvasProps = Omit<RendererOptions, 'parent' | 'selectionHighlight'> & {
  /**
   * Draw the selection rim on the clicked node (clicks still reach **`onNodeClick`** either way).
   * Unlike {@link RendererOptions.selectionHighlight}, this defaults to **`false`** here.
   * @defaultValue false
   */
  selectionHighlight?: boolean;
  className?: string;
  style?: CSSProperties;
  /**
   * Start the render loop on mount.
   * @defaultValue true
   */
  autoStart?: boolean;
  /**
   * Per-frame draw hook registered with {@link Renderer.setDrawCallback} — use for
   * axes grids or custom overlays without reaching into the renderer in `onReady`.
   */
  onDraw?: DrawCallback | null;
  /**
   * Called once after {@link Renderer} is constructed (after {@link Renderer.start}
   * when `autoStart` is true).
   */
  onReady?: (renderer: Renderer) => void;
  /**
   * JSON graph as a {@link GraphJsonDocument} or **UTF-8 text** for {@link parseGraphAsync} (`'json'` only).
   * Objects are serialized with `JSON.stringify` (fine for small graphs; prefer a **string** from `file.text()`
   * or `fetch().then(r => r.text())` for large files).
   * When set, **`graph`** is ignored.
   */
  dataset?: NexgraphCanvasDataset | null;
  /**
   * When **`dataset`** parses with **`layoutSuggested`**, start {@link ForceLayout} automatically.
   * @defaultValue true
   */
  autoForceLayout?: boolean;
  /**
   * Passed to {@link createForceConfigPreset} when **`autoForceLayout`** runs.
   * @defaultValue 'interoperability'
   */
  forceLayoutPreset?: ForceLayoutPresetId;
  /** Advanced physics overrides merged into the active preset at layout start. */
  forceConfig?: Partial<ForceConfig>;
  /** Scales the preset's target link distance. */
  edgeLengthMultiplier?: number;
  /**
   * Called after **`dataset`** parses successfully (typed arrays are already uploaded).
   */
  onDatasetLoaded?: (result: ParseResult) => void;
  /**
   * Called when **`dataset`** parsing fails.
   */
  onDatasetError?: (error: Error) => void;
  /**
   * Declarative graph: applied after mount and whenever buffer references change.
   * Ignored while **`dataset`** is set.
   */
  graph?: NexgraphCanvasGraphProps | null;
  /**
   * Degree/weight visibility filters applied with core's {@link applyDegreeWeightFilters}
   * after each graph/dataset upload — same semantics as the vanilla playground.
   * Omit the prop to leave visibility untouched; when it is set, `minDegree` and `minWeight`
   * each default to `1` (`Degree ≥ 1`, `Weight ≥ 1`).
   */
  graphFilters?: {
    minDegree?: number;
    minWeight?: number;
    edgeWeights?: Float32Array | null;
  };
  /**
   * When **`true`** and **`graph`** is applied with at least one edge, run {@link ForceLayout}
   * after upload (same worker path as topology-only **`dataset`** loads).
   * Ignored while **`dataset`** is set.
   * @defaultValue false
   */
  graphForceLayout?: boolean;
  /**
   * Called after each physics tick / stabilize while **`graphForceLayout`** is driving layout
   * (after positions are written to the GPU store). Optional — use to snapshot **`positions`**
   * for persistence across **`graph`** updates.
   */
  onGraphLayoutTick?: (positions: Float32Array) => void;
  /**
   * After applying **`dataset`** or **`graph`**, call {@link Renderer.fitToData}.
   * @defaultValue true when **`dataset`** or **`graph`** is set.
   * Independent of **`zoomDistance`** (that prop still sets orbit distance when provided).
   */
  fitGraph?: boolean;
  /**
   * Packed RGBA per node (**`nodeCount × 4`** bytes). Overrides colors from **`dataset`** / **`graph`** when length suffices.
   * Buffer alpha is multiplied with **`nodeOpacity`** in the shader (per-node fade). Prefer **`nodeColor`** plus **`nodeOpacity`** when you only need RGB tints and one global transparency.
   */
  nodeColors?: Uint8Array | null;
  /**
   * Per-node RGB (**0–255**); alpha is always **255** (use **`nodeOpacity`** for transparency).
   * Receives {@link NexgraphNodeColorContext} — same idea as ForceGraph **`nodeColor`**, with optional **`nodeColorData`** for domain rows (e.g. joiner **`GraphNode`** in export order).
   * Ignored when **`nodeColors`** covers all nodes.
   */
  nodeColor?: NexgraphNodeColorFn;
  /**
   * Parallel to node index (**length ≥ node count**); passed as **`ctx.data`** to **`nodeColor`**.
   * Use the same row order as **`dataset`** / **`graph`** nodes (e.g. the source **`nodes`** array you serialized into JSON).
   */
  nodeColorData?: readonly unknown[];
  /**
   * Bump when **`nodeColor`** should re-run but its reference is unchanged (e.g. selection or search).
   * @defaultValue 0
   */
  nodeColorRevision?: number;
  /**
   * Packed RGBA per edge (**`edgeCount × 4`** bytes), same order as **`graph.edges`** / **`dataset`** pairs.
   * Buffer alpha is multiplied with **`edgeOpacity`** in the shader (per-edge fade). Prefer **`linkColor`** plus **`edgeOpacity`** when you only need RGB tints and one global transparency.
   */
  edgeColors?: Uint8Array | null;
  /**
   * Per-edge RGB (**0–255**); alpha is always **255** (use **`edgeOpacity`** for transparency).
   * Receives {@link NexgraphEdgeColorContext} (**`sourceIndex`** / **`targetIndex`** are **`GraphStore`** node indices) — same idea as ForceGraph **`linkColor`**.
   * Optional **`edgeColorData`** passes one payload per edge (same order as **`graph.edges`** pairs / **`dataset`** **`edges`**).
   * Ignored when **`edgeColors`** covers all edges.
   */
  linkColor?: NexgraphEdgeColorFn;
  /**
   * Parallel to edge index (**length ≥ edge count**); passed as **`ctx.data`** to **`linkColor`**.
   */
  edgeColorData?: readonly unknown[];
  /**
   * Bump when **`linkColor`** should re-run but its reference is unchanged.
   * @defaultValue 0
   */
  edgeColorRevision?: number;
  /**
   * Called when the user clicks a node (**context**) or empty canvas (**`null`**).
   * When set, hovered nodes use **`cursor: pointer`**. Omit to disable click handling;
   * hover label tooltip still runs when **`renderer`** is mounted.
   */
  onNodeClick?: (node: NexgraphNodeClickContext | null) => void;
  /**
   * Orbit camera distance from target (clamped). Omitted when **`undefined`** — distance follows user navigation only.
   */
  zoomDistance?: number;
  /**
   * Slowly orbit the camera around **`target`** (adjusts azimuth each frame).
   * @defaultValue false
   */
  autoRotate?: boolean;
  /** Auto-rotate speed in **radians per second**. @defaultValue {@link DEFAULT_AUTO_ROTATE_SPEED} */
  autoRotateSpeed?: number;
  /**
   * When **`false`**, pointer orbit / pan / zoom are disabled (canvas still paints).
   * @defaultValue true
   */
  enableNavigationControls?: boolean;
  /**
   * Bump when **`onNodeClick`** should see fresh **`nodeColorData`** but its reference is unchanged.
   * @defaultValue 0
   */
  nodeInteractionRevision?: number;
};

/**
 * Mounts a {@link Renderer} into a container `div` (full-size canvas).
 * Dispose runs on unmount.
 *
 * Props mirror {@link RendererOptions} (except **`parent`**, which is internal; **`selectionHighlight`**
 * defaults to **`false`** here). All options except **`contextOptions`** stay in sync after mount —
 * **`labelFont`** changes go through {@link Renderer.setLabelFont}, **`nodeDragMode`** through
 * {@link Renderer.setNodeDragMode}. **`contextOptions`** only apply when the WebGL context is
 * created; to change them, remount (e.g. put a React **`key`** on **`NexgraphCanvas`**).
 *
 * Pass **`dataset`** as JSON **text** (e.g. `.json` file contents) or a **serializable graph object**
 * ({@link parseGraphAsync}, JSON only). For typed GPU buffers, use **`graph`** instead (ignored while **`dataset`** is set).
 * Topology-only JSON yields **`layoutSuggested`** — {@link ForceLayout} starts automatically unless **`autoForceLayout`** is false.
 * With **`graph`** only, set **`graphForceLayout`** to run the same simulation after buffer upload (optional **`graph.edgeWeights`**).
 * Use **`onReady`** when you need the {@link Renderer} instance (picking, custom loops, etc.).
 * Optional **`nodeColors`** / **`nodeColor`** / **`nodeColorData`** / **`nodeColorRevision`** drive per-node tint after load; **`edgeColors`** / **`linkColor`** / **`edgeColorData`** / **`edgeColorRevision`** do the same for edges (callbacks mirror ForceGraph **`nodeColor`** / **`linkColor`**). Transparency uses **`nodeOpacity`** / **`edgeOpacity`** (global).
 */
export const NexgraphCanvas = forwardRef<
  NexgraphCanvasHandle,
  NexgraphCanvasProps
>(function NexgraphCanvas(props, ref): ReactElement {
  const {
    className,
    style,
    autoStart = true,
    onDraw,
    onReady,
    graph,
    graphFilters,
    graphForceLayout = false,
    onGraphLayoutTick,
    fitGraph,
    dataset,
    onDatasetLoaded,
    onDatasetError,
    autoForceLayout,
    forceLayoutPreset,
    forceConfig,
    edgeLengthMultiplier,
    nodeColors,
    nodeColor,
    nodeColorData,
    nodeColorRevision = 0,
    edgeColors,
    linkColor,
    edgeColorData,
    edgeColorRevision = 0,
    pixelRatioCap,
    contextOptions,
    showOverlay,
    lod,
    nodeSizeMultiplier,
    maxVisibleLabels,
    labelFont,
    labelOutlineColor,
    labelOutlineWidth,
    edgeOpacity,
    edgeWidth,
    nodeOpacity,
    backgroundColor,
    onNodeClick,
    zoomDistance,
    autoRotate = false,
    autoRotateSpeed = DEFAULT_AUTO_ROTATE_SPEED,
    enableNavigationControls = true,
    nodeInteractionRevision = 0,
    selectionHighlight = false,
    nodeDragMode = 'off',
  } = props;

  const hostRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<Renderer | null>(null);
  const [renderer, setRenderer] = useState<Renderer | null>(null);
  const onDrawRef = useRef<DrawCallback | null>(null);

  useEffect(() => {
    onDrawRef.current = onDraw ?? null;
  });

  useEffect(() => {
    if (!renderer) return;
    renderer.setDrawCallback((gl, camera, dt) => {
      onDrawRef.current?.(gl, camera, dt);
    });
    return () => renderer.setDrawCallback(null);
  }, [renderer]);
  const onReadyRef = useRef(onReady);
  onReadyRef.current = onReady;

  const onDatasetLoadedRef = useRef(onDatasetLoaded);
  onDatasetLoadedRef.current = onDatasetLoaded;
  const onDatasetErrorRef = useRef(onDatasetError);
  onDatasetErrorRef.current = onDatasetError;

  const onNodeClickRef = useRef(onNodeClick);
  onNodeClickRef.current = onNodeClick;

  const onGraphLayoutTickRef = useRef(onGraphLayoutTick);
  onGraphLayoutTickRef.current = onGraphLayoutTick;

  const [hoverTip, setHoverTip] = useState<{
    text: string;
    x: number;
    y: number;
  } | null>(null);
  const pointerClientRef = useRef({ x: 0, y: 0 });

  const nodeColorsRef = useRef(nodeColors);
  nodeColorsRef.current = nodeColors;
  const nodeColorFnRef = useRef(nodeColor);
  nodeColorFnRef.current = nodeColor;
  const nodeColorDataRef = useRef(nodeColorData);
  nodeColorDataRef.current = nodeColorData;

  const edgeColorsRef = useRef(edgeColors);
  edgeColorsRef.current = edgeColors;
  const edgeColorFnRef = useRef(linkColor);
  edgeColorFnRef.current = linkColor;
  const edgeColorDataRef = useRef(edgeColorData);
  edgeColorDataRef.current = edgeColorData;

  const layoutOptsRef = useRef({
    auto: true as boolean,
    preset: 'interoperability' as ForceLayoutPresetId,
  });
  layoutOptsRef.current = {
    auto: autoForceLayout !== false,
    preset: forceLayoutPreset ?? 'interoperability',
  };
  const graphFiltersRef = useRef(graphFilters);
  graphFiltersRef.current = graphFilters;
  const initialPositionsRef = useRef<Float32Array | null>(null);
  const layoutWeightsRef = useRef<Float32Array | undefined>(undefined);

  const forceConfigRef = useRef(forceConfig);
  forceConfigRef.current = forceConfig;
  const physicsSignature =
    JSON.stringify(forceConfig ?? {}) +
    '|' +
    (forceLayoutPreset ?? 'interoperability');
  const lastPhysicsSignatureRef = useRef(physicsSignature);
  const edgeLengthRef = useRef(edgeLengthMultiplier);
  edgeLengthRef.current = edgeLengthMultiplier;

  const datasetPayload = datasetPayloadForWorker(dataset);
  const forceLayoutRef = useRef<ForceLayout | null>(null);
  /** Which label font each renderer instance was last given (constructor or `setLabelFont`). */
  const appliedLabelFontRef = useRef<{ renderer: Renderer; key: string } | null>(null);

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;

    const forceLayout = new ForceLayout();
    forceLayout.edgeLengthMultiplier = edgeLengthRef.current ?? 1;
    forceLayoutRef.current = forceLayout;

    const r = new Renderer({
      parent: el,
      pixelRatioCap,
      contextOptions,
      showOverlay,
      lod,
      nodeSizeMultiplier,
      maxVisibleLabels,
      labelFont,
      labelOutlineColor,
      labelOutlineWidth,
      edgeOpacity,
      edgeWidth,
      nodeOpacity,
      backgroundColor,
      selectionHighlight,
      nodeDragMode,
    });

    appliedLabelFontRef.current = { renderer: r, key: labelFontKeyOf(labelFont) };

    r.setNodeDragPinCallback((indices, pinned, positions) =>
      forceLayout.setPinned(indices, pinned, positions),
    );

    forceLayout.onTick = (positions) => {
      r.graph.updatePositions(positions);
      onGraphLayoutTickRef.current?.(positions);
    };
    forceLayout.onStabilized = (positions, _iteration, viewTarget) => {
      r.graph.updatePositions(positions);
      onGraphLayoutTickRef.current?.(positions);
      // Only set when recenterOnFinish is on and nodes are pinned (positions stay put, so the camera follows).
      if (viewTarget) r.setViewTarget(viewTarget);
      // Do not call fitToData here — auto force layout must not move zoom / orbit target.
    };

    setRenderer(r);
    if (autoStart) r.start();
    onReadyRef.current?.(r);

    return () => {
      forceLayout.dispose();
      forceLayoutRef.current = null;
      setRenderer(null);
      r.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- mount snapshot; contextOptions fixed until remount.
  }, []);

  useEffect(() => {
    if (!renderer) return;
    renderer.edgeOpacity = clampEdgeOpacity(edgeOpacity ?? 1);
    renderer.edgeWidth = clampEdgeWidth(edgeWidth ?? DEFAULT_EDGE_WIDTH);
    renderer.nodeOpacity = clampNodeOpacity(nodeOpacity ?? 1);
    renderer.backgroundColor = backgroundColor;
    renderer.nodeSizeMultiplier = clampPresentationScale(
      nodeSizeMultiplier ?? 1,
    );
    renderer.maxVisibleLabels = clampVisibleLabelCount(
      maxVisibleLabels ?? MAX_VISIBLE_LABELS_UNLIMITED,
    );
    renderer.labelOutlineColor = labelOutlineColor ?? [0, 0, 0, 0.85];
    renderer.labelOutlineWidth = labelOutlineWidth ?? DEFAULT_LABEL_OUTLINE_WIDTH;
    renderer.setPixelRatioCap(pixelRatioCap ?? 2);
    renderer.setShowOverlay(showOverlay === true);
    renderer.lod.applySettings(lod);
    renderer.controls.enabled = enableNavigationControls !== false;
    renderer.selectionHighlight = selectionHighlight;
  }, [
    renderer,
    edgeOpacity,
    edgeWidth,
    nodeOpacity,
    backgroundColor,
    nodeSizeMultiplier,
    maxVisibleLabels,
    labelOutlineColor,
    labelOutlineWidth,
    pixelRatioCap,
    showOverlay,
    lod,
    enableNavigationControls,
    selectionHighlight,
  ]);

  useEffect(() => {
    if (!renderer) return;
    renderer.setNodeDragMode(nodeDragMode);
  }, [renderer, nodeDragMode]);

  // A renderer gets its first font from the constructor; any other font requested for that
  // instance (a prop change, or a remount whose props moved on) goes through setLabelFont.
  const labelFontKey = labelFontKeyOf(labelFont);
  useEffect(() => {
    if (!renderer) return;
    const applied = appliedLabelFontRef.current;
    if (applied?.renderer === renderer && applied.key === labelFontKey) return;
    appliedLabelFontRef.current = { renderer, key: labelFontKey };
    void renderer.setLabelFont(labelFont);
    // labelFont is represented by labelFontKey.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [renderer, labelFontKey]);

  useEffect(() => {
    rendererRef.current = renderer;
  }, [renderer]);

  useEffect(() => {
    if (!renderer || zoomDistance === undefined) return;
    renderer.camera.state.distance = clampOrbitDistance(zoomDistance);
  }, [renderer, zoomDistance]);

  useEffect(() => {
    if (!renderer || !autoRotate) return;
    let raf = 0;
    let last = performance.now();
    const speed =
      typeof autoRotateSpeed === 'number' && Number.isFinite(autoRotateSpeed)
        ? autoRotateSpeed
        : DEFAULT_AUTO_ROTATE_SPEED;
    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      renderer.camera.state.azimuth += speed * dt;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [renderer, autoRotate, autoRotateSpeed]);

  function startLayoutNow(): void {
    const r = rendererRef.current;
    const layout = forceLayoutRef.current;
    if (!r || !layout || r.graph.nodeCount === 0 || r.graph.edgeCount === 0) {
      return;
    }
    layout.start(
      r.graph.positions,
      r.graph.edgeIndices,
      r.graph.nodeCount,
      r.graph.edgeCount,
      {
        ...createForceConfigPreset(layoutOptsRef.current.preset),
        ...forceConfigRef.current,
      },
      layoutWeightsRef.current,
    );
  }

  useEffect(() => {
    if (!renderer || lastPhysicsSignatureRef.current === physicsSignature) {
      return;
    }
    lastPhysicsSignatureRef.current = physicsSignature;
    const layout = forceLayoutRef.current;
    if (!layout) return;
    if (layout.running) {
      layout.configure(forceConfigRef.current ?? {});
      return;
    }
    const timer = setTimeout(startLayoutNow, 250);
    return () => clearTimeout(timer);
  }, [renderer, physicsSignature]);

  useImperativeHandle(
    ref,
    () => ({
      zoomToFit: () => {
        rendererRef.current?.fitToData();
      },
      setZoomDistance: (distance: number) => {
        const r = rendererRef.current;
        if (!r) return;
        r.camera.state.distance = clampOrbitDistance(distance);
      },
      getZoomDistance: () => rendererRef.current?.camera.state.distance ?? 0,
      startLayout: () => startLayoutNow(),
      stopLayout: () => forceLayoutRef.current?.stop(),
      resetPositions: () => {
        const r = rendererRef.current;
        const snapshot = initialPositionsRef.current;
        if (!r || !snapshot || snapshot.length !== r.graph.nodeCount * 3) return;
        forceLayoutRef.current?.stop();
        r.graph.updatePositions(new Float32Array(snapshot));
      },
      getGraphPositions: () => rendererRef.current?.graph.positions ?? null,
    }),
    [],
  );

  useEffect(() => {
    if (!renderer) return;
    const canvas = renderer.canvas;
    const graph = renderer.graph;

    const move = (e: PointerEvent) => {
      pointerClientRef.current = { x: e.clientX, y: e.clientY };
    };
    canvas.addEventListener('pointermove', move);

    const clickCtx = (idx: number | null): NexgraphNodeClickContext | null => {
      if (idx === null) return null;
      const n = graph.nodeCount;
      const dataArr = nodeColorDataRef.current;
      const hasData = dataArr !== undefined && dataArr.length >= n;
      return {
        nodeIndex: idx,
        label: graph.labels[idx],
        data: hasData ? dataArr[idx] : undefined,
      };
    };

    renderer.picking.setCallbacks({
      onHover: (idx) => {
        canvas.style.cursor =
          idx !== null && onNodeClickRef.current ? 'pointer' : 'default';
        const { x, y } = pointerClientRef.current;
        if (idx === null) {
          setHoverTip(null);
          return;
        }
        const lab = graph.labels[idx];
        if (typeof lab === 'string' && lab.trim() !== '') {
          setHoverTip({ text: lab, x, y });
        } else {
          setHoverTip(null);
        }
      },
      onSelect: (idx) => {
        onNodeClickRef.current?.(clickCtx(idx));
      },
    });

    return () => {
      canvas.removeEventListener('pointermove', move);
      renderer.picking.setCallbacks({});
      canvas.style.cursor = '';
      setHoverTip(null);
    };
  }, [renderer, nodeInteractionRevision]);

  const shouldFitAfterLoad = fitGraph !== undefined ? fitGraph : true;

  useEffect(() => {
    if (!renderer || datasetPayload !== null) return;
    if (graph === undefined || graph === null) {
      forceLayoutRef.current?.stop();
      return;
    }
    forceLayoutRef.current?.stop();
    const g = graph;
    const carried = carryLayoutPositions(
      renderer.graph.labels,
      renderer.graph.positions.subarray(0, renderer.graph.nodeCount * 3),
      g.labels ?? [],
      g.positions,
    );
    renderer.graph.setNodes(carried, g.colors, g.sizes, g.labels);
    renderer.graph.setEdges(g.edges, g.edgeColors);
    initialPositionsRef.current = carried.slice();
    layoutWeightsRef.current =
      g.edgeWeights && g.edgeWeights.length >= renderer.graph.edgeCount
        ? g.edgeWeights
        : undefined;
    applyNexgraphNodeColors(
      renderer.graph,
      nodeColorsRef.current,
      nodeColorFnRef.current,
      nodeColorDataRef.current,
    );
    applyNexgraphEdgeColors(
      renderer.graph,
      edgeColorsRef.current,
      edgeColorFnRef.current,
      edgeColorDataRef.current,
    );
    const filters = graphFiltersRef.current;
    if (filters) {
      applyDegreeWeightFilters(
        renderer.graph,
        filters.edgeWeights ?? null,
        filters.minDegree ?? 1,
        filters.minWeight ?? 1,
      );
    }
    if (shouldFitAfterLoad) renderer.fitToData();

    const runGraphPhysics =
      graphForceLayout &&
      renderer.graph.edgeCount > 0 &&
      renderer.graph.nodeCount > 0;
    if (runGraphPhysics) {
      const weights =
        g.edgeWeights && g.edgeWeights.length >= renderer.graph.edgeCount
          ? g.edgeWeights
          : undefined;
      const preset = layoutOptsRef.current.preset;
      forceLayoutRef.current?.start(
        renderer.graph.positions,
        renderer.graph.edgeIndices,
        renderer.graph.nodeCount,
        renderer.graph.edgeCount,
        {
          ...createForceConfigPreset(preset),
          ...forceConfigRef.current,
        },
        weights,
      );
    }
  }, [
    renderer,
    datasetPayload,
    graph?.positions,
    graph?.edges,
    graph?.colors,
    graph?.sizes,
    graph?.labels,
    graph?.edgeColors,
    graph?.edgeWeights,
    graphForceLayout,
    forceLayoutPreset,
    fitGraph,
  ]);

  useEffect(() => {
    if (!renderer) return;

    if (datasetPayload === null) {
      return;
    }

    forceLayoutRef.current?.stop();

    let cancelled = false;
    const fitAfterThisDatasetLoad = fitGraph !== undefined ? fitGraph : true;

    void (async () => {
      try {
        const result = await parseGraphAsync('json', datasetPayload);
        if (cancelled) return;

        if (result.nodeCount > 0) {
          const carried = carryLayoutPositions(
            renderer.graph.labels,
            renderer.graph.positions.subarray(0, renderer.graph.nodeCount * 3),
            result.labels ?? [],
            result.positions,
          );
          renderer.graph.setNodes(
            carried,
            result.colors,
            result.sizes,
            result.labels,
          );
        }
        if (result.edgeCount > 0) {
          renderer.graph.setEdges(result.edgeIndices);
        }
        initialPositionsRef.current = renderer.graph.positions
          .subarray(0, result.nodeCount * 3)
          .slice();
        layoutWeightsRef.current =
          result.edgeWeights && result.edgeWeights.length >= result.edgeCount
            ? result.edgeWeights
            : undefined;

        const filters = graphFiltersRef.current;
        if (filters) {
          applyDegreeWeightFilters(
            renderer.graph,
            filters.edgeWeights ?? result.edgeWeights ?? null,
            filters.minDegree ?? 1,
            filters.minWeight ?? 1,
          );
        }

        onDatasetLoadedRef.current?.(result);

        const opts = layoutOptsRef.current;
        const runAutoLayout =
          opts.auto &&
          result.layoutSuggested === true &&
          result.nodeCount > 0 &&
          result.edgeCount > 0;

        if (runAutoLayout) {
          const weights =
            result.edgeWeights && result.edgeWeights.length >= result.edgeCount
              ? result.edgeWeights
              : undefined;
          forceLayoutRef.current?.start(
            renderer.graph.positions,
            renderer.graph.edgeIndices,
            renderer.graph.nodeCount,
            renderer.graph.edgeCount,
            {
              ...createForceConfigPreset(opts.preset),
              ...forceConfigRef.current,
            },
            weights,
          );
        } else {
          forceLayoutRef.current?.stop();
          if (fitAfterThisDatasetLoad) renderer.fitToData();
        }

        applyNexgraphNodeColors(
          renderer.graph,
          nodeColorsRef.current,
          nodeColorFnRef.current,
          nodeColorDataRef.current,
        );
        applyNexgraphEdgeColors(
          renderer.graph,
          edgeColorsRef.current,
          edgeColorFnRef.current,
          edgeColorDataRef.current,
        );
      } catch (err) {
        if (cancelled) return;
        forceLayoutRef.current?.stop();
        const error = err instanceof Error ? err : new Error(String(err));
        onDatasetErrorRef.current?.(error);
      }
    })();

    return () => {
      cancelled = true;
      forceLayoutRef.current?.stop();
    };
  }, [renderer, datasetPayload, fitGraph]);

  useEffect(() => {
    if (!renderer || renderer.graph.nodeCount === 0) return;
    applyNexgraphNodeColors(
      renderer.graph,
      nodeColorsRef.current,
      nodeColorFnRef.current,
      nodeColorDataRef.current,
    );
  }, [
    renderer,
    nodeColorRevision,
    nodeColors,
    nodeColor,
    nodeColorData,
    datasetPayload,
    graph?.positions,
    graph?.edges,
  ]);

  useEffect(() => {
    if (!renderer || renderer.graph.edgeCount === 0) return;
    applyNexgraphEdgeColors(
      renderer.graph,
      edgeColorsRef.current,
      edgeColorFnRef.current,
      edgeColorDataRef.current,
    );
  }, [
    renderer,
    edgeColorRevision,
    edgeColors,
    linkColor,
    edgeColorData,
    datasetPayload,
    graph?.positions,
    graph?.edges,
  ]);

  return (
    <div
      ref={hostRef}
      className={className}
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        ...style,
      }}
    >
      {hoverTip ? (
        <div
          role='tooltip'
          style={{
            position: 'fixed',
            left: hoverTip.x + 14,
            top: hoverTip.y + 14,
            zIndex: 100,
            pointerEvents: 'none',
            maxWidth: 280,
            padding: '6px 10px',
            borderRadius: 6,
            fontSize: 12,
            lineHeight: 1.35,
            background: 'rgba(15, 18, 23, 0.92)',
            color: '#e4e4e8',
            border: '1px solid rgba(255,255,255,0.08)',
            boxShadow: '0 4px 24px rgba(0,0,0,0.35)',
          }}
        >
          {hoverTip.text}
        </div>
      ) : null}
    </div>
  );
});

NexgraphCanvas.displayName = 'NexgraphCanvas';
