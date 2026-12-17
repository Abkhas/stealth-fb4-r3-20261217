// Verifies the campaign's arithmetic against the code itself: node game/tools/verify.js
// Prints every count the footer claims and exits non-zero if any claim is false.
import { COVER_KINDS, GREENHOUSE } from '../src/config.js';
import { LEVEL_COUNT, MEDAL_COUNT } from '../src/campaign.js';
import { generateLevel } from '../src/level-generator.js';
import { proveLevels } from '../src/proof.js';

const levels = GREENHOUSE.rows * GREENHOUSE.stopsPerRow;
const medals = LEVEL_COUNT * GREENHOUSE.medalsPerLevel;
const kinds = new Set();
for (let i = 0; i < LEVEL_COUNT; i += 1) for (const c of generateLevel(i).covers) kinds.add(c.kind);
const proof = proveLevels(0, LEVEL_COUNT);

const rows = [
  ['levels', levels, LEVEL_COUNT],
  ['medals', medals, MEDAL_COUNT],
  ['cover kinds claimed', COVER_KINDS.length, COVER_KINDS.length],
  ['cover kinds placed somewhere', kinds.size, COVER_KINDS.length],
  ['bot crossed unseen', proof.seen, LEVEL_COUNT],
  ['worst peak WARY %', proof.worst.toFixed(1), ''],
];

let ok = levels === LEVEL_COUNT && medals === MEDAL_COUNT && kinds.size === COVER_KINDS.length && proof.seen === LEVEL_COUNT;
for (const [label, value, target] of rows) {
  console.log(`${label}: ${value}${target === '' ? '' : ` (want ${target})`}`);
}
if (!ok) {
  console.log(`worst level: ${proof.worstIndex + 1} at ${proof.worst}%`);
  process.exitCode = 1;
}
