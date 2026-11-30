/** GPU timer sample published by the renderer (milliseconds of GPU execution). */
export interface GpuTimingSample {
  ms: number;
  at: number;
}

type Listener = (sample: GpuTimingSample) => void;

const listeners = new Set<Listener>();
let latest: GpuTimingSample | null = null;

/** Shared, browser-global GPU timing bridge from core renderers to demo overlays. */
export const gpuTiming = {
  publish(ms: number): void {
    if (!Number.isFinite(ms) || ms < 0) return;
    latest = { ms, at: performance.now() };
    for (const listener of listeners) listener(latest);
  },
  sample(): GpuTimingSample | null {
    return latest;
  },
  subscribe(listener: Listener): () => void {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  clear(): void {
    latest = null;
  },
};

/**
 * Busy fraction of the 3D processor for this page:
 * measured GPU milliseconds divided by wall-clock frame milliseconds.
 */
export function gpuLoadPercent(gpuMs: number, frameMs: number): number {
  if (!Number.isFinite(gpuMs) || gpuMs < 0) return 0;
  if (!Number.isFinite(frameMs) || frameMs <= 0) return 0;
  return Math.min(100, Math.max(0, (gpuMs / frameMs) * 100));
}
