/** One source of truth for every focused example's camera/presentation settings. */
export interface ExampleConfig {
  edgeOpacity: number;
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
    edgeOpacity: 0.28,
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
    edgeOpacity: 0.05,
    zoomDistance: 46,
    elevation: 0.35,
    autoRotateSpeed: 0.04,
    generation: { nodeCount: 500_000, edgesPerNode: 4, seed: 9001 },
    nodeSizeMultiplier: 1,
    radius: 20,
    twist: 0.18,
  },
  bloom: {
    edgeOpacity: 0.06,
    zoomDistance: 46,
    elevation: 0.62,
    autoRotateSpeed: 0.05,
    generation: { nodeCount: 500_000, edgesPerNode: 2, seed: 4242 },
    nodeSizeMultiplier: 1,
    radius: 20,
  },
};
