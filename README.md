# Nexgraph

[![repo](https://img.shields.io/badge/repo-nexgraph/nexgraph-181717?logo=github)](https://github.com/nexgraph/nexgraph)
[![npm core](https://img.shields.io/npm/v/@nexgraph/core.svg?label=%40nexgraph%2Fcore)](https://www.npmjs.com/package/@nexgraph/core)
[![npm react](https://img.shields.io/npm/v/@nexgraph/react.svg?label=%40nexgraph%2Freact)](https://www.npmjs.com/package/@nexgraph/react)

GPU-first WebGL2 graph visualization for the browser. TypedArrays in, batched draws out; worker parsers and force layout; SDF labels with a bundled default font you can swap; a React binding when you want one.

**Live demos:** [all examples](https://nexgraph-demos.vercel.app) · [vanilla playground](https://nexgraph-demos.vercel.app/core) · [React playground](https://nexgraph-demos.vercel.app/react)

---

## Install

```bash
npm install @nexgraph/core
# or, for React
npm install @nexgraph/react react react-dom
```

## Packages

- **`@nexgraph/core`** — WebGL2 renderer, `GraphStore`, worker parser, force layout, CPU picking and LOD. No React dependency.
- **`@nexgraph/react`** — `NexgraphCanvas`, a lifecycle-safe mount over core with a small imperative ref handle.
- **`packages/demo-kit`** — repo-private source for the shared playground panel, defaults, presets and example configs. Not published.

Minimal usage for each published package is in its README: [core](./packages/core/README.md) · [react](./packages/react/README.md).

## Local demos

```bash
npm install
npm run dev             # vanilla playground — http://localhost:5140
npm run dev:react-demo  # React playground — http://localhost:5141
```

Both apps host ten mirrored example pages under `/examples/`, including a 500k-node GPU galaxy and a 500k-point chaos bloom. They share one control panel, one seeded dataset and one config; only the rendering binding differs.

Run `npm run bench` for repeatable core microbenchmarks (degree counts, force ticks, label ranking/packing).

The corner badge shows FPS and the WebGL-reported GPU name.

## Docs

- [Integration guide](./docs/USAGE.md) — package roles, embedding sketches and API notes.
- [Core README](./packages/core/README.md) · [React README](./packages/react/README.md) — npm package pages.

---

## License

[MIT](./LICENSE) © Piotr Francug.

The default label font bundled in `@nexgraph/core`, **Ubuntu Medium** (© 2011 Canonical Ltd.), is licensed under the [Ubuntu Font Licence 1.0](./packages/core/licenses/UBUNTU-FONT-LICENCE.txt).
