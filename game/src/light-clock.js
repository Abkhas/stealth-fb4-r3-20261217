// The greenhouse's second clock: the sprinklers run and the sun moves, so the safe band of shade
// opens and closes on a schedule. One function answers, for any moment, the band's state and how
// long it lasts: the game, the rail forecast, the ghost of the next band and the bot all read it,
// so the three forecast surfaces always show the same truth.
import { CLOCK } from './config.js';

/**
 * The shade state at elapsed time t.
 * `phase` is 'shade' while a band is open and 'open' while the light is full,
 * `remaining` is seconds until the phase changes, `width` the band's size 0..1 (it swells and
 * shrinks at the phase's ends), and `nextShadeIn` is seconds until the next band opens.
 */
export function shadeAt(t, cycle = CLOCK.cycle, firstShadeAt = CLOCK.firstShadeAt, shadeSpan = CLOCK.shade, openSpan = CLOCK.open) {
  const period = shadeSpan + openSpan;
  const into = ((t - firstShadeAt) % period + period) % period;
  const inShade = t >= firstShadeAt && into < shadeSpan;
  if (inShade) {
    const remaining = shadeSpan - into;
    const swell = Math.min(1, Math.min(into, remaining) / 0.6);
    return { phase: 'shade', remaining, width: Math.max(0.15, swell), nextShadeIn: remaining + openSpan };
  }
  const untilShade = t < firstShadeAt ? firstShadeAt - t : period - into;
  return { phase: 'open', remaining: untilShade, width: 0, nextShadeIn: untilShade };
}

/** How much of the clock a level has run at time t, for the rail's row of ticks. */
export function clockTicks(t, count = 6, span = CLOCK.cycle) {
  const ticks = [];
  for (let i = 0; i < count; i += 1) ticks.push(shadeAt(t + (i * span) / count));
  return ticks;
}
