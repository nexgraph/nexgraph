/**
 * Task-Manager-style frame-load meter.
 *
 * Browsers cannot read total system GPU utilisation, so this prefers WebGL2
 * timer-query results for this renderer's GPU time. It falls back to frame time
 * against a 60 fps budget when timer queries are unavailable.
 */

import { gpuLoadPercent, gpuTiming } from '@nexgraph/core';

const CSS_ID = 'ng-gpu-meter-css';
const HISTORY = 240;
const FRAME_BUDGET_MS = 1000 / 60;

const CSS = `
.ng-gpu-meter {
  position: fixed;
  left: 12px;
  top: 56px;
  z-index: 50;
  width: 300px;
  padding: 8px 10px 6px;
  box-sizing: border-box;
  background: rgba(7, 13, 18, 0.86);
  border: 1px solid #203640;
  border-radius: 3px;
  color: #e7f0f3;
  font: 10px/1.3 ui-monospace, SFMono-Regular, Consolas, monospace;
  letter-spacing: 0.08em;
  pointer-events: none;
  user-select: none;
  backdrop-filter: blur(4px);
}
.ng-gpu-head, .ng-gpu-foot {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
}
.ng-gpu-label { color: #91a6af; text-transform: uppercase; font-weight: 700; }
.ng-gpu-value { color: #59d8e8; font-size: 14px; font-weight: 700; font-variant-numeric: tabular-nums; }
.ng-gpu-svg { display: block; width: 100%; height: 62px; margin: 5px 0 3px; }
.ng-gpu-base { stroke: rgba(255,255,255,0.12); stroke-dasharray: 4 4; }
.ng-gpu-name {
  margin-top: 3px;
  color: #91a6af;
  font-size: 9px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.ng-gpu-foot { color: #91a6af; font-size: 9px; font-variant-numeric: tabular-nums; }
.ng-gpu-foot b { color: #e7f0f3; font-weight: 600; }
`;

export interface GpuMeterHandle {
  dispose: () => void;
}

function readGpuName(): string {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') ?? canvas.getContext('webgl');
    if (!gl) return 'GPU unavailable';
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const raw = String(
      gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER),
    );
    const inner = raw.match(/\(([^)]+)\)/);
    const name = (inner ? inner[1] : raw)
      .replace(/^NVIDIA,\s*/i, '')
      .replace(/\s*\(0x[0-9a-f]+.*$/i, '')
      .replace(/Direct3D.*$/i, '')
      .replace(/OpenGL.*$/i, '')
      .trim();
    return name || 'GPU hidden';
  } catch {
    return 'GPU hidden';
  }
}

function ensureCss(): void {
  if (document.getElementById(CSS_ID)) return;
  const style = document.createElement('style');
  style.id = CSS_ID;
  style.textContent = CSS;
  document.head.appendChild(style);
}

/** Mount one meter into `parent` (defaults to `document.body`). */
export function mountGpuMeter(parent: HTMLElement = document.body): GpuMeterHandle {
  ensureCss();

  const root = document.createElement('div');
  root.className = 'ng-gpu-meter';
  root.title =
    'GPU 3D busy time for this page via WebGL2 timer queries; falls back to frame load when unavailable. 100% = fully busy.';
  root.innerHTML = `
    <div class="ng-gpu-head">
      <span class="ng-gpu-label">Frame load</span>
      <span class="ng-gpu-value">--%</span>
    </div>
    <svg class="ng-gpu-svg" viewBox="0 0 300 62" preserveAspectRatio="none" aria-hidden="true">
      <line class="ng-gpu-base" x1="0" x2="300" y1="61" y2="61"></line>
      <polygon fill="#59d8e8" fill-opacity="0.14" points=""></polygon>
      <polyline fill="none" stroke="#59d8e8" stroke-linejoin="round" stroke-width="1.6"
        vector-effect="non-scaling-stroke" points=""></polyline>
    </svg>
    <div class="ng-gpu-foot">
      <span><b class="ng-gpu-fps">--</b> fps</span>
      <span><b class="ng-gpu-ms">--</b> ms frame</span>
      <span><b class="ng-gpu-gpu">--</b> ms gpu</span>
    </div>
    <div class="ng-gpu-name"></div>
  `;
  parent.appendChild(root);

  const valueEl = root.querySelector('.ng-gpu-value') as HTMLSpanElement;
  const labelEl = root.querySelector('.ng-gpu-label') as HTMLSpanElement;
  const fpsEl = root.querySelector('.ng-gpu-fps') as HTMLElement;
  const msEl = root.querySelector('.ng-gpu-ms') as HTMLElement;
  const gpuEl = root.querySelector('.ng-gpu-gpu') as HTMLElement;
  const nameEl = root.querySelector('.ng-gpu-name') as HTMLDivElement;
  const gpuName = readGpuName();
  nameEl.textContent = gpuName;
  nameEl.title = gpuName;
  const polygon = root.querySelector('polygon') as SVGPolygonElement;
  const polyline = root.querySelector('polyline') as SVGPolylineElement;

  const samples: number[] = [];
  let raf = 0;
  let last = 0;
  let lastPaint = 0;
  let smoothMs = FRAME_BUDGET_MS;
  let smoothGpuMs = 0;
  let hasGpuTiming = false;
  let currentLoad = 0;
  let disposed = false;

  function paint(): void {
    const n = samples.length;
    if (n === 0) return;
    const pts = samples.map((v, i) => {
      const x = 300 - ((n - 1 - i) / (HISTORY - 1)) * 300;
      const y = 62 - (Math.min(100, Math.max(0, v)) / 100) * 60 - 1;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    });
    const line = pts.join(' ');
    polyline.setAttribute('points', line);
    const firstX = 300 - ((n - 1) / (HISTORY - 1)) * 300;
    polygon.setAttribute('points', `${firstX.toFixed(1)},62 ${line} 300,62`);
    const load = currentLoad;
    valueEl.textContent = `${load.toFixed(0)}%`;
    labelEl.textContent = hasGpuTiming ? 'GPU 3D' : 'Frame load';
    fpsEl.textContent = String(Math.round(1000 / Math.max(smoothMs, 0.1)));
    msEl.textContent = smoothMs.toFixed(1);
    gpuEl.textContent = hasGpuTiming ? smoothGpuMs.toFixed(2) : '--';
  }

  function tick(now: number): void {
    if (disposed) return;
    if (last > 0) {
      const dt = Math.min(200, Math.max(1, now - last));
      smoothMs = smoothMs * 0.85 + dt * 0.15;
      const sample = gpuTiming.sample();
      const fresh = sample !== null && now - sample.at < 1500;
      hasGpuTiming = fresh;
      if (fresh && sample) {
        smoothGpuMs =
          smoothGpuMs === 0
            ? sample.ms
            : smoothGpuMs * 0.8 + sample.ms * 0.2;
        currentLoad = gpuLoadPercent(smoothGpuMs, smoothMs);
      } else {
        smoothGpuMs = 0;
        currentLoad = Math.min(100, Math.max(0, (dt / FRAME_BUDGET_MS) * 100));
      }
      samples.push(currentLoad);
      if (samples.length > HISTORY) samples.shift();
    }
    last = now;
    if (now - lastPaint > 250) {
      lastPaint = now;
      paint();
    }
    raf = requestAnimationFrame(tick);
  }
  raf = requestAnimationFrame(tick);

  return {
    dispose: () => {
      disposed = true;
      cancelAnimationFrame(raf);
      root.remove();
    },
  };
}
