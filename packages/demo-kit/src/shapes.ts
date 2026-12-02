/** Prepared figures shared with the example pages, exposed as playground shapes. */
import {
  cubeGraph,
  dnaGraph,
  galaxyGraph,
  hubGraph,
  lorenzGraph,
  ringGraph,
  torusKnotGraph,
  type FigureGraph,
} from './figures';
import { DEMO_DEFAULTS } from './defaults';
import {
  EXAMPLE_CONFIG,
  exampleEdgeColors,
  type ExampleEdgeColor,
} from './exampleConfig';

export type ShapeId = 'cube' | 'ring' | 'dna' | 'galaxy' | 'lorenz' | 'torus' | 'hubs';

export interface ShapeEntry {
  id: ShapeId;
  label: string;
  nodeCount: number;
}

export const SHAPES: ShapeEntry[] = [
  { id: 'cube', label: 'Cube', nodeCount: 8 },
  { id: 'ring', label: 'Ring', nodeCount: 14 },
  { id: 'dna', label: 'DNA helix', nodeCount: 144 },
  { id: 'galaxy', label: 'Galaxy', nodeCount: 1800 },
  { id: 'lorenz', label: 'Lorenz', nodeCount: 2400 },
  { id: 'torus', label: 'Torus knot', nodeCount: 900 },
  { id: 'hubs', label: 'Hub network', nodeCount: 260 },
];

export function shapeGraph(id: string): FigureGraph | null {
  const basic =
    id === 'cube'
      ? cubeGraph()
      : id === 'ring'
        ? ringGraph(14)
        : id === 'dna'
          ? dnaGraph()
          : id === 'galaxy'
            ? galaxyGraph()
            : id === 'lorenz'
              ? lorenzGraph()
              : id === 'torus'
                ? torusKnotGraph()
                : id === 'hubs'
                  ? hubGraph()
                  : null;
  if (!basic) return null;
  if ('colors' in basic && 'sizes' in basic) return basic as FigureGraph;

  const count = basic.positions.length / 3;
  const colors = new Uint8Array(count * 4);
  for (let i = 0; i < count; i++) {
    colors[i * 4] = 89;
    colors[i * 4 + 1] = 216;
    colors[i * 4 + 2] = 232;
    colors[i * 4 + 3] = 255;
  }
  return { ...basic, colors, sizes: new Float32Array(count).fill(1.2) };
}

export function shapeLabel(id: string): string {
  return SHAPES.find((shape) => shape.id === id)?.label ?? id;
}

/** Playground default stroke width, matching {@link Renderer} / EdgeRenderer. */
export const DEFAULT_PLAYGROUND_EDGE_WIDTH = 2;

/** Edge presentation applied when a prepared figure is loaded in the playground. */
export interface ShapeEdgePresentation {
  edgeOpacity: number;
  edgeWidth: number;
  edgeColor: ExampleEdgeColor | undefined;
}

/**
 * Galaxy uses the same subtle stroke as the focused spiral-galaxy example.
 * Other shapes, and a `null` id (presets / imports), keep playground defaults.
 * The user can still change opacity afterwards with the Edge opacity slider.
 */
export function shapeEdgePresentation(
  id: string | null | undefined,
): ShapeEdgePresentation {
  if (id === 'galaxy') {
    const config = EXAMPLE_CONFIG.galaxy;
    return {
      edgeOpacity: config.edgeOpacity,
      edgeWidth: config.edgeWidth ?? 1,
      edgeColor: config.edgeColor,
    };
  }
  return {
    edgeOpacity: DEMO_DEFAULTS.edgeOpacity,
    edgeWidth: DEFAULT_PLAYGROUND_EDGE_WIDTH,
    edgeColor: undefined,
  };
}

/** Packed edge colours for {@link shapeEdgePresentation}, or `undefined` for the store default. */
export function shapeEdgeColors(
  edgeCount: number,
  id: string | null | undefined,
): Uint8Array | undefined {
  return exampleEdgeColors(edgeCount, shapeEdgePresentation(id).edgeColor);
}
