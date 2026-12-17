// Draws everything around the bed: the header, the headline, the in-scene countdown pill, the
// right rail (NEXT MOVE / FORECAST / WATCH), the NEAR MISS strip, the footer arithmetic and the
// controls line. All numbers come from the state and the campaign's counts.
import { FONT, GREENHOUSE, LAYOUT, PALETTE } from './config.js';
import { LEVEL_COUNT, MEDAL_COUNT, levelName } from './campaign.js';
import { COVER_KINDS } from './config.js';
import { forecastRows } from './forecast.js';
import { readWary } from './game-state.js';

function roundRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function text(ctx, str, x, y, { size = 12, color = PALETTE.text, weight = 600, align = 'left', base = 'middle' } = {}) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = base;
  ctx.fillText(str, x, y);
}

function panel(ctx, r) {
  roundRect(ctx, r.x, r.y, r.w, r.h, 8);
  ctx.fillStyle = PALETTE.panel;
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelLine;
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

/** The header: game name, level, take, crowns, medals, and the WARY lamp. */
function drawHeader(ctx, state, save) {
  const r = LAYOUT.header;
  ctx.fillStyle = '#0f1d16';
  ctx.fillRect(r.x, r.y, r.w, r.h);
  text(ctx, 'LEAP OF THE GLASSHOUSE', 20, 27, { size: 16, weight: 800 });
  text(ctx, state.level.name, 20 + 218, 27, { size: 12, color: PALETTE.muted, weight: 600 });
  const right = r.x + r.w - 20;
  text(ctx, `MEDALS ${save.medals()} / ${MEDAL_COUNT}`, right, 27, { size: 11, color: PALETTE.muted, weight: 700, align: 'right' });
  text(ctx, `CROWNS ${state.crowns}`, right - 150, 27, { size: 11, color: PALETTE.case, weight: 700, align: 'right' });
  text(ctx, state.carrying ? `TAKE $${state.take}` : 'TAKE $0', right - 260, 27, { size: 11, color: state.carrying ? PALETTE.case : PALETTE.muted, weight: 700, align: 'right' });
  // The WARY lamp: green calm, amber wary, red alarm, with the recovery number.
  const wary = readWary(state);
  const lampColor = wary.wary >= 100 ? PALETTE.alarm : wary.wary > 0 ? PALETTE.wary : PALETTE.calm;
  ctx.beginPath();
  ctx.arc(right - 330, 27, 7, 0, Math.PI * 2);
  ctx.fillStyle = lampColor;
  ctx.fill();
}

/** The one-line headline: the decision, its seconds and the money it costs. */
function drawHeadline(ctx, state) {
  const r = LAYOUT.headline;
  const band = state.band;
  const seconds = Math.max(0.1, band.remaining);
  const loss = state.level.crate.value;
  let decision;
  if (band.phase === 'shade') decision = 'STAY IN THE BAND';
  else if (state.visibleBy) decision = 'BREAK THE SIGHTLINE';
  else decision = 'CROSS NOW';
  const line = `${decision} IN ${seconds.toFixed(1)} s — or the station light takes the $${loss} case`;
  text(ctx, line, r.x + 4, r.y + 16, { size: 24, weight: 800 });
  // The outcome of the other branch, priced under the line, small.
  text(ctx, band.phase === 'shade' ? `the band closes in ${seconds.toFixed(1)} s; next opens in ${band.nextIn.toFixed(1)} s` : `the band opens in ${seconds.toFixed(1)} s at the marked stripe`, r.x + 6, r.y + 34, { size: 11, color: PALETTE.muted, weight: 600 });
}

/** The in-scene countdown pill, inside the bed's top-right corner. */
function drawScenePill(ctx, state) {
  const band = state.band;
  const label = band.phase === 'shade' ? `SHADE ${band.remaining.toFixed(1)}s` : `LIGHT ${band.remaining.toFixed(1)}s`;
  ctx.font = `800 12px ${FONT}`;
  const w = ctx.measureText(label).width + 22;
  const x = LAYOUT.field.x + LAYOUT.field.w - w - 12;
  const y = LAYOUT.field.y + 10;
  roundRect(ctx, x, y, w, 22, 11);
  ctx.fillStyle = band.phase === 'shade' ? 'rgba(14,26,38,0.9)' : 'rgba(58, 46, 18, 0.9)';
  ctx.fill();
  ctx.strokeStyle = band.phase === 'shade' ? PALETTE.shadeEdge : '#d8b45a';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x + 12, y + 11, 4, 0, Math.PI * 2);
  ctx.fillStyle = band.phase === 'shade' ? PALETTE.shadeEdge : '#f0c860';
  ctx.fill();
  text(ctx, label, x + 22, y + 11, { size: 12, weight: 800, color: band.phase === 'shade' ? '#bcd9f0' : '#f5dc9a' });
}

/** The right rail: NEXT MOVE (priced), FORECAST, WATCH. */
function drawRail(ctx, state) {
  const r = LAYOUT.rail;
  panel(ctx, r);
  let y = r.y + 14;
  text(ctx, 'NEXT MOVE', r.x + 14, y, { size: 12, color: PALETTE.muted, weight: 800 });
  text(ctx, 'every choice is priced', r.x + r.w - 14, y, { size: 10, color: PALETTE.muted, weight: 600, align: 'right' });
  y += 14;
  const rows = forecastRows(state);
  const moveRows = rows.filter((row) => row.value.includes('cr'));
  const forecast = rows.filter((row) => !row.value.includes('cr') && row.label !== 'WATCH');
  for (const row of moveRows) {
    roundRect(ctx, r.x + 10, y, r.w - 20, 23, 6);
    ctx.fillStyle = '#122019';
    ctx.fill();
    text(ctx, row.label, r.x + 20, y + 12, { size: 11, weight: 800 });
    text(ctx, row.value, r.x + r.w - 20, y + 12, { size: 12, weight: 800, color: PALETTE.case, align: 'right' });
    y += 26;
  }
  y += 4;
  text(ctx, 'FORECAST', r.x + 14, y, { size: 12, color: PALETTE.muted, weight: 800 });
  y += 15;
  // The big seconds: the clock's most important number.
  const band = state.band;
  const big = Math.max(0.1, band.remaining);
  text(ctx, band.phase === 'shade' ? 'SHADE HOLDS' : 'LIGHT HOLDS', r.x + 14, y + 6, { size: 10, color: PALETTE.muted, weight: 700 });
  text(ctx, `${big.toFixed(1)} s`, r.x + r.w - 14, y + 12, { size: 24, weight: 900, color: band.phase === 'shade' ? PALETTE.shadeEdge : '#f0c860', align: 'right' });
  y += 32;
  for (const row of forecast.slice(0, 3)) {
    text(ctx, row.label, r.x + 14, y, { size: 10, color: row.tone === 'good' ? PALETTE.calm : row.tone === 'warn' ? PALETTE.wary : PALETTE.text, weight: 800 });
    text(ctx, row.value, r.x + r.w - 14, y, { size: 10, color: PALETTE.muted, weight: 700, align: 'right' });
    y += 16;
  }
  y += 3;
  text(ctx, 'WATCH', r.x + 14, y, { size: 12, color: PALETTE.muted, weight: 800 });
  y += 13;
  const wary = readWary(state);
  // The WARY meter with recovery numbers.
  roundRect(ctx, r.x + 14, y, r.w - 28, 12, 6);
  ctx.fillStyle = '#0c1712';
  ctx.fill();
  const frac = Math.min(1, wary.wary / 100);
  if (frac > 0) {
    roundRect(ctx, r.x + 14, y, Math.max(12, (r.w - 28) * frac), 12, 6);
    ctx.fillStyle = frac > 0.66 ? PALETTE.alarm : frac > 0.33 ? PALETTE.wary : PALETTE.calm;
    ctx.fill();
  }
  y += 20;
  const recovery = wary.wary > 0
    ? `wary cools ${Math.round(wary.wary)}% -> 0% in ${wary.cool.toFixed(1)} s`
    : 'wary cools 100% -> 0% in 3.3 s';
  text(ctx, recovery, r.x + 14, y, { size: 10, color: PALETTE.muted, weight: 600 });
  y += 15;
  const watch = wary.who ? `${wary.who.name}: ${wary.who.mode === 'search' ? 'searching, ' + Math.max(0, wary.who.searchTimer).toFixed(1) + ' s left' : Math.round(wary.who.wary) + '% interest'}` : 'all four keepers on route';
  text(ctx, watch, r.x + 14, y, { size: 10, color: PALETTE.text, weight: 700 });
  y += 15;
  // The audio cue: text, because a sound is also something heard.
  text(ctx, `♪ ${state.cue || 'conductor’s keys jingle · heard, not seen'}`, r.x + 14, y, { size: 10, color: PALETTE.muted, weight: 600 });
}

/** The NEAR MISS strip: numbers when a sight was broken, a quiet line otherwise. */
function drawNearMiss(ctx, state) {
  const r = LAYOUT.nearMiss;
  ctx.fillStyle = '#101c16';
  ctx.fillRect(r.x, r.y, r.w, r.h);
  text(ctx, 'NEAR MISS', 20, r.y + r.h / 2, { size: 11, color: PALETTE.muted, weight: 800 });
  const nm = state.nearMiss;
  if (nm) {
    text(ctx, `${nm.who} saw you at ${Math.round(nm.was)}%  ·  hidden again  ·  cools to ${Math.round(nm.now)}% in ${nm.cool.toFixed(1)} s  ·  no alarm`, 116, r.y + r.h / 2, { size: 12, color: PALETTE.wary, weight: 700 });
  } else {
    text(ctx, 'none yet  ·  a broken sight shows here with its numbers', 116, r.y + r.h / 2, { size: 12, color: PALETTE.muted, weight: 600 });
  }
}

/** The footer arithmetic line: every count from the campaign, and the bot's proof. */
function drawFooter(ctx, state, proof) {
  const r = LAYOUT.footer;
  ctx.fillStyle = '#0f1d16';
  ctx.fillRect(r.x, r.y, r.w, r.h);
  const line = `${GREENHOUSE.rows} CARRIAGES x ${GREENHOUSE.stopsPerRow} STOPS = ${LEVEL_COUNT} LEVELS · ${MEDAL_COUNT} MEDALS · ${COVER_KINDS.length} COVER KINDS · BOT ${proof.seen}/${LEVEL_COUNT} UNSEEN · WORST PEAK ${proof.worst}%`;
  text(ctx, line, 20, r.y + r.h / 2, { size: 11, color: PALETTE.muted, weight: 700 });
  text(ctx, 'DO NOT SUBMIT', r.x + r.w - 20, r.y + r.h / 2, { size: 11, color: PALETTE.alarm, weight: 800, align: 'right' });
}

function drawControls(ctx) {
  const r = LAYOUT.controls;
  text(ctx, 'WASD / arrows move  ·  Ctrl sneak  ·  Shift dash  ·  E take  ·  Q coin  ·  F brake  ·  P pause  ·  R retry  ·  N next', 20, r.y + r.h / 2, { size: 10, color: PALETTE.muted, weight: 600 });
}

/** The thin route strip at the very bottom: the campaign's row and stop, as nodes. */
function drawRoute(ctx, state) {
  const r = LAYOUT.route;
  const total = 8;
  const stop = state.level.index % total;
  const row = Math.floor(state.level.index / total);
  const w = 14;
  const gap = 6;
  const startX = 20;
  text(ctx, `ROW ${row + 1}`, startX, r.y + r.h / 2, { size: 9, color: PALETTE.muted, weight: 700 });
  for (let i = 0; i < total; i += 1) {
    const x = startX + 58 + i * (w + gap);
    roundRect(ctx, x, r.y + 5, w, 8, 4);
    ctx.fillStyle = i === stop ? PALETTE.player : i < stop ? PALETTE.panelLine : '#1a2a22';
    ctx.fill();
  }
  text(ctx, levelName(state.level.index), startX + 58 + total * (w + gap) + 10, r.y + r.h / 2, { size: 9, color: PALETTE.muted, weight: 600 });
}

export function drawHud(ctx, state, save, proof) {
  drawHeader(ctx, state, save);
  drawHeadline(ctx, state);
  drawRail(ctx, state);
  drawNearMiss(ctx, state);
  drawFooter(ctx, state, proof);
  drawControls(ctx);
  drawRoute(ctx, state);
  drawScenePill(ctx, state);
}
