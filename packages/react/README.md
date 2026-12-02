# @nexgraph/react

[![npm version](https://img.shields.io/npm/v/@nexgraph/react.svg)](https://www.npmjs.com/package/@nexgraph/react)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

Thin **React** bindings over [**`@nexgraph/core`**](https://www.npmjs.com/package/@nexgraph/core): mounts a WebGL2 **`Renderer`**, keeps options in sync after mount, and offers declarative **`dataset`** / **`graph`** props plus optional automatic **`ForceLayout`**.

**Repository & samples:** [github.com/nexgraph/nexgraph](https://github.com/nexgraph/nexgraph)

---

## Install

```bash
npm install @nexgraph/react react react-dom
```

Peer dependencies (**your app must satisfy these** — npm 7+ typically adds them when you install **`@nexgraph/react`**; pnpm/Yarn may expect them explicitly in **`package.json`**):

- `react` ^18 or ^19
- `react-dom` ^18 or ^19

**`@nexgraph/core`** is a dependency of **`@nexgraph/react`** — npm installs it automatically. Import types from **`@nexgraph/react`** where they are re-exported, or add **`@nexgraph/core`** only if you want a direct dependency for imports/version pinning.

### Requirements

Same as core: **`WebGL2`** and a bundler that resolves **workers** for parsing/layout (Vite and similar work out of the box).

---

## API overview

The primary export is **`NexgraphCanvas`** — a full-size canvas inside a positioned container `div`.

- **Props** mirror **[`RendererOptions`](https://github.com/nexgraph/nexgraph/blob/main/packages/core/src/renderer/Renderer.ts)** from core (e.g. `edgeOpacity`, `nodeSizeMultiplier`, `maxVisibleLabels`, `lod`, `backgroundColor`), except **`parent`** (internal). **`graphFilters`** applies core's `applyDegreeWeightFilters` after every graph/dataset upload, so isolated nodes and weak edges are hidden exactly as in vanilla. Demo sizing policy lives in `@nexgraph/demo-kit`'s shared `nodeSizeMultiplierFor(graph, bias)`.
- **`dataset`**: JSON **string** or serializable **[`GraphJsonDocument`](https://github.com/nexgraph/nexgraph/blob/main/packages/core/src/workers/GraphParseWorker.ts)** — parsed with **`parseGraphAsync('json', …)`**. Topology-only graphs can trigger **`autoForceLayout`** (default `true`).
- **`graph`**: typed buffers (`positions`, `edges`, optional colors/sizes/labels) when you already have **`Float32Array`** / **`Uint32Array`** data. Ignored while **`dataset`** is set.
- **`onDraw(gl, camera, dt)`**: per-frame overlay hook registered with `Renderer.setDrawCallback` — use it for axes grids or custom passes instead of reaching into `onReady`.
- **`onReady(renderer)`**: imperative access to **`Renderer`** (picking, camera, `fitToData`, etc.). Called once, after the renderer is created (and started, when `autoStart` is on).
- **`ref`**: **[`NexgraphCanvasHandle`](https://github.com/nexgraph/nexgraph/blob/main/packages/react/src/NexgraphCanvas.tsx)** — `zoomToFit()`, `setZoomDistance()`, `getZoomDistance()`, `startLayout()`, `stopLayout()`, `resetPositions()`, `getGraphPositions()`.

**Note:** **`contextOptions`** only apply when the WebGL context is created. To change them, remount the component (e.g. React **`key`**). Every other `RendererOptions` prop, including **`labelFont`** and **`nodeDragMode`**, is applied again when it changes.

### Props that mirror `RendererOptions`

Types and details are documented in the [core README](https://www.npmjs.com/package/@nexgraph/core#renderer-options). The defaults are the same: omitted props are passed through so the renderer applies them.

| Prop                                               | Default                                  |
| -------------------------------------------------- | ---------------------------------------- |
| `pixelRatioCap`                                    | `2`                                      |
| `contextOptions`                                   | core defaults (mount-time only)          |
| `showOverlay`                                      | `false`                                  |
| `lod`                                              | all off (`progressiveChunksPerFrame: 4`) |
| `nodeSizeMultiplier`, `edgeOpacity`, `nodeOpacity` | `1`                                      |
| `maxVisibleLabels`                                 | label cap (25 000)                       |
| `edgeWidth`                                        | `2`                                      |
| `backgroundColor`                                  | `'#0f1217'`                              |
| `labelFont`                                        | `{ family: 'Ubuntu', weight: 500 }`      |
| `labelOutlineColor` / `labelOutlineWidth`          | `[0, 0, 0, 0.85]` / `0.15`               |
| `nodeDragMode`                                     | `'off'`                                  |
| `selectionHighlight`                               | `true`                                   |

With `nodeDragMode="pin"` or `"snapBack"` the component already forwards drags to its `ForceLayout` (pinned nodes stay put while the layout runs), so no extra wiring is needed.

### Props specific to `NexgraphCanvas`

| Prop                                  | Type                                       | Default               | Purpose                                                                                                                                                 |
| ------------------------------------- | ------------------------------------------ | --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `className`, `style`                  | `string`, `CSSProperties`                  | —                     | Applied to the container `div`.                                                                                                                         |
| `autoStart`                           | `boolean`                                  | `true`                | Start the render loop on mount.                                                                                                                         |
| `dataset`                             | JSON string or document                    | —                     | See above; wins over `graph`.                                                                                                                           |
| `graph`                               | `NexgraphCanvasGraphProps`                 | —                     | `positions`, `edges`, optional `colors`, `sizes`, `labels`, `edgeColors`, `edgeWeights`.                                                                |
| `autoForceLayout`                     | `boolean`                                  | `true`                | Run `ForceLayout` for topology-only `dataset`s.                                                                                                         |
| `graphForceLayout`                    | `boolean`                                  | `false`               | Run `ForceLayout` after a `graph` upload.                                                                                                               |
| `forceLayoutPreset`                   | `ForceLayoutPresetId`                      | `'interoperability'`  | Preset for either layout path.                                                                                                                          |
| `forceConfig`, `edgeLengthMultiplier` | `Partial<ForceConfig>`, `number`           | —                     | Physics overrides on top of the preset; scale for link distance.                                                                                        |
| `onDatasetLoaded`, `onDatasetError`   | callbacks                                  | —                     | `dataset` parse result / failure.                                                                                                                       |
| `onGraphLayoutTick`                   | `(positions) => void`                      | —                     | After each layout tick while a layout drives the graph.                                                                                                 |
| `graphFilters`                        | `{ minDegree?, minWeight?, edgeWeights? }` | none (nothing hidden) | Hide weak nodes/edges; when the prop is set, `minDegree` and `minWeight` default to `1`.                                                                |
| `fitGraph`                            | `boolean`                                  | `true`                | Call `fitToData` after each `dataset` / `graph` upload.                                                                                                 |
| `nodeColors`, `edgeColors`            | `Uint8Array` (RGBA)                        | —                     | Packed colors; override dataset/graph colors when long enough.                                                                                          |
| `nodeColor`, `linkColor`              | color callbacks (RGB 0–255)                | —                     | Per-node / per-edge color. Companions: `nodeColorData` / `edgeColorData` and `nodeColorRevision` / `edgeColorRevision` (default `0`) to force a re-run. |
| `onNodeClick`                         | `(node \| null) => void`                   | —                     | Click on a node or empty canvas; also enables the pointer cursor.                                                                                       |
| `nodeInteractionRevision`             | `number`                                   | `0`                   | Re-registers picking callbacks so `onNodeClick` sees fresh `nodeColorData`.                                                                             |
| `zoomDistance`                        | `number`                                   | —                     | Orbit distance (clamped); omit to leave navigation alone.                                                                                               |
| `autoRotate`, `autoRotateSpeed`       | `boolean`, `number` (rad/s)                | `false`, `0.08`       | Slow orbit around the target.                                                                                                                           |
| `enableNavigationControls`            | `boolean`                                  | `true`                | `false` disables orbit, pan and zoom.                                                                                                                   |
| `onDraw`, `onReady`                   | callbacks                                  | —                     | See above.                                                                                                                                              |

### Label font

```tsx
<NexgraphCanvas
  dataset={dataset}
  labelFont={{ family: 'Inter', weight: 600, url: '/fonts/inter-600.woff2' }}
/>
```

Omit `labelFont` for the bundled Ubuntu Medium. Changing it after mount calls `Renderer.setLabelFont`; passing a new object with the same `family`, `weight` and `url` does not reload anything, so inline literals are fine.

### Exports

`NexgraphCanvas`, the types `NexgraphCanvasProps`, `NexgraphCanvasHandle`, `NexgraphCanvasGraphProps`, `NexgraphCanvasDataset`, `NexgraphRgb`, `NexgraphNodeColorContext`, `NexgraphNodeClickContext`, `NexgraphNodeColorFn`, `NexgraphEdgeColorContext`, `NexgraphEdgeColorFn`, the helpers `clampOrbitDistance` and `DEFAULT_AUTO_ROTATE_SPEED`, and from core: the types `ParseResult`, `ForceLayoutPresetId`, `ForceConfig`, `GraphJsonDocument`, `GraphJsonNode`, `GraphJsonEdge`, `BackgroundColor`, `LabelFontOptions`, `NodeDragMode`, `RendererOptions`, plus the constants `DEFAULT_EDGE_WIDTH`, `MAX_EDGE_WIDTH`, `DEFAULT_LABEL_FONT_FAMILY`, `DEFAULT_LABEL_FONT_WEIGHT`, `DEFAULT_LABEL_OUTLINE_WIDTH` and `MAX_LABEL_OUTLINE_WIDTH`. Source: **[`packages/react/src/index.ts`](https://github.com/nexgraph/nexgraph/blob/main/packages/react/src/index.ts)**.

---

## Usage example (dataset prop)

Smallest useful JSX: a JSON graph object (or string). Topology-only graphs default to **`autoForceLayout`** — physics runs asynchronously and the canvas **does not** auto-call **`fitToData`** after load, so **`onReady`** alone can run **before** data arrives. Here **`autoForceLayout={false}`** keeps seeds + **`fitToData`** after parse so the first frame is framed; set **`autoForceLayout`** back to **`true`** (default) when you want worker layout and are OK adjusting the camera (orbit / ref **`zoomToFit`**) yourself.

```tsx
import { NexgraphCanvas } from '@nexgraph/react';

const dataset = {
  nodeCount: 4,
  labels: ['a', 'b', 'c', 'd'],
  edges: [
    { source: 0, target: 1 },
    { source: 1, target: 2 },
    { source: 2, target: 3 },
    { source: 3, target: 0 },
  ],
};

export function App() {
  return (
    <div style={{ width: '100vw', height: '100vh' }}>
      <NexgraphCanvas
        dataset={dataset}
        autoForceLayout={false}
        showOverlay={false}
      />
    </div>
  );
}
```

Give the parent a **non-zero height** (e.g. flex layout or explicit `height`) so the canvas has space to draw.

---

## Usage example (typed `graph` buffers)

When your app already owns GPU-friendly arrays, pass **`graph`** and omit **`dataset`**. Set **`graphForceLayout`** if you want the same worker physics path after upload.

```tsx
import { useMemo } from 'react';
import { NexgraphCanvas } from '@nexgraph/react';

export function RingGraph() {
  const graph = useMemo(() => {
    const n = 5;
    // Seed on a circle: nodes must not start on the same point, the layout refines them.
    const positions = new Float32Array(n * 3);
    const edges = new Uint32Array(n * 2);
    for (let i = 0; i < n; i++) {
      const angle = (i / n) * Math.PI * 2;
      positions[i * 3] = Math.cos(angle) * 50;
      positions[i * 3 + 1] = Math.sin(angle) * 50;
      edges[i * 2] = i;
      edges[i * 2 + 1] = (i + 1) % n;
    }
    return { positions, edges };
  }, []);

  return (
    <div style={{ width: '100%', height: 480 }}>
      <NexgraphCanvas
        graph={graph}
        graphForceLayout
        fitGraph
        onReady={(r) => r.fitToData()}
      />
    </div>
  );
}
```

---

## Documentation & demos

- Full package roles and vanilla integration: [USAGE.md](https://github.com/nexgraph/nexgraph/blob/main/docs/USAGE.md).
- **React + Vite sample** in the repo: `npm run dev:react-demo` from the monorepo root (see [**apps/react-demo**](https://github.com/nexgraph/nexgraph/tree/main/apps/react-demo)).
- **Focused examples:** `examples/basic.html`, `examples/force-layout.html`, `examples/labels-picking.html`, `examples/dna-helix.html`, `examples/galaxy.html`, `examples/lorenz.html`, `examples/torus-knot.html`, `examples/hubs.html`, `examples/gpu-stress.html`, `examples/chaos-bloom.html` — mirrored with the core examples, source in `apps/react-demo/src/examples/`.

For maximum control (single `useEffect`, no **`NexgraphCanvas`**), you can still **`new Renderer({ parent })`** from **`@nexgraph/core`** inside React — the README for core shows that pattern.

---

## License

MIT © see [`LICENSE`](https://github.com/nexgraph/nexgraph/blob/main/LICENSE) in the repository. The default label font bundled in `@nexgraph/core`, Ubuntu Medium (© 2011 Canonical Ltd.), is under the [Ubuntu Font Licence 1.0](https://github.com/nexgraph/nexgraph/blob/main/packages/core/licenses/UBUNTU-FONT-LICENCE.txt).
