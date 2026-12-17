// Builds a level from its campaign index: a glasshouse bed with solid cover, a walkable floor,
// four named guards on learnable loops, the priced jewel-crate, the rear-door EXIT and the
// shade clock's start. Everything comes from the level's own seed, so level 137 is always the
// same level, and the layout rules below keep every level playable: the start, the crate and
// the exit sit in open floor, the guards' routes keep to the paths, and cover never seals a
// region off from another.
import { BED, GREENHOUSE, GUARD } from './config.js';
import { coverKindsFor, coverStyle } from './cover-kinds.js';
import { createRandom, levelSeed } from './random.js';
import { buildPatrol } from './patrols.js';
import { difficultyOf, levelName } from './campaign.js';
import { rect, rectsOverlap } from './geometry.js';
import { planUnseen } from './bot.js';
import { solidRects } from './vision.js';

const GUARD_NAMES = [
  ['Mara', 'head gardener'], ['Ivo', 'night porter'], ['Sana', 'orchid keeper'], ['Petr', 'glass mender'],
  ['Nell', 'seed clerk'], ['Otto', 'cistern keeper'], ['Wren', 'vine dresser'], ['Silas', 'lantern man'],
];

/** Keep a rectangle inside the bed with a margin. */
function inside(r, margin = 8) {
  return rect(
    Math.max(BED.x + margin, Math.min(r.x, BED.x + BED.w - margin - r.w)),
    Math.max(BED.y + margin, Math.min(r.y, BED.y + BED.h - margin - r.h)),
    r.w,
    r.h,
  );
}

function overlapsAny(r, list, pad = 0) {
  const grown = rect(r.x - pad, r.y - pad, r.w + pad * 2, r.h + pad * 2);
  for (const other of list) if (rectsOverlap(grown, other)) return true;
  return false;
}

/** A level: covers, guards, the crate, the exit, the player's start, the clock's start. */
export function generateLevel(index) {
  const difficulty = difficultyOf(index);
  const random = createRandom(levelSeed(Math.floor(index / GREENHOUSE.stopsPerRow), index % GREENHOUSE.stopsPerRow));
  const kinds = coverKindsFor(difficulty);
  const covers = [];

  // The start (bottom-left), the crate (upper middle) and the exit (right) are reserved first, so
  // cover grows around them and never on them.
  const start = { x: BED.x + 58, y: BED.y + BED.h - 70 };
  const exitPoint = { x: BED.x + BED.w - 64, y: BED.y + 52 };
  const crate = { x: BED.x + BED.w * 0.52, y: BED.y + BED.h * 0.52 };
  const reserved = [
    rect(start.x - 46, start.y - 42, 92, 84),
    rect(exitPoint.x - 58, exitPoint.y - 36, 116, 96),
    rect(crate.x - 50, crate.y - 48, 100, 96),
  ];

  // Solid cover: big blocks first, then smaller, never on the reserved spots and never touching
  // an earlier block (a walkable gap stays between everything).
  const target = 7 + Math.round(difficulty * 6);
  let attempts = 0;
  while (covers.length < target && attempts < 400) {
    attempts += 1;
    const big = covers.length < target * 0.6;
    const w = big ? random.int(58, 104) : random.int(38, 66);
    const h = big ? random.int(40, 76) : random.int(26, 46);
    const r = inside(rect(random.int(BED.x, BED.x + BED.w - w), random.int(BED.y, BED.y + BED.h - h), w, h));
    if (overlapsAny(r, reserved, 6) || overlapsAny(r, covers, 26)) continue;
    const kind = random.pick(kinds);
    covers.push({ ...r, kind, style: coverStyle(kind), solid: true });
  }

  // Four guards, each with a route between waypoints on open floor: a short vertical loop, a
  // horizontal sweep, a square and a diagonal. Routes are laid on the floor, clear of cover.
  const guards = [];
  const names = [...GUARD_NAMES];
  const routeShapes = ['vertical', 'horizontal', 'square', 'diagonal', 'vertical', 'horizontal'];
  for (let i = 0; i < 4; i += 1) {
    const [name, role] = names[(i + Math.floor(difficulty * 4)) % names.length];
    const shape = routeShapes[(i + index) % routeShapes.length];
    const cx = BED.x + BED.w * (0.24 + i * 0.17);
    const cy = BED.y + BED.h * (0.3 + ((i * 0.21 + index * 0.05) % 0.42));
    const span = 64 + difficulty * 46;
    let route = [];
    if (shape === 'vertical') route = [{ x: cx, y: cy - span }, { x: cx, y: cy + span }];
    else if (shape === 'horizontal') route = [{ x: cx - span, y: cy }, { x: cx + span, y: cy }];
    else if (shape === 'square') route = [{ x: cx - span * 0.8, y: cy - span * 0.6 }, { x: cx + span * 0.8, y: cy - span * 0.6 }, { x: cx + span * 0.8, y: cy + span * 0.6 }, { x: cx - span * 0.8, y: cy + span * 0.6 }];
    else route = [{ x: cx - span, y: cy + span * 0.7 }, { x: cx + span, y: cy - span * 0.7 }];
    // Pull each waypoint to open floor: inside the bed and off any solid cover.
    route = route.map((p) => {
      let q = { x: Math.max(BED.x + 24, Math.min(BED.x + BED.w - 24, p.x)), y: Math.max(BED.y + 24, Math.min(BED.y + BED.h - 24, p.y)) };
      for (const c of covers) {
        const near = rect(q.x - 18, q.y - 18, 36, 36);
        if (!rectsOverlap(near, c)) continue;
        const left = c.x - 18 - q.x;
        const right = c.x + c.w + 18 - q.x;
        const up = c.y - 18 - q.y;
        const down = c.y + c.h + 18 - q.y;
        const best = [left, right, up, down].sort((a, b) => Math.abs(a) - Math.abs(b))[0];
        if (best === left) q.x += left; else if (best === right) q.x += right; else if (best === up) q.y += up; else q.y += down;
      }
      q.x = Math.max(BED.x + 20, Math.min(BED.x + BED.w - 20, q.x));
      q.y = Math.max(BED.y + 20, Math.min(BED.y + BED.h - 20, q.y));
      return q;
    });
    const speed = GUARD.walk + difficulty * 14;
    const dwell = 1.7 - difficulty * 0.7;
    const patrol = buildPatrol(route, speed, dwell);
    guards.push({
      name,
      role,
      route,
      patrol,
      offset: (index * 1.37 + i * 0.9) % patrol.total,
      state: 'route',
      wary: 0,
    });
  }

  // Shade band start: each level begins a little further into the cycle, so its first seconds
  // differ, but the first band always opens early enough to be seen on the cover.
  const clockStart = (index % 7) * 0.4;

  const level = {
    index,
    name: levelName(index),
    difficulty,
    seed: levelSeed(Math.floor(index / 8), index % 8),
    covers,
    guards,
    start: { x: start.x, y: start.y },
    crate: { x: crate.x, y: crate.y, value: 900 + Math.round(difficulty * 28) * 10 },
    exit: { x: exitPoint.x, y: exitPoint.y },
    clockStart,
    par: 26 + Math.round(difficulty * 14),
  };

  // A level must be crossable unseen: the guards' phases are shifted (their starting offsets)
  // until the planner finds an unseen route. The caps keep the search bounded.
  const solids = solidRects(covers);
  let plan = planUnseen(level, solids, { maxTicks: 360 });
  for (let attempt = 0; !plan && attempt < 12; attempt += 1) {
    for (const guard of guards) guard.offset = (guard.offset + guard.patrol.total / 4) % guard.patrol.total;
    plan = planUnseen(level, solids, { maxTicks: 360 });
  }
  level.unseenRoute = plan !== null;
  return level;
}
