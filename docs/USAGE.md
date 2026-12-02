# Nexgraph — package roles & app integration

**Package integration guide.** For minimal npm usage see [core](../packages/core/README.md) and [react](../packages/react/README.md). Project overview: [../README.md](../README.md).

This repo is an npm workspace monorepo. **`@nexgraph/core`** is the engine; **`@nexgraph/demo`** is the vanilla reference app; **`apps/react-demo`** is a **React + Vite** sample; **`@nexgraph/react`** ships **`NexgraphCanvas`** (see below).

## Runnable examples

Each demo app also hosts ten focused example pages, mirrored across core and React:

| Example                    | Core (port 5140)               | React (port 5141)              |
| -------------------------- | ------------------------------ | ------------------------------ |
| Typed buffers + orbit      | `examples/basic.html`          | `examples/basic.html`          |
| Force layout (worker)      | `examples/force-layout.html`   | `examples/force-layout.html`   |
| Label budget (interactive) | `examples/labels-picking.html` | `examples/labels-picking.html` |
| DNA helix (figure)         | `examples/dna-helix.html`      | `examples/dna-helix.html`      |
| Spiral galaxy (figure)     | `examples/galaxy.html`         | `examples/galaxy.html`         |
| Lorenz attractor           | `examples/lorenz.html`         | `examples/lorenz.html`         |
| Torus knot                 | `examples/torus-knot.html`     | `examples/torus-knot.html`     |
| Hub network (degree)       | `examples/hubs.html`           | `examples/hubs.html`           |
| GPU galaxy (500k)          | `examples/gpu-stress.html`     | `examples/gpu-stress.html`     |
| Chaos bloom (500k)         | `examples/chaos-bloom.html`    | `examples/chaos-bloom.html`    |

The **full playgrounds** (control panel, file load, presets, filters, LOD) are at `/` of each app: locally `http://localhost:5140/` and `http://localhost:5141/`, hosted at `/core/` and `/react/`.

Start with `npm run dev` or `npm run dev:react-demo` and open the page under `/examples/`. The source for each example lives in `src/examples/` inside the corresponding app.

---

## `@nexgraph/core`

**Role:** Framework-agnostic **WebGL2** graph visualization and **force-directed layout** for large graphs.

### Rendering & scene

- **`Renderer`** — Owns the canvas, **`GraphStore`** (GPU-backed positions, sizes, colors, edges, labels), orbit **`Camera`** / **`OrbitControls`**, frustum chunking, edges, instanced node billboards, optional SDF **labels**, LOD (**`LODController`**), optional **`DebugOverlay`**.
- **`Camera` / `OrbitControls`** — Left-drag rotates (azimuth / elevation); right-drag or Shift-drag pans by moving the orbit **look-at target** in world space; wheel zooms **distance**. The camera is **not** continuously locked to the graph centroid — use **`fitToData()`** when you want framing centered on the current layout.
- **`fitToData()`** — Sets orbit **target** to the node centroid and **distance** from the bounding radius (no-op if there are zero nodes).
- **Label font** — Labels are SDF glyphs from an atlas rasterised with Canvas2D. The default is the bundled **Ubuntu Medium** (Latin subset, base64 WOFF2 loaded lazily as its own chunk and registered through `FontFace`, so it does not depend on CSP `font-src`); a system sans-serif draws the labels until it is ready, then the atlas is rebuilt. `RendererOptions.labelFont` / `renderer.setLabelFont({ family, weight?, url? })` pick another font: a system family, a family declared by the page's `@font-face`, or a font file `url` (`woff2` / `woff` / `ttf` / `otf`); `setLabelFont()` with no argument restores the default. A later call supersedes one still loading, and loading another `url` for a family/weight that already has one replaces the earlier file. Unknown or failed fonts fall back to the sans-serif stack. Only printable ASCII is in the atlas. The halo around each letter is set with `labelOutlineColor` / `labelOutlineWidth`. Ubuntu is under the Ubuntu Font Licence 1.0 (`packages/core/licenses`).
- **Options and setters** — The full `RendererOptions` table and every setter (`setViewTarget`, `setLabelsVisible`, `setNodeDragMode`, `setPixelRatioCap`, `setShowOverlay`, `lod.applySettings`, …) are documented in the [core README](../packages/core/README.md#renderer-options).
- **`setDrawCallback`** / **`setBeforeFrameCallback`** — Optional hooks for extra draws after the built-in passes and for work between **`Camera.update`** and scene draws (the demo uses **`setBeforeFrameCallback`** for layout smoothing); see **`apps/demo/src/main.ts`**.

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
- **Node drag** — `RendererOptions.nodeDragMode` (`off` | `pin` | `snapBack`) enables `NodeDragController`; `ForceLayout.setPinned` / `pin` / `unpin` keep dragged nodes fixed in physics; connect them with `renderer.setNodeDragPinCallback((indices, pinned, positions) => layout.setPinned(indices, pinned, positions))` (`NexgraphCanvas` does this itself). With `recenterOnFinish` on and nodes pinned, positions are not shifted; `onStabilized` receives a third `viewTarget` argument (the node centroid) to pass to `renderer.setViewTarget()`.

### Filters & utilities

- **`applyDegreeWeightFilters`** — Demo-style degree / incident-weight thresholds on visibility.

### Advanced exports

Lower-level pieces (**`NodeRenderer`**, **`EdgeRenderer`**, **`LabelRenderer`**, GL helpers, **`ChunkIndex`**) are exported for custom renderers; treat them as **less stable** than the primary API surface documented in `packages/core/src/index.ts`.

**Dependency shape:** No React. Consumers only need a DOM mount element (or `OffscreenCanvas` patterns if you adapt the renderer glue).

---

## `@nexgraph/demo`

**Role:** **Vite + TypeScript** sandbox that demonstrates **how to wire core** for interactive exploration — not a separate library.

### What it contains

- **`apps/demo/src/main.ts`** — Single entry: constructs **`Renderer`**, **`ForceLayout`**, hooks **`onTick` / `onStabilized`**, loads presets / files / URLs, exports JSON, manages physics fingerprints, dataset position snapshots, **`Reset`**, debounced physics restarts seeded from load positions, graph filters, LOD toggles, optional axes grid (`graphCentroidXYZ` + **`AxesGrid.draw(..., gridOrigin)`**) etc.
- **`apps/demo/src/examples/*.ts`** — Ten focused example pages (one module each), with their HTML entries under `apps/demo/examples/`.
- **`packages/demo-kit/src/`** (shared with the React demo, repo-private) — **`AxesGrid.ts`** (reference-only grid/axes helper, **not** exported from **`@nexgraph/core`**: pass **`gridOrigin`** as the graph centroid if you want the floor aligned with the data while the orbit camera moves independently), **`SettingsPanel.ts`** (HTML/CSS settings UI, not React), **`generateGraph.ts`** / **`generateGraph.worker.ts`** (synthetic graphs via worker), **`exportGraphJson.ts`** (download graph + positions for round-trips), **`presets.ts`**, **`figures.ts`**, **`labelFonts.ts`** and **`defaults.ts`**.

### How to run

From repo root:

```bash
npm run dev
# or
npm run dev --workspace=@nexgraph/demo
```

Use the demo as the **canonical reference** when integrating **`@nexgraph/core`** into your own stack.

---

## `@nexgraph/react-demo`

**Role:** Small **Vite + React** app that wires **`@nexgraph/react`** (**`NexgraphCanvas`**) without touching the vanilla demo.

### Run

```bash
npm run dev:react-demo
# or
npm run dev --workspace=@nexgraph/react-demo
```

Dev server defaults to port **5141** (`vite.config.ts`). The playground uses the **same `@nexgraph/demo-kit` workspace** as vanilla — one shared `SettingsPanel`, `DEMO_DEFAULTS`, presets, seeded generator, figures and axes helper, so every section, label, order and default matches exactly — Start here, Shapes, Data, Layout, Graph filters, Edges, LOD, Renderer, Display, Status — and the same five synthetic presets (500 / 100K / 1M / 5M / 15M) plus seven prepared figures (Cube, Ring, DNA, Galaxy, Lorenz, Torus knot, Hub network). Everything below the panel starts from the same **seeded** dataset: preset seeds are shared (`1337 / 2024 / 4242 / 9001 / 31337`) and both workers use the same mulberry32 generator, so node positions, colours and topology are byte-identical in core and React. The React playground also mirrors vanilla's bbox/density-based **auto node scale** (core's `suggestedNodeSizeMultiplierFromLayout`) multiplied by the `Node size × fit` bias, so dense presets render at the same billboard size. Clicking the already-selected preset re-runs generation, so the status never sticks on "generating". The Display section includes the same XYZ axes-grid toggle as vanilla (grid anchored at the graph centroid) and a label font picker (bundled Ubuntu, system UI, a few system stacks, or a custom family / font file URL) that drives `labelFont`. Data has the same file/URL import and JSON export as vanilla, via `parseGraphAsync`; shared controls use the same defaults (node size 1×, edge opacity 0.25, 500 labels, edge budget/sample/distance off, progressive on, axes on). The degree filter and LOD controls apply live (`src/App.tsx`). `mountFpsMeter()` from `@nexgraph/demo-kit` adds the same compact FPS badge with the WebGL-reported GPU name to both playgrounds and all example pages (top-left on every page). All focused examples read camera elevation, zoom, edge opacity, rotation speed and node sizing from `EXAMPLE_CONFIG` in `@nexgraph/demo-kit` — no more hand-copied numbers. `Renderer` now only forces `position: relative` on a genuinely static parent, so a CSS `position: fixed` `#stage` keeps its full-viewport canvas in both flavors.

---

## `@nexgraph/react`

**Role:** Thin React layer over **`@nexgraph/core`** — lifecycle-safe **`Renderer`** mounting and declarative **`dataset`** / **`graph`** props.

### Current state

- **`NexgraphCanvas`** — Creates **`Renderer`** with `parent` set to an internal full-size `div`; **`dispose()`** on unmount. Forwards **`RendererOptions`** except **`parent`** (**`selectionHighlight`** defaults to `false` here, `true` in core); after mount, props stay applied (presentation options such as **`edgeOpacity`**, **`edgeWidth`**, **`nodeOpacity`**, **`nodeSizeMultiplier`**, **`maxVisibleLabels`**, **`backgroundColor`**, **`pixelRatioCap`**, **`showOverlay`**, **`lod`**, **`labelFont`**, **`labelOutlineColor`** / **`labelOutlineWidth`**, **`nodeDragMode`**, plus **`zoomDistance`**, **`autoRotate`** / **`autoRotateSpeed`**, **`enableNavigationControls`**). **`contextOptions`** apply only when the WebGL context is created — change them by remounting (React **`key`** on **`NexgraphCanvas`**). **`autoStart`** (default `true`) controls **`renderer.start()`**. Optional **`dataset`** (JSON text or object) is parsed with **`parseGraphAsync`** (`'json'`); topology-only results run **`ForceLayout`** automatically unless **`autoForceLayout`** is false, with **`forceLayoutPreset`** and **`onDatasetLoaded` / `onDatasetError`**. Typed buffers use **`graph`** (+ **`graphForceLayout`**, **`onGraphLayoutTick`**, **`fitGraph`**); callbacks include **`nodeColor` / `linkColor`** and **`onNodeClick`**. Imperative access via **`onReady(renderer)`** or the forwarded **`ref`** (**`NexgraphCanvasHandle`**: `zoomToFit`, `setZoomDistance`, `getZoomDistance`, `startLayout`, `stopLayout`, `resetPositions`, `getGraphPositions`). Every prop with its default is tabulated in the [react README](../packages/react/README.md#api-overview).

Build output: **`npm run build --workspace=@nexgraph/react`** → **`dist/`** (ESM + `.d.ts`). **`peerDependencies`**: **`react`**, **`react-dom`** (^18 / ^19).

### Roadmap

| Piece                              | Purpose                                                                                                                                                                                                     |
| ---------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **`useCamera`** / **`usePicking`** | Narrow hooks around **`renderer.camera`** / **`renderer.picking`**                                                                                                                                          |
| **`useForceLayout`**               | Wrap **`ForceLayout`**: start/stop from effects; expose running state + callbacks.                                                                                                                          |
| **`apps/react-demo`**              | Vite + React playground importing the shared **`@nexgraph/demo-kit`** workspace, with all callbacks forwarded to `NexgraphCanvas`; same panel, defaults, worker-generated presets, labels, order and values |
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

Your app adds **data fetching**, **auth**, **routing**, and **UI** around this spine — mirroring **`apps/demo/src/main.ts`** for force-layout policy and LOD if you need parity.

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

When **`@nexgraph/react`** grows (narrow hooks, demos, tests), prefer **`NexgraphCanvas`** over duplicating mount boilerplate where props suffice.

### 3. Practical notes

- **Threading:** Parsing and force simulation use **workers**; avoid blocking the main thread with huge synchronous transforms before handing data to **`GraphStore`**.
- **Memory:** Edge/node counts in the millions require LOD (**edge budget**, progressive chunks) — see demo **`LOD`** panel wiring.
- **Layout stopping:** Simulation stops when **`alpha`** cools below **`alphaMin`**, kinetic energy is below the quiet threshold, or **`maxIterations`** is reached (defaults live on **`FORCE_LAYOUT_DEFAULTS`** / **`ForceWorker`**).

---

## Related docs

| Doc                                  | Role                                   |
| ------------------------------------ | -------------------------------------- |
| [../README.md](../README.md)         | Project overview                       |
| [core](../packages/core/README.md)   | `@nexgraph/core` npm page              |
| [react](../packages/react/README.md) | `@nexgraph/react` npm page             |
| `packages/core/src/index.ts`         | Public exports                         |
| **`apps/react-demo/`**               | Vite + React sample (`NexgraphCanvas`) |
| `packages/react/src/`                | **`NexgraphCanvas`**                   |
