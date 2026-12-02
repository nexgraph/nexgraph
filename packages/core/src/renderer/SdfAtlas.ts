/**
 * Generates a Signed Distance Field glyph atlas from a Canvas2D font rendering.
 * Produces a single-channel texture where each texel stores the distance to the
 * nearest glyph edge. This allows crisp text rendering at any zoom via the GPU.
 */

export interface GlyphMetrics {
  /** Character code point. */
  char: number;
  /** X position in atlas (pixels). */
  x: number;
  /** Y position in atlas (pixels). */
  y: number;
  /**
   * Glyph cell width in atlas (pixels): the horizontal advance plus
   * {@link SdfAtlasData.padding} on both sides, so every glyph keeps its own proportions.
   */
  w: number;
  /** Glyph cell height in atlas (pixels), identical for all glyphs. */
  h: number;
  /** Horizontal advance (in font-size units, i.e. em). */
  advance: number;
}

export interface SdfAtlasData {
  texture: WebGLTexture;
  width: number;
  height: number;
  glyphs: Map<number, GlyphMetrics>;
  /** Glyph cell height in em, padding included. Quads are `h / fontSize` em tall. */
  lineHeight: number;
  /** Pixel size the glyphs were rasterised at; converts atlas pixels to em. */
  fontSize: number;
  /** Empty border around every glyph (pixels) that holds the SDF falloff. */
  padding: number;
}

/** Font used to rasterise the atlas. */
export interface SdfAtlasOptions {
  /** CSS `font-family` list (already quoted where needed). */
  fontFamily?: string;
  /** CSS font weight (`400`, `500`, `'bold'`, …). */
  fontWeight?: number | string;
}

export const SDF_FONT_SIZE = 48;
/** Distance (pixels) over which the SDF falls from 1 to 0; also the glyph border. */
export const SDF_RADIUS = 8;
const SDF_PADDING = SDF_RADIUS;
const FIRST_CHAR = 32;
const LAST_CHAR = 126;
const CHAR_COUNT = LAST_CHAR - FIRST_CHAR + 1;
/** Shelf width of the atlas; glyph rows wrap when they would exceed this. */
const ATLAS_ROW_WIDTH = 768;

/** Proportional system sans-serif stack, used until / unless a web font is available. */
export const SYSTEM_SANS_STACK =
  "'Segoe UI', system-ui, -apple-system, Roboto, 'Helvetica Neue', Arial, sans-serif";

export function createSdfAtlas(
  gl: WebGL2RenderingContext,
  options: SdfAtlasOptions = {},
): SdfAtlasData {
  const fontFamily = options.fontFamily ?? SYSTEM_SANS_STACK;
  const fontWeight = options.fontWeight ?? 600;
  let font = `${fontWeight} ${SDF_FONT_SIZE}px ${fontFamily}`;

  const canvas = document.createElement('canvas');
  const measureCtx = canvas.getContext('2d')!;
  measureCtx.font = font;
  // Canvas silently ignores an unparsable font string and keeps "10px sans-serif".
  if (!measureCtx.font.includes(`${SDF_FONT_SIZE}px`)) {
    font = `600 ${SDF_FONT_SIZE}px ${SYSTEM_SANS_STACK}`;
    measureCtx.font = font;
  }

  const fm = measureCtx.measureText('Hg');
  const ascent = Math.ceil(fm.fontBoundingBoxAscent ?? SDF_FONT_SIZE * 0.95);
  const descent = Math.ceil(fm.fontBoundingBoxDescent ?? SDF_FONT_SIZE * 0.25);
  const cellH = ascent + descent + SDF_PADDING * 2;
  const baselineY = SDF_PADDING + ascent;

  // Shelf-pack variable-width cells.
  const glyphs = new Map<number, GlyphMetrics>();
  let penX = 0;
  let penY = 0;
  for (let i = 0; i < CHAR_COUNT; i++) {
    const code = FIRST_CHAR + i;
    const advancePx = measureCtx.measureText(String.fromCharCode(code)).width;
    const cellW = Math.ceil(advancePx) + SDF_PADDING * 2;
    if (penX > 0 && penX + cellW > ATLAS_ROW_WIDTH) {
      penX = 0;
      penY += cellH;
    }
    glyphs.set(code, {
      char: code,
      x: penX,
      y: penY,
      w: cellW,
      h: cellH,
      advance: advancePx / SDF_FONT_SIZE,
    });
    penX += cellW;
  }
  const atlasW = ATLAS_ROW_WIDTH;
  const atlasH = penY + cellH;

  // Resizing resets the 2D context state, so configure it again.
  canvas.width = atlasW;
  canvas.height = atlasH;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.font = font;
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = 'white';
  for (const g of glyphs.values()) {
    ctx.fillText(String.fromCharCode(g.char), g.x + SDF_PADDING, g.y + baselineY);
  }

  const imageData = ctx.getImageData(0, 0, atlasW, atlasH);
  const sdf = computeSdf(imageData.data, atlasW, atlasH, SDF_RADIUS);

  const texture = gl.createTexture()!;
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    gl.R8,
    atlasW,
    atlasH,
    0,
    gl.RED,
    gl.UNSIGNED_BYTE,
    sdf,
  );
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.bindTexture(gl.TEXTURE_2D, null);

  return {
    texture,
    width: atlasW,
    height: atlasH,
    glyphs,
    lineHeight: cellH / SDF_FONT_SIZE,
    fontSize: SDF_FONT_SIZE,
    padding: SDF_PADDING,
  };
}

/**
 * Compute an SDF from a rasterized RGBA image: 0.5 on the glyph outline, rising
 * to 1 `radius` pixels inside and falling to 0 `radius` pixels outside.
 *
 * Brute force within the search radius, but a summed-area table of the inside
 * mask lets every pixel whose window is uniformly inside/outside skip the scan,
 * which is the vast majority of an atlas.
 */
export function computeSdf(
  rgba: Uint8ClampedArray,
  w: number,
  h: number,
  radius: number,
): Uint8Array {
  const out = new Uint8Array(w * h);

  const inside = new Uint8Array(w * h);
  for (let i = 0; i < inside.length; i++) inside[i] = rgba[i * 4 + 3]! > 127 ? 1 : 0;

  // sat[(y + 1) * stride + (x + 1)] = number of inside pixels in [0..x] × [0..y].
  const stride = w + 1;
  const sat = new Int32Array(stride * (h + 1));
  for (let y = 0; y < h; y++) {
    let row = 0;
    for (let x = 0; x < w; x++) {
      row += inside[y * w + x]!;
      sat[(y + 1) * stride + x + 1] = sat[y * stride + x + 1]! + row;
    }
  }

  for (let y = 0; y < h; y++) {
    const y0 = Math.max(0, y - radius);
    const y1 = Math.min(h - 1, y + radius);
    for (let x = 0; x < w; x++) {
      const self = inside[y * w + x]!;
      let minDist = radius;

      const x0 = Math.max(0, x - radius);
      const x1 = Math.min(w - 1, x + radius);

      const count =
        sat[(y1 + 1) * stride + x1 + 1]! -
        sat[y0 * stride + x1 + 1]! -
        sat[(y1 + 1) * stride + x0]! +
        sat[y0 * stride + x0]!;
      const area = (x1 - x0 + 1) * (y1 - y0 + 1);

      if (count !== 0 && count !== area) {
        for (let sy = y0; sy <= y1; sy++) {
          for (let sx = x0; sx <= x1; sx++) {
            if (inside[sy * w + sx] !== self) {
              const dx = sx - x;
              const dy = sy - y;
              const d = Math.sqrt(dx * dx + dy * dy);
              if (d < minDist) minDist = d;
            }
          }
        }
      }

      const normalized = minDist / radius;
      const value = self ? 0.5 + normalized * 0.5 : 0.5 - normalized * 0.5;
      out[y * w + x] = (Math.min(1, Math.max(0, value)) * 255 + 0.5) | 0;
    }
  }

  return out;
}

/** Measure the width of a string in font-size units. */
export function measureText(atlas: SdfAtlasData, text: string): number {
  let w = 0;
  for (let i = 0; i < text.length; i++) {
    const g = atlas.glyphs.get(text.charCodeAt(i));
    if (g) w += g.advance;
  }
  return w;
}