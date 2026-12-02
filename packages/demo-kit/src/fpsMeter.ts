/** Compact FPS counter with the WebGL-reported GPU name. */

import { mountProjectLinksOnExampleHeader } from './projectLinks';

const CSS_ID = 'ng-fps-meter-css';

const CSS = `
.ng-fps-meter {
  position: fixed;
  left: 12px;
  top: 56px;
  z-index: 50;
  min-width: 150px;
  max-width: 300px;
  padding: 6px 9px;
  box-sizing: border-box;
  background: rgba(7, 13, 18, 0.86);
  border: 1px solid #203640;
  border-radius: 3px;
  color: #e7f0f3;
  font: 10px/1.3 ui-monospace, SFMonoRegular, Consolas, monospace;
  letter-spacing: 0.08em;
  pointer-events: none;
  user-select: none;
  backdrop-filter: blur(4px);
}
.ng-fps-head { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; }
.ng-fps-label { color: #91a6af; text-transform: uppercase; font-weight: 700; }
.ng-fps-value { color: #59d8e8; font-size: 14px; font-weight: 700; font-variant-numeric: tabular-nums; }
.ng-fps-name {
  margin-top: 3px;
  color: #91a6af;
  font-size: 9px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
`;

export interface FpsMeterHandle {
  dispose: () => void;
}

export function normalizeGpuName(raw: string): string {
  let name = raw.trim().replace(/^ANGLE\s*/i, '');
  const renderer = name.match(
    /^(?:Metal|OpenGL|Vulkan|Direct3D\d*|D3D\d*)\s+Renderer:\s*([^,]+)/i,
  );
  if (renderer) {
    name = renderer[1]!;
  } else {
    name = name
      .replace(/^\((.*)\)$/s, '$1')
      .replace(/^[^,]+,\s*/, '');
  }
  name = name
    .replace(/\bIntel\(R\)\s*/gi, 'Intel ')
    .replace(/\s*\(0x[0-9a-f]+.*$/i, '')
    .replace(/\bDirect3D.*$/i, '')
    .replace(/\bOpenGL.*$/i, '')
    .replace(/\s+/g, ' ')
    .trim();
  return name || 'GPU hidden';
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
    return normalizeGpuName(raw);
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

/** Mount one FPS badge into `parent` (defaults to `document.body`). */
export function mountFpsMeter(parent: HTMLElement = document.body): FpsMeterHandle {
  mountProjectLinksOnExampleHeader();

  ensureCss();

  const root = document.createElement('div');
  root.className = 'ng-fps-meter';
  root.innerHTML = `
    <div class="ng-fps-head">
      <span class="ng-fps-label">FPS</span>
      <span class="ng-fps-value">--</span>
    </div>
    <div class="ng-fps-name"></div>
  `;
  parent.appendChild(root);

  const valueEl = root.querySelector('.ng-fps-value') as HTMLSpanElement;
  const nameEl = root.querySelector('.ng-fps-name') as HTMLDivElement;
  const gpuName = readGpuName();
  nameEl.textContent = gpuName;
  nameEl.title = gpuName;

  let raf = 0;
  let last = 0;
  let lastPaint = 0;
  let smoothMs = 1000 / 60;
  let disposed = false;

  function tick(now: number): void {
    if (disposed) return;
    if (last > 0) {
      const dt = Math.min(200, Math.max(1, now - last));
      smoothMs = smoothMs * 0.85 + dt * 0.15;
    }
    last = now;
    if (now - lastPaint > 250) {
      lastPaint = now;
      valueEl.textContent = String(Math.round(1000 / Math.max(smoothMs, 0.1)));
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
