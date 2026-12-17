// The safe band as a place: the leaf-shadow stripe the glass roof casts on the bed. Each shade
// phase opens at the next spot of a fixed route of stripes, so the band's position is predictable
// from the clock alone; the ghost of the next stripe is what the dashed outline shows. Inside the
// band the player is hidden, but the sprinklers run there: the wet lanes are noisy, so hiding in
// the band raises the price of every step. That trade is the level's second decision.
import { BED, CLOCK } from './config.js';
import { shadeAt } from './light-clock.js';

/** The stripes the band visits, in order: broad vertical and horizontal bands of the bed. */
export function bandRoute(bed = BED) {
  const margin = 10;
  const width = Math.max(150, bed.w * 0.2);
  const height = Math.max(140, bed.h * 0.26);
  const out = [];
  const xs = 4;
  for (let i = 0; i < xs; i += 1) {
    out.push({ x: bed.x + margin + (i * (bed.w - width - margin * 2)) / (xs - 1), y: bed.y, w: width, h: bed.h });
  }
  const ys = 3;
  for (let i = 0; i < ys; i += 1) {
    out.push({ x: bed.x, y: bed.y + margin + (i * (bed.h - height - margin * 2)) / (ys - 1), w: bed.w, h: height });
  }
  return out;
}

/**
 * The band state at time t: the clock's phase and remaining seconds, the current stripe (or
 * null while the light is open), the next stripe and how long until it opens.
 */
export function bandAt(t, bed = BED, clockStart = 0, route = null) {
  const stripes = route ?? bandRoute(bed);
  const clock = shadeAt(t + clockStart);
  const period = CLOCK.shade + CLOCK.open;
  const phaseIndex = Math.max(0, Math.floor((t + clockStart - CLOCK.firstShadeAt) / period));
  const current = clock.phase === 'shade' ? stripes[phaseIndex % stripes.length] : null;
  const nextIndex = clock.phase === 'shade' ? phaseIndex + 1 : phaseIndex;
  const next = stripes[nextIndex % stripes.length];
  return { ...clock, rect: current, next, nextIn: clock.nextShadeIn, index: phaseIndex };
}

/** Is the point inside a stripe? */
export function inBand(stripe, x, y) {
  return stripe !== null && x >= stripe.x && x <= stripe.x + stripe.w && y >= stripe.y && y <= stripe.y + stripe.h;
}

/** The noise multiplier for a step taken at (x,y): the wet band carries sound further. */
export function wetFactor(stripe, x, y) {
  return inBand(stripe, x, y) ? 1.8 : 1;
}
