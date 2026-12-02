import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

class FakeFace {
  static created: FakeFace[] = [];
  static failLoad = false;
  /** Holds `load()` of faces whose source string is a key here until the promise settles. */
  static gates = new Map<string, Promise<void>>();
  constructor(
    readonly family: string,
    readonly source: string | ArrayBuffer | ArrayBufferView,
    readonly descriptors: Record<string, string>,
  ) {
    FakeFace.created.push(this);
  }
  async load(): Promise<this> {
    if (FakeFace.failLoad) throw new Error('network');
    if (typeof this.source === 'string') await FakeFace.gates.get(this.source);
    return this;
  }
}

/** Minimal FontFaceSet: remembers which faces are registered. */
const members = new Set<unknown>();
const fonts = {
  add: vi.fn((face: unknown) => void members.add(face)),
  delete: vi.fn((face: unknown) => members.delete(face)),
  has: vi.fn((face: unknown) => members.has(face)),
  check: vi.fn<(font: string) => boolean>(() => true),
  load: vi.fn<(font: string) => Promise<unknown[]>>(async () => []),
};

const urlFont = (url: string, family = 'Brand') => ({ family, weight: 600, url });
const source = (url: string) => `url(${JSON.stringify(url)})`;

/** Fresh module instance so the "already registered" cache starts empty. */
async function freshModule() {
  vi.resetModules();
  return import('./labelFont');
}

beforeEach(() => {
  FakeFace.created = [];
  FakeFace.failLoad = false;
  FakeFace.gates.clear();
  members.clear();
  fonts.add.mockClear();
  fonts.delete.mockClear();
  fonts.has.mockClear();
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

  it('replaces the face when another URL is loaded for the same family and weight', async () => {
    const { loadLabelFont } = await freshModule();

    expect(await loadLabelFont(urlFont('https://x.test/a.woff2'))).toBe(true);
    const [first] = FakeFace.created;
    expect(await loadLabelFont(urlFont('https://x.test/b.woff2'))).toBe(true);

    expect(FakeFace.created).toHaveLength(2);
    expect(fonts.delete).toHaveBeenCalledWith(first);
    expect([...members]).toEqual([FakeFace.created[1]]);
    // Same family under another weight, or another family, is a different slot.
    expect(await loadLabelFont({ ...urlFont('https://x.test/c.woff2'), weight: 400 })).toBe(true);
    expect(await loadLabelFont(urlFont('https://x.test/d.woff2', 'Other'))).toBe(true);
    expect(members.size).toBe(3);
  });

  it('loads an earlier URL again after it was replaced', async () => {
    const { loadLabelFont } = await freshModule();

    await loadLabelFont(urlFont('https://x.test/a.woff2'));
    await loadLabelFont(urlFont('https://x.test/b.woff2'));
    expect(await loadLabelFont(urlFont('https://x.test/a.woff2'))).toBe(true);

    expect(FakeFace.created).toHaveLength(3);
    expect(members.size).toBe(1);
    expect([...members][0]).toBe(FakeFace.created[2]);
  });

  it('keeps the URL requested last when an older download finishes afterwards', async () => {
    const { loadLabelFont } = await freshModule();
    let releaseA!: () => void;
    FakeFace.gates.set(source('https://x.test/a.woff2'), new Promise<void>((r) => (releaseA = r)));

    const slowA = loadLabelFont(urlFont('https://x.test/a.woff2'));
    const fastB = loadLabelFont(urlFont('https://x.test/b.woff2'));
    expect(await fastB).toBe(true);
    releaseA();
    expect(await slowA).toBe(false);

    expect(FakeFace.created).toHaveLength(2);
    expect([...members]).toEqual([FakeFace.created[1]]);
  });

  it('reloads a font that is no longer in document.fonts', async () => {
    const { loadLabelFont } = await freshModule();

    expect(await loadLabelFont()).toBe(true);
    expect(await loadLabelFont()).toBe(false);
    members.clear(); // e.g. the page cleared its font set (HMR / test reset)
    expect(await loadLabelFont()).toBe(true);
    expect(FakeFace.created).toHaveLength(2);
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

describe('LabelFontSwitcher', () => {
  type Font = import('./labelFont').LabelFontOptions;
  const deferred = () => {
    let resolve!: (changed: boolean) => void;
    const promise = new Promise<boolean>((r) => (resolve = r));
    return { promise, resolve };
  };

  async function setup() {
    const { LabelFontSwitcher } = await freshModule();
    const apply = vi.fn<(font?: Font) => void>();
    const loads = new Map<string, ReturnType<typeof deferred>>();
    const load = vi.fn((font?: Font) => {
      const d = deferred();
      loads.set(font?.family ?? '(default)', d);
      return d.promise;
    });
    return { switcher: new LabelFontSwitcher(apply, load), apply, loads, load };
  }

  it('rebuilds after the constructor font loaded, but only if it changed something', async () => {
    const { switcher, apply, loads } = await setup();
    const a = switcher.initial({ family: 'A' });
    loads.get('A')!.resolve(false);
    await a;
    expect(apply).not.toHaveBeenCalled();

    const b = switcher.initial({ family: 'B' });
    loads.get('B')!.resolve(true);
    await b;
    expect(apply).toHaveBeenCalledOnce();
    expect(apply).toHaveBeenCalledWith({ family: 'B' });
  });

  it('lets setLabelFont override a constructor font that is still loading', async () => {
    const { switcher, apply, loads } = await setup();
    const initial = switcher.initial({ family: 'Slow' });
    const later = switcher.set({ family: 'Fast' });

    loads.get('Fast')!.resolve(true);
    await later;
    loads.get('Slow')!.resolve(true); // finishes last, must not win
    await initial;

    expect(apply).toHaveBeenCalledOnce();
    expect(apply).toHaveBeenCalledWith({ family: 'Fast' });
  });

  it('applies an explicit font even when loading changed nothing (system font)', async () => {
    const { switcher, apply, loads } = await setup();
    const p = switcher.set({ family: 'Georgia' });
    loads.get('Georgia')!.resolve(false);
    await p;
    expect(apply).toHaveBeenCalledWith({ family: 'Georgia' });
  });

  it('keeps only the newest of several explicit changes', async () => {
    const { switcher, apply, loads } = await setup();
    const first = switcher.set({ family: 'One' });
    const second = switcher.set({ family: 'Two' });
    loads.get('Two')!.resolve(true);
    await second;
    loads.get('One')!.resolve(true);
    await first;
    expect(apply.mock.calls).toEqual([[{ family: 'Two' }]]);
  });
});
