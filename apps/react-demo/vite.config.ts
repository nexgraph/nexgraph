import path from 'node:path';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, import.meta.dirname, 'NEXGRAPH_');
  return {
    /** Vercel builds set NEXGRAPH_BASE=/react/; local dev stays at /. */
    base: env.NEXGRAPH_BASE || '/',
  plugins: [react()],
  resolve: {
    alias: {
      '@nexgraph/demo-kit': path.resolve(
        import.meta.dirname,
        '../../packages/demo-kit/src/index.ts',
      ),
      '@nexgraph/core': path.resolve(
        import.meta.dirname,
        '../../packages/core/src/index.ts',
      ),
      '@nexgraph/react': path.resolve(
        import.meta.dirname,
        '../../packages/react/src/index.ts',
      ),
    },
  },
  optimizeDeps: {
    exclude: ['@nexgraph/core', '@nexgraph/react', '@nexgraph/demo-kit'],
  },
  server: {
    port: 5141,
    strictPort: true,
    open: true,
    /** Workspace deps resolve under `node_modules/@nexgraph/*`; default watcher ignores `node_modules`, so edits to core/react never trigger HMR. */
    watch: {
      ignored: ['**/node_modules/**', '!**/node_modules/@nexgraph/**'],
    },
  },
  build: {
    target: 'es2022',
    sourcemap: true,
    /** Examples are separate pages; the playground stays at /index.html. */
    rollupOptions: {
      input: {
        'react-demo': path.resolve(import.meta.dirname, 'index.html'),
        basic: path.resolve(import.meta.dirname, 'examples/basic.html'),
        'force-layout': path.resolve(
          import.meta.dirname,
          'examples/force-layout.html',
        ),
        'labels-picking': path.resolve(
          import.meta.dirname,
          'examples/labels-picking.html',
        ),
        'dna-helix': path.resolve(import.meta.dirname, 'examples/dna-helix.html'),
        galaxy: path.resolve(import.meta.dirname, 'examples/galaxy.html'),
        lorenz: path.resolve(import.meta.dirname, 'examples/lorenz.html'),
        'torus-knot': path.resolve(import.meta.dirname, 'examples/torus-knot.html'),
        hubs: path.resolve(import.meta.dirname, 'examples/hubs.html'),
        'gpu-stress': path.resolve(
          import.meta.dirname,
          'examples/gpu-stress.html',
        ),
        'chaos-bloom': path.resolve(
          import.meta.dirname,
          'examples/chaos-bloom.html',
        ),
      },
    },
  },
  };
});
