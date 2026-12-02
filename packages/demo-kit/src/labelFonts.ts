import type { LabelFontOptions } from '@nexgraph/core';

/** Label fonts offered in the playgrounds' Display section. */
export interface LabelFontPreset {
  id: string;
  label: string;
  font: LabelFontOptions;
}

export const LABEL_FONT_PRESETS: readonly LabelFontPreset[] = [
  {
    id: 'ubuntu',
    label: 'Ubuntu (default, bundled)',
    font: { family: 'Ubuntu', weight: 500 },
  },
  {
    id: 'system-ui',
    label: 'System UI',
    font: { family: 'system-ui', weight: 600 },
  },
  {
    id: 'humanist',
    label: 'Segoe UI / Helvetica',
    font: { family: "'Segoe UI', 'Helvetica Neue', Arial", weight: 600 },
  },
  {
    id: 'serif',
    label: 'Serif (Georgia)',
    font: { family: "Georgia, 'Times New Roman', serif", weight: 600 },
  },
  {
    id: 'mono',
    label: 'Monospace',
    font: { family: "ui-monospace, 'Cascadia Mono', Consolas, Menlo, monospace", weight: 500 },
  },
];

export const DEFAULT_LABEL_FONT_PRESET_ID = 'ubuntu';

export const CUSTOM_LABEL_FONT_WEIGHTS = [400, 500, 600, 700] as const;

const FONT_URL = /^(https?:|blob:|data:font|\/|\.\.?\/)|\.(woff2?|ttf|otf)(\?|#|$)/i;

/** Stable, CSS-safe family name for a font file loaded from `url`. */
function familyForUrl(url: string): string {
  let h = 5381;
  for (let i = 0; i < url.length; i++) h = ((h << 5) + h + url.charCodeAt(i)) | 0;
  return `NexgraphCustom${(h >>> 0).toString(36)}`;
}

/**
 * Turn the "custom font" text field into label font options: a font file URL
 * (`https://…/x.woff2`, `/fonts/x.ttf`, `./x.otf`) is loaded as a web font, anything
 * else is a family name or CSS family list resolved from system / page fonts.
 */
export function parseCustomLabelFont(
  input: string,
  weight: number | string = 500,
): LabelFontOptions | null {
  const text = input.trim();
  if (!text) return null;
  if (FONT_URL.test(text)) return { family: familyForUrl(text), weight, url: text };
  return { family: text, weight };
}
