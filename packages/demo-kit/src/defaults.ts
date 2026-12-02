import {
  FORCE_LAYOUT_DEFAULTS,
  type ForceLayoutPresetId,
} from '@nexgraph/core';

/** Single source of truth for every playground default, used by core and React. */
export const DEMO_DEFAULTS = {
  presetId: '500',
  nodeSizeBias: 1,
  nodeSizeMode: 'file' as const,
  edgeOpacity: 0.25,
  edgesVisible: true,
  minDegree: 1,
  minWeight: 1,
  edgeBudget: 0,
  edgeSampleBudget: 0,
  edgeMaxDistance: 0,
  progressive: true,
  labels: true,
  maxVisibleLabels: 500,
  /** LABEL_FONT_PRESETS id used at start-up. */
  labelFontPresetId: 'ubuntu',
  axes: true,
  backgroundColor: '#0f1217',
  forcePreset: 'interoperability' as ForceLayoutPresetId,
  centerStrength: FORCE_LAYOUT_DEFAULTS.centerStrength,
  edgeLengthMultiplier: 1,
  physics: {
    linkDistance: FORCE_LAYOUT_DEFAULTS.linkDistance,
    theta: FORCE_LAYOUT_DEFAULTS.theta,
    distanceMin: FORCE_LAYOUT_DEFAULTS.distanceMin,
    forceScaleMode: FORCE_LAYOUT_DEFAULTS.forceScaleMode,
    edgeWeightInfluence: FORCE_LAYOUT_DEFAULTS.edgeWeightInfluence,
    linkAttractionMode: FORCE_LAYOUT_DEFAULTS.linkAttractionMode,
    integrationMode: FORCE_LAYOUT_DEFAULTS.integrationMode,
    clampVelocity: FORCE_LAYOUT_DEFAULTS.clampVelocity,
    recenterOnFinish: FORCE_LAYOUT_DEFAULTS.recenterOnFinish,
  },
}
