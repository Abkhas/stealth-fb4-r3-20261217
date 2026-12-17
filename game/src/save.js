// Saved progress: the medals earned per level and the best run of each, kept in localStorage.
// The store is a plain object so the same code runs in a browser or with none (tests, the bot).

import { SAVE_KEY } from './config.js';

function readStorage() {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function createSave(storage = readStorage()) {
  let data = { best: {}, medals: 0 };
  if (storage) {
    try {
      const raw = storage.getItem(SAVE_KEY);
      if (raw) data = { ...data, ...JSON.parse(raw) };
    } catch {
      // A broken or forbidden store starts fresh; progress lasts this visit only.
    }
  }
  const write = () => {
    if (!storage) return;
    try {
      storage.setItem(SAVE_KEY, JSON.stringify(data));
    } catch {
      // Storage full or off: the run still counts this visit.
    }
  };
  return {
    data,
    /** The best record of a level, or null. */
    bestOf(index) {
      return data.best[index] ?? null;
    },
    /** Keep a run if it beats the level's record; returns the updated medal count. */
    record(index, run) {
      const previous = data.best[index];
      const better = !previous || run.grade > previous.grade || (run.grade === previous.grade && run.time < previous.time);
      if (better) {
        if (!previous) data.medals += 1;
        data.best[index] = { grade: run.grade, time: run.time, peakSeen: run.peakSeen };
        write();
      }
      return data.medals;
    },
    medals() {
      return data.medals;
    },
    /** The furthest level reached, for "continue". */
    nextLevel() {
      const done = Object.keys(data.best).map(Number);
      return done.length === 0 ? 0 : Math.min(383, Math.max(...done) + 1);
    },
  };
}
