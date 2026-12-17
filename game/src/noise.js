// Noise: every sound is an event at a point with a radius (in tiles). Guards inside it turn
// toward it and search it, so noise is a real price paid, and a real distraction bought.

/**
 * Make a noise at (x,y) with a radius in pixels. Returns the event the simulation stores and
 * the guards it reached.
 */
export function makeNoise(x, y, radius, kind) {
  return { x, y, radius, kind, age: 0 };
}

/** The guards a noise reaches, nearest first. */
export function guardsHearing(guards, noise) {
  const heard = [];
  for (const guard of guards) {
    const d = Math.hypot(guard.x - noise.x, guard.y - noise.y);
    if (d <= noise.radius) heard.push({ guard, distance: d });
  }
  heard.sort((a, b) => a.distance - b.distance);
  return heard;
}

/** The footfall a movement makes: silent while still or sneaking, heard while walking. */
export function footfallRadius(moving, sneaking) {
  if (!moving || sneaking) return 0;
  return 96;
}
