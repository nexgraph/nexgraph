/**
 * Build both demo apps into a single static output for Vercel.
 * Vite `base` is set per app so assets resolve under /core/ and /react/.
 */
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'out');
rmSync(out, { recursive: true, force: true });

/** Vite emits core's parse worker as a .ts asset; static hosts serve that as video/mp2t. Rename to .js and rewrite references. */
function normalizeWorkerAssets(distDir) {
  const assetsDir = path.join(distDir, 'assets');
  if (!existsSync(assetsDir)) return;
  for (const name of readdirSync(assetsDir)) {
    if (!name.endsWith('.ts')) continue;
    const newName = name.replace(/\.ts$/, '.js');
    renameSync(path.join(assetsDir, name), path.join(assetsDir, newName));
    for (const file of readdirSync(distDir, { recursive: true })) {
      const full = path.join(distDir, file);
      if (!statSync(full).isFile()) continue;
      const text = readFileSync(full, 'utf8');
      if (text.includes(name)) {
        writeFileSync(full, text.split(name).join(newName), 'utf8');
      }
    }
  }
}

function build(workspace, base, appDir, urlPrefix) {
  const result = spawnSync('npm', ['run', 'build', '--workspace', workspace], {
    cwd: root,
    env: { ...process.env, NEXGRAPH_BASE: base },
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });
  if (result.status !== 0) process.exit(result.status ?? 1);
  normalizeWorkerAssets(path.join(root, 'apps', appDir, 'dist'));
  const dest = path.join(out, urlPrefix);
  mkdirSync(dest, { recursive: true });
  cpSync(path.join(root, 'apps', appDir, 'dist'), dest, { recursive: true });
}

build('@nexgraph/demo', '/core/', 'demo', 'core');
build('@nexgraph/react-demo', '/react/', 'react-demo', 'react');

const examples = [
  ['basic.html', 'Basic buffers', 'Typed arrays, no parser or physics'],
  ['force-layout.html', 'Force layout', 'Worker physics on topology-only data'],
  ['labels-picking.html', 'Labels & picking', 'Live label budget and node selection'],
  ['dna-helix.html', 'DNA helix', 'A structured 144-node figure'],
  ['galaxy.html', 'Spiral galaxy', '1,800 nodes in four arms'],
  ['lorenz.html', 'Lorenz attractor', '2,400-point chaotic trajectory'],
  ['torus-knot.html', 'Torus knot', 'A parametric (2,3) knot'],
  ['hubs.html', 'Hub network', 'Preferential attachment and degree picking'],
  ['gpu-stress.html', 'GPU galaxy', '500k nodes / 2M edges, four-arm spiral'],
  ['chaos-bloom.html', 'Chaos bloom', '500k-point Sierpinski tetrahedron'],
];
const exampleRows = () =>
  examples
    .map(
      ([file, label, note], i) =>
        `<li><span class="num">${String(i + 1).padStart(2, '0')}</span><div><b>${label}</b><span>${note}</span></div><span class="flavors"><a href="/core/examples/${file}">core</a><a href="/react/examples/${file}">react</a></span></li>`,
    )
    .join('');

writeFileSync(
  path.join(out, 'index.html'),
  `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Nexgraph — WebGL2 graph engine</title>
<style>
:root{color-scheme:dark;--bg:#070d12;--surface:#0d171e;--line:#203640;--ink:#e7f0f3;--muted:#91a6af;--cyan:#59d8e8;--mono:ui-monospace,SFMono-Regular,Consolas,monospace;--sans:"Segoe UI",Inter,system-ui,sans-serif}
*{box-sizing:border-box}html,body{margin:0;min-height:100%;background:radial-gradient(ellipse at 75% 0%,#12303a 0,transparent 38%),var(--bg);color:var(--ink);font:14px/1.6 var(--sans)}
main{max-width:1040px;margin:0 auto;padding:34px 28px 48px}
.eyebrow,.section-label{font:11px var(--mono);letter-spacing:.14em;text-transform:uppercase;color:var(--cyan)}
.hero{padding-bottom:24px;border-bottom:1px solid var(--line)}
h1{font-size:clamp(46px,6vw,72px);line-height:.94;letter-spacing:-.05em;font-weight:650;margin:12px 0 12px}
.lede{font-size:16px;line-height:1.55;color:#b7c8ce;max-width:620px;margin:0}
.cta{display:flex;flex-wrap:wrap;align-items:center;gap:10px;margin-top:20px;width:100%}
.cta>a{display:inline-flex;align-items:center;gap:10px;height:40px;padding:0 15px;border:1px solid #31515b;border-radius:3px;font:11px var(--mono);letter-spacing:.08em;text-transform:uppercase;color:var(--ink);text-decoration:none}
.cta>a.primary{background:var(--cyan);border-color:var(--cyan);color:#061218;font-weight:700}
.cta>a:hover{border-color:var(--cyan)}
.split{display:grid;grid-template-columns:minmax(0,1.05fr) minmax(0,.95fr);gap:36px;margin-top:26px;align-items:start}
h2{font-size:20px;letter-spacing:-.02em;margin:7px 0 4px;font-weight:600}
.split p{color:var(--muted);font-size:13px;margin:0}
a{color:#b9d3d9;text-decoration:none;border-bottom:1px solid #31515b}a:hover{color:var(--cyan);border-color:var(--cyan)}
.code{margin-top:12px;display:grid;gap:10px}
.code-item{min-width:0}.code-label{font:10px var(--mono);letter-spacing:.1em;text-transform:uppercase;color:var(--muted)}
.code-block{position:relative;margin-top:4px}.copy{position:absolute;top:7px;right:7px;z-index:2;width:26px;height:26px;display:flex;align-items:center;justify-content:center;padding:0;border:1px solid var(--line);border-radius:4px;background:rgba(7,13,18,.9);color:var(--muted);cursor:pointer}.copy:hover{border-color:var(--cyan);color:var(--cyan)}.copy.copied{border-color:var(--cyan);color:var(--cyan)}.copy svg{width:14px;height:14px;stroke:currentColor;fill:none;stroke-width:1.4}.copy .check{display:none}.copy.copied .copy-icon{display:none}.copy.copied .check{display:block}
pre{margin:0;padding:14px 48px 14px 14px;overflow:auto;border:1px solid var(--line);border-radius:3px;background:var(--surface);color:#b9d3d9;font:12px/1.6 var(--mono)}
.examples{list-style:none;margin:12px 0 0;padding:0;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.examples li{display:flex;flex-direction:column;align-items:flex-start;gap:3px;padding:8px 9px;border:1px solid var(--line);border-radius:3px;background:var(--surface)}
.examples .num{font:10px var(--mono);color:var(--cyan)}
.examples div{display:flex;flex-direction:column;gap:2px;min-width:0}
.examples b{font-size:12px;font-weight:600}.examples div span{color:var(--muted);font-size:10px;line-height:1.3}
.flavors{display:flex;gap:6px;flex-shrink:0;margin-top:2px}
.flavors a{display:inline-flex;align-items:center;justify-content:center;min-width:42px;padding:4px 8px;border:1px solid var(--cyan);border-radius:999px;background:rgba(89,216,232,.08);color:var(--cyan);font:10px var(--mono);letter-spacing:.08em;text-transform:uppercase;text-decoration:none;border-bottom:1px solid var(--cyan)}
.flavors a:hover{background:var(--cyan);color:#061218}
@media(max-width:820px){.split{grid-template-columns:1fr}}
.social{display:flex;gap:8px;margin-left:auto;align-items:center}
.social a{display:inline-flex;align-items:center;justify-content:center;width:40px;height:40px;padding:0;border:1px solid #31515b;border-radius:3px;color:var(--ink);text-decoration:none}
.social a:hover,.social a:focus-visible{color:var(--cyan);border-color:var(--cyan);outline:none}
.social svg{width:16px;height:16px;fill:currentColor;display:block}

</style></head><body><main>
<header class="hero">
<div class="eyebrow">Nexgraph / WebGL2 graph engine</div>
<h1>Nexgraph</h1>
<p class="lede">Large graphs in the browser. One engine, two bindings — the same panel, presets and seeded data everywhere.</p><div class="cta"><a class="primary" href="/core/">Vanilla playground <span>→</span></a><a href="/react/">React playground <span>→</span></a><nav class="social" aria-label="Nexgraph on GitHub and npm"><a href="https://github.com/nexgraph/nexgraph" target="_blank" rel="noopener noreferrer" aria-label="Nexgraph on GitHub" title="GitHub"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0 0 16 8c0-4.42-3.58-8-8-8z"/></svg></a><a href="https://www.npmjs.com/package/@nexgraph/core" target="_blank" rel="noopener noreferrer" aria-label="@nexgraph/core on npm" title="npm"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M1.763 0C.786 0 0 .786 0 1.763v20.474C0 23.214.786 24 1.763 24h20.474c.977 0 1.763-.786 1.763-1.763V1.763C24 .786 23.214 0 22.237 0zM5.13 5.323l13.837.019-.009 13.836h-3.464l.01-10.382h-3.456L11.99 19.15H5.113z"/></svg></a></nav></div>
</header>
<div class="split">
<section>
<div class="section-label">Examples</div>
<h2>Pick a scene</h2>
<p>Each page is standalone — open the core or React build.</p>
<ul class="examples">${exampleRows()}</ul>
</section>

<section>
<div class="section-label">Bring your own data</div>
<h2>Drop JSON or CSV into a playground</h2>
<p>Saved <code>x/y/z</code> positions skip the layout seed.</p>
<div class="code">
<div class="code-item"><div class="code-label">JSON · Import file</div>
<div class="code-block"><button class="copy" type="button" title="Copy JSON"><svg class="copy-icon" viewBox="0 0 16 16" aria-hidden="true"><rect x="5" y="5" width="9" height="9" rx="1"></rect><path d="M3 11V3h8"></path></svg><svg class="check" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8l3 3 7-7"></path></svg></button>
<pre>{
  "nodes": [
    { "x": 0, "y": 0, "z": 0, "label": "root" },
    { "x": 1, "y": 0, "z": 0, "label": "a" }
  ],
  "edges": [
    { "source": 0, "target": 1, "weight": 1 }
  ]
}</pre></div></div>
<div class="code-item"><div class="code-label">CSV · node and edge rows</div>
<div class="code-block"><button class="copy" type="button" title="Copy CSV"><svg class="copy-icon" viewBox="0 0 16 16" aria-hidden="true"><rect x="5" y="5" width="9" height="9" rx="1"></rect><path d="M3 11V3h8"></path></svg><svg class="check" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8l3 3 7-7"></path></svg></button>
<pre>x,y,z,label
0,0,0,root
1,0,0,a

source,target,weight
0,1,1</pre></div></div>
</div>
</section>
</div>
</main>
<script>
function fallbackCopy(text) {
  var ta = document.createElement('textarea');
  ta.value = text; document.body.appendChild(ta); ta.select();
  document.execCommand('copy'); ta.remove();
}
for (const button of document.querySelectorAll('.copy')) {
  button.addEventListener('click', () => {
    const text = button.closest('.code-item').querySelector('pre').textContent;
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).catch(() => fallbackCopy(text));
    } else {
      fallbackCopy(text);
    }
    button.classList.add('copied');
    setTimeout(() => { button.classList.remove('copied'); }, 1200);
  });
}
function useDemoBackground() {
  document.documentElement.style.background = '#0f1217';
  document.body.style.background = '#0f1217';
}
document.addEventListener('click', (event) => {
  const link = event.target.closest('a[href^="/core/"], a[href^="/react/"]');
  if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  if (link.target === '_blank') return;
  useDemoBackground();
});
window.addEventListener('pageshow', (event) => {
  if (!event.persisted) return;
  document.documentElement.style.background = '';
  document.body.style.background = '';
});
</script></body></html>
`,
  'utf8',
);
console.log('Vercel output written to', out);
