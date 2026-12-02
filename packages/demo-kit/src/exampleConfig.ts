/** Packed RGBA 0–255 applied uniformly to every edge in an example. */
export type ExampleEdgeColor = readonly [number, number, number, number];

/**
 * Dark, desaturated stroke for dense point-figures (GPU galaxy, Sierpinski).
 * Keeps edges present for the stress test without washing out the node shape.
 */
export const DENSE_FIGURE_EDGE_COLOR: ExampleEdgeColor = [46, 52, 64, 110];

/** Warm dark gray so faint arm traces sit behind the galaxy's gold/white stars. */
export const GALAXY_EDGE_COLOR: ExampleEdgeColor = [72, 70, 64, 140];

/** Fill every edge with a solid RGBA colour, or `undefined` when none is set. */
export function exampleEdgeColors(
  edgeCount: number,
  color: ExampleEdgeColor | undefined,
): Uint8Array | undefined {
  if (!color) return undefined;
  const out = new Uint8Array(edgeCount * 4);
  const [r, g, b, a] = color;
  for (let i = 0; i < edgeCount; i++) {
    const o = i * 4;
    out[o] = r;
    out[o + 1] = g;
    out[o + 2] = b;
    out[o + 3] = a;
  }
  return out;
}

/** One source of truth for every focused example's camera/presentation settings. */
export interface ExampleConfig {
  edgeOpacity: number;
  /**
   * Stroke width in CSS pixels. When omitted, the renderer default (2) is used.
   */
  edgeWidth?: number;
  /**
   * Uniform edge RGBA (0–255). When omitted, GraphStore's default colour is used.
   */
  edgeColor?: ExampleEdgeColor;
  zoomDistance: number;
  /** Camera elevation in radians; `null` keeps the renderer default. */
  elevation: number | null;
  /** Radians per second; `0` disables rotation. */
  autoRotateSpeed: number;
  /** Stored radius when the figure does not carry sizes. */
  nodeSize?: number;
  nodeSizeMultiplier?: number;
  /** Spatial radius/twist for generated figures. */
  radius?: number;
  twist?: number;
  /** Worker-generated graph for high-load examples. */
  generation?: { nodeCount: number; edgesPerNode: number; seed: number };
}

export const EXAMPLE_CONFIG: Record<
  | 'basic'
  | 'force'
  | 'dna'
  | 'galaxy'
  | 'lorenz'
  | 'torus'
  | 'hubs'
  | 'labels'
  | 'stress'
  | 'bloom',
  ExampleConfig
> = {
  basic: {
    edgeOpacity: 0.45,
    zoomDistance: 12,
    elevation: null,
    autoRotateSpeed: 0,
    nodeSize: 1.2,
  },
  force: {
    edgeOpacity: 0.3,
    zoomDistance: 750,
    elevation: null,
    autoRotateSpeed: 0,
    nodeSizeMultiplier: 3,
  },
  dna: {
    edgeOpacity: 0.5,
    zoomDistance: 75,
    elevation: 0.25,
    autoRotateSpeed: 0.18,
  },
  galaxy: {
    // Arm polylines are only a hint; the figure is the star field.
    edgeOpacity: 0.12,
    edgeWidth: 1,
    edgeColor: GALAXY_EDGE_COLOR,
    zoomDistance: 155,
    elevation: 1.05,
    autoRotateSpeed: 0.06,
  },
  lorenz: {
    edgeOpacity: 0.28,
    zoomDistance: 90,
    elevation: 0.35,
    autoRotateSpeed: 0.05,
  },
  torus: {
    edgeOpacity: 0.5,
    zoomDistance: 70,
    elevation: 0.5,
    autoRotateSpeed: 0.12,
  },
  hubs: {
    edgeOpacity: 0.22,
    zoomDistance: 100,
    elevation: 0.3,
    autoRotateSpeed: 0.03,
  },
  labels: {
    edgeOpacity: 0.2,
    zoomDistance: 30,
    elevation: null,
    autoRotateSpeed: 0,
  },
  stress: {
    // ~2M index-stride edges are GPU-stress noise, not spatial arm structure.
    edgeOpacity: 0.03,
    edgeWidth: 1,
    edgeColor: DENSE_FIGURE_EDGE_COLOR,
    zoomDistance: 46,
    elevation: 0.35,
    autoRotateSpeed: 0.04,
    generation: { nodeCount: 500_000, edgesPerNode: 4, seed: 9001 },
    nodeSizeMultiplier: 1,
    radius: 20,
    twist: 0.18,
  },
  bloom: {
    // Branch links can hint at the recursion, but at 1M they hide the tetrahedron.
    edgeOpacity: 0.04,
    edgeWidth: 1,
    edgeColor: DENSE_FIGURE_EDGE_COLOR,
    zoomDistance: 46,
    elevation: 0.62,
    autoRotateSpeed: 0.05,
    generation: { nodeCount: 500_000, edgesPerNode: 2, seed: 4242 },
    nodeSizeMultiplier: 1,
    radius: 20,
  },
};
