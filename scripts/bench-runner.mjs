import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'vite';

const outDir = mkdtempSync(join(tmpdir(), 'nexgraph-bench-'));

await build({
  configFile: false,
  root: process.cwd(),
  logLevel: 'error',
  build: {
    outDir,
    emptyOutDir: true,
    minify: false,
    target: 'node22',
    lib: {
      entry: 'scripts/bench-entry.ts',
      formats: ['es'],
      fileName: () => 'bench.mjs',
    },
    rollupOptions: {
      external: ['node:perf_hooks'],
    },
  },
});

await import(pathToFileURL(join(outDir, 'bench.mjs')).href);
