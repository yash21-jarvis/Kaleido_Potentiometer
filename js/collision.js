/**
 * Kaleido Potentiometer — Hit-testing & Geometry Helpers
 */

export function distSq(x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  return dx * dx + dy * dy;
}

export function hitCircle(px, py, cx, cy, radius) {
  return distSq(px, py, cx, cy) <= radius * radius;
}

export function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}
