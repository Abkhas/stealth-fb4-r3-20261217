// The two menu screens beside the bed: the TITLE (name, long subtitle, START / CONTINUE /
// ALMANAC) and the ALMANAC (the campaign as pages of stops with the saved medals). Both are
// drawn on the same canvas as the game, so they screenshot the same way.
import { FONT, LAYOUT, PALETTE } from './config.js';
import { LEVEL_COUNT, MEDAL_COUNT, houseName, levelName, pageStart } from './campaign.js';
import { GRADES } from './scoring.js';

export const TITLE_LINE = 'A rainy-glass stealth heist: leaf shadow hides you, wet lanes hear every step, and the rear door takes only the jewel crate';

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

function text(ctx, str, x, y, { size = 14, color = PALETTE.text, weight = 600, align = 'left', base = 'middle', wrap = 0 } = {}) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = base;
  if (!wrap) {
    ctx.fillText(str, x, y);
    return;
  }
  const words = str.split(' ');
  let line = '';
  let yy = y;
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width > wrap && line) {
      ctx.fillText(line, x, yy);
      yy += size + 6;
      line = word;
    } else line = next;
  }
  ctx.fillText(line, x, yy);
}

/** The title screen. */
export function drawTitle(ctx, save) {
  ctx.fillStyle = PALETTE.backdrop;
  ctx.fillRect(0, 0, 1280, 720);
  // A glasshouse silhouette: glass ribs and a few leaves.
  ctx.strokeStyle = 'rgba(90, 168, 111, 0.25)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 9; i += 1) {
    ctx.beginPath();
    ctx.arc(640, 330, 260 + i * 34, Math.PI, 0);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(45, 107, 70, 0.35)';
  for (let i = 0; i < 12; i += 1) {
    ctx.beginPath();
    ctx.ellipse(120 + i * 100, 560 - (i % 3) * 20, 36, 16, i, 0, Math.PI * 2);
    ctx.fill();
  }
  text(ctx, 'LEAP OF THE GLASSHOUSE', 640, 250, { size: 56, weight: 900, align: 'center' });
  text(ctx, TITLE_LINE, 640, 330, { size: 16, color: PALETTE.muted, weight: 600, align: 'center', wrap: 780 });
  const items = ['START', save.medals() > 0 ? 'CONTINUE' : null, 'ALMANAC'].filter(Boolean);
  items.forEach((item, i) => {
    const x = 640 - (items.length * 190) / 2 + i * 190 + 95;
    roundRect(ctx, x - 85, 410 + 0, 170, 44, 22);
    ctx.fillStyle = i === 0 ? PALETTE.exit : PALETTE.panel;
    ctx.fill();
    ctx.strokeStyle = i === 0 ? '#b6ffcf' : PALETTE.panelLine;
    ctx.lineWidth = 2;
    ctx.stroke();
    text(ctx, item, x, 432, { size: 15, weight: 800, align: 'center', color: i === 0 ? '#06240f' : PALETTE.text });
  });
  text(ctx, 'ENTER start  ·  ← → almanac page  ·  ↑ ↓ pick a stop  ·  Enter play', 640, 500, { size: 12, color: PALETTE.muted, align: 'center' });
  text(ctx, `${LEVEL_COUNT} levels  ·  ${MEDAL_COUNT} medals  ·  progress saved in this browser`, 640, 540, { size: 12, color: PALETTE.muted, align: 'center' });
}

/** The almanac: a page of 8 stops with grades; `selected` marks the cursor's stop. */
export function drawAlmanac(ctx, save, page, selected = page * 8) {
  ctx.fillStyle = PALETTE.backdrop;
  ctx.fillRect(0, 0, 1280, 720);
  text(ctx, 'ALMANAC', 40, 54, { size: 30, weight: 900 });
  text(ctx, `${LEVEL_COUNT} levels in ${LEVEL_COUNT / 8} pages  ·  ${save.medals()} / ${MEDAL_COUNT} medals earned  ·  ← → page, ↑ ↓ pick, Enter play, Esc back`, 40, 88, { size: 12, color: PALETTE.muted });
  text(ctx, `cursor: ${String(selected + 1).padStart(3, '0')} ${levelName(selected)}`, 40, 720 - 20, { size: 11, color: PALETTE.player, weight: 700 });
  const start = pageStart(page);
  for (let i = 0; i < 8; i += 1) {
    const index = (start + i) % LEVEL_COUNT;
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = 40 + col * 600;
    const y = 130 + row * 120;
    const best = save.bestOf(index);
    roundRect(ctx, x, y, 570, 104, 12);
    ctx.fillStyle = PALETTE.panel;
    ctx.fill();
    ctx.strokeStyle = index === selected ? PALETTE.player : PALETTE.panelLine;
    ctx.lineWidth = index === selected ? 2.5 : 1.5;
    ctx.stroke();
    text(ctx, `${String(index + 1).padStart(3, '0')}  ${levelName(index)}`, x + 18, y + 28, { size: 16, weight: 800 });
    text(ctx, houseName(Math.floor(index / 8)), x + 18, y + 52, { size: 11, color: PALETTE.muted });
    const grade = best ? best.grade : null;
    text(ctx, grade ? `GRADE ${grade}  ·  best ${best.time.toFixed(1)} s` : 'unplayed', x + 18, y + 78, { size: 12, color: grade ? PALETTE.text : PALETTE.muted, weight: 700 });
    // Three medal slots: filled in the grade's order.
    for (let m = 0; m < 3; m += 1) {
      const mx = x + 450 + m * 34;
      ctx.beginPath();
      ctx.arc(mx, y + 52, 12, 0, Math.PI * 2);
      ctx.fillStyle = best && GRADES.indexOf(best.grade) <= m ? (m === 0 ? '#ffd166' : m === 1 ? '#c9d4dc' : '#c88a5a') : '#243b30';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.15)';
      ctx.stroke();
    }
  }
  roundRect(ctx, 40, 620, 1200, 60, 12);
  ctx.fillStyle = PALETTE.panel;
  ctx.fill();
  text(ctx, 'Every stop is the same glasshouse with its own seed: cover, four keepers, the shade clock and the jewel crate. The rear door takes only the crate.', 60, 650, { size: 13, color: PALETTE.muted, wrap: 1160 });
}
