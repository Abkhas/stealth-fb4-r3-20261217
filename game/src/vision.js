// Guard vision: a cone is a range and a half-angle around the guard's facing, blocked by solid
// cover. The same test decides what the guard sees (the player), what the renderer shades (the
// cone's polygon), and what the bot plans around, so the drawn cone is exactly the real one.

/** The cover rectangles that block sight, as plain {x,y,w,h}. */
export function solidRects(covers) {
  const out = [];
  for (const cover of covers) if (cover.solid) out.push(cover);
  return out;
}

/** Does the segment from (ax,ay) to (bx,by) cross the rectangle? (A slab test.) */
export function segmentHitsRect(ax, ay, bx, by, r) {
  const dx = bx - ax;
  const dy = by - ay;
  let t0 = 0;
  let t1 = 1;
  const clip = (p, q) => {
    if (p === 0) return q >= 0;
    const t = q / p;
    if (p < 0) {
      if (t > t1) return false;
      if (t > t0) t0 = t;
    } else {
      if (t < t0) return false;
      if (t < t1) t1 = t;
    }
    return true;
  };
  return clip(-dx, ax - r.x) && clip(dx, r.x + r.w - ax) && clip(-dy, ay - r.y) && clip(dy, r.y + r.h - ay) && t0 <= t1;
}

/** True when nothing solid stands between two points. */
export function lineOfSight(ax, ay, bx, by, solids) {
  for (const r of solids) if (segmentHitsRect(ax, ay, bx, by, r)) return false;
  return true;
}

/**
 * Is the point inside the guard's cone at (gx,gy) facing `facing`?
 * Cover hides: a point behind a solid rectangle is not seen.
 */
export function inCone(gx, gy, facing, px, py, range, halfAngle, solids) {
  const dx = px - gx;
  const dy = py - gy;
  const d2 = dx * dx + dy * dy;
  if (d2 > range * range) return false;
  let delta = Math.atan2(dy, dx) - facing;
  while (delta > Math.PI) delta -= Math.PI * 2;
  while (delta < -Math.PI) delta += Math.PI * 2;
  if (Math.abs(delta) > halfAngle) return false;
  return lineOfSight(gx, gy, px, py, solids);
}

/**
 * The cone's polygon as points: the near arc swept between the two edges, each ray cut where it
 * first meets solid cover, so the drawn shape is the visible area (a simple fan of at most
 * `rays` points plus the apex).
 */
export function conePolygon(gx, gy, facing, range, halfAngle, solids, rays = 17) {
  const points = [];
  for (let i = 0; i <= rays; i += 1) {
    const angle = facing - halfAngle + (2 * halfAngle * i) / rays;
    let reach = range;
    for (const r of solids) {
      // March the ray against each rectangle: find the nearest crossing along it.
      const hit = rayRectDistance(gx, gy, Math.cos(angle), Math.sin(angle), r, reach);
      if (hit < reach) reach = hit;
    }
    points.push({ x: gx + Math.cos(angle) * reach, y: gy + Math.sin(angle) * reach });
  }
  return { apex: { x: gx, y: gy }, points };
}

/** Distance along the ray (ox,oy)+(dx,dy)t at which it enters the rectangle, or `max`. */
function rayRectDistance(ox, oy, dx, dy, r, max) {
  let t0 = 0;
  let t1 = max;
  if (Math.abs(dx) < 1e-9) {
    if (ox < r.x || ox > r.x + r.w) return max;
  } else {
    let ta = (r.x - ox) / dx;
    let tb = (r.x + r.w - ox) / dx;
    if (ta > tb) [ta, tb] = [tb, ta];
    t0 = Math.max(t0, ta);
    t1 = Math.min(t1, tb);
  }
  if (Math.abs(dy) < 1e-9) {
    if (oy < r.y || oy > r.y + r.h) return max;
  } else {
    let ta = (r.y - oy) / dy;
    let tb = (r.y + r.h - oy) / dy;
    if (ta > tb) [ta, tb] = [tb, ta];
    t0 = Math.max(t0, ta);
    t1 = Math.min(t1, tb);
  }
  return t0 <= t1 && t0 >= 0 ? Math.min(t0, max) : max;
}
