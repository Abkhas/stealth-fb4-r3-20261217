// The WARY system: each guard has its own interest meter that fills while it sees you and cools
// while it does not, with the numbers the HUD shows. Interest at 100 raises the alarm; a near
// miss (seen, then hidden again) is a shown state with its cooling figures, never a silent pass.
import { GUARD } from './config.js';

/** The meters' step for one guard over dt: fills when seen, cools when not, clamps to 0..100. */
export function stepInterest(guard, seen, dt) {
  if (seen) {
    guard.wary = Math.min(GUARD.alarmAt, guard.wary + GUARD.fill * 100 * dt);
    guard.state = 'spotted';
  } else {
    const before = guard.wary;
    guard.wary = Math.max(0, guard.wary - GUARD.cool * 100 * dt);
    if (guard.wary > 0) guard.state = guard.searchTimer > 0 ? 'searching' : 'wary';
    if (before > 0 && guard.wary === 0) guard.state = 'route';
  }
  return guard.wary;
}

/** Seconds for a meter to cool from `from` to 0 at the cooling rate (what the HUD prints). */
export function coolIn(from) {
  return from / (GUARD.cool * 100);
}

/** The global WARY reading: the hottest guard's interest, and who holds it. */
export function globalWary(guards) {
  let wary = 0;
  let who = null;
  for (const guard of guards) {
    if (guard.wary > wary) {
      wary = guard.wary;
      who = guard;
    }
  }
  return { wary, who };
}

/** Is any guard above a threshold (a near miss is above 0 and below alarm)? */
export function anyWary(guards, atLeast) {
  for (const guard of guards) if (guard.wary >= atLeast) return true;
  return false;
}
