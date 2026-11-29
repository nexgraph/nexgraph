# Nexgraph — completed work

Historical milestone checklist: **what has shipped**. Active backlog lives in **[TODO.md](./TODO.md)**. Norms and rules: **[GUIDELINES.md](./GUIDELINES.md)**.

---

## Bootstrap & CI

- [x] npm workspaces monorepo (`packages/*`, `apps/*`)
- [x] TypeScript across packages
- [x] Shared ESLint + Prettier
- [x] Vitest for `packages/core`
- [x] CI: typecheck + build + lint + test (`.github/workflows/ci.yml`)
- [x] ESM-first modules

---

## MVP renderer & graph (Phases 1–2)

- [x] WebGL2 renderer context, camera, orbit controls, resize + DPR cap, rAF loop
- [x] Debug overlay (FPS, frame ms, draw calls, node/edge counts)
- [x] Buffer-oriented **`GraphStore`**: positions, colors, sizes, edge indices, visibility
- [x] **`setNodes` / `setEdges` / `updatePositions` / `dispose`** — TypedArray-first API

---

## Rendering (Phases 3–4)

- [x] Instanced node billboards (single draw path), per-node color/size
- [x] GPU edge quads (screen-space width), chunked edges, visibility masks
- [x] Decision: GL_LINES rejected for width limits; quad impostor edges adopted

_The vanilla demo includes synthetic presets up to 5M / 15M edges; there is no formal benchmark harness yet (tracked in **[TODO.md](./TODO.md)**)._

---

## Interaction & performance (Phases 5–7)

- [x] Orbit / pan / zoom
- [x] CPU ray-vs-sphere picking for hover/select (`PickingSystem` / `cpuPick`), sized to match billboards. Experimental GPU ID-buffer `PickRenderer` is exported for custom renderers but is not wired into `Renderer` by default
- [x] Frustum chunk culling, progressive edge streaming, edge budget / sampling / distance LOD
- [x] **`ClusterLOD`** (visual clustering)
- [x] Worker JSON/CSV **`parseGraphAsync`** + transferable buffers

---

## Packaging & demo (Phases 8–9)

- [x] Scoped **`@nexgraph/core`** exports, `sideEffects: false`, build emits types
- [x] **`apps/demo`**: file/URL load, settings panel, LOD toggles, synthetic presets to large scales, export JSON

---

## Post-MVP features largely landed

### Labels (Phase 10)

- [x] SDF atlas (`SdfAtlas.ts`), **`LabelRenderer`**, `GraphStore.labels`
- [x] **`Renderer.maxVisibleLabels`** cap + rebuild wiring
- [x] Demo: labels toggle + max-labels slider

_Gaps:_ dedicated label/SDF tests; optional hover-priority label LOD enhancements — **[TODO.md](./TODO.md)**.

### Force simulation (Phase 11)

- [x] Barnes–Hut / octree in **`ForceWorker`**
- [x] **`ForceLayout`** worker integration, **`onTick` / `onStabilized`**, **`configure`**
- [x] Demo: Auto Layout / Stop / Reset seed, physics presets, advanced sliders
- [x] Parameter bundles: **`createForceConfigPreset`**, **`FORCE_LAYOUT_DEFAULTS`**
- [x] Edge weight plumbing + **`edgeWeightInfluence`** modes (with tests on small graphs)
- [x] Unified link pass (**`applyLinkPassesSinglePass`**) for **`d3_like`** vs **`nexgraph_custom`**

_Gaps:_ dedicated octree/worker convergence tests; optional **`collision(radius)`** force — **[TODO.md](./TODO.md)**.

### Force-layout roadmap (physics doc Phases A–E)

- [x] Config model + exports
- [x] **`forceScaleMode`**, **`linkAttractionMode`**, **`integrationMode`**, **`clampVelocity`**, **`recenterOnFinish`**
- [x] Demo advanced panel + preset regression tests (`forceLayoutPresets.test.ts`)
- [x] Cleanup: single link-force loop path

---

## `@nexgraph/react` (Phase 12 — MVP)

- [x] **`NexgraphCanvas`** — lifecycle-safe **`Renderer`**, forwards **`RendererOptions`** (`parent` internal); **`autoStart`**, **`onReady`**; declarative **`dataset`** / **`graph`**; optional auto **`ForceLayout`** when topology-only JSON suggests layout. Also exposes a forwarded **`ref`** handle (`zoomToFit`, `setZoomDistance`, `getZoomDistance`, `getGraphPositions`), color callbacks (**`nodeColor`**, **`linkColor`**), **`onNodeClick`**, and auto-rotate / navigation props (`packages/react/src/NexgraphCanvas.tsx`)
- [x] **`peerDependencies`**: `react`, `react-dom`; ESM **`dist/`** + declarations (`npm run build --workspace=@nexgraph/react`)
- [x] **`apps/react-demo`** — **`NexgraphCanvas`** sample (**`npm run dev:react-demo`**, port 5141)

_Follow-ups:_ **[TODO.md](./TODO.md)** — **`useCamera`**, **`usePicking`**, **`@testing-library/react`**.

---

## Shared demo kit & Vercel showcase (Phase 19)

- [x] **`@nexgraph/demo-kit`** workspace — single `SettingsPanel`, `DEMO_DEFAULTS`, presets/seeds, generator, figures, `EXAMPLE_CONFIG`, axes helper, stress generators, GPU meter and export helper; both apps import it instead of mirroring code.
- [x] **Playground parity** — same panel DOM, defaults, seeded datasets, node-size policy, degree/weight masks and camera framing in core and React. `NexgraphCanvas` gained `graphFilters`, `onDraw` and `startLayout/stopLayout/resetPositions` ref methods so the React app needs no remount or imperative draw hacks.
- [x] **Ten mirrored focused examples** — basic, force layout, labels/picking, DNA, galaxy, Lorenz, torus knot, hubs, 500k/2M-edge GPU galaxy and 500k-point chaos bloom; all read one shared config and show the same top-left frame-load meter.
- [x] **Vercel landing page** — one `/` entry point with balanced layout, copy-to-clipboard JSON/CSV samples and core/react buttons for every example; deployed at `https://nexgraph-demos.vercel.app`.

---

## Test coverage note

Partial suites today: **`GraphStore`**, **`LODController`**, **`ClusterLOD`**, **`ChunkIndex`**, layout helpers, **`edgeWeightFactors`**, **`forceLayoutPresets`**, math utilities. Labels and full worker convergence lack exhaustive tests — tracked in **[TODO.md](./TODO.md)**.

---

## Related docs

| Doc                              | Purpose                         |
| -------------------------------- | ------------------------------- |
| [GUIDELINES.md](./GUIDELINES.md) | Architecture & dependency rules |
| [USAGE.md](./USAGE.md)           | Embedding **`@nexgraph/core`**  |
| [TODO.md](./TODO.md)             | Open tasks                      |
| [../AGENTS.md](../AGENTS.md)     | Agent workflow                  |
