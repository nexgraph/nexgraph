import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

class FakeFace {
  static created: FakeFace[] = [];
  static failLoad = false;
  constructor(
    readonly family: string,
    readonly source: string | ArrayBuffer | ArrayBufferView,
    readonly descriptors: Record<string, string>,
  ) {
    FakeFace.created.push(this);
  }
  async load(): Promise<this> {
    if (FakeFace.failLoad) throw new Error('network');
    return this;
  }
}

const fonts = {
  add: vi.fn(),
  check: vi.fn<(font: string) => boolean>(() => true),
  load: vi.fn<(font: string) => Promise<unknown[]>>(async () => []),
};

/** Fresh module instance so the "already registered" cache starts empty. */
async function freshModule() {
  vi.resetModules();
  return import('./labelFont');
}

beforeEach(() => {
  FakeFace.created = [];
  FakeFace.failLoad = false;
  fonts.add.mockClear();
  fonts.check.mockReset().mockReturnValue(true);
  fonts.load.mockReset().mockResolvedValue([]);
  vi.stubGlobal('document', { fonts });
  vi.stubGlobal('FontFace', FakeFace);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('resolveLabelFont', () => {
  it('defaults to Ubuntu Medium with a sans-serif fallback', async () => {
    const { resolveLabelFont } = await freshModule();
    const r = resolveLabelFont();
    expect(r.fontWeight).toBe(500);
    expect(r.fontFamily.startsWith("'Ubuntu', ")).toBe(true);
    expect(r.fontFamily).toContain('sans-serif');
  });

  it('quotes plain names, keeps generic keywords and lists verbatim', async () => {
    const { resolveLabelFont } = await freshModule();
    expect(resolveLabelFont({ family: 'Fira Sans' }).fontFamily.startsWith("'Fira Sans', ")).toBe(true);
    expect(resolveLabelFont({ family: 'system-ui' }).fontFamily.startsWith('system-ui, ')).toBe(true);
    expect(
      resolveLabelFont({ family: "'Inter', Arial", weight: '700' }),
    ).toMatchObject({ fontWeight: '700' });
    expect(resolveLabelFont({ family: "'Inter', Arial" }).fontFamily.startsWith("'Inter', Arial, ")).toBe(true);
  });

  it('falls back to the default family for blank input', async () => {
    const { resolveLabelFont } = await freshModule();
    expect(resolveLabelFont({ family: '   ' }).fontFamily.startsWith("'Ubuntu', ")).toBe(true);
  });
});

describe('loadLabelFont', () => {
  it('does nothing without a document (SSR / worker)', async () => {
    vi.unstubAllGlobals();
    const { loadLabelFont } = await freshModule();
    await expect(loadLabelFont()).resolves.toBe(false);
  });

  it('registers the bundled Ubuntu once and reports the change only the first time', async () => {
    const { loadLabelFont } = await freshModule();

    expect(await loadLabelFont()).toBe(true);
    expect(FakeFace.created).toHaveLength(1);
    const face = FakeFace.created[0]!;
    expect(face.family).toBe('Ubuntu');
    // The woff2 starts with the "wOF2" magic.
    const bytes = face.source as Uint8Array;
    expect(Array.from(bytes.slice(0, 4))).toEqual([0x77, 0x4f, 0x46, 0x32]);
    expect(fonts.add).toHaveBeenCalledWith(face);

    expect(await loadLabelFont()).toBe(false);
    expect(await loadLabelFont({ family: 'ubuntu', weight: 700 })).toBe(false);
    expect(FakeFace.created).toHaveLength(1);
  });

  it('shares one load between concurrent callers', async () => {
    const { loadLabelFont } = await freshModule();
    const [a, b] = await Promise.all([loadLabelFont(), loadLabelFont()]);
    expect([a, b]).toEqual([true, true]);
    expect(FakeFace.created).toHaveLength(1);
  });

  it('loads a custom font from a URL under the given family', async () => {
    const { loadLabelFont } = await freshModule();
    const font = { family: "'My Font', serif", weight: 600, url: 'https://x.test/a.woff2' };
    expect(await loadLabelFont(font)).toBe(true);
    const face = FakeFace.created[0]!;
    expect(face.family).toBe('My Font');
    expect(face.source).toBe('url("https://x.test/a.woff2")');
    expect(face.descriptors.weight).toBe('600');
    expect(await loadLabelFont(font)).toBe(false);
  });

  it('survives a failed download and logs a warning', async () => {
    const { loadLabelFont } = await freshModule();
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    FakeFace.failLoad = true;
    expect(await loadLabelFont({ family: 'Nope', url: 'https://x.test/404.woff2' })).toBe(false);
    expect(warn).toHaveBeenCalled();
    expect(fonts.add).not.toHaveBeenCalled();
  });

  it('asks the page font set for families without a URL', async () => {
    const { loadLabelFont } = await freshModule();
    // System font: nothing to wait for.
    expect(await loadLabelFont({ family: 'Georgia' })).toBe(false);

    // Declared by the page's @font-face but not loaded yet.
    fonts.check.mockReturnValue(false);
    fonts.load.mockResolvedValue([{}]);
    expect(await loadLabelFont({ family: 'Inter', weight: 600 })).toBe(true);
    expect(fonts.load).toHaveBeenLastCalledWith("600 48px 'Inter'");

    // Already loaded when asked: the atlas was already built with it.
    fonts.check.mockReturnValue(true);
    expect(await loadLabelFont({ family: 'Inter', weight: 600 })).toBe(false);
  });
});
