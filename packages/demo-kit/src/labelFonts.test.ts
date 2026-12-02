import { describe, expect, it } from 'vitest';
import {
  DEFAULT_LABEL_FONT_PRESET_ID,
  LABEL_FONT_PRESETS,
  parseCustomLabelFont,
} from './labelFonts';

describe('LABEL_FONT_PRESETS', () => {
  it('lists Ubuntu first and the default id points at it', () => {
    expect(LABEL_FONT_PRESETS[0]!.id).toBe(DEFAULT_LABEL_FONT_PRESET_ID);
    expect(LABEL_FONT_PRESETS[0]!.font.family).toBe('Ubuntu');
  });

  it('has unique ids', () => {
    const ids = LABEL_FONT_PRESETS.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe('parseCustomLabelFont', () => {
  it('ignores empty input', () => {
    expect(parseCustomLabelFont('   ')).toBeNull();
  });

  it('treats plain text as a family name', () => {
    expect(parseCustomLabelFont(' Comic Sans MS ', 700)).toEqual({
      family: 'Comic Sans MS',
      weight: 700,
    });
  });

  it.each([
    'https://example.com/fonts/inter.woff2',
    '/fonts/inter.ttf?v=2',
    './inter.otf',
    'blob:https://example.com/1234',
  ])('treats %s as a font file URL', (url) => {
    const font = parseCustomLabelFont(url);
    expect(font?.url).toBe(url);
    expect(font?.family).toMatch(/^NexgraphCustom[0-9a-z]+$/);
  });

  it('derives a different family per URL', () => {
    const a = parseCustomLabelFont('/a.woff2')!.family;
    const b = parseCustomLabelFont('/b.woff2')!.family;
    expect(a).not.toBe(b);
  });
});
