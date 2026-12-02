import { SYSTEM_SANS_STACK } from './SdfAtlas';

/**
 * Font used to draw node labels.
 *
 * Labels are rasterised once into an SDF atlas, so changing the font rebuilds
 * the atlas (see `Renderer.setLabelFont`). The default is the bundled "Ubuntu"
 * Medium; a system sans-serif is used until it has loaded.
 */
export interface LabelFontOptions {
  /**
   * Font family: a single name (`'Ubuntu'`, `'Inter'`, `'system-ui'`) or a full
   * CSS `font-family` list (`"'Fira Sans', sans-serif"`). A sans-serif fallback
   * stack is always appended, so a missing family never breaks labels.
   * @defaultValue `'Ubuntu'`
   */
  family?: string;
  /**
   * CSS font weight. Pick one the family actually ships, otherwise the browser
   * synthesises bold. The bundled Ubuntu is Medium only and is used for any weight.
   * @defaultValue `500`
   */
  weight?: number | string;
  /**
   * URL of a font file (`.woff2`, `.woff`, `.ttf`, `.otf`) to load as {@link family}
   * with `FontFace`. Without it, `family` is looked up among system fonts and
   * `@font-face` rules already on the page.
   */
  url?: string;
}

export const DEFAULT_LABEL_FONT_FAMILY = 'Ubuntu';
export const DEFAULT_LABEL_FONT_WEIGHT = 500;

/** What the atlas rasteriser consumes. */
export interface ResolvedLabelFont {
  /** CSS font-family list, fallback stack included. */
  fontFamily: string;
  fontWeight: number | string;
}

const GENERIC_FAMILIES = new Set([
  'serif',
  'sans-serif',
  'monospace',
  'cursive',
  'fantasy',
  'system-ui',
  'ui-serif',
  'ui-sans-serif',
  'ui-monospace',
  'ui-rounded',
  'math',
  'emoji',
  'fangsong',
  '-apple-system',
  'blinkmacsystemfont',
]);

function quoteFamily(name: string): string {
  const trimmed = name.trim();
  if (/["',]/.test(trimmed)) return trimmed; // already a quoted name or a list
  if (GENERIC_FAMILIES.has(trimmed.toLowerCase())) return trimmed;
  return `'${trimmed.replace(/\\/g, '\\\\')}'`;
}

/** First family of a CSS list, without quotes: the name a loaded `FontFace` is registered under. */
function primaryFamilyName(family: string): string {
  const first = family.split(',')[0]!.trim();
  return first.replace(/^["']|["']$/g, '');
}

/** Normalise user options into what the atlas needs. */
export function resolveLabelFont(font?: LabelFontOptions): ResolvedLabelFont {
  const family = font?.family?.trim() || DEFAULT_LABEL_FONT_FAMILY;
  return {
    fontFamily: `${quoteFamily(family)}, ${SYSTEM_SANS_STACK}`,
    fontWeight: font?.weight ?? DEFAULT_LABEL_FONT_WEIGHT,
  };
}

// ── Loading ────────────────────────────────────────────────────────

/** Keys of faces already added to `document.fonts` by this module. */
const registered = new Set<string>();
const pending = new Map<string, Promise<boolean>>();

function base64ToBytes(b64: string): Uint8Array<ArrayBuffer> {
  const bin = atob(b64);
  const bytes = new Uint8Array(new ArrayBuffer(bin.length));
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

async function addFace(key: string, make: () => Promise<FontFace>): Promise<boolean> {
  let job = pending.get(key);
  if (!job) {
    job = (async () => {
      try {
        const face = await make();
        await face.load();
        document.fonts.add(face);
        registered.add(key);
        return true;
      } catch (err) {
        console.warn('[nexgraph] label font failed to load; using the fallback font.', err);
        return false;
      } finally {
        pending.delete(key);
      }
    })();
    pending.set(key, job);
  }
  return job;
}

/**
 * Make sure the font is available to Canvas2D.
 *
 * Resolves to `true` when a web font became available *during this call*, i.e.
 * an atlas rasterised earlier used a fallback and should be rebuilt. Resolves
 * to `false` when nothing changed (font already loaded earlier, plain system
 * font, no `document`, or loading failed — failures are logged, never thrown).
 */
export async function loadLabelFont(font?: LabelFontOptions): Promise<boolean> {
  if (typeof document === 'undefined' || !document.fonts || typeof FontFace === 'undefined') {
    return false;
  }
  const family = font?.family?.trim() || DEFAULT_LABEL_FONT_FAMILY;
  const weight = font?.weight ?? DEFAULT_LABEL_FONT_WEIGHT;
  const name = primaryFamilyName(family);

  if (font?.url) {
    const url = font.url;
    const key = `url:${name}|${weight}|${url}`;
    if (registered.has(key)) return false;
    return addFace(
      key,
      async () =>
        new FontFace(name, `url(${JSON.stringify(url)})`, { weight: String(weight) }),
    );
  }

  if (name.toLowerCase() === DEFAULT_LABEL_FONT_FAMILY.toLowerCase()) {
    const key = 'bundled:ubuntu-medium';
    if (registered.has(key)) return false;
    return addFace(key, async () => {
      const { UBUNTU_MEDIUM_LATIN_WOFF2_BASE64 } = await import('../fonts/ubuntuMedium');
      // A single Medium face stands in for every weight (no synthetic bold).
      // Handing FontFace the bytes (not a data: URL) keeps it independent of CSP `font-src`.
      return new FontFace(
        DEFAULT_LABEL_FONT_FAMILY,
        base64ToBytes(UBUNTU_MEDIUM_LATIN_WOFF2_BASE64),
        { weight: '100 900', style: 'normal' },
      );
    });
  }

  // A family the page may declare through its own @font-face rules.
  const shorthand = `${weight} 48px ${quoteFamily(family)}`;
  try {
    const alreadyLoaded = document.fonts.check(shorthand);
    const faces = await document.fonts.load(shorthand);
    return faces.length > 0 && !alreadyLoaded;
  } catch {
    return false; // unparsable family/weight: the atlas falls back to the sans stack
  }
}
