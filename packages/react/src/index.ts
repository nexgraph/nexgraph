/** React bindings for Nexgraph — GPU-first WebGL2 graph visualization. */

export {
  NexgraphCanvas,
  type NexgraphCanvasProps,
  type NexgraphCanvasHandle,
  type NexgraphCanvasGraphProps,
  type NexgraphCanvasDataset,
  type NexgraphRgb,
  type NexgraphNodeColorContext,
  type NexgraphNodeClickContext,
  type NexgraphNodeColorFn,
  type NexgraphEdgeColorContext,
  type NexgraphEdgeColorFn,
  clampOrbitDistance,
  DEFAULT_AUTO_ROTATE_SPEED,
} from './NexgraphCanvas';
export type {
  ParseResult,
  ForceLayoutPresetId,
  ForceConfig,
  GraphJsonDocument,
  GraphJsonNode,
  GraphJsonEdge,
  BackgroundColor,
  LabelFontOptions,
  NodeDragMode,
  RendererOptions,
} from '@nexgraph/core';
export {
  DEFAULT_EDGE_WIDTH,
  MAX_EDGE_WIDTH,
  DEFAULT_LABEL_FONT_FAMILY,
  DEFAULT_LABEL_FONT_WEIGHT,
  DEFAULT_LABEL_OUTLINE_WIDTH,
  MAX_LABEL_OUTLINE_WIDTH,
} from '@nexgraph/core';
