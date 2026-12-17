// The game's rules, as a scripted run in Node: node game/tools/flow-test.js
// Moves with the keys' input, takes the crate, reaches the door, and gets caught on purpose.
// Exits non-zero on the first rule that does not hold.
import { STEP, BED } from '../src/config.js';
import { generateLevel } from '../src/level-generator.js';
import { createGame, step, EVENT_TAKE, EVENT_ESCAPE, EVENT_ALARM } from '../src/game-state.js';
import { inCone } from '../src/vision.js';

const checks = [];
const check = (name, ok, detail = '') => {
  checks.push({ name, ok, detail });
  if (!ok) console.log(`FAIL ${name} ${detail}`);
};

// 1. Movement: holding a direction moves the player, and walls stop her.
let game = createGame(generateLevel(0));
const from = { x: game.player.x, y: game.player.y };
for (let i = 0; i < 60; i += 1) step(game, STEP, { ax: 1, ay: 0, sneak: true });
check('one second of held key moves the player', game.player.x > from.x + 50, `${Math.round(from.x)} -> ${Math.round(game.player.x)}`);
check('the player stays inside the bed', game.player.x >= BED.x && game.player.x <= BED.x + BED.w);

// 2. Solids: she never ends inside a cover block.
for (const cover of game.level.covers) {
  if (!cover.solid) continue;
  const inside = game.player.x > cover.x && game.player.x < cover.x + cover.w && game.player.y > cover.y && game.player.y < cover.y + cover.h;
  check(`not inside ${cover.kind}`, !inside);
}

// 3. Take: standing at the crate with E takes it, and the take is counted.
game = createGame(generateLevel(0));
game.player.x = game.level.crate.x;
game.player.y = game.level.crate.y + 8;
let events = 0;
for (let i = 0; i < 5; i += 1) events |= step(game, STEP, { ax: 0, ay: 0, take: true });
check('E at the crate takes it', (events & EVENT_TAKE) !== 0 && game.carrying, `carrying ${game.carrying}`);
check('the take is the crate value', game.take === game.level.crate.value, `${game.take}`);

// 4. Escape: with the crate, the rear door ends the run.
game.player.x = game.level.exit.x;
game.player.y = game.level.exit.y + 8;
events = 0;
for (let i = 0; i < 5; i += 1) events |= step(game, STEP, { ax: 0, ay: 0 });
check('the door ends the run with the crate', (events & EVENT_ESCAPE) !== 0 && game.escaped);

// 5. The door refuses without the crate.
game = createGame(generateLevel(0));
game.player.x = game.level.exit.x;
game.player.y = game.level.exit.y + 8;
events = 0;
for (let i = 0; i < 5; i += 1) events |= step(game, STEP, { ax: 0, ay: 0 });
check('the door refuses an empty coat', (events & EVENT_ESCAPE) === 0 && !game.escaped);

// 6. Getting caught: stand in a guard's cone until the alarm fires.
game = createGame(generateLevel(0));
const guard = game.guards[0];
let caught = false;
for (let i = 0; i < 60 * 6 && !caught; i += 1) {
  // Stand 120 px ahead of the guard's nose, in its cone.
  game.player.x = guard.x + Math.cos(guard.facing) * 120;
  game.player.y = guard.y + Math.sin(guard.facing) * 120;
  const seen = inCone(guard.x, guard.y, guard.facing, game.player.x, game.player.y, 255, 0.44, game.solids);
  game.hiddenInBand = false;
  const e = step(game, STEP, { ax: 0, ay: 0 });
  if (e & EVENT_ALARM) caught = true;
}
check('standing in a cone raises the alarm', caught, `alarms ${game.alarms}`);
check('the alarm costs crowns', game.crowns < 260, `crowns ${game.crowns}`);

// 7. Cover hides: a point behind a solid block is not seen.
{
  const solids = [{ x: 200, y: 100, w: 80, h: 80 }];
  const seenThrough = inCone(100, 140, 0, 400, 140, 400, 0.5, solids);
  const seenClear = inCone(100, 40, 0, 400, 40, 400, 0.5, solids);
  check('cover blocks the cone', !seenThrough);
  check('open floor does not', seenClear);
}

const failed = checks.filter((c) => !c.ok);
console.log(`${checks.length - failed.length}/${checks.length} rules hold`);
for (const c of checks) if (c.ok && c.detail) console.log(`ok ${c.name} (${c.detail})`);
process.exitCode = failed.length === 0 ? 0 : 1;
