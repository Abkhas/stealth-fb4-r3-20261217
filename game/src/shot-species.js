// The screenshot species: the compositions the shot stager names, each a small recipe of
// state (where the player stands, what the clock shows, which overlay is open). The stager plays
// them on the real game, so a screenshot is the game in a chosen moment, never a mock-up.

export const SPECIES = {
  // The cover: the bed with the shade band open, guards' cones broad, a near miss in the strip.
  cover: { level: 137, seconds: 10.6, at: 'mid', bandWanted: 'shade', overlay: null, nearMiss: true },
  // A crossing moment: dash priced, crate in reach, guard turned.
  crossing: { level: 137, seconds: 16.2, at: 'crate', bandWanted: 'open', overlay: null },
  // The grade ledger after an escape.
  ledger: { level: 137, seconds: 22.0, at: 'exit', bandWanted: 'any', overlay: 'ledger' },
  // The almanac page.
  almanac: { level: 137, seconds: 0.5, at: 'start', bandWanted: 'any', overlay: 'almanac' },
};
