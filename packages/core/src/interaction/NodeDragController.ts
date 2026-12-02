import type { PickingSystem } from './PickingSystem';
import type { Camera } from '../renderer/Camera';
import { applyNodeDragDelta, pointerToDragPlane } from './pointerToDragPlane';

/** How a dragged node behaves on release. */
export type NodeDragMode = 'off' | 'pin' | 'snapBack';

/** Minimal renderer surface needed to drag nodes. */
export interface NodeDragTarget {
  camera: Camera;
  graph: { positions: Float32Array; nodeCount: number };
  /** Upload positions; with `range`, `positions` holds just that slice (starting at index 0). */
  updatePositions(
    positions: Float32Array,
    range?: { start: number; count: number },
  ): void;
  /** Pin or release nodes; `positions` (x, y, z per index) moves them in the layout worker too. */
  setPinned(
    indices: number[],
    pinned: boolean,
    positions?: ArrayLike<number>,
  ): void;
}

/**
 * Pointer drag on billboards. Interrupts orbit navigation while a node is held,
 * pins the node in the physics worker during the drag, then either keeps it
 * pinned (`pin`) or restores the original world position (`snapBack`).
 */
export class NodeDragController {
  mode: NodeDragMode = 'off';

  private draggingNode: number | null = null;
  private readonly original = new Float32Array(3);
  private readonly startHit = new Float32Array(3);
  private readonly currentHit = new Float32Array(3);
  private readonly nodePosition = new Float32Array(3);
  private pointerId: number | null = null;

  constructor(
    private readonly element: HTMLElement,
    private readonly target: NodeDragTarget,
    private readonly picking: PickingSystem,
  ) {
    element.addEventListener('pointerdown', this.onPointerDown, true);
    element.addEventListener('pointermove', this.onPointerMove, true);
    element.addEventListener('pointerup', this.onPointerUp, true);
    element.addEventListener('pointercancel', this.onPointerUp, true);
  }

  get dragging(): boolean {
    return this.draggingNode !== null;
  }

  dispose(): void {
    this.element.removeEventListener('pointerdown', this.onPointerDown, true);
    this.element.removeEventListener('pointermove', this.onPointerMove, true);
    this.element.removeEventListener('pointerup', this.onPointerUp, true);
    this.element.removeEventListener('pointercancel', this.onPointerUp, true);
  }

  private pointerPx(e: PointerEvent): [number, number] {
    const canvas = this.element as HTMLCanvasElement;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return [-1, -1];
    return [
      ((e.clientX - rect.left) / rect.width) * canvas.width,
      ((e.clientY - rect.top) / rect.height) * canvas.height,
    ];
  }

  private onPointerDown = (e: PointerEvent): void => {
    if (this.mode === 'off' || this.draggingNode !== null) return;
    const node = this.picking.hoveredNode;
    if (node === null || node >= this.target.graph.nodeCount) return;
    const [x, y] = this.pointerPx(e);
    if (x < 0 || y < 0) return;
    const o = node * 3;
    const anchor = this.target.graph.positions.subarray(o, o + 3);
    if (!pointerToDragPlane(this.target.camera, (this.element as HTMLCanvasElement).width, (this.element as HTMLCanvasElement).height, x, y, anchor, this.startHit)) return;

    this.draggingNode = node;
    this.pointerId = e.pointerId;
    this.original[0] = anchor[0]!;
    this.original[1] = anchor[1]!;
    this.original[2] = anchor[2]!;
    this.nodePosition.set(this.original);
    this.target.setPinned([node], true, this.nodePosition);
    try {
      this.element.setPointerCapture?.(e.pointerId);
    } catch {
      /* synthetic events and some browsers do not allow capture */
    }
    e.preventDefault();
    e.stopImmediatePropagation();
  };

  private onPointerMove = (e: PointerEvent): void => {
    if (this.draggingNode === null || e.pointerId !== this.pointerId) return;
    const [x, y] = this.pointerPx(e);
    const canvas = this.element as HTMLCanvasElement;
    if (
      x < 0 ||
      y < 0 ||
      !pointerToDragPlane(this.target.camera, canvas.width, canvas.height, x, y, this.original, this.currentHit)
    ) return;

    const node = this.draggingNode;
    applyNodeDragDelta(this.original, this.startHit, this.currentHit, this.nodePosition);
    // Only the dragged node is written: a full-buffer upload would clobber positions the layout
    // worker has produced since the drag started. The worker gets the same coordinates so its
    // next tick does not snap the node back.
    this.target.updatePositions(this.nodePosition, { start: node, count: 1 });
    this.target.setPinned([node], true, this.nodePosition);
    e.preventDefault();
    e.stopImmediatePropagation();
  };

  private onPointerUp = (e: PointerEvent): void => {
    if (this.draggingNode === null || e.pointerId !== this.pointerId) return;
    const node = this.draggingNode;
    if (this.mode === 'snapBack') this.nodePosition.set(this.original);
    this.target.setPinned([node], this.mode === 'pin', this.nodePosition);
    this.target.updatePositions(this.nodePosition, { start: node, count: 1 });
    try {
      this.element.releasePointerCapture?.(e.pointerId);
    } catch {
      /* capture may not have been acquired */
    }
    this.draggingNode = null;
    this.pointerId = null;
    e.preventDefault();
    e.stopImmediatePropagation();
  };
}
