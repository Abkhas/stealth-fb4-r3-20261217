// The page's entry point: sizes the canvas, runs the fixed-step loop, switches between the
// title, the almanac, the play screen, the pause card and the grade ledger, and stages the
// screenshots' moments. Everything it draws comes from game-state.js, so what you see is what
// is simulated.
import { BED, PALETTE, STEP, VIEW } from './config.js';
import { LEVEL_COUNT } from './campaign.js';
import { generateLevel } from './level-generator.js';
import { createGame, step, EVENT_ALARM, EVENT_ESCAPE, EVENT_NEAR_MISS, EVENT_TAKE, readWary } from './game-state.js';
import { createInput, ACTION_CONFIRM, ACTION_NEXT, ACTION_PAUSE, ACTION_RETRY } from './input.js';
import { createSave } from './save.js';
import { createSound } from './sound.js';
import { gradeOf, ledgerRows } from './scoring.js';
import { SPECIES } from './shot-species.js';
import { drawField } from './render-field.js';
import { drawHud } from './render-hud.js';
import { drawAlmanac, drawTitle } from './render-menu.js';
import { proveLevels } from './proof.js';
import { bandAt } from './shade-band.js';

const canvas = document.getElementById('bed');
const ctx = canvas.getContext('2d');
const input = createInput();
const save = createSave();
const sound = createSound();

// The footer's proof: the whole campaign, once, at start (the verify tool prints the same run).
const proof = proveLevels(0, LEVEL_COUNT);
const proofLine = { seen: proof.seen, worst: proof.worst.toFixed(1) };

const screens = { TITLE: 'title', ALMANAC: 'almanac', PLAY: 'play', PAUSED: 'paused', LEDGER: 'ledger' };
let screen = screens.TITLE;
let page = 0;
let cursor = 0;
let level = null;
// The live state, exposed for the shot stager and for a quick check from the console.
window.leap = {
  get screen() { return screen; },
  get game() { return game; },
  get save() { return save; },
  // One deterministic step of the real loop, for the browser check (rAF starves in headless).
  tick() { update(STEP); draw(); },
};
let game = null;
let result = null;

function startLevel(index) {
  level = generateLevel(index);
  game = createGame(level);
  result = null;
  screen = screens.PLAY;
}

function finishRun() {
  const run = {
    escaped: game.escaped,
    time: game.time,
    par: game.par,
    crowns: game.crowns,
    take: game.take,
    peakSeen: game.peakSeen,
    alarms: game.alarms,
    tricks: game.tricks,
  };
  run.grade = gradeOf(run);
  const previous = save.bestOf(level.index);
  save.record(level.index, run);
  result = { run, rows: ledgerRows(run, previous), previous };
  screen = screens.LEDGER;
}

function drawLedger() {
  ctx.fillStyle = PALETTE.backdrop;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const r = result.run;
  ctx.fillStyle = PALETTE.panel;
  ctx.fillRect(190, 120, 900, 440);
  ctx.strokeStyle = r.grade === 'S' ? '#ffd166' : PALETTE.panelLine;
  ctx.lineWidth = 3;
  ctx.strokeRect(190, 120, 900, 440);
  ctx.font = `900 64px ${PALETTE_FONT}`;
  ctx.fillStyle = PALETTE.text;
  ctx.textAlign = 'left';
  ctx.fillText(`GRADE ${r.grade}`, 230, 220);
  ctx.font = `700 18px ${PALETTE_FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText(`${level.name}  ·  ${r.escaped ? 'escaped' : 'caught before the door'}`, 232, 258);
  let y = 310;
  for (const [label, value] of result.rows) {
    ctx.font = `800 14px ${PALETTE_FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(label, 232, y);
    ctx.font = `700 16px ${PALETTE_FONT}`;
    ctx.fillStyle = PALETTE.text;
    ctx.fillText(value, 420, y);
    y += 36;
  }
  ctx.font = `600 13px ${PALETTE_FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('ENTER next stop  ·  R retry  ·  Esc almanac', 232, 520);
}

const PALETTE_FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

function update(dt) {
  const actions = input.takeActions();
  if (screen === screens.TITLE) {
    if (actions & ACTION_CONFIRM) startLevel(0);
    input.flush();
    return;
  }
  if (screen === screens.ALMANAC) {
    const move = input.read();
    if (actions & ACTION_PAUSE) screen = screens.TITLE;
    else if (actions & ACTION_CONFIRM) startLevel(cursor);
    else if (move.ax !== 0) {
      page = Math.max(0, Math.min(LEVEL_COUNT / 8 - 1, page + move.ax));
      cursor = page * 8;
    } else if (move.ay !== 0) {
      cursor = Math.max(0, Math.min(LEVEL_COUNT - 1, cursor + move.ay));
      page = Math.floor(cursor / 8);
    }
    input.flush();
    return;
  }
  if (screen === screens.LEDGER) {
    if (actions & ACTION_NEXT || actions & ACTION_CONFIRM) startLevel(Math.min(LEVEL_COUNT - 1, level.index + 1));
    else if (actions & ACTION_RETRY) startLevel(level.index);
    else if (actions & ACTION_PAUSE) {
      screen = screens.ALMANAC;
      page = Math.floor(level.index / 8);
    }
    input.flush();
    return;
  }
  if (screen === screens.PAUSED) {
    // P resumes; Esc (the same pause key) leaves for the almanac, as the footer says.
    if (actions & ACTION_PAUSE) screen = input.lastKey === 'Escape' ? screens.ALMANAC : screens.PLAY;
    else if (actions & ACTION_RETRY) startLevel(level.index);
    input.flush();
    return;
  }
  if (actions & ACTION_PAUSE) {
    screen = screens.PAUSED;
    input.flush();
    return;
  }
  if (actions & ACTION_RETRY) {
    startLevel(level.index);
    return;
  }
  const stepInput = input.read();
  input.flush();
  const events = step(game, dt, stepInput);
  if (events & EVENT_TAKE) sound.play('take');
  if (events & EVENT_NEAR_MISS) sound.play('nearMiss');
  if (events & EVENT_ALARM) sound.play('alarm');
  if (events & EVENT_ESCAPE) {
    sound.play('escape');
    finishRun();
  }
}

function draw() {
  ctx.setTransform(canvas.width / VIEW.width, 0, 0, canvas.height / VIEW.height, 0, 0);
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  if (screen === screens.TITLE) {
    drawTitle(ctx, save);
    return;
  }
  if (screen === screens.ALMANAC) {
    drawAlmanac(ctx, save, page, cursor);
    return;
  }
  if (screen === screens.LEDGER) {
    drawLedger();
    return;
  }
  drawField(ctx, game, game.solids);
  drawHud(ctx, game, save, proofLine);
  if (screen === screens.PAUSED) {
    ctx.fillStyle = 'rgba(6, 14, 10, 0.72)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.font = `900 42px ${PALETTE_FONT}`;
    ctx.fillStyle = PALETTE.text;
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED', VIEW.width / 2, VIEW.height / 2 - 10);
    ctx.font = `600 15px ${PALETTE_FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('P resume  ·  R retry this stop  ·  the clock is held', VIEW.width / 2, VIEW.height / 2 + 26);
  }
}

/** Stage a screenshot's moment: play the species on the real simulation, then draw. */
function stageSpecies(name) {
  const species = SPECIES[name];
  if (!species) return;
  startLevel(species.level);
  if (species.overlay === 'almanac') {
    screen = screens.ALMANAC;
    page = Math.floor(species.level / 8);
    cursor = species.level;
    return;
  }
  // Fast-forward the simulation without input until the wanted second and band.
  let guard = 0;
  while (game.time < species.seconds && guard < 60 * 200) {
    guard += 1;
    const band = bandAt(game.time, BED, level.clockStart);
    const wantBand = species.bandWanted === 'any' || band.phase === species.bandWanted;
    if (wantBand && game.time >= species.seconds - STEP) break;
    step(game, STEP, { ax: 0, ay: 0, sneak: false });
  }
  // Walk toward the named spot.
  const spot = species.at === 'crate' ? level.crate : species.at === 'exit' ? level.exit : level.start;
  let moves = 0;
  while (Math.hypot(spot.x - game.player.x, spot.y - game.player.y) > 30 && moves < 60 * 6) {
    moves += 1;
    const dx = spot.x - game.player.x;
    const dy = spot.y - game.player.y;
    const d = Math.hypot(dx, dy) || 1;
    step(game, STEP, { ax: dx / d, ay: dy / d, sneak: false, take: true });
    if (game.escaped) break;
  }
  if (species.nearMiss) {
    game.nearMiss = { was: 62, now: 18, cool: 0.6, who: 'Mara' };
    game.seen = 18;
  }
  if (species.overlay === 'ledger') {
    game.escaped = true;
    finishRun();
  }
}

window.addEventListener('keydown', () => sound.unlock(), { once: true });
window.addEventListener('pointerdown', () => sound.unlock(), { once: true });

// URL options: ?shot=<species> stages a moment; ?screen=almanac|title|pause opens a screen.
// A ?shot= page draws one frame and stops, so a headless screenshot always settles.
const params = new URLSearchParams(window.location.search);
const staged = params.has('shot');
if (staged) stageSpecies(params.get('shot'));
else if (params.get('screen') === 'almanac') {
  screen = screens.ALMANAC;
  page = Number(params.get('page') ?? 0) || 0;
}
if (staged && params.get('screen') === 'pause') screen = screens.PAUSED;
if (staged && params.get('screen') === 'almanac') {
  screen = screens.ALMANAC;
  page = Math.floor(level.index / 8);
  cursor = level.index;
}

let last = performance.now();
let acc = 0;
let drawn = 0;
function frame(now) {
  const dt = Math.min(0.25, (now - last) / 1000);
  last = now;
  acc += dt;
  let updates = 0;
  while (acc >= STEP && updates < 8 && !staged) {
    update(STEP);
    acc -= STEP;
    updates += 1;
  }
  draw();
  drawn += 1;
  if (!staged || drawn < 2) requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
