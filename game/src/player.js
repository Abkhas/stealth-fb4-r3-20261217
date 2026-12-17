// The player: a small glasshouse thief (a dormouse in a long coat) with position, radius and
// the prices of her motions. Movement knows cover (solid rectangles) and the bed's walls.

export function createPlayer(level) {
  return {
    x: level.start.x,
    y: level.start.y,
    radius: 13,
    facing: -Math.PI / 4,
    moving: false,
    sneaking: false,
    dashTimer: 0,
    carrying: false,
    hidden: false,
    inShade: false,
  };
}

/** Push the player out of a solid rectangle, along the shortest axis. */
function unstick(player, r) {
  const nearestX = Math.max(r.x, Math.min(player.x, r.x + r.w));
  const nearestY = Math.max(r.y, Math.min(player.y, r.y + r.h));
  const dx = player.x - nearestX;
  const dy = player.y - nearestY;
  const d = Math.hypot(dx, dy);
  if (d >= player.radius) return;
  if (d > 0.001) {
    player.x = nearestX + (dx / d) * player.radius;
    player.y = nearestY + (dy / d) * player.radius;
  } else {
    // Inside: leave by the nearest side.
    const sides = [
      { d: player.x - r.x, x: r.x - player.radius, y: player.y },
      { d: r.x + r.w - player.x, x: r.x + r.w + player.radius, y: player.y },
      { d: player.y - r.y, x: player.x, y: r.y - player.radius },
      { d: r.y + r.h - player.y, x: player.x, y: r.y + r.h + player.radius },
    ].sort((a, b) => a.d - b.d)[0];
    player.x = sides.x;
    player.y = sides.y;
  }
}

/**
 * Move the player by (dx,dy) against solid covers and the bed's bounds.
 * `bounds` is the bed rectangle.
 */
export function movePlayer(player, dx, dy, covers, bounds) {
  player.x += dx;
  player.y += dy;
  for (const cover of covers) if (cover.solid) unstick(player, cover);
  player.x = Math.max(bounds.x + player.radius, Math.min(bounds.x + bounds.w - player.radius, player.x));
  player.y = Math.max(bounds.y + player.radius, Math.min(bounds.y + bounds.h - player.radius, player.y));
}

/** Is the player standing in the shade band? The band is drawn as a moving stripe of the bed. */
export function bandContains(band, x, y) {
  return x >= band.x && x <= band.x + band.w && y >= band.y && y <= band.y + band.h;
}
