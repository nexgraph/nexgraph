import {
  clampPresentationScale,
  suggestedNodeSizeMultiplierFromLayout,
} from '@nexgraph/core';

export interface NodeScaleGraph {
  positions: Float32Array;
  sizes?: Float32Array;
}

/**
 * Shared demo presentation policy: core's bbox/density suggestion × the UI bias.
 * Both playgrounds call this instead of duplicating the scaling rules.
 */
export function nodeSizeMultiplierFor(
  graph: NodeScaleGraph | null,
  bias = 1,
): number {
  if (!graph) return 1;
  const count = graph.positions.length / 3;
  if (count === 0) return 1;
  const sizes = graph.sizes ?? new Float32Array(count).fill(1);
  return clampPresentationScale(
    suggestedNodeSizeMultiplierFromLayout(graph.positions, count, sizes) * bias,
  );
}
