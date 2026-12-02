import type { Camera } from './Camera';
import type { SdfAtlasData, GlyphMetrics } from './SdfAtlas';
import { linkProgram, getUniformLocations } from './gl/shader';

// ── Shaders ────────────────────────────────────────────────────────

const VERT = `#version 300 es
layout(location = 0) in vec2  a_quad;       // unit quad corner (0,0)–(1,1)
layout(location = 1) in vec3  a_anchor;    // world-space node center
layout(location = 2) in vec4  a_uvRect;    // glyph UV: x, y, w, h (normalized)
layout(location = 3) in vec2  a_pen;       // glyph origin: x = cursor (em), y = baseline lift (em)
layout(location = 4) in float a_quadW;     // glyph quad width in em (cell width, padding included)
layout(location = 5) in float a_nodeRadius; // raw store radius

uniform mat4  u_view;
uniform mat4  u_proj;
uniform float u_labelScale;
uniform float u_lineHeightEm;
uniform float u_labelGlyphScale;
uniform float u_discBillboardScale;
uniform float u_viewportHeight;
uniform float u_minScreenSize;

out vec2 v_uv;

void main() {
  float gMul = clamp(max(u_labelGlyphScale, 1e-6), 0.05, 2500.0);
  float s = u_labelScale * gMul;
  vec2 local = a_pen + a_quad * vec2(a_quadW, u_lineHeightEm);
  vec2 offset = local * s;

  mat3 R = mat3(u_view);
  mat3 Ri = transpose(R);
  vec3 camRight = Ri[0];
  vec3 camUp = Ri[1];

  vec4 viewAnchor = u_view * vec4(a_anchor, 1.0);
  float discMul = max(u_discBillboardScale, 1e-6);
  float naturalWorld = max(a_nodeRadius * discMul, 1e-6);

  float depthSafe = max(-viewAnchor.z, 0.001);
  float projScale = u_proj[1][1] * u_viewportHeight * 0.5;
  float screenPxNatural = naturalWorld * projScale / depthSafe;
  float clampedWorld = u_minScreenSize * depthSafe / projScale;
  float band = max(1.0, u_minScreenSize * 0.25);
  float t = smoothstep(u_minScreenSize - band, u_minScreenSize + band, screenPxNatural);
  // Matches NodeRenderer: quad corners are ±0.5 × billboardSpan → rim radius = span / 2 in view XY.
  float billboardSpan = mix(clampedWorld, naturalWorld, t);
  float rimR = max(billboardSpan * 0.5, 1e-6);

  // Glyphs extend downward from baseline (-camUp * offset.y); worst vertex uses pen.y + lineHeightEm.
  float glyphBottom = (a_pen.y + u_lineHeightEm) * s;
  float anchorLift = rimR + glyphBottom + max(rimR * 0.08, s * 0.06);

  vec3 anchorLifted = a_anchor + camUp * anchorLift;

  vec3 worldPos = anchorLifted + camRight * offset.x - camUp * offset.y;
  gl_Position = u_proj * u_view * vec4(worldPos, 1.0);

  v_uv = a_uvRect.xy + a_quad * a_uvRect.zw;
}`;

const FRAG = `#version 300 es
precision highp float;

in vec2 v_uv;

uniform sampler2D u_atlas;
uniform vec4      u_color;
uniform vec4      u_outlineColor;
uniform float     u_outlineWidth; // SDF units: the outline reaches this far outside the glyph edge
uniform int       u_pass;         // 0 = outline, 1 = fill

out vec4 fragColor;

void main() {
  float dist = texture(u_atlas, v_uv).r;

  // fwidth(dist) is the SDF change per screen pixel, so the smoothing band stays
  // ~1.5 px wide at any zoom (sharp when large, still anti-aliased when small).
  float delta = max(fwidth(dist) * 0.75, 1e-4);

  if (u_pass == 0) {
    float edge = 0.5 - u_outlineWidth;
    float a = smoothstep(edge - delta, edge + delta, dist) * u_outlineColor.a;
    if (a < 0.01) discard;
    fragColor = vec4(u_outlineColor.rgb, a);
  } else {
    float a = smoothstep(0.5 - delta, 0.5 + delta, dist);
    if (a < 0.01) discard;
    fragColor = vec4(u_color.rgb, u_color.a * a);
  }
}`;

// ── Constants ──────────────────────────────────────────────────────

const UNIFORM_NAMES = [
  'u_view',
  'u_proj',
  'u_atlas',
  'u_color',
  'u_outlineColor',
  'u_outlineWidth',
  'u_pass',
  'u_labelScale',
  'u_lineHeightEm',
  'u_labelGlyphScale',
  'u_discBillboardScale',
  'u_viewportHeight',
  'u_minScreenSize',
] as const;

const QUAD_VERTS = new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]);

export const MAX_CHARS = 500_000;

/** Default label outline thickness, in SDF units (see {@link LabelRenderer.outlineWidth}). */
export const DEFAULT_LABEL_OUTLINE_WIDTH = 0.15;
/** Largest useful outline; beyond this the atlas border has no distance data left. */
export const MAX_LABEL_OUTLINE_WIDTH = 0.45;

/** Max nodes whose labels fit one {@link LabelRenderer.buildLabels} pass (`MAX_CHARS / 20` glyph budget). */
export const LABEL_MAX_NODES_PER_BUILD = (MAX_CHARS / 20) | 0;

export function selectLabelIndices(
  labels: string[],
  sizes: Float32Array,
  visibleIndices: Uint32Array | null,
  maxLabels: number,
  nodeVisibility?: Uint8Array | null,
): Uint32Array {
  const limit = Math.max(0, Math.min(maxLabels, LABEL_MAX_NODES_PER_BUILD));
  if (limit === 0) return new Uint32Array(0);
  const radius = (idx: number): number =>
    idx < sizes.length && Number.isFinite(sizes[idx])
      ? sizes[idx]!
      : FALLBACK_NODE_RADIUS;
  const eligible = (idx: number): boolean =>
    idx < labels.length &&
    Boolean(labels[idx]) &&
    !(nodeVisibility && idx < nodeVisibility.length && nodeVisibility[idx] === 0);

  // Min-heap of the current best `limit` nodes; the root is the worst of them.
  const heapIndex: number[] = [];
  const heapRadius: number[] = [];
  const worse = (aIdx: number, aR: number, bIdx: number, bR: number): boolean =>
    aR < bR || (aR === bR && aIdx > bIdx);
  const swap = (a: number, b: number): void => {
    const i = heapIndex[a]!;
    heapIndex[a] = heapIndex[b]!;
    heapIndex[b] = i;
    const r = heapRadius[a]!;
    heapRadius[a] = heapRadius[b]!;
    heapRadius[b] = r;
  };
  const offer = (idx: number): void => {
    const r = radius(idx);
    if (heapIndex.length < limit) {
      let i = heapIndex.length;
      heapIndex.push(idx);
      heapRadius.push(r);
      while (i > 0) {
        const parent = (i - 1) >> 1;
        if (!worse(idx, r, heapIndex[parent]!, heapRadius[parent]!)) break;
        swap(i, parent);
        i = parent;
      }
      return;
    }
    if (worse(idx, r, heapIndex[0]!, heapRadius[0]!)) return;
    heapIndex[0] = idx;
    heapRadius[0] = r;
    let i = 0;
    for (;;) {
      const left = i * 2 + 1;
      const right = left + 1;
      let worst = i;
      if (
        left < heapIndex.length &&
        worse(heapIndex[left]!, heapRadius[left]!, heapIndex[worst]!, heapRadius[worst]!)
      ) worst = left;
      if (
        right < heapIndex.length &&
        worse(heapIndex[right]!, heapRadius[right]!, heapIndex[worst]!, heapRadius[worst]!)
      ) worst = right;
      if (worst === i) break;
      swap(i, worst);
      i = worst;
    }
  };

  if (visibleIndices) {
    for (let i = 0; i < visibleIndices.length; i++) {
      const idx = visibleIndices[i]!;
      if (eligible(idx)) offer(idx);
    }
  } else {
    for (let idx = 0; idx < labels.length; idx++) {
      if (eligible(idx)) offer(idx);
    }
  }

  const ranked = heapIndex.map((idx, i) => ({ idx, r: heapRadius[i]! }));
  ranked.sort((a, b) => b.r - a.r || a.idx - b.idx);
  return Uint32Array.from(ranked.map((entry) => entry.idx));
}

/** Fallback when sizes buffer is shorter than node index (aligned with {@link GraphStore} default radius). */
const FALLBACK_NODE_RADIUS = 1;

/** anchor(3) + uvRect(4) + pen(2) + quadWidthEm(1) + nodeRadius(1) = 11 floats */
const FLOATS_PER_CHAR = 11;
const BYTES_PER_CHAR = FLOATS_PER_CHAR * 4;

/** Result of packing label glyphs into the instance buffer. */
export interface PackedLabels {
  data: Float32Array;
  charCount: number;
}

/**
 * Pack glyph instances for the selected nodes. Pure so packing can be tested
 * without a WebGL context; the renderer uploads the returned buffer verbatim.
 */
export function packLabelInstances(
  atlas: Pick<SdfAtlasData, 'width' | 'height' | 'glyphs' | 'fontSize' | 'padding'>,
  positions: Float32Array,
  sizes: Float32Array,
  labels: string[],
  selected: Uint32Array,
  target?: Float32Array,
): PackedLabels {
  let totalChars = 0;
  for (let i = 0; i < selected.length && totalChars < MAX_CHARS; i++) {
    const text = labels[selected[i]!];
    if (!text) continue;
    for (let c = 0; c < text.length && totalChars < MAX_CHARS; c++) {
      if (atlas.glyphs.has(text.charCodeAt(c))) totalChars++;
    }
  }
  const required = Math.min(totalChars, MAX_CHARS) * FLOATS_PER_CHAR;
  const data =
    target && target.length >= required ? target : new Float32Array(required);
  let offset = 0;
  const penY = 0.38;
  const defaultOriginEm = atlas.padding / atlas.fontSize;
  const nodeR = (idx: number): number =>
    idx < sizes.length ? sizes[idx]! : FALLBACK_NODE_RADIUS;

  for (let i = 0; i < selected.length && offset < MAX_CHARS; i++) {
    const idx = selected[i]!;
    const text = labels[idx];
    if (!text) continue;
    const px = positions[idx * 3];
    const py = positions[idx * 3 + 1];
    const pz = positions[idx * 3 + 2];
    const nr = nodeR(idx);
    let textWidth = 0;
    for (let c = 0; c < text.length; c++) {
      const g = atlas.glyphs.get(text.charCodeAt(c));
      if (g) textWidth += g.advance;
    }
    let cursorX = -textWidth * 0.5;
    for (let c = 0; c < text.length && offset < MAX_CHARS; c++) {
      const g = atlas.glyphs.get(text.charCodeAt(c)) as GlyphMetrics | undefined;
      if (!g) continue;
      const o = offset * FLOATS_PER_CHAR;
      data[o] = px;
      data[o + 1] = py;
      data[o + 2] = pz;
      data[o + 3] = g.x / atlas.width;
      data[o + 4] = g.y / atlas.height;
      data[o + 5] = g.w / atlas.width;
      data[o + 6] = g.h / atlas.height;
      // The cell starts `originX` px before the pen origin: the SDF border plus any ink that overhangs left.
      data[o + 7] =
        cursorX - (g.originX !== undefined ? g.originX / atlas.fontSize : defaultOriginEm);
      data[o + 8] = penY;
      data[o + 9] = g.w / atlas.fontSize;
      data[o + 10] = nr;
      cursorX += g.advance;
      offset++;
    }
  }
  return { data, charCount: offset };
}

// ── GL state ───────────────────────────────────────────────────────

/**
 * The blend and depth state `createWebGL2Context` establishes and every pass in {@link Renderer}
 * assumes: straight-alpha blending (separate alpha equation, so the canvas alpha channel stays
 * correct for transparent / premultiplied canvases), depth test `LEQUAL`, depth writes on.
 */
function applyBaselineBlendAndDepth(gl: WebGL2RenderingContext): void {
  gl.enable(gl.BLEND);
  gl.blendFuncSeparate(
    gl.SRC_ALPHA,
    gl.ONE_MINUS_SRC_ALPHA,
    gl.ONE,
    gl.ONE_MINUS_SRC_ALPHA,
  );
  gl.enable(gl.DEPTH_TEST);
  gl.depthFunc(gl.LEQUAL);
  gl.depthMask(true);
}

/** Labels test against node/edge depth but never write it. */
export function beginLabelDrawState(gl: WebGL2RenderingContext): void {
  applyBaselineBlendAndDepth(gl);
  gl.depthMask(false);
}

/** Put blend and depth back to the baseline so a `setDrawCallback` hook starts from known state. */
export function endLabelDrawState(gl: WebGL2RenderingContext): void {
  applyBaselineBlendAndDepth(gl);
}

// ── Renderer ───────────────────────────────────────────────────────

export class LabelRenderer {
  private readonly program: WebGLProgram;
  private readonly vao: WebGLVertexArrayObject;
  private readonly quadBuffer: WebGLBuffer;
  private readonly instanceBuffer: WebGLBuffer;
  private readonly uniforms: Record<
    (typeof UNIFORM_NAMES)[number],
    WebGLUniformLocation | null
  >;

  private instanceData: Float32Array = new Float32Array(0);
  private charCount = 0;

  /**
   * Baseline world glyph scale when {@link labelGlyphScale} = 1; shader multiplies glyphs by {@link labelGlyphScale}.
   * Vertical lift uses {@link discBillboardScale} so text sits on the same rim as node billboards.
   */
  labelScale = 0.52;

  /** Vertical extent per glyph quad in em; taken from the atlas cell height (padding included). */
  labelLineHeightEm: number;

  /** Label text color (RGBA, 0–1). */
  color: [number, number, number, number] = [1, 1, 1, 1];

  /**
   * Outline (halo) color (RGBA, 0–1), drawn under the text from the same SDF at a lower
   * threshold. Keeps labels readable on both dark and bright parts of the graph.
   * Alpha 0 disables the outline pass.
   */
  outlineColor: [number, number, number, number] = [0, 0, 0, 0.85];

  /**
   * Outline thickness in SDF units: 0 = none, 0.15 ≈ 0.045 em, max {@link MAX_LABEL_OUTLINE_WIDTH}
   * (the atlas border holds 0.5 SDF units of falloff).
   */
  outlineWidth = DEFAULT_LABEL_OUTLINE_WIDTH;

  /**
   * Passed as `u_labelGlyphScale`; boosted vs discs when auto-fit divides by typical radius.
   */
  labelGlyphScale = 1;

  /**
   * Same multiplier as node billboards ({@link Renderer} frame `nodeMul`); used only for disc rim / vertical anchor lift.
   */
  discBillboardScale = 1;

  /**
   * Default minimum screen-space disc diameter (px) — same semantics as {@link NodeRenderer.minScreenSize}.
   * {@link Renderer} passes the active node renderer’s value into {@link draw}.
   */
  minScreenSize = 2;

  constructor(
    private readonly gl: WebGL2RenderingContext,
    private atlas: SdfAtlasData,
  ) {
    this.labelLineHeightEm = atlas.lineHeight;
    this.program = linkProgram(gl, VERT, FRAG);
    this.uniforms = getUniformLocations(gl, this.program, UNIFORM_NAMES);

    this.quadBuffer = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quadBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, QUAD_VERTS, gl.STATIC_DRAW);

    this.instanceBuffer = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.instanceBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, MAX_CHARS * BYTES_PER_CHAR, gl.DYNAMIC_DRAW);

    this.vao = gl.createVertexArray()!;
    gl.bindVertexArray(this.vao);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.quadBuffer);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.instanceBuffer);

    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 3, gl.FLOAT, false, BYTES_PER_CHAR, 0);
    gl.vertexAttribDivisor(1, 1);

    gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(2, 4, gl.FLOAT, false, BYTES_PER_CHAR, 12);
    gl.vertexAttribDivisor(2, 1);

    gl.enableVertexAttribArray(3);
    gl.vertexAttribPointer(3, 2, gl.FLOAT, false, BYTES_PER_CHAR, 28);
    gl.vertexAttribDivisor(3, 1);

    gl.enableVertexAttribArray(4);
    gl.vertexAttribPointer(4, 1, gl.FLOAT, false, BYTES_PER_CHAR, 36);
    gl.vertexAttribDivisor(4, 1);

    gl.enableVertexAttribArray(5);
    gl.vertexAttribPointer(5, 1, gl.FLOAT, false, BYTES_PER_CHAR, 40);
    gl.vertexAttribDivisor(5, 1);

    gl.bindVertexArray(null);
  }

  /**
   * Swap in a rebuilt glyph atlas (e.g. after a font change) and free the old texture.
   * The caller must rebuild the instance buffer with {@link buildLabels}, because quad
   * sizes and offsets come from the atlas metrics.
   */
  setAtlas(atlas: SdfAtlasData): void {
    if (atlas === this.atlas) return;
    this.gl.deleteTexture(this.atlas.texture);
    this.atlas = atlas;
    this.labelLineHeightEm = atlas.lineHeight;
    this.charCount = 0;
  }

  /**
   * Build the instance buffer from node positions and label strings.
   * When {@link visibleIndices} is set, scan that list (LOD); otherwise scan node index order.
   * Skips nodes with {@link nodeVisibility}[i] === 0 (e.g. degree/weight filters).
   */
  buildLabels(
    positions: Float32Array,
    sizes: Float32Array,
    labels: string[],
    visibleIndices: Uint32Array | null,
    maxLabels: number,
    nodeVisibility?: Uint8Array | null,
  ): void {
    const selected = selectLabelIndices(
      labels,
      sizes,
      visibleIndices,
      maxLabels,
      nodeVisibility,
    );
    const packed = packLabelInstances(
      this.atlas,
      positions,
      sizes,
      labels,
      selected,
      this.instanceData,
    );
    this.instanceData = packed.data;
    this.charCount = packed.charCount;

    const gl = this.gl;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.instanceBuffer);
    gl.bufferSubData(
      gl.ARRAY_BUFFER,
      0,
      this.instanceData,
      0,
      packed.charCount * FLOATS_PER_CHAR,
    );
  }

  draw(
    camera: Camera,
    viewportHeight: number,
    minScreenDiameterPx: number,
  ): void {
    if (this.charCount === 0) return;

    const gl = this.gl;

    // Respect depth from nodes/edges so labels behind nearer geometry stay hidden.
    beginLabelDrawState(gl);

    gl.useProgram(this.program);
    gl.uniformMatrix4fv(this.uniforms.u_view, false, camera.view);
    gl.uniformMatrix4fv(this.uniforms.u_proj, false, camera.projection);
    gl.uniform1f(this.uniforms.u_labelScale, this.labelScale);
    gl.uniform1f(this.uniforms.u_lineHeightEm, this.labelLineHeightEm);
    gl.uniform1f(this.uniforms.u_labelGlyphScale, this.labelGlyphScale);
    gl.uniform1f(this.uniforms.u_discBillboardScale, this.discBillboardScale);
    gl.uniform1f(this.uniforms.u_viewportHeight, viewportHeight);
    gl.uniform1f(this.uniforms.u_minScreenSize, minScreenDiameterPx);
    gl.uniform4f(
      this.uniforms.u_color,
      this.color[0],
      this.color[1],
      this.color[2],
      this.color[3],
    );

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.atlas.texture);
    gl.uniform1i(this.uniforms.u_atlas, 0);

    const outlineWidth = Math.min(
      MAX_LABEL_OUTLINE_WIDTH,
      Math.max(0, Number.isFinite(this.outlineWidth) ? this.outlineWidth : 0),
    );
    const drawOutline = outlineWidth > 0 && this.outlineColor[3] > 0;
    gl.uniform4f(
      this.uniforms.u_outlineColor,
      this.outlineColor[0],
      this.outlineColor[1],
      this.outlineColor[2],
      this.outlineColor[3],
    );
    gl.uniform1f(this.uniforms.u_outlineWidth, outlineWidth);

    gl.bindVertexArray(this.vao);
    // Outline for every glyph first, then all fills, so a neighbour's outline never covers a letter.
    if (drawOutline) {
      gl.uniform1i(this.uniforms.u_pass, 0);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.charCount);
    }
    gl.uniform1i(this.uniforms.u_pass, 1);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.charCount);
    gl.bindVertexArray(null);

    endLabelDrawState(gl);
  }

  dispose(): void {
    const gl = this.gl;
    gl.deleteBuffer(this.quadBuffer);
    gl.deleteBuffer(this.instanceBuffer);
    gl.deleteVertexArray(this.vao);
    gl.deleteProgram(this.program);
    gl.deleteTexture(this.atlas.texture);
  }
}
