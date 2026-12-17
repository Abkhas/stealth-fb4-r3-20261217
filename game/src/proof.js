// The bot's proof, shared by the verify tool and the page: play every campaign level with the
// route bot and count the levels it crosses unseen (no alarm, peak WARY under the alarm line) and
// the worst peak any level raised. Run over all 384 levels this is the footer's claim.
import { LEVEL_COUNT } from './campaign.js';
import { generateLevel } from './level-generator.js';
import { runBot } from './bot.js';

/**
 * Play levels [from, to) and return the counts.
 * `seen` is the levels crossed unseen (the crate reached the door, no alarm); `worst` is the
 * highest WARY any level's brush with a cone reached, reported rather than hidden.
 */
export function proveLevels(from, to) {
  const result = { seen: 0, worst: 0, worstIndex: -1, played: 0, escaped: 0, clean: 0, unseen: [] };
  for (let i = from; i < to; i += 1) {
    const level = generateLevel(i);
    const run = runBot(level);
    result.played += 1;
    if (run.escaped) result.escaped += 1;
    const peak = Math.round(run.peakSeen * 10) / 10;
    if (peak > result.worst) {
      result.worst = peak;
      result.worstIndex = i;
    }
    if (run.unseen) {
      result.seen += 1;
      result.unseen.push(i);
      if (run.peakSeen === 0) result.clean += 1;
    }
  }
  return result;
}

/** The whole campaign, one pass. */
export function proveAll() {
  return proveLevels(0, LEVEL_COUNT);
}
