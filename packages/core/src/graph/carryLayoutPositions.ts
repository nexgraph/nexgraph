/**
 * Carry world positions across a graph refetch for nodes identified by label.
 * New or renamed nodes keep the positions supplied with the new graph.
 */
export function carryLayoutPositions(
  previousLabels: string[],
  previousPositions: Float32Array,
  nextLabels: string[],
  nextPositions: Float32Array,
): Float32Array {
  const result = new Float32Array(nextPositions);
  const usablePrevious =
    previousPositions.length >= Math.min(previousLabels.length, nextLabels.length) * 3;
  if (!usablePrevious || previousLabels.length === 0 || nextLabels.length === 0) {
    return result;
  }

  const byLabel = new Map<string, number>();
  for (let i = 0; i < previousLabels.length; i++) {
    const label = previousLabels[i];
    if (label && !byLabel.has(label)) byLabel.set(label, i);
  }

  const count = Math.min(
    nextLabels.length,
    Math.floor(result.length / 3),
    Math.floor(previousPositions.length / 3),
  );
  for (let i = 0; i < count; i++) {
    const prev = byLabel.get(nextLabels[i] ?? '');
    if (prev === undefined || prev * 3 + 2 >= previousPositions.length) continue;
    result[i * 3] = previousPositions[prev * 3]!;
    result[i * 3 + 1] = previousPositions[prev * 3 + 1]!;
    result[i * 3 + 2] = previousPositions[prev * 3 + 2]!;
  }
  return result;
}
