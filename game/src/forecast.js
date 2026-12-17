// The rail's forecast: what the next seconds hold, as rows with a name, a price (or a time) and
// a reason. One function builds it from the live state, so the rail panel, the in-scene pill and
// the ghost all read from this and agree.
import { PRICE } from './config.js';
import { nextLegIn, nextTurnIn } from './patrols.js';

/**
 * Rows for the rail, best-first. `options` are the player's priced moves:
 * each is { label, price, at (seconds it becomes safe), why }.
 */
export function forecastRows(state) {
  const rows = [];
  const band = state.band;
  if (band.phase === 'shade') {
    rows.push({ label: 'SHADE OPEN', value: `${band.remaining.toFixed(1)} s left`, tone: 'good', why: `next band in ${band.nextIn.toFixed(1)} s` });
  } else {
    rows.push({ label: 'LIGHT OPEN', value: `${band.remaining.toFixed(1)} s`, tone: 'warn', why: 'every lane is exposed until the leaf shadow returns' });
  }

  // The nearest guard's next moves, priced in seconds.
  const nearest = [...state.guards].sort((a, b) => Math.hypot(a.x - state.player.x, a.y - state.player.y) - Math.hypot(b.x - state.player.x, b.y - state.player.y))[0];
  if (nearest) {
    const leg = nextLegIn(nearest.patrol, nearest.patrolTime);
    const turn = nextTurnIn(nearest.patrol, nearest.patrolTime);
    rows.push({
      label: `${nearest.name.toUpperCase()} ${leg > 0.2 ? 'TURNS' : 'WALKS'}`,
      value: leg > 0.2 ? `${leg.toFixed(1)} s` : `leg ${turn.toFixed(1)} s`,
      tone: 'warn',
      why: nearest.mode === 'search' ? 'searching a noise' : `route ${nearest.role}`,
    });
  }

  const distCrate = Math.hypot(state.player.x - state.level.crate.x, state.player.y - state.level.crate.y);
  if (!state.carrying) {
    rows.push({ label: 'CRATE', value: distCrate < 46 ? 'IN REACH · E' : `${Math.round(distCrate)} px`, tone: distCrate < 46 ? 'good' : 'plain', why: `$${state.level.crate.value} take` });
  } else {
    const distExit = Math.hypot(state.player.x - state.level.exit.x, state.player.y - state.level.exit.y);
    rows.push({ label: 'REAR DOOR', value: `${Math.round(distExit)} px`, tone: distExit < 40 ? 'good' : 'plain', why: 'the only way out with the crate' });
  }

  // The priced next moves: every one costs crowns, none is free.
  rows.push({ label: 'WAIT HERE', value: `${PRICE.waitToll} cr`, tone: 'plain', why: `toll rises ${PRICE.waitTollStep} cr each wait` });
  rows.push({ label: 'DASH', value: `${PRICE.dash} cr`, tone: 'plain', why: '2 s of speed, heard 2 tiles' });
  if (state.coins > 0) rows.push({ label: 'THROW COIN', value: `${PRICE.coinNoise} cr`, tone: 'plain', why: `noise draws a keeper, ${state.coins} left` });
  if (state.clockPause <= 0) rows.push({ label: 'PULL BRAKE CORD', value: `${PRICE.brakeCord} cr`, tone: 'plain', why: 'holds the sun 6 s, keepers turn to it' });
  return rows;
}
