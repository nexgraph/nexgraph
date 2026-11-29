import type { DatasetPreset } from './SettingsPanel';

/** Shared presets and generator seeds — identical in the core and React playgrounds. */
export const PRESETS: DatasetPreset[] = [
  { id: '500', label: '500', nodeCount: 100, edgesPerNode: 2, seed: 1337 },
  { id: '100K', label: '100K', nodeCount: 20_000, edgesPerNode: 5, seed: 2024 },
  { id: '1M', label: '1M', nodeCount: 100_000, edgesPerNode: 5, seed: 4242 },
  { id: '5M', label: '5M', nodeCount: 250_000, edgesPerNode: 10, seed: 9001 },
  { id: '15M', label: '15M', nodeCount: 500_000, edgesPerNode: 15, seed: 31337 },
];

export const DEFAULT_PRESET = PRESETS[0];
