# Nexgraph — package roles & app integration

**Package integration guide.** For the public API see the [core](../packages/core/README.md) and [react](../packages/react/README.md) READMEs. Project overview: [../README.md](../README.md).

This repo is an npm workspace monorepo. **`@nexgraph/core`** is the engine; **`@nexgraph/react`** ships **`NexgraphCanvas`**.

## `@nexgraph/core`

**Role:** Framework-agnostic **WebGL2** graph visualization and **force-directed layout** for large graphs.

### Rendering & scene

- **`Renderer`** — Owns the canvas, **`GraphStore`** (GPU-backed positions, sizes, colors, edges, labels), orbit **`Camera`** / **`OrbitControls`**, frustum chunking, edges, instanced node billboards, optional SDF **labels**, LOD (**`LODController`**), optional **`DebugOverlay`**.
- **`Camera` / `OrbitControls`** — Left-drag rotates (azimuth / elevation); right-drag or Shift-drag pans by moving the orbit **look-at target** in world space; wheel zooms **distance**. The camera is **not** continuously locked to the graph centroid — use **`fitToData()`** when you want framing centered on the current layout.
- **`fitToData()`** — Sets orbit **target** to the node centroid and **distance** from the bounding radius (no-op if there are zero nodes).
- **Label font** — SDF atlas; default is the bundled **Ubuntu Medium**, loaded lazily as a WOFF2 `FontFace` (no CSP `font-src` required). Options, supersede rules and fallbacks: [core README](../packages/core/README.md#label-font).
- **Options and setters** — Full `RendererOptions` table and every setter: [core README](../packages/core/README.md#renderer-options).
- **`setDrawCallback`** / **`setBeforeFrameCallback`** — Optional hooks for extra draws after the built-in passes and for work between **`Camera.update`** and scene draws (for example, layout smoothing).

### Graph data

- **`GraphStore`** — `setNodes` / `setEdges`, partial **`updatePositions`** / **`updateSizes`**, visibility masks.
- **`parseGraphAsync`** — Worker-based JSON/CSV ingest into **`ParseResult`** (positions, topology, optional weights, layout hints).
- **`carryLayoutPositions`** — Preserve settled world positions across a refetch by matching node labels.
- **`computeNodeDegrees`** / **`degreeCentrality`** — Degree counts and normalized centrality from flat edge arrays.

### Layout

- **`ForceLayout`** — Runs **`ForceWorker`** (Barnes–Hut-style repulsion + configurable links + cooling **`alpha`**). **`start`** / **`configure`** / **`stop`** / **`dispose`**, plus **`setPinned`** / **`pin`** / **`unpin`** (hold nodes at fixed positions while the rest keeps moving).
- **`FORCE_LAYOUT_DEFAULTS`**, **`createForceConfigPreset`** (`interoperability` | `stability`), and typed **`ForceConfig`** knobs (theta, link modes, integration order, edge-weight influence, etc.).
- **`ForceConfig.collisionRadius`** — Optional minimum node separation (`0` disables it).
- **`ForceSimulation`** — Worker-free simulation core used by the worker; useful for deterministic tests and benchmarks.
- **`suggestedNodeSizeMultiplierFromLayout`**, **`typicalStoredRadius`**, **`axisAlignedExtent`** — Helpers for scaling billboard radii from layout extent + density.

### Interaction

- **`PickingSystem`** — CPU ray-vs-sphere hover/select against billboard-sized nodes (no GPU readback). An experimental GPU ID-buffer **`PickRenderer`** is exported for custom renderers.
- **Node drag** — Recipe for `nodeDragMode`, `setNodeDragPinCallback` and `viewTarget` when `recenterOnFinish` is on: [core README](../packages/core/README.md#dragging-nodes). `NexgraphCanvas` does this wiring itself.

### Filters & utilities

- **`applyDegreeWeightFilters`** — Degree / incident-weight thresholds on visibility.

### Advanced exports

Lower-level pieces (**`NodeRenderer`**, **`EdgeRenderer`**, **`LabelRenderer`**, GL helpers, **`ChunkIndex`**) are exported for custom renderers; treat them as **less stable** than the primary API surface documented in `packages/core/src/index.ts`.

**Dependency shape:** No React. Consumers only need a DOM mount element (or `OffscreenCanvas` patterns if you adapt the renderer glue).

---

## `@nexgraph/react`

**Role:** Thin React layer over **`@nexgraph/core`** — lifecycle-safe **`Renderer`** mounting and declarative **`dataset`** / **`graph`** props.

### Current state

- **`NexgraphCanvas`** — Lifecycle-safe `Renderer` mount (`dispose()` on unmount). Accepts every `RendererOptions` field except `parent`, with the same defaults. React-specific props (`dataset`, `graph`, the ref handle, colour callbacks, …), sync rules and the compact prop table: [react README](../packages/react/README.md#api).

Build output: **`npm run build --workspace=@nexgraph/react`** → **`dist/`** (ESM + `.d.ts`). **`peerDependencies`**: **`react`**, **`react-dom`** (^18 / ^19).

### Roadmap

| Piece                              | Purpose                                                                                                                                                                                                     |
| ---------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **`useCamera`** / **`usePicking`** | Narrow hooks around **`renderer.camera`** / **`renderer.picking`**                                                                                                                                          |
| **`useForceLayout`**               | Wrap **`ForceLayout`**: start/stop from effects; expose running state + callbacks.                                                                                                                          |
| **More tests**                     | Mount/prop-sync tests exist (`vitest` + `jsdom`, `NexgraphCanvas.test.tsx`); extend to data loading and the ref handle                                                                                      |

Heavy logic stays in **`@nexgraph/core`**.

---

## How implementation in an app looks

Below are two sketches: **vanilla TypeScript** (matches core’s design today) and **React** via **`@nexgraph/react`**.

### 1. Vanilla TypeScript / bundler of choice

Minimal integration steps:

1. **Mount DOM** — Create or select a container `HTMLElement` (full viewport or panel).
2. **Instantiate** — `new Renderer({ parent, nodeSizeMultiplier?, edgeOpacity?, maxVisibleLabels? })`.
3. **Load graph** — Either:
   - **`renderer.graph.setNodes` / `setEdges`** from your data model, or
   - **`parseGraphAsync('json' | 'csv', text)`** then assign results into **`GraphStore`**.
4. **Start loop** — `renderer.start()` (internally `requestAnimationFrame`).
5. **Optional layout** — `new ForceLayout()`, **`start(...)`** with current **`positions`** / **`edgeIndices`** / counts / **`ForceConfig`**, wire **`onTick`** → **`graph.updatePositions`**, **`onStabilized`** → snapshot framing / UI state.
6. **Optional picking** — `renderer.picking.setCallbacks({ onHover, onSelect })`.
7. **Teardown** — `forceLayout.dispose()`, `renderer.dispose()` on route change or unmount.

Pseudo-structure (abbreviated):

```ts
import { Renderer, ForceLayout, parseGraphAsync } from '@nexgraph/core';

const mount = document.getElementById('app')!;
const renderer = new Renderer({ parent: mount });
const layout = new ForceLayout();

layout.onTick = (positions) => {
  renderer.graph.updatePositions(positions);
};
layout.onStabilized = (positions) => {
  renderer.graph.updatePositions(positions);
  renderer.fitToData();
};

async function loadJson(text: string) {
  const r = await parseGraphAsync('json', text);
  if (r.nodeCount > 0)
    renderer.graph.setNodes(r.positions, undefined, undefined, r.labels);
  if (r.edgeCount > 0) renderer.graph.setEdges(r.edgeIndices);
  renderer.fitToData();
}

renderer.start();
```

Your app adds **data fetching**, **auth**, **routing**, and **UI** around this spine.

### 2. React (`@nexgraph/react`)

```tsx
import { NexgraphCanvas } from '@nexgraph/react';

const graphJson = {
  labels: ['a', 'b'],
  edges: [{ source: 0, target: 1 }],
  nodeCount: 2,
};

function GraphScene() {
  return (
    <NexgraphCanvas
      dataset={graphJson}
      onReady={(r) => r.fitToData()}
      showOverlay={false}
    />
  );
}
```

**Alternatively**, mount **`Renderer`** yourself from **`useEffect`** (same lifecycle **`NexgraphCanvas`** performs internally):

```tsx
import { useEffect, useRef } from 'react';
import { Renderer } from '@nexgraph/core';

export function GraphView() {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;

    const renderer = new Renderer({ parent: el });
    renderer.start();

    return () => {
      renderer.dispose();
    };
  }, []);

  return <div ref={hostRef} style={{ width: '100%', height: '100%' }} />;
}
```

When **`@nexgraph/react`** grows (narrow hooks, tests), prefer **`NexgraphCanvas`** over duplicating mount boilerplate where props suffice.

### 3. Practical notes

- **Threading:** Parsing and force simulation use **workers**; avoid blocking the main thread with huge synchronous transforms before handing data to **`GraphStore`**.
- **Memory:** Edge/node counts in the millions require LOD (**edge budget**, progressive chunks).
- **Layout stopping:** Simulation stops when **`alpha`** cools below **`alphaMin`**, kinetic energy is below the quiet threshold, or **`maxIterations`** is reached (defaults live on **`FORCE_LAYOUT_DEFAULTS`** / **`ForceWorker`**).

---

## Related docs

| Doc                                  | Role                                   |
| ------------------------------------ | -------------------------------------- |
| [../README.md](../README.md)         | Project overview                       |
| [core](../packages/core/README.md)   | `@nexgraph/core` npm page              |
| [react](../packages/react/README.md) | `@nexgraph/react` npm page             |
| `packages/core/src/index.ts`         | Public exports                         |
| `packages/react/src/`                | **`NexgraphCanvas`**                   |
