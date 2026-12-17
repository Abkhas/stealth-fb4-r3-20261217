// Learnable guard patrols: a route is turned once into a loop of timed segments (walk to the
// next waypoint, dwell and turn on arrival), and the guard's position and facing at any moment
// is a pure function of the level's elapsed time. The game, the bot and the screenshots all read
// the same function, so a route seen once can be learned and predicted exactly.

const TAU = Math.PI * 2;

function angleTo(from, to) {
  return Math.atan2(to.y - from.y, to.x - from.x);
}

/**
 * The timed loop of a guard's route. Each waypoint is walked to, then dwelt at while the guard
 * turns toward the next leg, so its facing always telegraphs where it goes next.
 */
export function buildPatrol(route, speed, dwell) {
  const segments = [];
  let total = 0;
  for (let i = 0; i < route.length; i += 1) {
    const from = route[i];
    const to = route[(i + 1) % route.length];
    const next = route[(i + 2) % route.length];
    const legFacing = angleTo(from, to);
    const distance = Math.hypot(to.x - from.x, to.y - from.y);
    const moveTime = distance / speed;
    segments.push({ kind: 'move', from, to, facing: legFacing, start: total, duration: moveTime });
    total += moveTime;
    const turnTo = angleTo(to, next);
    let delta = (turnTo - legFacing) % TAU;
    if (delta > Math.PI) delta -= TAU;
    if (delta < -Math.PI) delta += TAU;
    segments.push({ kind: 'dwell', at: to, fromFacing: legFacing, toFacing: legFacing + delta, delta, start: total, duration: dwell });
    total += dwell;
  }
  return { segments, total, speed, dwell, route };
}

/** The guard's position and facing at elapsed time t (seconds): the loop repeats forever. */
export function guardAt(patrol, t) {
  let tt = t % patrol.total;
  if (tt < 0) tt += patrol.total;
  for (let i = 0; i < patrol.segments.length; i += 1) {
    const seg = patrol.segments[i];
    if (tt > seg.duration && i < patrol.segments.length - 1) {
      tt -= seg.duration;
      continue;
    }
    const k = seg.duration === 0 ? 0 : Math.min(1, tt / seg.duration);
    if (seg.kind === 'move') {
      return {
        x: seg.from.x + (seg.to.x - seg.from.x) * k,
        y: seg.from.y + (seg.to.y - seg.from.y) * k,
        facing: seg.facing,
        moving: true,
      };
    }
    return { x: seg.at.x, y: seg.at.y, facing: seg.fromFacing + seg.delta * k, moving: false };
  }
  const first = patrol.route[0];
  return { x: first.x, y: first.y, facing: 0, moving: false };
}

/** Seconds until the guard next leaves a dwell (its next leg), for the forecast rows. */
export function nextLegIn(patrol, t) {
  let tt = t % patrol.total;
  for (const seg of patrol.segments) {
    if (tt <= seg.duration) {
      if (seg.kind === 'move') return 0;
      return seg.duration - tt;
    }
    tt -= seg.duration;
  }
  return 0;
}

/** Seconds until the guard next arrives at a waypoint (starts a dwell), for the forecast rows. */
export function nextTurnIn(patrol, t) {
  let tt = t % patrol.total;
  for (const seg of patrol.segments) {
    if (tt <= seg.duration) {
      if (seg.kind === 'move') return seg.duration - tt;
      return seg.duration - tt + patrol.dwell;
    }
    tt -= seg.duration;
  }
  return 0;
}
