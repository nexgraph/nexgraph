import type { Camera } from '../renderer/Camera';
import * as mat4 from '../renderer/math/mat4';
import * as vec3 from '../renderer/math/vec3';

const inverseVP = mat4.create();
const nearPoint = vec3.create();
const farPoint = vec3.create();
const rayDir = vec3.create();
const planeNormal = vec3.create();
const toAnchor = vec3.create();

function unproject(out: vec3.Vec3, m: mat4.Mat4, x: number, y: number, z: number): void {
  const w = m[3]! * x + m[7]! * y + m[11]! * z + m[15]!;
  if (!Number.isFinite(w) || Math.abs(w) < 1e-12) {
    vec3.set(out, NaN, NaN, NaN);
    return;
  }
  vec3.set(
    out,
    (m[0]! * x + m[4]! * y + m[8]! * z + m[12]!) / w,
    (m[1]! * x + m[5]! * y + m[9]! * z + m[13]!) / w,
    (m[2]! * x + m[6]! * y + m[10]! * z + m[14]!) / w,
  );
}

/**
 * Intersect the pointer ray with the plane facing the camera through `anchor`.
 * Keep the drag depth constant so a node follows the cursor without jumping
 * toward or away from the viewer.
 */
export function pointerToDragPlane(
  camera: Camera,
  viewportWidth: number,
  viewportHeight: number,
  pointerX: number,
  pointerY: number,
  anchor: ArrayLike<number>,
  out: vec3.Vec3,
): boolean {
  if (viewportWidth <= 0 || viewportHeight <= 0) return false;
  if (!mat4.invert(inverseVP, camera.viewProjection)) return false;

  const ndcX = (pointerX / viewportWidth) * 2 - 1;
  const ndcY = 1 - (pointerY / viewportHeight) * 2;
  unproject(nearPoint, inverseVP, ndcX, ndcY, -1);
  unproject(farPoint, inverseVP, ndcX, ndcY, 1);
  if (!Number.isFinite(nearPoint[0]) || !Number.isFinite(farPoint[0])) return false;

  vec3.sub(rayDir, farPoint, nearPoint);
  vec3.normalize(rayDir, rayDir);
  vec3.sub(planeNormal, camera.state.target, camera.position);
  vec3.normalize(planeNormal, planeNormal);
  const denom = vec3.dot(rayDir, planeNormal);
  if (Math.abs(denom) < 1e-8) return false;

  vec3.set(
    toAnchor,
    anchor[0]! - nearPoint[0]!,
    anchor[1]! - nearPoint[1]!,
    anchor[2]! - nearPoint[2]!,
  );
  const t = vec3.dot(toAnchor, planeNormal) / denom;
  out[0] = nearPoint[0]! + rayDir[0]! * t;
  out[1] = nearPoint[1]! + rayDir[1]! * t;
  out[2] = nearPoint[2]! + rayDir[2]! * t;
  return Number.isFinite(out[0]) && Number.isFinite(out[1]) && Number.isFinite(out[2]);
}

/** Move a node by the pointer's displacement on the drag plane. */
export function applyNodeDragDelta(
  original: ArrayLike<number>,
  startHit: ArrayLike<number>,
  currentHit: ArrayLike<number>,
  out: Float32Array,
): void {
  out[0] = original[0]! + (currentHit[0]! - startHit[0]!);
  out[1] = original[1]! + (currentHit[1]! - startHit[1]!);
  out[2] = original[2]! + (currentHit[2]! - startHit[2]!);
}

