// The game's rules and state, with no drawing and no browser in it: the player, the four guards,
// the shade clock, the WARY meters, the priced tricks, the take and the grade. step() advances one
// fixed step and returns what happened as bit flags, so the caller (the loop, the bot, the shot
// stager) can react without the world knowing about screens or sound.
import { BED, GUARD, PLAYER, PRICE, START_CROWNS } from './config.js';
import { createPlayer, movePlayer } from './player.js';
import { bandAt, inBand, wetFactor } from './shade-band.js';
import { coolIn, globalWary, stepInterest } from './detection.js';
import { guardsHearing, makeNoise } from './noise.js';
import { guardAt, nextLegIn, nextTurnIn } from './patrols.js';
import { inCone, solidRects } from './vision.js';
import { clamp } from './geometry.js';

export const EVENT_TAKE = 1;
export const EVENT_ESCAPE = 2;
export const EVENT_ALARM = 4;
export const EVENT_NEAR_MISS = 8;
export const EVENT_NOISE = 16;

const NOISE_COIN = 230;
const NOISE_DASH = 120;
const NOISE_BRAKE = 200;

/**
 * A fresh game of one level.
 * state.time runs in seconds; the band and the guards are read from it.
 */
export function createGame(level) {
  const player = createPlayer(level);
  const state = {
    level,
    player,
    guards: level.guards,
    time: 0,
    band: bandAt(0, BED, level.clockStart),
    solids: solidRects(level.covers),
    crowns: START_CROWNS,
    take: 0,
    carrying: false,
    escaped: false,
    alarmTimer: 0,
    alarms: 0,
    peakSeen: 0,
    seen: 0,
    nearMiss: null,
    coins: 3,
    brakeTimer: 0,
    clockPause: 0,
    noises: [],
    pausedTotal: 0,
    hiddenInBand: false,
    seen: 0,
    cue: '',
    tricks: { coin: 0, brake: 0, dash: 0 },
    par: level.par,
    hidden: false,
    visibleBy: null,
    message: '',
    messageAge: 0,
  };
  for (const guard of level.guards) {
    guard.patrolTime = guard.offset ?? 0;
    guard.mode = 'route';
    guard.wary = 0;
    guard.state = 'route';
    guard.searchTimer = 0;
    guard.searchPoint = null;
    guard.spotted = false;
    const p = guardAt(guard.patrol, guard.patrolTime);
    guard.x = p.x;
    guard.y = p.y;
    guard.facing = p.facing;
  }
  state.band = bandAt(0, BED, level.clockStart);
  return state;
}

/** The band, the guards' places and their sight for the current state (shared with the renderer). */
export function sense(state) {
  const player = state.player;
  const seenGuards = [];
  for (const guard of state.guards) {
    const p = guardAt(guard.patrol, guard.patrolTime);
    guard.x = p.x;
    guard.y = p.y;
    guard.facing = p.facing;
    const sees = !state.hiddenInBand && inCone(guard.x, guard.y, guard.facing, player.x, player.y, GUARD.range, GUARD.halfAngle, state.solids);
    guard.sees = sees;
    if (sees) seenGuards.push(guard);
  }
  return seenGuards;
}

function pushMessage(state, text) {
  state.message = text;
  state.messageAge = 0;
}

/** The global WARY reading (hottest guard) and the near-miss figures the HUD prints. */
export function readWary(state) {
  const { wary, who } = globalWary(state.guards);
  return {
    wary,
    who,
    cool: wary > 0 ? coolIn(wary) : 0,
    nearMiss: state.nearMiss,
  };
}

/**
 * One fixed step. `input` is { ax, ay, sneak, dash, coin, brake }: ax/ay a direction -1..1,
 * the rest booleans (engaged this step or held). Returns EVENT_* flags.
 */
export function step(state, dt, input) {
  let events = 0;
  if (state.escaped) return events;
  state.time += dt;
  state.messageAge += dt;

  // The light clock: the band moves on schedule; a pulled brake cord holds it still.
  if (state.clockPause > 0) {
    state.clockPause = Math.max(0, state.clockPause - dt);
    state.pausedTotal += dt;
  }
  const clockTime = state.time - state.pausedTotal;
  state.band = bandAt(clockTime, BED, state.level.clockStart);
  state.hiddenInBand = inBand(state.band.rect, state.player.x, state.player.y);

  // Guards patrol first, then hear and see.
  for (const guard of state.guards) {
    if (guard.mode === 'route') {
      guard.patrolTime += dt;
      const p = guardAt(guard.patrol, guard.patrolTime);
      guard.x = p.x;
      guard.y = p.y;
      guard.facing = p.facing;
    } else if (guard.mode === 'search') {
      // The route keeps ticking (so it resumes in phase), but the keeper walks to the noise.
      guard.patrolTime += dt;
      guard.searchTimer -= dt;
      const dx = guard.searchPoint.x - guard.x;
      const dy = guard.searchPoint.y - guard.y;
      const d = Math.hypot(dx, dy);
      if (d > 6) {
        const v = Math.min(GUARD.walk * dt, d);
        guard.x += (dx / d) * v;
        guard.y += (dy / d) * v;
        guard.facing = Math.atan2(dy, dx);
      } else {
        guard.facing += dt * 0.9;
      }
      if (guard.searchTimer <= 0) {
        guard.mode = 'route';
        guard.searchPoint = null;
        const p = guardAt(guard.patrol, guard.patrolTime);
        guard.x = p.x;
        guard.y = p.y;
        guard.facing = p.facing;
      }
    }
  }

  // The player moves: walk, sneak or dash, each with its own noise.
  const player = state.player;
  const ax = clamp(input.ax ?? 0, -1, 1);
  const ay = clamp(input.ay ?? 0, -1, 1);
  const len = Math.hypot(ax, ay) || 1;
  player.sneaking = !!input.sneak;
  player.moving = ax !== 0 || ay !== 0;
  let speed = player.sneaking ? PLAYER.sneak : PLAYER.walk;
  if (state.carrying) speed *= PLAYER.carrySlow;
  if (player.dashTimer > 0) {
    speed = PLAYER.dash;
    player.dashTimer -= dt;
  } else if (input.dash && state.crowns >= PRICE.dash && player.moving) {
    player.dashTimer = PLAYER.dashTime;
    state.crowns -= PRICE.dash;
    state.tricks.dash += 1;
    state.noises.push(makeNoise(player.x, player.y, NOISE_DASH, 'dash'));
    events |= EVENT_NOISE;
    speed = PLAYER.dash;
  }
  if (player.moving) {
    movePlayer(player, (ax / len) * speed * dt, (ay / len) * speed * dt, state.level.covers, BED);
    player.facing = Math.atan2(ay, ax);
  }

  // Footfall: walking is heard; a step in the shade band is wet and carries further; sneaking is silent.
  const wet = wetFactor(state.band.rect, player.x, player.y);
  if (player.moving && !player.sneaking && state.time % 0.4 < dt) {
    state.noises.push(makeNoise(player.x, player.y, 96 * wet, 'step'));
    events |= EVENT_NOISE;
  }

  // Tricks: a thrown coin (noise where it lands), the brake cord (pauses the clock, seen price).
  if (input.coin && state.coins > 0 && state.crowns >= PRICE.coinNoise) {
    state.coins -= 1;
    state.crowns -= PRICE.coinNoise;
    state.tricks.coin += 1;
    const tx = player.x + Math.cos(player.facing) * 120;
    const ty = player.y + Math.sin(player.facing) * 120;
    state.noises.push(makeNoise(tx, ty, NOISE_COIN, 'coin'));
    events |= EVENT_NOISE;
    pushMessage(state, 'COIN TOSSED — the clink draws the nearest keeper');
  }
  if (input.brake && state.clockPause <= 0 && state.crowns >= PRICE.brakeCord) {
    state.clockPause = 6;
    state.crowns -= PRICE.brakeCord;
    state.tricks.brake += 1;
    state.noises.push(makeNoise(player.x, player.y, NOISE_BRAKE, 'brake'));
    events |= EVENT_NOISE;
    pushMessage(state, 'BRAKE CORD PULLED — the sun holds 6 s, keepers turned');
  }

  // Noise reaches guards: they turn to search it.
  for (const noise of state.noises) {
    for (const { guard } of guardsHearing(state.guards, noise)) {
      if (guard.mode === 'route') {
        guard.mode = 'search';
        guard.searchPoint = { x: noise.x, y: noise.y };
        guard.searchTimer = GUARD.search;
      }
    }
  }
  state.noises.length = 0;

  // Sight, WARY, near miss, alarm.
  const seenGuards = [];
  for (const guard of state.guards) {
    const sees = !state.hiddenInBand && inCone(guard.x, guard.y, guard.facing, player.x, player.y, GUARD.range, GUARD.halfAngle, state.solids);
    guard.sees = sees;
    if (sees) seenGuards.push(guard);
    const before = guard.wary;
    stepInterest(guard, sees, dt);
    if (sees) guard.seenPulse = 1;
    else if (guard.seenPulse > 0) guard.seenPulse = Math.max(0, guard.seenPulse - dt * 2);
    if (before > 10 && guard.wary < before && !sees && !state.nearMiss) {
      state.nearMiss = { was: before, now: guard.wary, cool: coolIn(guard.wary), who: guard.name };
      events |= EVENT_NEAR_MISS;
    }
  }
  state.hidden = state.hiddenInBand || seenGuards.length === 0;
  state.visibleBy = seenGuards[0] ?? null;
  state.seen = globalWary(state.guards).wary;
  state.peakSeen = Math.max(state.peakSeen, state.seen);

  if (state.seen >= GUARD.alarmAt && state.alarmTimer <= 0) {
    state.alarms += 1;
    state.alarmTimer = 2.6;
    state.crowns = Math.max(0, Math.round(state.crowns * 0.6));
    for (const guard of state.guards) {
      guard.wary = 25;
      guard.mode = 'route';
      guard.searchPoint = null;
    }
    movePlayer(player, state.level.start.x - player.x, state.level.start.y - player.y, state.level.covers, BED);
    pushMessage(state, 'SPRINKLERS FLARE — caught in the light! the crate stays put, half your crowns gone');
    events |= EVENT_ALARM;
  }
  if (state.alarmTimer > 0) state.alarmTimer = Math.max(0, state.alarmTimer - dt);

  // The jewel crate and the rear door.
  if (!state.carrying) {
    const near = Math.hypot(player.x - state.level.crate.x, player.y - state.level.crate.y);
    if (input.take && near < 46) {
      state.carrying = true;
      player.carrying = true;
      state.take = state.level.crate.value;
      pushMessage(state, `CRATE TAKEN — $${state.take} in your coat, the rear door is the only way out`);
      events |= EVENT_TAKE;
    }
  } else {
    const near = Math.hypot(player.x - state.level.exit.x, player.y - state.level.exit.y);
    if (near < 40) {
      state.escaped = true;
      pushMessage(state, 'OUT THE REAR DOOR UNSEEN');
      events |= EVENT_ESCAPE;
    }
  }
  return events;
}
