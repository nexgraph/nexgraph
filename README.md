# Nexgraph

[![npm core](https://img.shields.io/npm/v/@nexgraph/core?style=flat-square&color=59d8e8&labelColor=30363d&label=%40nexgraph%2Fcore)](https://www.npmjs.com/package/@nexgraph/core)
[![npm react](https://img.shields.io/npm/v/@nexgraph/react?style=flat-square&color=59d8e8&labelColor=30363d&label=%40nexgraph%2Freact)](https://www.npmjs.com/package/@nexgraph/react)
[![License](https://img.shields.io/badge/license-MIT-6ee7b7?style=flat-square&labelColor=30363d)](./LICENSE)

[![WebGL2](https://img.shields.io/badge/WebGL2-990000?logo=webgl&logoColor=white)](https://www.khronos.org/webgl/)
[![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-61DAFB?logo=react&logoColor=black)](https://react.dev/)

GPU-first WebGL2 graph visualization for the browser. TypedArrays in, batched draws out; worker parsers and force layout; SDF labels with a bundled font you can swap; a React binding when you want one.

Demo: [nexgraph-demos.vercel.app](https://nexgraph-demos.vercel.app)

## Install

```bash
npm install @nexgraph/core
# or, for React
npm install @nexgraph/react react react-dom
```

API, options and examples live in the package READMEs:

- **[`@nexgraph/core`](./packages/core/README.md)** — WebGL2 renderer, `GraphStore`, worker parser, force layout, CPU picking and LOD. No React dependency.
- **[`@nexgraph/react`](./packages/react/README.md)** — `NexgraphCanvas`, a lifecycle-safe mount over core with a small imperative ref handle.

`packages/demo-kit` is repo-private (shared control panel, defaults, presets and example configs). It is not published.

## Development

```bash
npm install
npm run dev             # vanilla demo — http://localhost:5140
npm run dev:react-demo  # React demo — http://localhost:5141
npm run ci
npm run changelog       # regenerate CHANGELOG.md from git tags
npm run bench           # core microbenchmarks
```

Both demo apps host ten mirrored example pages under `/examples/`, including a 500k-node GPU galaxy and a 500k-point chaos bloom. They share one control panel, one seeded dataset and one config; only the rendering binding differs. The corner badge shows FPS and the WebGL-reported GPU name.

## License

[MIT](./LICENSE) © Piotr Francug.

The default label font bundled in `@nexgraph/core`, **Ubuntu Medium** (© 2011 Canonical Ltd.), is licensed under the [Ubuntu Font Licence 1.0](./packages/core/licenses/UBUNTU-FONT-LICENCE.txt).
