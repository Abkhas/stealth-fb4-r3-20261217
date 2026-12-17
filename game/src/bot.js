// The route bot: proves a level can be crossed unseen. Guards and the shade band are pure
// functions of time, so the bot searches a time-expanded grid (one cell per sneak-step, one
// tick per 16 simulation steps) for a route that is never inside a vision cone unless it is
// inside the shade band, reaching the crate and then the rear door. It then replays that plan
// through the real simulation (game-state.js), and reports the peak WARY the replay raised.
// The bot knows the schedule exactly: it proves a route exists, not that a human finds it easy.
import { BED, GUARD, PLAYER, STEP } from './config.js';
import { bandAt, inBand } from '../src/shade-band.js';
import { guardAt } from '../src/patrols.js';
import { inCone, solidRects } from '../src/vision.js';
import { createGame, step } from '../src/game-state.js';

/** One planner tick: the simulation steps a cell takes, and so the tick's seconds. */
export const TICK_STEPS = 16;
export const TICK_SECONDS = TICK_STEPS * STEP;
/** The grid's cell: exactly the distance a sneaking step covers in one tick. */
export const CELL = PLAYER.sneak * TICK_SECONDS;

/** Fold the bed onto a grid whose cell is one tick's sneak distance. */
export function gridOf(bed = BED) {
  return { ox: bed.x, oy: bed.y, cols: Math.floor(bed.w / CELL), rows: Math.floor(bed.h / CELL) };
}

function center(grid, cx, cy) {
  return { x: grid.ox + (cx + 0.5) * CELL, y: grid.oy + (cy + 0.5) * CELL };
}

/** Is the circle at (x,y) clear of solid covers and inside the bed? */
export function clear(x, y, solids, radius = 13) {
  if (x < BED.x + radius || y < BED.y + radius || x > BED.x + BED.w - radius || y > BED.y + BED.h - radius) return false;
  for (const r of solids) {
    const nx = Math.max(r.x, Math.min(x, r.x + r.w));
    const ny = Math.max(r.y, Math.min(y, r.y + r.h));
    if (Math.hypot(x - nx, y - ny) < radius) return false;
  }
  return true;
}

/**
 * The safe grid at a tick: which cells are unseen then. A cell is seen when a guard's cone
 * holds it and the shade band does not.
 */
function safeGrid(level, solids, t, cache) {
  if (cache.has(t)) return cache.get(t);
  const grid = level.grid ?? gridOf();
  const band = bandAt(t, BED, level.clockStart);
  const guards = level.guards.map((g) => guardAt(g.patrol, (g.offset ?? 0) + t));
  const safe = new Uint8Array(grid.cols * grid.rows);
  // The player has a body: a cell counts as seen when its circle, not only its center, is.
  const probe = 12;
  for (let cy = 0; cy < grid.rows; cy += 1) {
    for (let cx = 0; cx < grid.cols; cx += 1) {
      const p = center(grid, cx, cy);
      let ok = clear(p.x, p.y, solids);
      if (ok && !inBand(band.rect, p.x - probe, p.y) && !inBand(band.rect, p.x + probe, p.y) && !inBand(band.rect, p.x, p.y - probe) && !inBand(band.rect, p.x, p.y + probe) && !inBand(band.rect, p.x, p.y)) {
        for (const g of guards) {
          let seen = false;
          for (const [ox, oy] of [[0, 0], [probe, 0], [-probe, 0], [0, probe], [0, -probe]]) {
            if (inCone(g.x, g.y, g.facing, p.x + ox, p.y + oy, GUARD.range, GUARD.halfAngle, solids)) {
              seen = true;
              break;
            }
          }
          if (seen) {
            ok = false;
            break;
          }
        }
      }
      safe[cy * grid.cols + cx] = ok ? 1 : 0;
    }
  }
  cache.set(t, safe);
  return safe;
}

const DIRS = [
  [1, 0], [-1, 0], [0, 1], [0, -1],
];

/** The phase buckets a cell's revisit is deduplicated by: the schedule nearly repeats. */
export const PHASE = 120;

/**
 * The plan: the cells walked from the start to the crate to the exit, unseen, in tick order,
 * or null when no route exists within `maxTicks`.
 * A cell may be visited again at another phase of the schedule, so a corridor blocked at one
 * instant is not sealed for good; only the same cell in the same phase is pruned.
 */
export function planUnseen(level, solids, options = {}) {
  const grid = level.grid ?? gridOf();
  const maxTicks = options.maxTicks ?? 360;
  const cache = new Map();
  const start = { x: Math.round((level.start.x - grid.ox) / CELL - 0.5), y: Math.round((level.start.y - grid.oy) / CELL - 0.5) };
  const exitCell = { x: Math.round((level.exit.x - grid.ox) / CELL - 0.5), y: Math.round((level.exit.y - grid.oy) / CELL - 0.5) };
  const visited = new Set();
  const parent = new Map();
  const keyOf = (tick, cx, cy, carried) => `${tick}:${cx},${cy},${carried}`;
  const firstKey = keyOf(0, start.x, start.y, 0);
  visited.add(`${start.x},${start.y},0,0`);
  parent.set(firstKey, null);
  let frontier = new Map([[firstKey, [start.x, start.y, 0]]]);
  for (let tick = 0; tick < maxTicks && frontier.size > 0; tick += 1) {
    const safeNow = safeGrid(level, solids, tick * TICK_SECONDS, cache);
    const safeNext = safeGrid(level, solids, (tick + 1) * TICK_SECONDS, cache);
    const next = new Map();
    for (const [key, [cx, cy, carried]] of frontier) {
      if (carried && cx === exitCell.x && cy === exitCell.y) {
        const path = [];
        let k = key;
        while (k) {
          path.push(k.split(':')[1]);
          k = parent.get(k);
        }
        return path.reverse();
      }
      const moves = [...DIRS.map(([dx, dy]) => [cx + dx, cy + dy]), [cx, cy]];
      for (const [nx, ny] of moves) {
        if (nx < 0 || ny < 0 || nx >= grid.cols || ny >= grid.rows) continue;
        const idx = ny * grid.cols + nx;
        // Both the cell left and the cell entered must be safe on both ticks: no margin lost.
        if (!safeNow[idx] || !safeNext[idx]) continue;
        const got = carried || Math.hypot(center(grid, nx, ny).x - level.crate.x, center(grid, nx, ny).y - level.crate.y) < 44;
        const phase = (tick + 1) % PHASE;
        const mark = `${nx},${ny},${got ? 1 : 0},${phase}`;
        if (visited.has(mark)) continue;
        visited.add(mark);
        const nk = keyOf(tick + 1, nx, ny, got ? 1 : 0);
        parent.set(nk, key);
        next.set(nk, [nx, ny, got ? 1 : 0]);
      }
    }
    frontier = next;
  }
  return null;
}

/**
 * Play a level with the planner and validate the plan in the real simulation.
 * Returns { planned, escaped, time, peakSeen, alarms, steps }.
 */
export function runBot(level, options = {}) {
  const solids = solidRects(level.covers);
  const grid = level.grid ?? gridOf();
  const plan = planUnseen(level, solids, options);
  const state = createGame(level);
  if (!plan) return { planned: false, escaped: false, time: 0, peakSeen: 0, alarms: 0, steps: 0 };
  let at = 1;
  let steps = 0;
  const maxSteps = TICK_STEPS * plan.length + TICK_STEPS * 8;
  while (steps < maxSteps && !state.escaped) {
    // Follow the next planned cell; once the plan ends, walk to the door (or the crate) directly.
    let target;
    if (at < plan.length) {
      const [cx, cy] = plan[at].split(',').map(Number);
      target = center(grid, cx, cy);
      at += 1;
    } else {
      target = state.carrying ? level.exit : level.crate;
    }
    for (let i = 0; i < TICK_STEPS && !state.escaped; i += 1) {
      steps += 1;
      const dx = target.x - state.player.x;
      const dy = target.y - state.player.y;
      const d = Math.hypot(dx, dy);
      const input = d > 2
        ? { ax: dx / d, ay: dy / d, sneak: true, take: true }
        : { ax: 0, ay: 0, sneak: true, take: true };
      step(state, STEP, input);
    }
  }
  return {
    planned: true,
    escaped: state.escaped,
    // Unseen: the crate reached the door with nothing ever raising the alarm. peakSeen is the
    // worst brush with a cone, reported honestly (0 means no guard ever saw the bot at all).
    unseen: state.escaped && state.alarms === 0,
    time: state.time,
    peakSeen: state.peakSeen,
    alarms: state.alarms,
    steps,
  };
}
