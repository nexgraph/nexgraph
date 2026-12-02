// @vitest-environment jsdom
import {
  StrictMode,
  act,
  createElement,
  useState,
  type ReactElement,
} from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NexgraphCanvas, type NexgraphCanvasProps } from './NexgraphCanvas';

/** In-memory stand-ins for the WebGL-backed classes; everything else comes from core's source. */
const fakes = vi.hoisted(() => ({
  renderers: [] as unknown[],
}));

vi.mock('@nexgraph/core', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@nexgraph/core')>();

  class FakeRenderer {
    readonly canvas = document.createElement('canvas');
    readonly camera = { state: { distance: 1, azimuth: 0, target: [0, 0, 0] } };
    readonly controls = { enabled: true };
    readonly picking = { setCallbacks: vi.fn() };
    readonly lod = { applySettings: vi.fn() };
    readonly graph = {
      nodeCount: 0,
      edgeCount: 0,
      labels: [] as string[],
      positions: new Float32Array(0),
      edgeIndices: new Uint32Array(0),
    };
    edgeOpacity = 1;
    edgeWidth = 2;
    nodeOpacity = 1;
    backgroundColor: unknown;
    nodeSizeMultiplier = 1;
    maxVisibleLabels = 0;
    labelOutlineColor: unknown;
    labelOutlineWidth = 0;
    selectionHighlight = true;
    disposed = false;
    readonly setLabelFont = vi.fn(async () => {});
    readonly setNodeDragMode = vi.fn();
    readonly setNodeDragPinCallback = vi.fn();
    readonly setDrawCallback = vi.fn();
    readonly setPixelRatioCap = vi.fn();
    readonly setShowOverlay = vi.fn();
    readonly setViewTarget = vi.fn();
    readonly start = vi.fn();
    readonly fitToData = vi.fn();

    constructor(readonly options: Record<string, unknown>) {
      fakes.renderers.push(this);
    }

    dispose(): void {
      this.disposed = true;
    }
  }

  class FakeForceLayout {
    running = false;
    onTick: unknown = null;
    onStabilized: unknown = null;
    edgeLengthMultiplier = 1;
    start = vi.fn();
    stop = vi.fn();
    configure = vi.fn();
    setPinned = vi.fn();
    dispose = vi.fn();
  }

  return { ...actual, Renderer: FakeRenderer, ForceLayout: FakeForceLayout };
});

type FakeRendererInstance = {
  options: Record<string, unknown>;
  setLabelFont: ReturnType<typeof vi.fn>;
  setNodeDragMode: ReturnType<typeof vi.fn>;
  edgeWidth: number;
  labelOutlineWidth: number;
  labelOutlineColor: unknown;
  selectionHighlight: boolean;
  disposed: boolean;
};

const renderers = (): FakeRendererInstance[] =>
  fakes.renderers as FakeRendererInstance[];
const lastRenderer = (): FakeRendererInstance => renderers().at(-1)!;

let container: HTMLDivElement;
let root: Root;

async function render(element: ReactElement): Promise<void> {
  await act(async () => {
    root.render(element);
  });
}

const canvas = (props: NexgraphCanvasProps = {}): ReactElement =>
  createElement(NexgraphCanvas, props);

beforeEach(() => {
  (
    globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
  ).IS_REACT_ACT_ENVIRONMENT = true;
  fakes.renderers.length = 0;
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
});

describe('NexgraphCanvas nodeDragMode', () => {
  it('passes the initial mode to the renderer and applies later changes after mount', async () => {
    await render(canvas({ nodeDragMode: 'off' }));
    expect(renderers()).toHaveLength(1);
    expect(lastRenderer().options.nodeDragMode).toBe('off');
    expect(lastRenderer().setNodeDragMode).toHaveBeenLastCalledWith('off');

    await render(canvas({ nodeDragMode: 'pin' }));
    expect(lastRenderer().setNodeDragMode).toHaveBeenLastCalledWith('pin');

    await render(canvas({ nodeDragMode: 'snapBack' }));
    expect(lastRenderer().setNodeDragMode).toHaveBeenLastCalledWith('snapBack');
    expect(renderers()).toHaveLength(1); // a prop change never rebuilds the renderer
  });

  it('lets the renderer default the mode when the prop is omitted', async () => {
    await render(canvas());
    expect(lastRenderer().options.nodeDragMode).toBeUndefined();
    expect(lastRenderer().setNodeDragMode).toHaveBeenLastCalledWith('off');

    await render(canvas({ nodeDragMode: 'pin' }));
    expect(lastRenderer().setNodeDragMode).toHaveBeenLastCalledWith('pin');

    await render(canvas());
    expect(lastRenderer().setNodeDragMode).toHaveBeenLastCalledWith('off');
  });
});

describe('NexgraphCanvas labelFont', () => {
  it('does not reload the font the renderer was constructed with', async () => {
    await render(canvas({ labelFont: { family: 'A', weight: 500 } }));
    expect(lastRenderer().options.labelFont).toEqual({
      family: 'A',
      weight: 500,
    });
    expect(lastRenderer().setLabelFont).not.toHaveBeenCalled();

    // A new object with the same content (inline prop) is not a change.
    await render(canvas({ labelFont: { family: 'A', weight: 500 } }));
    expect(lastRenderer().setLabelFont).not.toHaveBeenCalled();
  });

  it('calls setLabelFont once per real change after mount', async () => {
    await render(canvas({ labelFont: { family: 'A' } }));

    await render(canvas({ labelFont: { family: 'B', url: '/b.woff2' } }));
    expect(lastRenderer().setLabelFont).toHaveBeenCalledTimes(1);
    expect(lastRenderer().setLabelFont).toHaveBeenLastCalledWith({
      family: 'B',
      url: '/b.woff2',
    });

    await render(canvas({ labelFont: { family: 'B', url: '/b.woff2' } }));
    expect(lastRenderer().setLabelFont).toHaveBeenCalledTimes(1);

    await render(
      canvas({ labelFont: { family: 'B', url: '/b.woff2', weight: 700 } }),
    );
    expect(lastRenderer().setLabelFont).toHaveBeenCalledTimes(2);

    // Dropping the prop returns to the default font.
    await render(canvas());
    expect(lastRenderer().setLabelFont).toHaveBeenCalledTimes(3);
    expect(lastRenderer().setLabelFont).toHaveBeenLastCalledWith(undefined);
  });

  it('keeps working across a Strict Mode double mount', async () => {
    await render(
      createElement(StrictMode, null, canvas({ labelFont: { family: 'A' } })),
    );
    expect(renderers().length).toBeGreaterThanOrEqual(2);
    const live = lastRenderer();
    expect(live.disposed).toBe(false);
    expect(live.setLabelFont).not.toHaveBeenCalled();

    await render(
      createElement(StrictMode, null, canvas({ labelFont: { family: 'B' } })),
    );
    expect(live.setLabelFont).toHaveBeenCalledTimes(1);
    expect(live.setLabelFont).toHaveBeenLastCalledWith({ family: 'B' });
  });

  it('applies a font that changed before the new renderer was published', async () => {
    // onReady runs inside the mount effect; its state update lands in the same render in which
    // the renderer becomes available, so the first labelFont effect already sees the new font.
    function Host(): ReactElement {
      const [font, setFont] = useState<NexgraphCanvasProps['labelFont']>({
        family: 'A',
      });
      return createElement(NexgraphCanvas, {
        labelFont: font,
        onReady: () => setFont({ family: 'B' }),
      });
    }
    await render(createElement(Host));

    const live = lastRenderer();
    expect(live.options.labelFont).toEqual({ family: 'A' });
    expect(live.setLabelFont).toHaveBeenCalledTimes(1);
    expect(live.setLabelFont).toHaveBeenLastCalledWith({ family: 'B' });
  });

  it('constructs a remounted renderer with the current font instead of reloading it', async () => {
    await render(canvas({ labelFont: { family: 'A' } }));
    const first = lastRenderer();

    await render(
      createElement(NexgraphCanvas, {
        key: 'again',
        labelFont: { family: 'B' },
      }),
    );
    const second = lastRenderer();
    expect(second).not.toBe(first);
    expect(first.disposed).toBe(true);
    expect(second.options.labelFont).toEqual({ family: 'B' });
    expect(second.setLabelFont).not.toHaveBeenCalled();
  });
});

describe('NexgraphCanvas selectionHighlight', () => {
  it('defaults to true like the renderer when the prop is omitted', async () => {
    await render(canvas());
    expect(lastRenderer().options.selectionHighlight).toBeUndefined();
    expect(lastRenderer().selectionHighlight).toBe(true);
  });

  it('applies an explicit false and restores the core default when the prop is dropped', async () => {
    await render(canvas({ selectionHighlight: false }));
    expect(lastRenderer().options.selectionHighlight).toBe(false);
    expect(lastRenderer().selectionHighlight).toBe(false);

    await render(canvas({ selectionHighlight: true }));
    expect(lastRenderer().selectionHighlight).toBe(true);

    await render(canvas());
    expect(lastRenderer().selectionHighlight).toBe(true);
  });
});

describe('NexgraphCanvas renderer option sync', () => {
  it('applies edgeWidth and label outline props after mount, with defaults when dropped', async () => {
    await render(
      canvas({
        edgeWidth: 1,
        labelOutlineWidth: 0.3,
        labelOutlineColor: [1, 0, 0, 1],
      }),
    );
    expect(lastRenderer().edgeWidth).toBe(1);
    expect(lastRenderer().labelOutlineWidth).toBe(0.3);

    await render(canvas({ edgeWidth: 500, labelOutlineWidth: 0.05 }));
    expect(lastRenderer().edgeWidth).toBe(64); // clamped to MAX_EDGE_WIDTH
    expect(lastRenderer().labelOutlineWidth).toBe(0.05);
    expect(lastRenderer().labelOutlineColor).toEqual([0, 0, 0, 0.85]);

    await render(canvas());
    expect(lastRenderer().edgeWidth).toBe(2);
    expect(lastRenderer().labelOutlineWidth).toBe(0.15);
  });

  it('disposes the renderer on unmount', async () => {
    await render(canvas());
    const r = lastRenderer();
    await act(async () => root.render(createElement('div')));
    expect(r.disposed).toBe(true);
  });
});
