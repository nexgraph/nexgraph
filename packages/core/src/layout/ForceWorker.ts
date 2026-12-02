/**
 * Web Worker entry point for force-directed graph layout.
 *
 * **Model:** Barnes–Hut many-body repulsion, edge springs, center force, velocity decay,
 * deterministic cooling (`alpha` → `alphaMin`), optional bbox clamp (`extentBudgetFactor` > 0).
 *
 * **Extended parameters** (`forceScaleMode`, `linkAttractionMode`, `integrationMode`, …) live on
 * {@link ForceConfig}. Edge weights: `edgeWeights` buffer + {@link ForceConfig.edgeWeightInfluence}
 * (see `edgeWeightFactors.ts`). **`linkAttractionMode`** selects spring math inside one
 * shared link loop (legacy **`nexgraph_custom`** remains for stability preset).
 */

import { buildPerEdgeLinkPhysics } from './edgeWeightFactors';

// ── Physics mode types (exported for `@nexgraph/core` consumers) ───────

/** Whether nominal `chargeStrength` / `linkDistance` are auto-rescaled from graph size. */
export type ForceScaleMode = 'none' | 'auto';

/**
 * Link spring formulation. **`d3_like`** matches d3-force-3d link velocity semantics;
 * **`nexgraph_custom`** uses position-only deltas (legacy stability path).
 */
export type LinkAttractionMode = 'd3_like' | 'nexgraph_custom';

/** Velocity update order and steps. **`standard`** = link forces → charge → center → decay → integrate (d3 simulation tick order). */
export type IntegrationMode = 'standard' | 'legacy';

/** How edge weights influence springs when provided (`Phase C`). */
export type EdgeWeightInfluence =
  | 'off'
  | 'linkStrength'
  | 'linkDistance'
  | 'both';

// ── Messages ────────────────────────────────────────────────────────

export interface ForceConfig {
  /**
   * Per-node many-body strength (negative = repulsion). Typical d3-force-3d-style default **-60**.
   */
  chargeStrength: number;
  /** Target edge length — d3-force link default **30**. */
  linkDistance: number;
  /**
   * Scales d3 link strengths (`1/min(degree)`). Library-equivalent default **1**; increase if springs
   * feel too weak on very large graphs.
   */
  linkStrengthMultiplier: number;
  /** Link relaxation passes per tick (d3-force default **1**). */
  linkIterations: number;
  /** Barnes–Hut opening criterion θ (d3-force default ≈ **0.9** → θ² = 0.81). */
  theta: number;
  /** Minimum distance² floor for charge (d3 many-body **distanceMin** default **1**). */
  distanceMin: number;

  /** Simulation cooling (starts at **1** each `start`). */
  alpha: number;
  alphaDecay: number;
  alphaTarget: number;
  /** Stop when alpha drops below this (d3 default **0.001**). */
  alphaMin: number;

  /**
   * Exposed like d3’s getter: stored multiplier on velocity is **1 − velocityDecay**.
   * Default **0.4** ⇒ multiply velocity by **0.6** each tick (matches common d3 simulation decay).
   */
  velocityDecay: number;

  /**
   * Center force strength (d3 default **1**): each tick, translate all nodes so the
   * centroid moves toward `(centerX, centerY, centerZ)`.
   */
  centerStrength: number;
  centerX: number;
  centerY: number;
  centerZ: number;

  maxVelocity: number;
  /** Maximum ticks (interactive demos often run until cooled; we cap iterations). */
  maxIterations: number;

  /**
   * Each tick the layout bbox may not exceed `topology_extent_budget × factor`, where the
   * topology budget is derived from {@link ForceConfig.linkDistance} and node count only —
   * not from the current point cloud (so repeated Auto Layout runs don't ratchet outward).
   * Set ≤ 0 to disable clamping.
   */
  extentBudgetFactor: number;

  /**
   * **`none`** — use nominal {@link ForceConfig.linkDistance} and {@link ForceConfig.chargeStrength}
   * as Barnes-Hut / link targets (interoperability-style fixed nominal physics).
   * **`auto`** — rescale effective link length & charge from node count / avg degree (stability).
   */
  forceScaleMode: ForceScaleMode;

  /** Which link-force implementation runs inside the worker (`Phase B` branches on this). */
  linkAttractionMode: LinkAttractionMode;

  /** Integration path: **`standard`** = link → charge → center (d3 tick order); **`legacy`** = charge → link → center (pre–Phase B). */
  integrationMode: IntegrationMode;

  /**
   * After normal convergence, translate all nodes so the centroid sits on the layout center.
   * **`false`** avoids a final jump vs layouts exported from other tools; **`true`** helps camera-fit pipelines.
   * While any node is pinned, node positions are left untouched (pinned nodes must stay where the
   * user put them, and shifting only the free nodes would distort the layout relative to those
   * anchors). Instead the `stabilized` result carries `viewTarget`, the node centroid, so the host can
   * re-aim the camera at it (see {@link ForceStabilizedResult.viewTarget}).
   */
  recenterOnFinish: boolean;

  /** How per-edge weights adjust springs when {@link ForceStartMsg.edgeWeights} is present (uniform weights ≡ off). */
  edgeWeightInfluence: EdgeWeightInfluence;

  /** Minimum separation between node centers; `0` disables the overlap force. */
  collisionRadius: number;
  /** When **`false`**, {@link ForceConfig.maxVelocity} is ignored (pure decay-limited motion). */
  clampVelocity: boolean;
}

export interface ForceStartMsg {
  type: 'start';
  positions: Float32Array;
  edgeIndices: Uint32Array;
  nodeCount: number;
  edgeCount: number;
  /** Per-edge weights aligned with `edgeIndices` pairs (`edgeWeights[e]` for edge `e`). */
  edgeWeights?: Float32Array;
  config: ForceConfig;
}

export interface ForceStopMsg {
  type: 'stop';
}

export interface ForceConfigMsg {
  type: 'config';
  config: Partial<ForceConfig>;
}

export interface ForcePinMsg {
  type: 'pin';
  indices: Uint32Array;
  pinned: boolean;
  /** Sequence number echoed back as {@link ForceTickResult.pinAck} once the worker has applied this message. */
  seq?: number;
  /**
   * Optional world positions (x, y, z per entry of `indices`) the worker adopts before pinning,
   * so a dragged node is held where the user put it instead of snapping back on the next tick.
   */
  positions?: Float32Array;
}

export type ForceRequest = ForceStartMsg | ForceStopMsg | ForceConfigMsg | ForcePinMsg;

export interface ForceTickResult {
  type: 'tick';
  positions: Float32Array;
  energy: number;
  iteration: number;
  /** Highest pin `seq` applied when this tick was produced; lets the host patch positions of nodes it moved since. */
  pinAck: number;
}

export interface ForceStabilizedResult {
  type: 'stabilized';
  positions: Float32Array;
  iteration: number;
  /** See {@link ForceTickResult.pinAck}. */
  pinAck: number;
  /**
   * Present when `recenterOnFinish` is on but nodes are pinned: positions were not moved, so this
   * world-space centroid is offered for re-aiming the camera instead.
   */
  viewTarget?: [number, number, number];
}

export type ForceResponse = ForceTickResult | ForceStabilizedResult;

/**
 * Product defaults match **`interoperability`**: nominal charge/link distance (`forceScaleMode: 'none'`),
 * **`d3_like`** links, **`standard`** integration (link → charge → center).
 * {@link createForceConfigPreset} with **`'stability'`** restores auto scaling + **`nexgraph_custom`** links +
 * **`legacy`** tick order (still supported via {@link ForceConfig.linkAttractionMode} /
 * {@link ForceConfig.integrationMode}).
 *
 * `extentBudgetFactor` **0** = no bbox clamp.
 */
export const FORCE_LAYOUT_DEFAULTS: ForceConfig = {
  chargeStrength: -60,
  linkDistance: 30,
  linkStrengthMultiplier: 1,
  linkIterations: 1,
  theta: 0.9,
  distanceMin: 1,

  alpha: 1,
  alphaDecay: 0.0228,
  alphaTarget: 0,
  alphaMin: 0.001,

  velocityDecay: 0.4,

  centerStrength: 1,
  centerX: 0,
  centerY: 0,
  centerZ: 0,

  maxVelocity: 18,
  maxIterations: 2800,

  extentBudgetFactor: 0,

  forceScaleMode: 'none',
  linkAttractionMode: 'd3_like',
  integrationMode: 'standard',
  recenterOnFinish: false,
  edgeWeightInfluence: 'off',
  collisionRadius: 0,
  clampVelocity: true,
};

// ── Octree (geometric cell + COM; Barnes–Hut) ───────────────────────

const MAX_DEPTH = 24;
const EMPTY_LEAF = -1;

interface OctreeNode {
  cx: number;
  cy: number;
  cz: number;
  /** Half-edge of axis-aligned cube [cx ± half]. */
  half: number;

  comX: number;
  comY: number;
  comZ: number;
  /** Sum of absolute charge weights (for COM accumulation). */
  w: number;
  /** Signed charge sum for this cell (many-body aggregate). */
  q: number;

  leaf: boolean;
  bodyIdx: number;
  children: (OctreeNode | null)[] | null;
}

function makeOctreeNode(
  cx: number,
  cy: number,
  cz: number,
  half: number,
): OctreeNode {
  return {
    cx,
    cy,
    cz,
    half,
    comX: 0,
    comY: 0,
    comZ: 0,
    w: 0,
    q: 0,
    leaf: true,
    bodyIdx: EMPTY_LEAF,
    children: null,
  };
}

function aggregateFromChildren(node: OctreeNode): void {
  let wx = 0;
  let wy = 0;
  let wz = 0;
  let wsum = 0;
  let qsum = 0;
  const ch = node.children;
  if (!ch) return;
  for (let i = 0; i < 8; i++) {
    const c = ch[i];
    if (!c || c.w === 0) continue;
    wx += c.comX * c.w;
    wy += c.comY * c.w;
    wz += c.comZ * c.w;
    wsum += c.w;
    qsum += c.q;
  }
  node.w = wsum;
  node.q = qsum;
  if (wsum > 0) {
    const inv = 1 / wsum;
    node.comX = wx * inv;
    node.comY = wy * inv;
    node.comZ = wz * inv;
  }
}

function octantOf(
  px: number,
  py: number,
  pz: number,
  cx: number,
  cy: number,
  cz: number,
): number {
  let o = 0;
  if (px >= cx) o |= 1;
  if (py >= cy) o |= 2;
  if (pz >= cz) o |= 4;
  return o;
}

function childCenter(
  oct: number,
  cx: number,
  cy: number,
  cz: number,
  half: number,
): [number, number, number] {
  const qh = half * 0.5;
  let ccx = cx - qh;
  let ccy = cy - qh;
  let ccz = cz - qh;
  if (oct & 1) ccx = cx + qh;
  if (oct & 2) ccy = cy + qh;
  if (oct & 4) ccz = cz + qh;
  return [ccx, ccy, ccz];
}

function insertBody(
  node: OctreeNode,
  idx: number,
  px: number,
  py: number,
  pz: number,
  charge: number,
  depth: number,
): void {
  if (depth > MAX_DEPTH) return;

  if (node.leaf && node.w === 0) {
    node.bodyIdx = idx;
    node.comX = px;
    node.comY = py;
    node.comZ = pz;
    node.w = Math.abs(charge);
    node.q = charge;
    return;
  }

  if (node.leaf && node.w > 0) {
    const oldIdx = node.bodyIdx;
    const ox = node.comX;
    const oy = node.comY;
    const oz = node.comZ;
    const oldQ = node.q;

    node.leaf = false;
    node.bodyIdx = EMPTY_LEAF;
    node.children = new Array(8).fill(null);
    node.w = 0;
    node.q = 0;

    insertBody(node, oldIdx, ox, oy, oz, oldQ, depth + 1);
    insertBody(node, idx, px, py, pz, charge, depth + 1);
    aggregateFromChildren(node);
    return;
  }

  // Internal node
  const oct = octantOf(px, py, pz, node.cx, node.cy, node.cz);
  const [ccx, ccy, ccz] = childCenter(
    oct,
    node.cx,
    node.cy,
    node.cz,
    node.half,
  );
  const childHalf = node.half * 0.5;
  if (!node.children![oct]) {
    node.children![oct] = makeOctreeNode(ccx, ccy, ccz, childHalf);
  }
  insertBody(node.children![oct]!, idx, px, py, pz, charge, depth + 1);
  aggregateFromChildren(node);
}

function cellContains(
  node: OctreeNode,
  px: number,
  py: number,
  pz: number,
): boolean {
  const h = node.half + 1e-9;
  return (
    Math.abs(px - node.cx) <= h &&
    Math.abs(py - node.cy) <= h &&
    Math.abs(pz - node.cz) <= h
  );
}

/** Accumulate many-body delta-velocity (d3-style: Δv += dir * alpha * Q / dist²). */
function barnesHutCharge(
  node: OctreeNode,
  px: number,
  py: number,
  pz: number,
  selfIdx: number,
  alpha: number,
  theta2: number,
  distMinSq: number,
  dvx: Float64Array,
  dvy: Float64Array,
  dvz: Float64Array,
): void {
  if (node.w === 0) return;

  if (node.leaf && node.bodyIdx === selfIdx) return;

  const dx = node.comX - px;
  const dy = node.comY - py;
  const dz = node.comZ - pz;
  let distSq = dx * dx + dy * dy + dz * dz;

  const span = node.half * 2;
  const openSubtree = !node.leaf && cellContains(node, px, py, pz);

  if (!node.leaf) {
    const useApprox = !openSubtree && (span * span) / theta2 < distSq;
    if (!useApprox) {
      const ch = node.children!;
      for (let i = 0; i < 8; i++) {
        const c = ch[i];
        if (c)
          barnesHutCharge(
            c,
            px,
            py,
            pz,
            selfIdx,
            alpha,
            theta2,
            distMinSq,
            dvx,
            dvy,
            dvz,
          );
      }
      return;
    }
    distSq = Math.max(distSq, distMinSq);
    const s = (alpha * node.q) / distSq;
    dvx[selfIdx] += dx * s;
    dvy[selfIdx] += dy * s;
    dvz[selfIdx] += dz * s;
    return;
  }

  if (node.bodyIdx !== EMPTY_LEAF) {
    distSq = Math.max(distSq, distMinSq);
    const s = (alpha * node.q) / distSq;
    dvx[selfIdx] += dx * s;
    dvy[selfIdx] += dy * s;
    dvz[selfIdx] += dz * s;
  }
}

function clamp(x: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, x));
}

/**
 * Shrinks the cloud uniformly about its bbox center when extent exceeds `budget`.
 * Scales velocities too so clamping does not immediately snap outward again.
 */
function clampBBoxExtent(
  positions: Float32Array,
  velocitiesX: Float64Array,
  velocitiesY: Float64Array,
  velocitiesZ: Float64Array,
  nodeCount: number,
  budget: number,
): void {
  if (!(budget > 0 && Number.isFinite(budget)) || nodeCount <= 0) return;

  let minX = Infinity;
  let minY = Infinity;
  let minZ = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  let maxZ = -Infinity;
  for (let i = 0; i < nodeCount; i++) {
    const o = i * 3;
    const x = positions[o];
    const y = positions[o + 1];
    const z = positions[o + 2];
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
    if (z < minZ) minZ = z;
    if (z > maxZ) maxZ = z;
  }

  const extent = Math.max(maxX - minX, maxY - minY, maxZ - minZ);
  if (extent <= budget || extent < 1e-12) return;

  const s = budget / extent;
  const cx = (minX + maxX) * 0.5;
  const cy = (minY + maxY) * 0.5;
  const cz = (minZ + maxZ) * 0.5;

  for (let i = 0; i < nodeCount; i++) {
    const o = i * 3;
    positions[o] = (positions[o] - cx) * s + cx;
    positions[o + 1] = (positions[o + 1] - cy) * s + cy;
    positions[o + 2] = (positions[o + 2] - cz) * s + cz;
    velocitiesX[i] *= s;
    velocitiesY[i] *= s;
    velocitiesZ[i] *= s;
  }
}

// ── Link precompute (d3-force-3d link.js) ───────────────────────────

function buildLinkCoeffs(
  edgeIndices: Uint32Array,
  edgeCount: number,
  nodeCount: number,
  linkStrengthMultiplier: number,
): { degree: Uint32Array; strength: Float64Array; bias: Float64Array } {
  const degree = new Uint32Array(nodeCount);
  for (let e = 0; e < edgeCount; e++) {
    const u = edgeIndices[e * 2];
    const v = edgeIndices[e * 2 + 1];
    degree[u]++;
    degree[v]++;
  }
  const strength = new Float64Array(edgeCount);
  const bias = new Float64Array(edgeCount);
  const mult =
    Number.isFinite(linkStrengthMultiplier) && linkStrengthMultiplier > 0
      ? linkStrengthMultiplier
      : 1;
  for (let e = 0; e < edgeCount; e++) {
    const u = edgeIndices[e * 2];
    const v = edgeIndices[e * 2 + 1];
    const du = degree[u];
    const dv = degree[v];
    strength[e] = (1 / Math.min(du, dv)) * mult;
    bias[e] = du / (du + dv);
  }
  return { degree, strength, bias };
}

function applyCenterForce(
  positions: Float32Array,
  nodeCount: number,
  strength: number,
  tx: number,
  ty: number,
  tz: number,
): void {
  if (strength === 0 || nodeCount === 0) return;
  let sx = 0;
  let sy = 0;
  let sz = 0;
  for (let i = 0; i < nodeCount; i++) {
    const o = i * 3;
    sx += positions[o];
    sy += positions[o + 1];
    sz += positions[o + 2];
  }
  const inv = 1 / nodeCount;
  sx = (sx * inv - tx) * strength;
  sy = (sy * inv - ty) * strength;
  sz = (sz * inv - tz) * strength;
  for (let i = 0; i < nodeCount; i++) {
    const o = i * 3;
    positions[o] -= sx;
    positions[o + 1] -= sy;
    positions[o + 2] -= sz;
  }
}

/**
 * One link-force sweep per iteration: **`d3Like`** uses position+velocity separation (d3-force-3d);
 * **`false`** uses position-only deltas ({@link LinkAttractionMode} **`nexgraph_custom`**).
 */
function applyLinkPassesSinglePass(
  d3Like: boolean,
  positions: Float32Array,
  edgeIndices: Uint32Array,
  edgeCount: number,
  strength: Float64Array,
  bias: Float64Array,
  linkDistancePerEdge: Float64Array,
  alpha: number,
  vx: Float64Array,
  vy: Float64Array,
  vz: Float64Array,
): void {
  const jitter = 1e-12;
  for (let e = 0; e < edgeCount; e++) {
    const src = edgeIndices[e * 2];
    const dst = edgeIndices[e * 2 + 1];
    const os = src * 3;
    const od = dst * 3;

    let x = positions[od] - positions[os];
    let y = positions[od + 1] - positions[os + 1];
    let z = positions[od + 2] - positions[os + 2];
    if (d3Like) {
      x += vx[dst] - vx[src];
      y += vy[dst] - vy[src];
      z += vz[dst] - vz[src];
    }

    if (Math.abs(x) < jitter) x = jitter * (e % 2 === 0 ? 1 : -1);
    if (Math.abs(y) < jitter) y = jitter * ((e >> 1) % 2 === 0 ? 1 : -1);
    if (Math.abs(z) < jitter) z = jitter * ((e >> 2) % 2 === 0 ? 1 : -1);

    const len = Math.sqrt(x * x + y * y + z * z);
    const str = strength[e];
    const b = bias[e];
    const ideal = linkDistancePerEdge[e];

    const scale = d3Like
      ? ((len - ideal) / Math.max(len, 1e-18)) * alpha * str
      : ((len - ideal) / len) * alpha * str;

    x *= scale;
    y *= scale;
    z *= scale;

    vx[dst] -= x * b;
    vy[dst] -= y * b;
    vz[dst] -= z * b;

    vx[src] += x * (1 - b);
    vy[src] += y * (1 - b);
    vz[src] += z * (1 - b);
  }
}

function centroidOf(
  positionsBuf: Float32Array,
  nodeCountN: number,
): [number, number, number] {
  let cx = 0;
  let cy = 0;
  let cz = 0;
  for (let i = 0; i < nodeCountN; i++) {
    cx += positionsBuf[i * 3]!;
    cy += positionsBuf[i * 3 + 1]!;
    cz += positionsBuf[i * 3 + 2]!;
  }
  const inv = nodeCountN > 0 ? 1 / nodeCountN : 0;
  return [cx * inv, cy * inv, cz * inv];
}

function recenter(
  positionsBuf: Float32Array,
  nodeCountN: number,
  gx: number,
  gy: number,
  gz: number,
): void {
  if (nodeCountN <= 0) return;
  let cx = 0;
  let cy = 0;
  let cz = 0;
  for (let i = 0; i < nodeCountN; i++) {
    const o = i * 3;
    cx += positionsBuf[o];
    cy += positionsBuf[o + 1];
    cz += positionsBuf[o + 2];
  }
  const inv = 1 / nodeCountN;
  cx *= inv;
  cy *= inv;
  cz *= inv;
  const tx = gx - cx;
  const ty = gy - cy;
  const tz = gz - cz;
  for (let i = 0; i < nodeCountN; i++) {
    const o = i * 3;
    positionsBuf[o] += tx;
    positionsBuf[o + 1] += ty;
    positionsBuf[o + 2] += tz;
  }
}

export class ForceSimulation {
  private isRunning = false;
  private positionsBuf: Float32Array = new Float32Array(0);
  private velocitiesX: Float64Array = new Float64Array(0);
  private velocitiesY: Float64Array = new Float64Array(0);
  private velocitiesZ: Float64Array = new Float64Array(0);
  private edgeIndices: Uint32Array = new Uint32Array(0);
  private linkStrength: Float64Array = new Float64Array(0);
  private linkStrengthBase: Float64Array = new Float64Array(0);
  private linkDistancePerEdge: Float64Array = new Float64Array(0);
  private linkBias: Float64Array = new Float64Array(0);
  private edgeWeightsStored: Float32Array | null = null;
  private nodeCount = 0;
  private edgeCount = 0;
  private config: ForceConfig = FORCE_LAYOUT_DEFAULTS;
  private iterationCount = 0;
  private simAlpha = 1;
  private effectiveLinkDistance = 0;
  private effectiveCharge = 0;
  private extentBudgetBaseExtent = 0;
  private extentBudget = Infinity;
  private energyValue = 0;
  private pinnedIndices = new Set<number>();
  private lastPinSeq = 0;

  constructor(
    msg: ForceStartMsg,
    private readonly emit: (result: ForceResponse) => void,
  ) {
    this.start(msg);
  }

  get running(): boolean { return this.isRunning; }
  get positions(): Float32Array { return this.positionsBuf; }
  get iteration(): number { return this.iterationCount; }
  get energy(): number { return this.energyValue; }

  setPinned(
    indices: ArrayLike<number>,
    pinned: boolean,
    positions?: ArrayLike<number>,
    seq?: number,
  ): void {
    if (seq !== undefined && seq > this.lastPinSeq) this.lastPinSeq = seq;
    for (let i = 0; i < indices.length; i++) {
      const idx = indices[i]!;
      if (!Number.isInteger(idx) || idx < 0 || idx >= this.nodeCount) continue;
      if (positions && positions.length >= (i + 1) * 3) {
        const o = idx * 3;
        this.positionsBuf[o] = positions[i * 3]!;
        this.positionsBuf[o + 1] = positions[i * 3 + 1]!;
        this.positionsBuf[o + 2] = positions[i * 3 + 2]!;
        this.velocitiesX[idx] = 0;
        this.velocitiesY[idx] = 0;
        this.velocitiesZ[idx] = 0;
      }
      if (pinned) this.pinnedIndices.add(idx);
      else this.pinnedIndices.delete(idx);
    }
  }

/** Match Coulomb vs springs after `linkDistance` / `chargeStrength` / scale mode changes. */
  recomputeEffectiveLinkPhysics(): void {
  if (this.nodeCount <= 0) return;
  if (this.config.forceScaleMode === 'none') {
    this.effectiveLinkDistance = this.config.linkDistance;
    this.effectiveCharge = this.config.chargeStrength;
    return;
  }

  const refN = 8000;
  const nShrink = clamp(
    Math.pow(Math.min(this.nodeCount, refN * 3) / refN, 1 / 3),
    0.35,
    1.08,
  );
  this.effectiveLinkDistance = this.config.linkDistance * nShrink;
  const ldRatio = this.effectiveLinkDistance / Math.max(this.config.linkDistance, 1e-6);
  this.effectiveCharge = this.config.chargeStrength * ldRatio * ldRatio;

  const avgDeg = this.nodeCount > 0 ? (2 * this.edgeCount) / this.nodeCount : 0;
  if (avgDeg > 1e-6 && avgDeg < 10) {
    this.effectiveCharge *= clamp(Math.pow(avgDeg / 10, 1.15), 0.22, 1);
  }
}

/** Scale allowance for bbox clamp from link distance × graph size (stable across layout restarts). */
  recomputeExtentBudgetBaseFromTopology(): void {
  if (this.nodeCount <= 0) return;
  this.extentBudgetBaseExtent = Math.max(
    this.effectiveLinkDistance * Math.cbrt(Math.max(this.nodeCount, 8)),
    14,
  );
}

  recomputeExtentBudget(): void {
  if (this.nodeCount <= 0) return;
  if (this.config.extentBudgetFactor <= 0) {
    this.extentBudget = Infinity;
    return;
  }
  this.extentBudget = Math.max(
    this.extentBudgetBaseExtent * this.config.extentBudgetFactor,
    this.effectiveLinkDistance * 3,
  );
}

  start(msg: ForceStartMsg): void {
  this.positionsBuf = new Float32Array(msg.positions);
  this.nodeCount = msg.nodeCount;
  this.edgeCount = msg.edgeCount;
  this.edgeIndices = msg.edgeIndices;
  this.config = { ...FORCE_LAYOUT_DEFAULTS, ...msg.config };
  this.simAlpha = this.config.alpha;
  this.iterationCount = 0;

  this.recomputeEffectiveLinkPhysics();
  this.recomputeExtentBudgetBaseFromTopology();
  this.recomputeExtentBudget();

  const coeffs = buildLinkCoeffs(
    this.edgeIndices,
    this.edgeCount,
    this.nodeCount,
    this.config.linkStrengthMultiplier,
  );
  this.linkStrengthBase = coeffs.strength;
  this.linkBias = coeffs.bias;
  this.edgeWeightsStored =
    msg.edgeWeights && msg.edgeWeights.length >= this.edgeCount
      ? msg.edgeWeights
      : null;

  const weighted = buildPerEdgeLinkPhysics(
    this.edgeWeightsStored,
    this.edgeCount,
    this.config.edgeWeightInfluence,
    this.linkStrengthBase,
    this.effectiveLinkDistance,
  );
  this.linkStrength = weighted.strength;
  this.linkDistancePerEdge = weighted.linkDistancePerEdge;

  this.velocitiesX = new Float64Array(this.nodeCount);
  this.velocitiesY = new Float64Array(this.nodeCount);
  this.velocitiesZ = new Float64Array(this.nodeCount);

  this.isRunning = true;
}

  runLinkPasses(alpha: number): void {
  const li = Math.max(1, Math.floor(this.config.linkIterations));
  const d3Like = this.config.linkAttractionMode === 'd3_like';
  for (let pass = 0; pass < li; pass++) {
    applyLinkPassesSinglePass(
      d3Like,
      this.positionsBuf,
      this.edgeIndices,
      this.edgeCount,
      this.linkStrength,
      this.linkBias,
      this.linkDistancePerEdge,
      alpha,
      this.velocitiesX,
      this.velocitiesY,
      this.velocitiesZ,
    );
  }
}

/** Barnes–Hut repulsion accumulated into {@link this.velocitiesX} / Y / Z (d3 charge phase). */
  accumulateChargeForces(alpha: number): void {
  const theta2 = this.config.theta * this.config.theta;
  const distMinSq = this.config.distanceMin * this.config.distanceMin;

  let minX = Infinity;
  let minY = Infinity;
  let minZ = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  let maxZ = -Infinity;
  for (let i = 0; i < this.nodeCount; i++) {
    const o = i * 3;
    const x = this.positionsBuf[o];
    const y = this.positionsBuf[o + 1];
    const z = this.positionsBuf[o + 2];
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
    if (z < minZ) minZ = z;
    if (z > maxZ) maxZ = z;
  }

  const cx = (minX + maxX) * 0.5;
  const cy = (minY + maxY) * 0.5;
  const cz = (minZ + maxZ) * 0.5;
  const extent = Math.max(maxX - minX, maxY - minY, maxZ - minZ);
  const half = Math.max(extent * 0.5 + 1e-3, 1e-2);

  const root = makeOctreeNode(cx, cy, cz, half);
  for (let i = 0; i < this.nodeCount; i++) {
    const o = i * 3;
    insertBody(
      root,
      i,
      this.positionsBuf[o],
      this.positionsBuf[o + 1],
      this.positionsBuf[o + 2],
      this.effectiveCharge,
      0,
    );
  }

  const dvx = new Float64Array(this.nodeCount);
  const dvy = new Float64Array(this.nodeCount);
  const dvz = new Float64Array(this.nodeCount);

  for (let i = 0; i < this.nodeCount; i++) {
    const o = i * 3;
    barnesHutCharge(
      root,
      this.positionsBuf[o],
      this.positionsBuf[o + 1],
      this.positionsBuf[o + 2],
      i,
      alpha,
      theta2,
      distMinSq,
      dvx,
      dvy,
      dvz,
    );
  }

  for (let i = 0; i < this.nodeCount; i++) {
    this.velocitiesX[i] += dvx[i];
    this.velocitiesY[i] += dvy[i];
    this.velocitiesZ[i] += dvz[i];
  }
}

  applyCollision(): void {
    const radius = this.config.collisionRadius;
    if (!(radius > 0) || this.nodeCount < 2) return;
    const minDist = radius * 2;
    const minDistSq = minDist * minDist;
    const cell = minDist;
    const key = (x: number, y: number, z: number): string => `${x},${y},${z}`;

    for (let pass = 0; pass < 8; pass++) {
      const grid = new Map<string, number[]>();
      for (let i = 0; i < this.nodeCount; i++) {
        const o = i * 3;
        const k = key(
          Math.floor(this.positionsBuf[o] / cell),
          Math.floor(this.positionsBuf[o + 1] / cell),
          Math.floor(this.positionsBuf[o + 2] / cell),
        );
        const bucket = grid.get(k);
        if (bucket) bucket.push(i);
        else grid.set(k, [i]);
      }

      for (let i = 0; i < this.nodeCount; i++) {
        const oi = i * 3;
        const cx = Math.floor(this.positionsBuf[oi] / cell);
        const cy = Math.floor(this.positionsBuf[oi + 1] / cell);
        const cz = Math.floor(this.positionsBuf[oi + 2] / cell);
        for (let ox = -1; ox <= 1; ox++) {
          for (let oy = -1; oy <= 1; oy++) {
            for (let oz = -1; oz <= 1; oz++) {
              const bucket = grid.get(key(cx + ox, cy + oy, cz + oz));
              if (!bucket) continue;
              for (const j of bucket) {
                if (j <= i) continue;
                const oj = j * 3;
                let dx = this.positionsBuf[oj]! - this.positionsBuf[oi]!;
                let dy = this.positionsBuf[oj + 1]! - this.positionsBuf[oi + 1]!;
                let dz = this.positionsBuf[oj + 2]! - this.positionsBuf[oi + 2]!;
                let dSq = dx * dx + dy * dy + dz * dz;
                if (dSq >= minDistSq) continue;
                if (dSq < 1e-12) {
                  dx = ((i + j) & 1) === 0 ? 1e-3 : -1e-3;
                  dy = ((i >> 1) & 1) === 0 ? 1e-3 : -1e-3;
                  dz = ((j >> 1) & 1) === 0 ? 1e-3 : -1e-3;
                  dSq = dx * dx + dy * dy + dz * dz;
                }
                const d = Math.sqrt(dSq);
                const push = (minDist - d) * 0.5 / d;
                this.positionsBuf[oi] -= dx * push;
                this.positionsBuf[oi + 1] -= dy * push;
                this.positionsBuf[oi + 2] -= dz * push;
                this.positionsBuf[oj] += dx * push;
                this.positionsBuf[oj + 1] += dy * push;
                this.positionsBuf[oj + 2] += dz * push;
              }
            }
          }
        }
      }
    }
  }

  tick(): void {
  if (!this.isRunning) return;

  const pinnedSnapshot = this.pinnedIndices.size
    ? Array.from(this.pinnedIndices, (idx) => [
        idx,
        this.positionsBuf[idx * 3]!,
        this.positionsBuf[idx * 3 + 1]!,
        this.positionsBuf[idx * 3 + 2]!,
      ] as const)
    : null;

  if (this.nodeCount === 0) {
    this.isRunning = false;
    const positionsCopy = new Float32Array(this.positionsBuf);
    const done: ForceStabilizedResult = {
      type: 'stabilized',
      positions: positionsCopy,
      iteration: 0,
      pinAck: this.lastPinSeq,
    };
    this.emit(done);
    return;
  }

  this.simAlpha += (this.config.alphaTarget - this.simAlpha) * this.config.alphaDecay;

  const velMult = 1 - this.config.velocityDecay;

  if (this.config.integrationMode === 'legacy') {
    this.accumulateChargeForces(this.simAlpha);
    this.runLinkPasses(this.simAlpha);
  } else {
    this.runLinkPasses(this.simAlpha);
    this.accumulateChargeForces(this.simAlpha);
  }

  this.applyCollision();

  applyCenterForce(
    this.positionsBuf,
    this.nodeCount,
    this.config.centerStrength,
    this.config.centerX,
    this.config.centerY,
    this.config.centerZ,
  );

  const maxV = this.config.maxVelocity;
  let energy = 0;
  for (let i = 0; i < this.nodeCount; i++) {
    this.velocitiesX[i] *= velMult;
    this.velocitiesY[i] *= velMult;
    this.velocitiesZ[i] *= velMult;

    const speed = Math.sqrt(
      this.velocitiesX[i] ** 2 + this.velocitiesY[i] ** 2 + this.velocitiesZ[i] ** 2,
    );
    if (this.config.clampVelocity && speed > maxV) {
      const scale = maxV / speed;
      this.velocitiesX[i] *= scale;
      this.velocitiesY[i] *= scale;
      this.velocitiesZ[i] *= scale;
    }

    const o = i * 3;
    this.positionsBuf[o] += this.velocitiesX[i];
    this.positionsBuf[o + 1] += this.velocitiesY[i];
    this.positionsBuf[o + 2] += this.velocitiesZ[i];

    energy += this.velocitiesX[i] ** 2 + this.velocitiesY[i] ** 2 + this.velocitiesZ[i] ** 2;
  }

  this.energyValue = energy;

  clampBBoxExtent(
    this.positionsBuf,
    this.velocitiesX,
    this.velocitiesY,
    this.velocitiesZ,
    this.nodeCount,
    this.extentBudget,
  );

  if (pinnedSnapshot) {
    for (const [idx, x, y, z] of pinnedSnapshot) {
      this.positionsBuf[idx * 3] = x;
      this.positionsBuf[idx * 3 + 1] = y;
      this.positionsBuf[idx * 3 + 2] = z;
      this.velocitiesX[idx] = 0;
      this.velocitiesY[idx] = 0;
      this.velocitiesZ[idx] = 0;
    }
  }

  this.iterationCount++;

  const cooled = this.simAlpha < this.config.alphaMin;
  const exhausted = this.iterationCount >= this.config.maxIterations;
  // Ignore kinetic energy early while alpha is hot — premature stops froze bad sparse-shell layouts.
  const quiet =
    this.simAlpha < 0.08 &&
    this.iterationCount > 150 &&
    energy < 0.0005 * Math.max(1, this.nodeCount);

  if (cooled || exhausted || quiet) {
    this.isRunning = false;
    if (this.config.recenterOnFinish && this.pinnedIndices.size === 0) {
      recenter(
        this.positionsBuf,
        this.nodeCount,
        this.config.centerX,
        this.config.centerY,
        this.config.centerZ,
      );
    }
    const viewTarget =
      this.config.recenterOnFinish && this.pinnedIndices.size > 0
        ? centroidOf(this.positionsBuf, this.nodeCount)
        : undefined;
    const positionsCopy = new Float32Array(this.positionsBuf);
    const done: ForceStabilizedResult = {
      type: 'stabilized',
      positions: positionsCopy,
      iteration: this.iterationCount,
      pinAck: this.lastPinSeq,
      ...(viewTarget ? { viewTarget } : {}),
    };
    this.emit(done);
    return;
  }

  const positionsCopy = new Float32Array(this.positionsBuf);
  const msg: ForceTickResult = {
    type: 'tick',
    positions: positionsCopy,
    energy: this.energyValue,
    iteration: this.iterationCount,
    pinAck: this.lastPinSeq,
  };
  this.emit(msg);
  }

  stop(): void {
    this.isRunning = false;
  }

  configure(patch: Partial<ForceConfig>): void {
    if (!patch) return;
    Object.assign(this.config, patch);
    const ldChanged = patch.linkDistance !== undefined;
    const chChanged = patch.chargeStrength !== undefined;
    const fsChanged = patch.forceScaleMode !== undefined;
    const ewInfChanged = patch.edgeWeightInfluence !== undefined;

    if (ldChanged || chChanged || fsChanged) {
      this.recomputeEffectiveLinkPhysics();
    }
    if (ldChanged) {
      this.recomputeExtentBudgetBaseFromTopology();
      this.recomputeExtentBudget();
      if (this.isRunning) {
        this.simAlpha = Math.max(this.simAlpha, this.config.alpha * 0.28);
      }
    }

    const rebuildWeighted = ewInfChanged || ldChanged || chChanged || fsChanged;
    if (rebuildWeighted && this.edgeCount > 0) {
      const w = buildPerEdgeLinkPhysics(
        this.edgeWeightsStored,
        this.edgeCount,
        this.config.edgeWeightInfluence,
        this.linkStrengthBase,
        this.effectiveLinkDistance,
      );
      this.linkStrength = w.strength;
      this.linkDistancePerEdge = w.linkDistancePerEdge;
    }
  }
}

// ── Worker entry point ─────────────────────────────────────────────

let active: ForceSimulation | null = null;

function post(result: ForceResponse): void {
  (self as unknown as Worker).postMessage(result, [result.positions.buffer]);
}

/**
 * Runs `ForceSimulation.tick` from one pending timer. `schedule()` is a no-op while a timer is
 * already pending, so a repeated `start` can never stack two tick chains (which would double speed).
 */
export class TickScheduler {
  private timer: ReturnType<typeof setTimeout> | null = null;

  constructor(private readonly current: () => ForceSimulation | null) {}

  get pending(): boolean {
    return this.timer !== null;
  }

  schedule(): void {
    if (this.timer !== null) return;
    this.timer = setTimeout(() => {
      this.timer = null;
      const sim = this.current();
      if (!sim?.running) return;
      sim.tick();
      if (sim.running) this.schedule();
    }, 0);
  }

  cancel(): void {
    if (this.timer === null) return;
    clearTimeout(this.timer);
    this.timer = null;
  }
}

const scheduler = new TickScheduler(() => active);

if (typeof self !== 'undefined' && typeof (self as unknown as Worker).postMessage === 'function') {
  self.onmessage = (e: MessageEvent<ForceRequest>) => {
    const msg = e.data;
    switch (msg.type) {
      case 'start':
        scheduler.cancel();
        active = new ForceSimulation(msg, post);
        active.tick();
        if (active.running) scheduler.schedule();
        break;
      case 'stop':
        if (active) active.stop();
        scheduler.cancel();
        break;
      case 'config':
        active?.configure(msg.config);
        break;
      case 'pin':
        active?.setPinned(msg.indices, msg.pinned, msg.positions, msg.seq);
        break;
    }
  };
}
