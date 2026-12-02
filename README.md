# Nexgraph

[![demo](https://img.shields.io/badge/demo-live-59d8e8?style=flat-square&labelColor=0f1217)](https://nexgraph-demos.vercel.app)
[![npm core](https://img.shields.io/npm/v/@nexgraph/core?style=flat-square&color=59d8e8&labelColor=0f1217&label=%40nexgraph%2Fcore)](https://www.npmjs.com/package/@nexgraph/core)
[![npm react](https://img.shields.io/npm/v/@nexgraph/react?style=flat-square&color=59d8e8&labelColor=0f1217&label=%40nexgraph%2Freact)](https://www.npmjs.com/package/@nexgraph/react)
[![license](https://img.shields.io/badge/license-MIT-6ee7b7?style=flat-square&labelColor=0f1217)](./LICENSE)

GPU-first WebGL2 graph visualization for the browser. TypedArrays in, batched draws out; worker parsers and force layout; SDF labels with a bundled font you can swap; a React binding when you want one.

**Live demos:** [all examples](https://nexgraph-demos.vercel.app) · [vanilla playground](https://nexgraph-demos.vercel.app/core/) · [React playground](https://nexgraph-demos.vercel.app/react/)

## Install

```bash
npm install @nexgraph/core
# or, for React
npm install @nexgraph/react react react-dom
```

## Packages

- **[`@nexgraph/core`](./packages/core/README.md)** — WebGL2 renderer, `GraphStore`, worker parser, force layout, CPU picking and LOD. No React dependency.
- **[`@nexgraph/react`](./packages/react/README.md)** — `NexgraphCanvas`, a lifecycle-safe mount over core with a small imperative ref handle.
- **`packages/demo-kit`** — repo-private source for the shared playground panel, defaults, presets and example configs. Not published.

## Local demos

```bash
npm install
npm run dev             # vanilla playground — http://localhost:5140
npm run dev:react-demo  # React playground — http://localhost:5141
```

Both apps host ten mirrored example pages under `/examples/`, including a 500k-node GPU galaxy and a 500k-point chaos bloom. They share one control panel, one seeded dataset and one config; only the rendering binding differs. The corner badge shows FPS and the WebGL-reported GPU name.

Run `npm run bench` for repeatable core microbenchmarks (degree counts, force ticks, label ranking/packing).

## Docs

- [Integration guide](./docs/USAGE.md) — package roles, embedding sketches and how the demo apps are wired.
- [Core README](./packages/core/README.md) — renderer options, setters and the label font.
- [React README](./packages/react/README.md) — `NexgraphCanvas` props and the ref handle.

## License

[MIT](./LICENSE) © Piotr Francug.

The default label font bundled in `@nexgraph/core`, **Ubuntu Medium** (© 2011 Canonical Ltd.), is licensed under the [Ubuntu Font Licence 1.0](./packages/core/licenses/UBUNTU-FONT-LICENCE.txt).
