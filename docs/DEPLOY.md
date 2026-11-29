# Hosting the demos on Vercel

One Vercel project serves both demo apps and a small landing page:

| Path          | Content                                       |
| ------------- | --------------------------------------------- |
| `/`           | Landing page with links to every example      |
| `/core/`      | Vanilla `@nexgraph/demo` (`@nexgraph/core`)   |
| `/react/`     | `@nexgraph/react-demo` (`NexgraphCanvas`)     |

The repo-level [`vercel.json`](../vercel.json) sets `buildCommand: npm run build:vercel` and `outputDirectory: out`. [`scripts/build-vercel.mjs`](../scripts/build-vercel.mjs) builds both apps with the right Vite `base` (`/core/`, `/react/`) and copies their `dist/` output into `out/core` and `out/react`.

## First deploy

```bash
npm install
vercel login          # or approve the device code at vercel.com/oauth/device
vercel link --yes     # creates/links the project; writes .vercel/project.json (gitignored)
npm run deploy        # production
```

For a preview URL, use `npm run deploy:preview` instead. Vercel prints the deployment URL at the end of either command.

## Auto-deploy from Git (alternative)

Import `github.com/nexgraph/nexgraph` into Vercel, or run `vercel git connect`. The build settings come from `vercel.json`, so every push to `main` redeploys automatically. The Git connection was not established during the first CLI deploy (Vercel could not link the repo), so until that is fixed use `npm run deploy` to publish changes.

## Live example links

Live production deployment: **https://nexgraph-demos.vercel.app** (project `hot-code/nexgraph-demos`). These are the canonical links to put in an issue, README or chat:

| Example | Core | React |
| ------- | ---- | ----- |
| Full playground (control panel) | `https://nexgraph-demos.vercel.app/core/` | `https://nexgraph-demos.vercel.app/react/` |
| Typed buffers + orbit | `https://nexgraph-demos.vercel.app/core/examples/basic.html` | `https://nexgraph-demos.vercel.app/react/examples/basic.html` |
| Force layout (worker) | `https://nexgraph-demos.vercel.app/core/examples/force-layout.html` | `https://nexgraph-demos.vercel.app/react/examples/force-layout.html` |
| Label budget (interactive) | `https://nexgraph-demos.vercel.app/core/examples/labels-picking.html` | `https://nexgraph-demos.vercel.app/react/examples/labels-picking.html` |
| DNA helix | `https://nexgraph-demos.vercel.app/core/examples/dna-helix.html` | `https://nexgraph-demos.vercel.app/react/examples/dna-helix.html` |
| Spiral galaxy | `https://nexgraph-demos.vercel.app/core/examples/galaxy.html` | `https://nexgraph-demos.vercel.app/react/examples/galaxy.html` |
| Lorenz attractor | `https://nexgraph-demos.vercel.app/core/examples/lorenz.html` | `https://nexgraph-demos.vercel.app/react/examples/lorenz.html` |
| Torus knot | `https://nexgraph-demos.vercel.app/core/examples/torus-knot.html` | `https://nexgraph-demos.vercel.app/react/examples/torus-knot.html` |
| Hub network (degree) | `https://nexgraph-demos.vercel.app/core/examples/hubs.html` | `https://nexgraph-demos.vercel.app/react/examples/hubs.html` |
| GPU galaxy (500k)    | `https://nexgraph-demos.vercel.app/core/examples/gpu-stress.html` | `https://nexgraph-demos.vercel.app/react/examples/gpu-stress.html` |
| Chaos bloom (500k)   | `https://nexgraph-demos.vercel.app/core/examples/chaos-bloom.html` | `https://nexgraph-demos.vercel.app/react/examples/chaos-bloom.html` |

The landing page at `/` contains the same links, so one URL is enough to share both demos.
