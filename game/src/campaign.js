// The campaign's arithmetic, in one place: 48 glasshouse rows of 8 stops make 384 levels,
// 3 medals each make 1,152, and every level has a stable index, name and seed.
import { GREENHOUSE, HOUSES } from './config.js';
import { levelSeed } from './random.js';

export const LEVEL_COUNT = GREENHOUSE.rows * GREENHOUSE.stopsPerRow;
export const MEDAL_COUNT = LEVEL_COUNT * GREENHOUSE.medalsPerLevel;

/** The level's index in the campaign, 0-based, from its row and stop. */
export function levelIndex(row, stop) {
  return row * GREENHOUSE.stopsPerRow + stop;
}

/** The row and stop of a campaign index. */
export function levelPlace(index) {
  return { row: Math.floor(index / GREENHOUSE.stopsPerRow), stop: index % GREENHOUSE.stopsPerRow };
}

/** The house (row) name of a level: twelve named glasshouses cycled over the 48 rows. */
export function houseName(row) {
  return HOUSES[row % HOUSES.length];
}

/** The level's display name: house plus stop. */
export function levelName(index) {
  const { row, stop } = levelPlace(index);
  return `${houseName(row)} · Stop ${stop + 1}`;
}

/** The seed a level's layout is generated from. */
export function seedOf(index) {
  const { row, stop } = levelPlace(index);
  return levelSeed(row, stop);
}

/** How hard a level is, 0..1, from its place in the campaign. */
export function difficultyOf(index) {
  const { row, stop } = levelPlace(index);
  return Math.min(1, (row + stop / GREENHOUSE.stopsPerRow) / (GREENHOUSE.rows - 1));
}

/** The campaign index a level shown in the almanac page starts at. */
export function pageStart(page, perPage = 8) {
  return page * perPage;
}
