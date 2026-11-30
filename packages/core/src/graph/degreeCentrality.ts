/** Node degree counts and normalized degree centrality for flat edge arrays. */

/** Count incident edges per node; a self-loop contributes two degrees. */
export function computeNodeDegrees(
  edgeIndices: Uint32Array,
  nodeCount: number,
  edgeCount = (edgeIndices.length / 2) | 0,
): Uint32Array {
  const degrees = new Uint32Array(nodeCount);
  for (let e = 0; e < edgeCount; e++) {
    const u = edgeIndices[e * 2]!;
    const v = edgeIndices[e * 2 + 1]!;
    if (u < nodeCount) degrees[u]++;
    if (v < nodeCount) degrees[v]++;
  }
  return degrees;
}

/** Degree centrality normalized by `nodeCount - 1` (zero for graphs of 0/1 nodes). */
export function degreeCentrality(
  degrees: Uint32Array,
  nodeCount: number,
): Float32Array {
  const result = new Float32Array(nodeCount);
  if (nodeCount < 2) return result;
  const denom = nodeCount - 1;
  for (let i = 0; i < nodeCount; i++) {
    result[i] = Math.min(1, (degrees[i] ?? 0) / denom);
  }
  return result;
}
