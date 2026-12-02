import type {
  EdgeWeightInfluence,
  ForceConfig,
  ForceLayoutPresetId,
  ForceScaleMode,
  IntegrationMode,
  LabelFontOptions,
  LinkAttractionMode,
  Renderer,
} from '@nexgraph/core';
import { DEMO_DEFAULTS } from './defaults';
import { projectLinksElement, projectLinksFlavorFromPath } from './projectLinks';
import { SHAPES, type ShapeId } from './shapes';
import {
  CUSTOM_LABEL_FONT_WEIGHTS,
  LABEL_FONT_PRESETS,
  parseCustomLabelFont,
} from './labelFonts';

// ── Styles ──────────────────────────────────────────────────────────

const PANEL_CSS = `
/* Palette shared with the generated field-guide HTML: teal ink on near-black, hairline rules. */
:root {
  --kx-bg: #070d12;
  --kx-panel: #0d171e;
  --kx-panel-2: #111f27;
  --kx-line: #203640;
  --kx-ink: #e7f0f3;
  --kx-muted: #91a6af;
  --kx-cyan: #59d8e8;
  --kx-green: #6ee7b7;
  --kx-amber: #f6c77a;
  --kx-mono: ui-monospace, SFMono-Regular, Consolas, monospace;
  --kx-sans: "Segoe UI", Arial, sans-serif;
}
.kx-panel {
  position: absolute; top: 10px; right: 10px; bottom: 10px;
  width: 292px; max-height: calc(100% - 20px);
  overflow-y: auto; overflow-x: hidden;
  background: linear-gradient(150deg, rgba(15,27,34,.96), rgba(8,15,20,.98));
  border: 1px solid var(--kx-line);
  border-radius: 6px;
  box-shadow: 0 20px 65px #0007;
  color: var(--kx-ink);
  font: 12px/1.5 var(--kx-sans);
  padding: 0; z-index: 20;
  backdrop-filter: blur(12px);
  scrollbar-width: thin;
  scrollbar-color: #31515b transparent;
}
.kx-panel-head {
  position: sticky; top: 0; z-index: 2;
  display: flex; align-items: center; justify-content: space-between; gap: 8px;
  padding: 8px 10px 8px 14px;
  background: linear-gradient(150deg, rgba(15,27,34,.98), rgba(8,15,20,.98));
  border-bottom: 1px solid var(--kx-line);
}
.kx-panel-head-title {
  color: var(--kx-cyan);
  font: 10px var(--kx-mono);
  letter-spacing: .12em;
  text-transform: uppercase;
}
.kx-panel::-webkit-scrollbar { width: 5px; }
.kx-panel::-webkit-scrollbar-thumb { background: #31515b; border-radius: 3px; }
.kx-section { padding: 12px 14px; border-bottom: 1px solid var(--kx-line); }
.kx-section:last-child { border-bottom: none; }
.kx-title {
  display: flex; align-items: center; gap: 7px;
  font: 10px var(--kx-mono); text-transform: uppercase;
  letter-spacing: .12em; color: var(--kx-cyan);
  margin-bottom: 10px;
}
.kx-title::before {
  content: ''; width: 3px; height: 10px; flex: none;
  background: var(--kx-cyan); border-radius: 1px;
}
.kx-row { display: flex; align-items: center; gap: 8px; margin-bottom: 7px; }
.kx-row:last-child { margin-bottom: 0; }
.kx-label { font: 11px/1.4 var(--kx-sans); color: var(--kx-muted); flex: 1; }
.kx-val {
  font: 11px var(--kx-mono); color: var(--kx-green);
  min-width: 50px; text-align: right; font-variant-numeric: tabular-nums;
}
.kx-btn {
  display: inline-flex; align-items: center; justify-content: center;
  padding: 5px 11px;
  border: 1px solid #31515b;
  border-radius: 999px;
  background: rgba(13,23,30,.9);
  color: #b9d3d9;
  font: 10px var(--kx-mono);
  cursor: pointer;
  transition: background .15s, border-color .15s, color .15s;
}
.kx-btn:hover { background: rgba(89,216,232,.1); border-color: var(--kx-cyan); color: var(--kx-cyan); }
.kx-btn.active {
  background: rgba(89,216,232,.16); border-color: var(--kx-cyan); color: var(--kx-cyan);
  box-shadow: inset 0 0 0 1px rgba(89,216,232,.12);
}
.kx-btn:focus-visible, .kx-url-input:focus-visible, .kx-select:focus-visible {
  outline: 1px solid var(--kx-cyan); outline-offset: 1px;
}
.kx-btn-group { display: flex; gap: 6px; flex-wrap: wrap; }
.kx-range { width: 100%; margin: 2px 0 0; accent-color: var(--kx-cyan); cursor: pointer; }
.kx-file-input { display: none; }
.kx-file-label {
  display: flex; align-items: center; justify-content: center;
  padding: 8px; border: 1px dashed #31515b;
  border-radius: 4px; cursor: pointer;
  font: 10px var(--kx-mono); color: var(--kx-muted);
  transition: border-color .15s, color .15s, background .15s;
}
.kx-file-label:hover {
  border-color: var(--kx-cyan); color: var(--kx-cyan);
  background: rgba(89,216,232,.06);
}
.kx-url-input {
  width: 100%; padding: 6px 9px; border: 1px solid var(--kx-line);
  border-radius: 4px; background: var(--kx-panel);
  color: var(--kx-ink); font: 10px var(--kx-mono);
  outline: none; box-sizing: border-box;
}
.kx-url-input::placeholder { color: #64808a; }
.kx-url-input:focus { border-color: var(--kx-cyan); box-shadow: 0 0 0 2px rgba(89,216,232,.1); }
.kx-toggle { position: relative; width: 32px; height: 18px; flex-shrink: 0; cursor: pointer; }
.kx-toggle input { display: none; }
.kx-toggle .track {
  position: absolute; inset: 0; background: #16262e;
  border: 1px solid var(--kx-line);
  border-radius: 9px; transition: background .2s, border-color .2s;
}
.kx-toggle input:checked + .track { background: rgba(89,216,232,.35); border-color: var(--kx-cyan); }
.kx-toggle .thumb {
  position: absolute; top: 3px; left: 3px; width: 12px; height: 12px;
  background: var(--kx-muted); border-radius: 50%;
  transition: transform .2s, background .2s;
}
.kx-toggle input:checked ~ .thumb { transform: translateX(14px); background: var(--kx-cyan); }
.kx-status {
  font: 10px/1.5 var(--kx-mono); color: var(--kx-muted);
  padding: 4px 0 4px 12px; position: relative;
}
.kx-status::before {
  content: ''; position: absolute; left: 0; top: 8px;
  width: 5px; height: 5px; border-radius: 50%; background: var(--kx-green);
}
.kx-help { margin: 0 0 8px; color: var(--kx-muted); font-size: 11px; }
.kx-help:last-child { margin-bottom: 0; }
.kx-help b { color: var(--kx-ink); font-weight: 600; }
.kx-select {
  width: 100%; padding: 6px 9px; border: 1px solid var(--kx-line);
  border-radius: 4px; background: var(--kx-panel);
  color: var(--kx-ink); font: 11px var(--kx-sans);
  outline: none; box-sizing: border-box;
}
.kx-select:focus { border-color: var(--kx-cyan); box-shadow: 0 0 0 2px rgba(89,216,232,.1); }
.kx-details { margin-top: 10px; }
.kx-details summary {
  cursor: pointer; font: 10px var(--kx-mono); color: var(--kx-cyan);
  letter-spacing: .08em; text-transform: uppercase; user-select: none;
  list-style: none;
}
.kx-details summary::-webkit-details-marker { display: none; }
.kx-details summary::before { content: '▸ '; display: inline-block; transition: transform .15s; }
.kx-details[open] summary::before { transform: rotate(90deg); }
.kx-details .kx-inner {
  padding: 10px 0 0 10px; margin-top: 8px;
  border-left: 1px solid var(--kx-line);
}
.kx-subtitle {
  font: 10px var(--kx-mono); text-transform: uppercase;
  letter-spacing: .1em; color: var(--kx-muted); margin: 14px 0 8px;
}
.kx-section > .kx-subtitle:first-child { margin-top: 4px; }
.kx-loader {
  position: fixed; inset: 0; z-index: 5;
  display: flex; align-items: center; justify-content: center;
  background: rgba(7,13,18,.72);
  backdrop-filter: blur(4px);
  opacity: 0; pointer-events: none;
  transition: opacity .2s;
}
.kx-loader.visible { opacity: 1; }
.kx-loader-inner {
  display: flex; flex-direction: column; align-items: center; gap: 14px;
  padding: 22px 28px;
  border: 1px solid var(--kx-line);
  border-radius: 6px;
  background: linear-gradient(150deg, rgba(15,27,34,.96), rgba(8,15,20,.98));
  box-shadow: 0 20px 65px #0008;
  color: var(--kx-ink);
  font: 11px var(--kx-mono);
  letter-spacing: .04em;
}
.kx-spinner {
  width: 32px; height: 32px;
  border: 3px solid rgba(89,216,232,.15);
  border-top-color: var(--kx-cyan);
  border-radius: 50%;
  animation: kx-spin .7s linear infinite;
}
@keyframes kx-spin { to { transform: rotate(360deg); } }
`;

// ── Types ───────────────────────────────────────────────────────────

export interface DatasetPreset {
  id: string;
  label: string;
  nodeCount: number;
  edgesPerNode: number;
  /** Seed for the deterministic generator, shared by both playgrounds. */
  seed: number;
}

/** How billboard radii are derived (`File` = loaded/store sizes). */
export type NodeSizeMode = 'file' | 'degree' | 'incident_weight';

/** Prepared figures also available in the React playground. */
export interface SettingsPanelCallbacks {
  onLoadPreset: (preset: DatasetPreset) => void;
  onLoadShape: (shape: ShapeId) => void;
  onLoadFile: (file: File) => void;
  onLoadURL: (url: string) => void;
  /** Download current graph as JSON with node positions (reload without force layout). */
  onExportGraphJson: () => void;
  /** Degree / weight visibility thresholds (demo wiring to graph masks). */
  onGraphFilterChange: (minDegree: number, minWeight: number) => void;
  onEdgeBudgetChange: (budget: number) => void;
  onEdgeSampleChange: (budget: number) => void;
  onEdgeMaxDistChange: (dist: number) => void;
  onProgressiveToggle: (on: boolean) => void;
  onEdgesVisibleToggle: (visible: boolean) => void;
  onForceLayout: () => void;
  onStopLayout: () => void;
  /** Restore node xyz to snapshot taken when the graph was last loaded (preset / file / URL). */
  onResetDatasetPositions: () => void;
  /** d3 `forceCenter` strength toward origin — default **1** (typical d3-style default). */
  onLayoutCenterStrengthChange: (strength: number) => void;
  onLabelsToggle: (visible: boolean) => void;
  onAxesToggle: (visible: boolean) => void;
  /** Cap on nodes that receive labels (scan order). */
  onMaxVisibleLabelsChange: (count: number) => void;
  /** Label font picked from the presets or typed in as a custom family / font file URL. */
  onLabelFontChange: (font: LabelFontOptions) => void;
  /** Relative multiplier applied after auto node sizing from the layout bbox + node count. */
  onNodeSizeBiasChange: (bias: number) => void;
  /** Radii from file/parser vs degree vs sum of visible edge weights. */
  onNodeSizeModeChange: (mode: NodeSizeMode) => void;
  /** Scales force-layout ideal link length (`ForceLayout.edgeLengthMultiplier`). */
  onEdgeLengthMultiplierChange: (multiplier: number) => void;
  /** Global edge line opacity (`Renderer.edgeOpacity`, 0–1). */
  onEdgeOpacityChange: (opacity: number) => void;

  /** Barnes–Hut / weighted-edge knobs (see {@link ForceConfig}). */
  onForceLayoutPresetChange: (presetId: ForceLayoutPresetId) => void;
  onForceLayoutAdvancedChange: (
    patch: Partial<
      Pick<
        ForceConfig,
        | 'theta'
        | 'distanceMin'
        | 'forceScaleMode'
        | 'edgeWeightInfluence'
        | 'linkAttractionMode'
        | 'integrationMode'
        | 'clampVelocity'
        | 'recenterOnFinish'
      >
    >,
  ) => void;
}

// ── Panel ───────────────────────────────────────────────────────────

export interface ForcePhysicsUiState {
  presetId: ForceLayoutPresetId;
  theta: number;
  distanceMin: number;
  forceScaleMode: ForceScaleMode;
  edgeWeightInfluence: EdgeWeightInfluence;
  linkAttractionMode: LinkAttractionMode;
  integrationMode: IntegrationMode;
  clampVelocity: boolean;
  recenterOnFinish: boolean;
}

export class SettingsPanel {
  readonly element: HTMLDivElement;
  private statusEl!: HTMLDivElement;
  private loaderEl: HTMLDivElement;
  private loaderTextEl: HTMLSpanElement;
  private callbacks: SettingsPanelCallbacks;
  private renderer: Renderer;
  private nodeSizeMode: NodeSizeMode = DEMO_DEFAULTS.nodeSizeMode;
  private activeShapeBtn: HTMLButtonElement | null = null;

  private phyIgnoreInput = false;
  private phyPresetSelect!: HTMLSelectElement;
  private phyThetaVal!: HTMLSpanElement;
  private phyDistMinVal!: HTMLSpanElement;
  private phyThetaSlider!: HTMLInputElement;
  private phyDistMinSlider!: HTMLInputElement;
  private phyScaleSelect!: HTMLSelectElement;
  private phyWeightSelect!: HTMLSelectElement;
  private phyLinkSelect!: HTMLSelectElement;
  private phyIntSelect!: HTMLSelectElement;
  private phyClampVelInput!: HTMLInputElement;
  private phyRecenterInput!: HTMLInputElement;
  private nodeSizeBiasSlider!: HTMLInputElement;
  private nodeSizeBiasVal!: HTMLSpanElement;
  private edgeOpacitySlider!: HTMLInputElement;
  private edgeOpacityVal!: HTMLSpanElement;

  constructor(
    parent: HTMLElement,
    renderer: Renderer,
    callbacks: SettingsPanelCallbacks,
    presets: DatasetPreset[],
  ) {
    this.callbacks = callbacks;
    this.renderer = renderer;

    const style = document.createElement('style');
    style.textContent = PANEL_CSS;
    document.head.appendChild(style);

    this.element = document.createElement('div');
    this.element.className = 'kx-panel';
    parent.appendChild(this.element);

    const head = document.createElement('div');
    head.className = 'kx-panel-head';
    const title = document.createElement('span');
    title.className = 'kx-panel-head-title';
    title.textContent = 'Nexgraph / Control';
    head.appendChild(title);
    head.appendChild(projectLinksElement(projectLinksFlavorFromPath(), 'header'));
    this.element.appendChild(head);

    // Fullscreen loading overlay
    this.loaderEl = document.createElement('div');
    this.loaderEl.className = 'kx-loader';
    const inner = document.createElement('div');
    inner.className = 'kx-loader-inner';
    inner.innerHTML = '<div class="kx-spinner"></div>';
    this.loaderTextEl = document.createElement('span');
    this.loaderTextEl.textContent = 'Generating graph...';
    inner.appendChild(this.loaderTextEl);
    this.loaderEl.appendChild(inner);
    document.body.appendChild(this.loaderEl);

    this.buildStartHereSection();
    this.buildDataSection(presets);
    this.buildShapesSection();
    this.buildLayoutSection();
    this.buildRendererSection();
    this.buildGraphFiltersSection();
    this.buildEdgeSection();
    this.buildLODSection();
    this.buildDisplaySection();
    this.buildStatusSection();
  }

  setStatus(text: string): void {
    this.statusEl.textContent = text;
  }

  /** Sync physics widgets after preset change or external reset (no callbacks fired). */
  syncForcePhysicsControls(state: ForcePhysicsUiState): void {
    this.phyIgnoreInput = true;
    try {
      this.phyPresetSelect.value = state.presetId;
      this.phyThetaSlider.value = String(state.theta);
      this.phyThetaVal.textContent = state.theta.toFixed(2);
      this.phyDistMinSlider.value = String(state.distanceMin);
      this.phyDistMinVal.textContent = state.distanceMin.toFixed(2);
      this.phyScaleSelect.value = state.forceScaleMode;
      this.phyWeightSelect.value = state.edgeWeightInfluence;
      this.phyLinkSelect.value = state.linkAttractionMode;
      this.phyIntSelect.value = state.integrationMode;
      this.phyClampVelInput.checked = state.clampVelocity;
      this.phyRecenterInput.checked = state.recenterOnFinish;
    } finally {
      this.phyIgnoreInput = false;
    }
  }

  syncNodeSizeBias(bias: number): void {
    const v = Number.isFinite(bias) ? bias : 1;
    this.nodeSizeBiasSlider.value = String(v);
    this.nodeSizeBiasVal.textContent = `${v.toFixed(2)}×`;
  }

  /** Sync the Edge opacity slider (0–1) without firing {@link SettingsPanelCallbacks.onEdgeOpacityChange}. */
  syncEdgeOpacity(opacity: number): void {
    const pct = Math.round(
      Math.min(1, Math.max(0, Number.isFinite(opacity) ? opacity : 0)) * 100,
    );
    this.edgeOpacitySlider.value = String(pct);
    this.edgeOpacityVal.textContent = String(pct);
  }

  showLoader(text = 'Generating graph...'): void {
    this.loaderTextEl.textContent = text;
    this.loaderEl.classList.add('visible');
    this.renderer.controls.enabled = false;
  }

  hideLoader(): void {
    this.loaderEl.classList.remove('visible');
    this.renderer.controls.enabled = true;
  }

  dispose(): void {
    this.element.remove();
    this.loaderEl.remove();
  }

  // ── Sections ────────────────────────────────────────────────────

  /** Short orientation for first-time visitors — kept identical in the React playground. */
  private buildStartHereSection(): void {
    const sec = this.section('Start here');
    const steps: Array<[string, string]> = [
      ['1 · Pick a graph', 'Use a preset below, drop a JSON/CSV file, or paste a URL. The 500-edge preset loads on start.'],
      ['2 · Run layout', 'Auto Layout runs force physics in a worker. Use it when nodes have no saved positions.'],
      ['3 · Explore', 'Drag to orbit, wheel to zoom. Sliders change node size, edges and visible labels.'],
    ];
    for (const [head, body] of steps) {
      const help = el('div', 'kx-help');
      help.innerHTML = `<b>${head}</b> — ${body}`;
      sec.appendChild(help);
    }
  }

  /** Prepared figures, mirrored in the React playground. */
  private buildShapesSection(): void {
    const sec = this.section('Shapes');
    const group = el('div', 'kx-btn-group');
    for (const shape of SHAPES) {
      const btn = el('button', 'kx-btn') as HTMLButtonElement;
      btn.textContent = `${shape.label} · ${shape.nodeCount.toLocaleString()} nodes`;
      btn.title = `Load the ${shape.label} figure`;
      btn.addEventListener('click', () => {
        if (this.activeShapeBtn) this.activeShapeBtn.classList.remove('active');
        btn.classList.add('active');
        this.activeShapeBtn = btn;
        this.callbacks.onLoadShape(shape.id);
      });
      group.appendChild(btn);
    }
    sec.appendChild(group);
  }

  private buildDataSection(presets: DatasetPreset[]): void {
    const sec = this.section('Data');

    // Presets
    const group = el('div', 'kx-btn-group');
    for (const p of presets) {
      const btn = el('button', 'kx-btn');
      btn.textContent = `${p.label} · ${p.nodeCount.toLocaleString()} nodes`;
      btn.addEventListener('click', () => this.callbacks.onLoadPreset(p));
      group.appendChild(btn);
    }
    sec.appendChild(group);

    // File input
    const fileInput = el('input', 'kx-file-input') as HTMLInputElement;
    fileInput.type = 'file';
    fileInput.accept = '.json,.csv';
    fileInput.addEventListener('change', () => {
      if (fileInput.files?.[0]) {
        this.callbacks.onLoadFile(fileInput.files[0]);
        fileInput.value = '';
      }
    });
    const fileLabel = el('label', 'kx-file-label');
    fileLabel.textContent = 'Drop file or click to load (JSON / CSV)';
    fileLabel.appendChild(fileInput);
    // Do not call fileInput.click() here: the label already activates the nested
    // input, and an extra programmatic click opens the picker twice.
    sec.appendChild(fileLabel);

    // URL input
    const urlRow = el('div', 'kx-row');
    const urlInput = el('input', 'kx-url-input') as HTMLInputElement;
    urlInput.placeholder = 'https://... (Enter to load)';
    urlInput.addEventListener('keydown', (e) => {
      if ((e as KeyboardEvent).key === 'Enter' && urlInput.value.trim()) {
        this.callbacks.onLoadURL(urlInput.value.trim());
        urlInput.value = '';
      }
    });
    urlRow.appendChild(urlInput);
    sec.appendChild(urlRow);

    const exportBtn = el('button', 'kx-btn') as HTMLButtonElement;
    exportBtn.type = 'button';
    exportBtn.textContent = 'Export JSON (with positions)';
    exportBtn.title =
      'Download labels, current x/y/z per node, and edges. Re-import skips auto-layout.';
    exportBtn.addEventListener('click', () =>
      this.callbacks.onExportGraphJson(),
    );
    sec.appendChild(exportBtn);
  }

  private buildLayoutSection(): void {
    const sec = this.section('Layout');
    const group = el('div', 'kx-btn-group');

    const startBtn = el('button', 'kx-btn');
    startBtn.textContent = 'Auto Layout';
    startBtn.title =
      'Runs the solver once. Repeat clicks do nothing if physics match the last convergence. While idle, changing physics re-runs automatically after a short pause.';
    startBtn.addEventListener('click', () => this.callbacks.onForceLayout());
    group.appendChild(startBtn);

    const stopBtn = el('button', 'kx-btn');
    stopBtn.textContent = 'Stop';
    stopBtn.title = 'Interrupts the worker; positions stay where they are.';
    stopBtn.addEventListener('click', () => this.callbacks.onStopLayout());
    group.appendChild(stopBtn);

    const resetBtn = el('button', 'kx-btn');
    resetBtn.textContent = 'Reset';
    resetBtn.title =
      'Restore node xyz from when this graph was loaded (preset / file / URL).';
    resetBtn.addEventListener('click', () =>
      this.callbacks.onResetDatasetPositions(),
    );
    group.appendChild(resetBtn);

    sec.appendChild(group);
  }

  /** Force simulation + layout multiplier — grouped under Renderer for discoverability. */
  private appendForceSimulationControls(sec: HTMLElement): void {
    this.subsectionTitle(sec, 'Force simulation');

    const presetRow = el('div', 'kx-row');
    const presetLbl = el('span', 'kx-label');
    presetLbl.textContent = 'Physics preset';
    presetLbl.title =
      'Interoperability: nominal charge/link, d3-like links. Stability: auto scale + legacy springs/tick order.';
    presetRow.appendChild(presetLbl);
    sec.appendChild(presetRow);

    this.phyPresetSelect = el('select', 'kx-select') as HTMLSelectElement;
    for (const opt of [
      { v: 'interoperability', t: 'Interoperability' },
      { v: 'stability', t: 'Stability (dense)' },
    ] as const) {
      const o = document.createElement('option');
      o.value = opt.v;
      o.textContent = opt.t;
      this.phyPresetSelect.appendChild(o);
    }
    this.phyPresetSelect.addEventListener('change', () => {
      if (this.phyIgnoreInput) return;
      this.callbacks.onForceLayoutPresetChange(
        this.phyPresetSelect.value as ForceLayoutPresetId,
      );
    });
    sec.appendChild(this.phyPresetSelect);
    this.phyPresetSelect.value = DEMO_DEFAULTS.forcePreset;

    this.sliderRow(
      sec,
      'Center gravity',
      0,
      3,
      DEMO_DEFAULTS.centerStrength,
      0.05,
      (v) => this.callbacks.onLayoutCenterStrengthChange(v),
      'd3 forceCenter strength toward (0,0,0). Default in libraries is 1; 0 disables.',
    );

    this.sliderRowMultiplier(
      sec,
      'Edge length (layout)',
      0.25,
      3,
      DEMO_DEFAULTS.edgeLengthMultiplier,
      0.05,
      (v) => this.callbacks.onEdgeLengthMultiplierChange(v),
    );

    const adv = el('details', 'kx-details') as HTMLDetailsElement;
    const sum = el('summary', '');
    sum.textContent = 'Advanced force parameters';
    adv.appendChild(sum);
    const inner = el('div', 'kx-inner');
    adv.appendChild(inner);

    const thetaRow = el('div', 'kx-row');
    const thetaLbl = el('span', 'kx-label');
    thetaLbl.textContent = 'Barnes–Hut θ';
    thetaLbl.title =
      'Opening criterion (d3 default ≈ 0.9). Lower = more accurate, slower.';
    this.phyThetaVal = el('span', 'kx-val') as HTMLSpanElement;
    this.phyThetaVal.textContent = DEMO_DEFAULTS.physics.theta.toFixed(2);
    thetaRow.appendChild(thetaLbl);
    thetaRow.appendChild(this.phyThetaVal);
    inner.appendChild(thetaRow);
    this.phyThetaSlider = document.createElement('input');
    this.phyThetaSlider.type = 'range';
    this.phyThetaSlider.className = 'kx-range';
    this.phyThetaSlider.min = '0.35';
    this.phyThetaSlider.max = '1.2';
    this.phyThetaSlider.step = '0.05';
    this.phyThetaSlider.addEventListener('input', () => {
      if (this.phyIgnoreInput) return;
      const v = Number(this.phyThetaSlider.value);
      this.phyThetaVal.textContent = v.toFixed(2);
      this.callbacks.onForceLayoutAdvancedChange({ theta: v });
    });
    this.phyThetaSlider.value = String(DEMO_DEFAULTS.physics.theta);
    inner.appendChild(this.phyThetaSlider);

    const dmRow = el('div', 'kx-row');
    const dmLbl = el('span', 'kx-label');
    dmLbl.textContent = 'Charge distanceMin';
    dmLbl.title = 'Minimum distance² floor for repulsion (d3 default 1).';
    this.phyDistMinVal = el('span', 'kx-val') as HTMLSpanElement;
    this.phyDistMinVal.textContent = DEMO_DEFAULTS.physics.distanceMin.toFixed(2);
    dmRow.appendChild(dmLbl);
    dmRow.appendChild(this.phyDistMinVal);
    inner.appendChild(dmRow);
    this.phyDistMinSlider = document.createElement('input');
    this.phyDistMinSlider.type = 'range';
    this.phyDistMinSlider.className = 'kx-range';
    this.phyDistMinSlider.min = '0.1';
    this.phyDistMinSlider.max = '4';
    this.phyDistMinSlider.step = '0.05';
    this.phyDistMinSlider.addEventListener('input', () => {
      if (this.phyIgnoreInput) return;
      const v = Number(this.phyDistMinSlider.value);
      this.phyDistMinVal.textContent = v.toFixed(2);
      this.callbacks.onForceLayoutAdvancedChange({ distanceMin: v });
    });
    this.phyDistMinSlider.value = String(DEMO_DEFAULTS.physics.distanceMin);
    inner.appendChild(this.phyDistMinSlider);

    const scaleLblRow = el('div', 'kx-row');
    const scaleLbl = el('span', 'kx-label');
    scaleLbl.textContent = 'Force scale mode';
    scaleLbl.title =
      'None: nominal link distance / charge. Auto: rescale from graph size.';
    scaleLblRow.appendChild(scaleLbl);
    inner.appendChild(scaleLblRow);
    this.phyScaleSelect = el('select', 'kx-select') as HTMLSelectElement;
    for (const opt of [
      { v: 'none', t: 'none (nominal)' },
      { v: 'auto', t: 'auto (graph size)' },
    ] as const) {
      const o = document.createElement('option');
      o.value = opt.v;
      o.textContent = opt.t;
      this.phyScaleSelect.appendChild(o);
    }
    this.phyScaleSelect.addEventListener('change', () => {
      if (this.phyIgnoreInput) return;
      this.callbacks.onForceLayoutAdvancedChange({
        forceScaleMode: this.phyScaleSelect.value as ForceScaleMode,
      });
    });
    inner.appendChild(this.phyScaleSelect);
    this.phyScaleSelect.value = DEMO_DEFAULTS.physics.forceScaleMode;

    const wLblRow = el('div', 'kx-row');
    const wLbl = el('span', 'kx-label');
    wLbl.textContent = 'Edge weight influence';
    wLbl.title =
      'When the loaded graph has per-edge weights. Uniform weights behave like off.';
    wLblRow.appendChild(wLbl);
    inner.appendChild(wLblRow);
    this.phyWeightSelect = el('select', 'kx-select') as HTMLSelectElement;
    for (const opt of [
      { v: 'off', t: 'off' },
      { v: 'linkStrength', t: 'link strength (∝√w)' },
      { v: 'linkDistance', t: 'link distance (∝1/√w)' },
      { v: 'both', t: 'both' },
    ] as const) {
      const o = document.createElement('option');
      o.value = opt.v;
      o.textContent = opt.t;
      this.phyWeightSelect.appendChild(o);
    }
    this.phyWeightSelect.addEventListener('change', () => {
      if (this.phyIgnoreInput) return;
      this.callbacks.onForceLayoutAdvancedChange({
        edgeWeightInfluence: this.phyWeightSelect.value as EdgeWeightInfluence,
      });
    });
    inner.appendChild(this.phyWeightSelect);
    this.phyWeightSelect.value = DEMO_DEFAULTS.physics.edgeWeightInfluence;

    const linkLblRow = el('div', 'kx-row');
    const linkLbl = el('span', 'kx-label');
    linkLbl.textContent = 'Link attraction';
    linkLbl.title =
      'd3-like: velocity-aware springs. Position-only: legacy stability path.';
    linkLblRow.appendChild(linkLbl);
    inner.appendChild(linkLblRow);
    this.phyLinkSelect = el('select', 'kx-select') as HTMLSelectElement;
    for (const opt of [
      { v: 'd3_like', t: 'd3-like' },
      { v: 'nexgraph_custom', t: 'position-only (legacy)' },
    ] as const) {
      const o = document.createElement('option');
      o.value = opt.v;
      o.textContent = opt.t;
      this.phyLinkSelect.appendChild(o);
    }
    this.phyLinkSelect.addEventListener('change', () => {
      if (this.phyIgnoreInput) return;
      this.callbacks.onForceLayoutAdvancedChange({
        linkAttractionMode: this.phyLinkSelect.value as LinkAttractionMode,
      });
    });
    inner.appendChild(this.phyLinkSelect);
    this.phyLinkSelect.value = DEMO_DEFAULTS.physics.linkAttractionMode;

    const intLblRow = el('div', 'kx-row');
    const intLbl = el('span', 'kx-label');
    intLbl.textContent = 'Integration tick';
    intLbl.title =
      'Standard: link forces then charge (d3 order). Legacy: charge then link.';
    intLblRow.appendChild(intLbl);
    inner.appendChild(intLblRow);
    this.phyIntSelect = el('select', 'kx-select') as HTMLSelectElement;
    for (const opt of [
      { v: 'standard', t: 'standard (link→charge)' },
      { v: 'legacy', t: 'legacy (charge→link)' },
    ] as const) {
      const o = document.createElement('option');
      o.value = opt.v;
      o.textContent = opt.t;
      this.phyIntSelect.appendChild(o);
    }
    this.phyIntSelect.addEventListener('change', () => {
      if (this.phyIgnoreInput) return;
      this.callbacks.onForceLayoutAdvancedChange({
        integrationMode: this.phyIntSelect.value as IntegrationMode,
      });
    });
    inner.appendChild(this.phyIntSelect);
    this.phyIntSelect.value = DEMO_DEFAULTS.physics.integrationMode;

    const clampRow = el('div', 'kx-row');
    const clampLbl = el('span', 'kx-label');
    clampLbl.textContent = 'Clamp max velocity';
    clampLbl.title =
      'When on, speed per node is capped by maxVelocity in worker defaults.';
    clampRow.appendChild(clampLbl);
    const clampToggle = el('label', 'kx-toggle');
    this.phyClampVelInput = document.createElement('input');
    this.phyClampVelInput.type = 'checkbox';
    this.phyClampVelInput.checked = DEMO_DEFAULTS.physics.clampVelocity;
    const clampTrack = el('span', 'track');
    const clampThumb = el('span', 'thumb');
    clampToggle.appendChild(this.phyClampVelInput);
    clampToggle.appendChild(clampTrack);
    clampToggle.appendChild(clampThumb);
    this.phyClampVelInput.addEventListener('change', () => {
      if (this.phyIgnoreInput) return;
      this.callbacks.onForceLayoutAdvancedChange({
        clampVelocity: this.phyClampVelInput.checked,
      });
    });
    clampRow.appendChild(clampToggle);
    inner.appendChild(clampRow);

    const recentRow = el('div', 'kx-row');
    const recentLbl = el('span', 'kx-label');
    recentLbl.textContent = 'Recenter when stable';
    recentLbl.title =
      'After convergence, shift centroid to layout center (camera-fit helper).';
    recentRow.appendChild(recentLbl);
    const recentToggle = el('label', 'kx-toggle');
    this.phyRecenterInput = document.createElement('input');
    this.phyRecenterInput.type = 'checkbox';
    this.phyRecenterInput.checked = DEMO_DEFAULTS.physics.recenterOnFinish;
    const recentTrack = el('span', 'track');
    const recentThumb = el('span', 'thumb');
    recentToggle.appendChild(this.phyRecenterInput);
    recentToggle.appendChild(recentTrack);
    recentToggle.appendChild(recentThumb);
    this.phyRecenterInput.addEventListener('change', () => {
      if (this.phyIgnoreInput) return;
      this.callbacks.onForceLayoutAdvancedChange({
        recenterOnFinish: this.phyRecenterInput.checked,
      });
    });
    recentRow.appendChild(recentToggle);
    inner.appendChild(recentRow);

    sec.appendChild(adv);
  }

  private buildGraphFiltersSection(): void {
    const sec = this.section('Graph filters');
    let minDegree = DEMO_DEFAULTS.minDegree;
    let minWeight = DEMO_DEFAULTS.minWeight;
    const emit = (): void => {
      this.callbacks.onGraphFilterChange(minDegree, minWeight);
    };

    const mk = (label: string, key: 'degree' | 'weight'): void => {
      const row = el('div', 'kx-row');
      const lbl = el('span', 'kx-label');
      lbl.textContent = label;
      const val = el('span', 'kx-val');
      val.textContent =
        key === 'degree' ? String(minDegree) : String(minWeight);
      row.appendChild(lbl);
      row.appendChild(val);
      sec.appendChild(row);

      const slider = document.createElement('input');
      slider.type = 'range';
      slider.className = 'kx-range';
      slider.min = '1';
      slider.max = '100';
      slider.step = '1';
      slider.value = key === 'degree' ? String(minDegree) : String(minWeight);
      slider.addEventListener('input', () => {
        const v = Number(slider.value);
        if (key === 'degree') minDegree = v;
        else minWeight = v;
        val.textContent = String(v);
        emit();
      });
      sec.appendChild(slider);
    };

    mk('Degree ≥', 'degree');
    mk('Weight ≥', 'weight');
    emit();
  }

  private buildEdgeSection(): void {
    const sec = this.section('Edges');

    // Visible toggle
    this.toggleRow(sec, 'Show edges', DEMO_DEFAULTS.edgesVisible, (on) =>
      this.callbacks.onEdgesVisibleToggle(on),
    );

    // Budget slider
    this.sliderRow(sec, 'Budget (0=off)', DEMO_DEFAULTS.edgeBudget, 2_000_000, 0, 10_000, (v) =>
      this.callbacks.onEdgeBudgetChange(v),
    );

    // Sample slider
    this.sliderRow(sec, 'Sample (0=off)', DEMO_DEFAULTS.edgeSampleBudget, 2_000_000, 0, 10_000, (v) =>
      this.callbacks.onEdgeSampleChange(v),
    );
  }

  private buildLODSection(): void {
    const sec = this.section('LOD');

    this.sliderRow(sec, 'Edge draw dist (0=all)', DEMO_DEFAULTS.edgeMaxDistance, 100, 0, 1, (v) =>
      this.callbacks.onEdgeMaxDistChange(v),
    );

    this.toggleRow(sec, 'Progressive load', DEMO_DEFAULTS.progressive, (on) =>
      this.callbacks.onProgressiveToggle(on),
    );
  }

  private buildRendererSection(): void {
    const sec = this.section('Renderer');

    this.appendForceSimulationControls(sec);

    this.subsectionTitle(sec, 'Draw style');

    this.buildNodeSizeModeRow(sec);

    {
      const row = el('div', 'kx-row');
      const lbl = el('span', 'kx-label');
      lbl.textContent = 'Node size × fit';
      lbl.setAttribute(
        'title',
        'Adjusts auto billboard sizing (from layout extent + node count). 1× = recommended.',
      );
      const val = el('span', 'kx-val');
      val.textContent = `${DEMO_DEFAULTS.nodeSizeBias.toFixed(2)}×`;
      row.appendChild(lbl);
      row.appendChild(val);
      sec.appendChild(row);

      const slider = document.createElement('input');
      slider.type = 'range';
      slider.className = 'kx-range';
      slider.min = '0.25';
      slider.max = '10';
      slider.step = '0.05';
      slider.value = String(DEMO_DEFAULTS.nodeSizeBias);
      slider.title =
        'Multiply the automatically chosen node scale (bbox + density).';
      this.nodeSizeBiasSlider = slider;
      this.nodeSizeBiasVal = val;
      slider.addEventListener('input', () => {
        const v = Number(slider.value);
        val.textContent = `${v.toFixed(2)}×`;
        this.callbacks.onNodeSizeBiasChange(v);
      });
      sec.appendChild(slider);
    }

    const edgeOpacityRow = this.sliderRowCount(
      sec,
      'Edge opacity',
      'Multiplies edge fragment alpha (0 = invisible lines).',
      0,
      100,
      DEMO_DEFAULTS.edgeOpacity * 100,
      1,
      (v) => this.callbacks.onEdgeOpacityChange(v / 100),
    );
    this.edgeOpacitySlider = edgeOpacityRow.slider;
    this.edgeOpacityVal = edgeOpacityRow.val;
  }

  private buildNodeSizeModeRow(sec: HTMLElement): void {
    const row = el('div', 'kx-row');
    const lbl = el('span', 'kx-label');
    lbl.textContent = 'Size nodes by';
    lbl.setAttribute(
      'title',
      'File: radii from generator / JSON / CSV. Degree / Σ weight: visible incidence; sphere heuristic 4×∛max(1, metric/10).',
    );
    row.appendChild(lbl);
    sec.appendChild(row);

    const group = el('div', 'kx-btn-group');
    const modes: NodeSizeMode[] = ['file', 'degree', 'incident_weight'];
    const captions: Record<NodeSizeMode, string> = {
      file: 'File',
      degree: 'Degree',
      incident_weight: 'Σ weight',
    };
    const buttons = new Map<NodeSizeMode, HTMLButtonElement>();

    const sync = (): void => {
      for (const m of modes) {
        buttons.get(m)?.classList.toggle('active', m === this.nodeSizeMode);
      }
    };

    for (const m of modes) {
      const btn = el('button', 'kx-btn') as HTMLButtonElement;
      btn.textContent = captions[m];
      btn.addEventListener('click', () => {
        if (this.nodeSizeMode === m) return;
        this.nodeSizeMode = m;
        sync();
        this.callbacks.onNodeSizeModeChange(m);
      });
      buttons.set(m, btn);
      group.appendChild(btn);
    }
    sec.appendChild(group);
    sync();
  }

  private buildDisplaySection(): void {
    const sec = this.section('Display');
    this.toggleRow(sec, 'Node labels', DEMO_DEFAULTS.labels, (on) =>
      this.callbacks.onLabelsToggle(on),
    );
    this.sliderRowCount(
      sec,
      'Max labels',
      'Visible nodes only, in node-index order (lower for FPS).',
      0,
      12_000,
      DEMO_DEFAULTS.maxVisibleLabels,
      50,
      (v) => this.callbacks.onMaxVisibleLabelsChange(v),
    );
    this.buildLabelFontControls(sec);
    this.toggleRow(sec, 'Axes grid', DEMO_DEFAULTS.axes, (on) =>
      this.callbacks.onAxesToggle(on),
    );
  }

  private buildLabelFontControls(sec: HTMLElement): void {
    const row = el('div', 'kx-row');
    const lbl = el('span', 'kx-label');
    lbl.textContent = 'Label font';
    lbl.title = 'Presets, or your own: a font family name or a URL to a .woff2 / .ttf / .otf file.';
    row.appendChild(lbl);
    sec.appendChild(row);

    const select = el('select', 'kx-select') as HTMLSelectElement;
    for (const preset of LABEL_FONT_PRESETS) {
      const o = document.createElement('option');
      o.value = preset.id;
      o.textContent = preset.label;
      select.appendChild(o);
    }
    const customOption = document.createElement('option');
    customOption.value = 'custom';
    customOption.textContent = 'Custom…';
    select.appendChild(customOption);
    select.value = DEMO_DEFAULTS.labelFontPresetId;
    sec.appendChild(select);

    const custom = el('div', 'kx-row');
    custom.style.display = 'none';
    custom.style.marginTop = '7px';
    const input = el('input', 'kx-url-input') as HTMLInputElement;
    input.type = 'text';
    input.placeholder = 'Family name or font file URL';
    input.spellcheck = false;
    const weight = el('select', 'kx-select') as HTMLSelectElement;
    weight.style.width = '64px';
    weight.title = 'Font weight';
    for (const w of CUSTOM_LABEL_FONT_WEIGHTS) {
      const o = document.createElement('option');
      o.value = String(w);
      o.textContent = String(w);
      weight.appendChild(o);
    }
    weight.value = '500';
    const apply = el('button', 'kx-btn') as HTMLButtonElement;
    apply.textContent = 'Apply';
    custom.append(input, weight, apply);
    sec.appendChild(custom);

    const applyCustom = (): void => {
      const font = parseCustomLabelFont(input.value, Number(weight.value));
      if (font) this.callbacks.onLabelFontChange(font);
    };
    apply.addEventListener('click', applyCustom);
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') applyCustom();
    });
    weight.addEventListener('change', applyCustom);
    select.addEventListener('change', () => {
      const isCustom = select.value === 'custom';
      custom.style.display = isCustom ? 'flex' : 'none';
      if (isCustom) {
        applyCustom();
        return;
      }
      const preset = LABEL_FONT_PRESETS.find((p) => p.id === select.value);
      if (preset) this.callbacks.onLabelFontChange(preset.font);
    });
  }

  private buildStatusSection(): void {
    const sec = this.section('Status');
    this.statusEl = el('div', 'kx-status') as HTMLDivElement;
    this.statusEl.textContent = 'Ready';
    sec.appendChild(this.statusEl);
  }

  // ── Helpers ─────────────────────────────────────────────────────

  private section(title: string): HTMLDivElement {
    const sec = el('div', 'kx-section') as HTMLDivElement;
    const h = el('div', 'kx-title');
    h.textContent = title;
    sec.appendChild(h);
    this.element.appendChild(sec);
    return sec;
  }

  private subsectionTitle(parent: HTMLElement, text: string): void {
    const s = el('div', 'kx-subtitle');
    s.textContent = text;
    parent.appendChild(s);
  }

  private sliderRow(
    parent: HTMLElement,
    label: string,
    min: number,
    max: number,
    initial: number,
    step: number,
    onChange: (v: number) => void,
    labelTitle?: string,
  ): void {
    const row = el('div', 'kx-row');
    const lbl = el('span', 'kx-label');
    lbl.textContent = label;
    if (labelTitle) lbl.setAttribute('title', labelTitle);
    const val = el('span', 'kx-val');
    val.textContent = fmt(initial);
    row.appendChild(lbl);
    row.appendChild(val);
    parent.appendChild(row);

    const slider = document.createElement('input');
    slider.type = 'range';
    slider.className = 'kx-range';
    slider.min = String(min);
    slider.max = String(max);
    slider.step = String(step);
    slider.value = String(initial);
    if (labelTitle) slider.title = labelTitle;
    slider.addEventListener('input', () => {
      const v = Number(slider.value);
      val.textContent = fmt(v);
      onChange(v);
    });
    parent.appendChild(slider);
  }

  /** Integer slider with plain numeric display (unlike {@link sliderRow} `fmt`). */
  private sliderRowCount(
    parent: HTMLElement,
    label: string,
    title: string,
    min: number,
    max: number,
    initial: number,
    step: number,
    onChange: (v: number) => void,
  ): { slider: HTMLInputElement; val: HTMLSpanElement } {
    const row = el('div', 'kx-row');
    const lbl = el('span', 'kx-label');
    lbl.textContent = label;
    lbl.setAttribute('title', title);
    const val = el('span', 'kx-val');
    val.textContent = String(initial);
    row.appendChild(lbl);
    row.appendChild(val);
    parent.appendChild(row);

    const slider = document.createElement('input');
    slider.type = 'range';
    slider.className = 'kx-range';
    slider.min = String(min);
    slider.max = String(max);
    slider.step = String(step);
    slider.value = String(initial);
    slider.setAttribute('title', title);
    slider.addEventListener('input', () => {
      const v = Number(slider.value);
      val.textContent = String(v);
      onChange(v);
    });
    parent.appendChild(slider);
    return { slider, val };
  }

  private sliderRowMultiplier(
    parent: HTMLElement,
    label: string,
    min: number,
    max: number,
    initial: number,
    step: number,
    onChange: (v: number) => void,
  ): void {
    const row = el('div', 'kx-row');
    const lbl = el('span', 'kx-label');
    lbl.textContent = label;
    const val = el('span', 'kx-val');
    val.textContent = `${initial.toFixed(2)}×`;
    row.appendChild(lbl);
    row.appendChild(val);
    parent.appendChild(row);

    const slider = document.createElement('input');
    slider.type = 'range';
    slider.className = 'kx-range';
    slider.min = String(min);
    slider.max = String(max);
    slider.step = String(step);
    slider.value = String(initial);
    slider.addEventListener('input', () => {
      const v = Number(slider.value);
      val.textContent = `${v.toFixed(2)}×`;
      onChange(v);
    });
    parent.appendChild(slider);
  }

  private toggleRow(
    parent: HTMLElement,
    label: string,
    initial: boolean,
    onChange: (on: boolean) => void,
  ): void {
    const row = el('div', 'kx-row');
    const lbl = el('span', 'kx-label');
    lbl.textContent = label;
    row.appendChild(lbl);

    const toggle = el('label', 'kx-toggle');
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.checked = initial;
    const track = el('span', 'track');
    const thumb = el('span', 'thumb');
    toggle.appendChild(input);
    toggle.appendChild(track);
    toggle.appendChild(thumb);
    input.addEventListener('change', () => onChange(input.checked));
    row.appendChild(toggle);
    parent.appendChild(row);
  }
}

function el(tag: string, cls: string): HTMLElement {
  const e = document.createElement(tag);
  e.className = cls;
  return e;
}

function fmt(n: number): string {
  if (n === 0) return 'off';
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(0)}K`;
  return String(n);
}
