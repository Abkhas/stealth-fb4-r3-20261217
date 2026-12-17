// Draws the greenhouse bed: its frame, floor rows, the leaf-shadow band and its ghost, cover,
// the guards with their solid red vision cones and name pills, the jewel crate, the rear door
// and the player. Every shape is canvas primitives; the layout comes from the state.
import { BED, FONT, GUARD, LAYOUT, PALETTE, PLAYER } from './config.js';
import { conePolygon } from './vision.js';
import { bandAt } from './shade-band.js';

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

function pill(ctx, x, y, w, h, fill, border) {
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = fill;
  ctx.fill();
  if (border) {
    ctx.strokeStyle = border;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
}

/** The bed's floor and frame. */
function drawBed(ctx) {
  roundRect(ctx, BED.x - 10, BED.y - 10, BED.w + 20, BED.h + 20, 10);
  ctx.fillStyle = PALETTE.glass;
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelLine;
  ctx.lineWidth = 2;
  ctx.stroke();
  // Soil rows: thin horizontal lines, the glasshouse's beds.
  ctx.save();
  ctx.beginPath();
  ctx.rect(BED.x, BED.y, BED.w, BED.h);
  ctx.clip();
  ctx.fillStyle = PALETTE.soil;
  ctx.fillRect(BED.x, BED.y, BED.w, BED.h);
  ctx.strokeStyle = 'rgba(141, 176, 148, 0.10)';
  ctx.lineWidth = 1;
  for (let y = BED.y + 18; y < BED.y + BED.h; y += 26) {
    ctx.beginPath();
    ctx.moveTo(BED.x, y);
    ctx.lineTo(BED.x + BED.w, y);
    ctx.stroke();
  }
  // Paths: two pale walkways crossing the beds.
  ctx.fillStyle = 'rgba(61, 74, 63, 0.7)';
  ctx.fillRect(BED.x, BED.y + BED.h * 0.44, BED.w, 40);
  ctx.fillRect(BED.x + BED.w * 0.3, BED.y, 34, BED.h);
  ctx.restore();
}

/** The shade band, and the dashed ghost of the next one. */
function drawShade(ctx, state) {
  const band = state.band;
  if (band.rect) {
    const r = band.rect;
    ctx.save();
    ctx.beginPath();
    ctx.rect(BED.x, BED.y, BED.w, BED.h);
    ctx.clip();
    ctx.fillStyle = 'rgba(12, 24, 40, 0.72)';
    ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.fillStyle = 'rgba(61, 127, 184, 0.10)';
    ctx.fillRect(r.x, r.y, r.w, r.h);
    // Leaf shadows: a scatter of soft leaf blobs inside the stripe.
    ctx.fillStyle = 'rgba(45, 107, 70, 0.28)';
    for (let i = 0; i < 14; i += 1) {
      const lx = r.x + ((i * 97) % Math.max(1, r.w));
      const ly = r.y + ((i * 53) % Math.max(1, r.h));
      ctx.beginPath();
      ctx.ellipse(lx, ly, 16 + (i % 4) * 6, 9 + (i % 3) * 4, (i * 0.7) % 3.14, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = PALETTE.shadeEdge;
    ctx.lineWidth = 2.5;
    ctx.strokeRect(r.x + 1, r.y + 1, r.w - 2, r.h - 2);
    ctx.restore();
    // The band's name, at its foot: a safe zone should say so.
    text(ctx, 'SHADE · SAFE BAND', r.x + r.w / 2, r.y + r.h - 14, { size: 10, color: PALETTE.shadeEdge, align: 'center', weight: 800 });
  }
  // The next stripe: dashed, thin, never on top of a guard or the crate.
  if (band.next) {
    const g = band.next;
    ctx.save();
    ctx.setLineDash([7, 6]);
    ctx.strokeStyle = 'rgba(61, 127, 184, 0.75)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.rect(BED.x, BED.y, BED.w, BED.h);
    ctx.clip();
    ctx.strokeRect(g.x + 2, g.y + 2, g.w - 4, g.h - 4);
    ctx.restore();
    text(ctx, `${Math.ceil(band.nextIn)} s`, g.x + g.w / 2, g.y + 16, { size: 12, color: PALETTE.shadeEdge, align: 'center' });
  }
}

function drawCover(ctx, cover) {
  const style = cover.style;
  const { x, y, w, h } = cover;
  roundRect(ctx, x, y, w, h, 5);
  ctx.fillStyle = style.fill;
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // A shape hint per kind, drawn with a couple of primitives.
  ctx.save();
  ctx.beginPath();
  ctx.rect(x + 2, y + 2, w - 4, h - 4);
  ctx.clip();
  ctx.strokeStyle = style.accent;
  ctx.fillStyle = style.accent;
  ctx.lineWidth = 1.5;
  const shape = style.shape;
  if (shape === 'fern' || shape === 'vine' || shape === 'moss' || shape === 'knot') {
    for (let i = 0; i < 5; i += 1) {
      const lx = x + 8 + ((i * 23) % Math.max(1, w - 16));
      const ly = y + 10 + ((i * 17) % Math.max(1, h - 20));
      ctx.beginPath();
      ctx.ellipse(lx, ly, 7, 3, i, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (shape === 'tank' || shape === 'pane' || shape === 'sail' || shape === 'frame') {
    ctx.strokeRect(x + 5, y + 5, w - 10, h - 10);
    ctx.beginPath();
    ctx.moveTo(x + 5, y + h / 2);
    ctx.lineTo(x + w - 5, y + h / 2);
    ctx.stroke();
  } else {
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.moveTo(x + 6, y + 8 + i * 10);
      ctx.lineTo(x + w - 6, y + 8 + i * 10);
      ctx.stroke();
    }
  }
  ctx.restore();
  // Label: only on the larger pieces, so the bed stays readable.
  if (w >= 58 && h >= 34) text(ctx, cover.kind, x + w / 2, y + h / 2, { size: 9, color: '#e8f0e8', align: 'center', weight: 700 });
}

function drawCone(ctx, guard) {
  const solid = guard.sees;
  const poly = conePolygon(guard.x, guard.y, guard.facing, GUARD.range, GUARD.halfAngle, guard.solids ?? [], 15);
  ctx.beginPath();
  ctx.moveTo(poly.apex.x, poly.apex.y);
  for (const p of poly.points) ctx.lineTo(p.x, p.y);
  ctx.closePath();
  ctx.fillStyle = solid ? 'rgba(224, 66, 50, 0.55)' : 'rgba(224, 66, 50, 0.38)';
  ctx.fill();
  ctx.strokeStyle = PALETTE.coneEdge;
  ctx.lineWidth = solid ? 2 : 1.25;
  ctx.stroke();
}

function drawGuard(ctx, guard) {
  // Cone under the guard, solid saturated red, never a pale ghost.
  drawCone(ctx, guard);
  ctx.beginPath();
  ctx.arc(guard.x, guard.y, GUARD.radius, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.guard;
  ctx.fill();
  ctx.strokeStyle = '#2a0e0a';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Facing tick: a short nose out of the circle.
  ctx.beginPath();
  ctx.moveTo(guard.x, guard.y);
  ctx.lineTo(guard.x + Math.cos(guard.facing) * (GUARD.radius + 6), guard.y + Math.sin(guard.facing) * (GUARD.radius + 6));
  ctx.strokeStyle = '#2a0e0a';
  ctx.lineWidth = 3;
  ctx.stroke();

  // The name pill beside the guard: state and timer or percent, "?" always a plain "?".
  const stateLabel = guard.mode === 'search'
    ? `? ${Math.max(0, guard.searchTimer).toFixed(1)}s`
    : guard.wary > 0
      ? `${Math.round(guard.wary)}%`
      : guard.sees
        ? '! seen'
        : 'patrol';
  const label = `${guard.name} ${stateLabel}`;
  ctx.font = `700 10px ${FONT}`;
  const w = ctx.measureText(label).width + 12;
  const px = Math.min(LAYOUT.field.x + LAYOUT.field.w - w - 4, guard.x + 16);
  const py = guard.y - 22;
  const fill = guard.sees ? 'rgba(214, 64, 47, 0.95)' : guard.wary > 0 ? 'rgba(240, 178, 59, 0.95)' : 'rgba(10, 20, 16, 0.85)';
  pill(ctx, px, py, w, 16, fill, 'rgba(255,255,255,0.18)');
  text(ctx, label, px + 6, py + 8, { size: 10, color: guard.wary > 0 && !guard.sees ? '#161008' : PALETTE.text, weight: 700 });
}

function drawCrate(ctx, state) {
  const { crate } = state.level;
  const taken = state.carrying;
  if (taken) return;
  const pulse = 0.6 + 0.4 * Math.sin(state.time * 4);
  ctx.save();
  ctx.shadowColor = PALETTE.case;
  ctx.shadowBlur = 14 + pulse * 10;
  roundRect(ctx, crate.x - 30, crate.y - 26, 60, 52, 6);
  ctx.fillStyle = PALETTE.case;
  ctx.fill();
  ctx.restore();
  roundRect(ctx, crate.x - 30, crate.y - 26, 60, 52, 6);
  ctx.strokeStyle = '#7a5a10';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  // The case's clasps.
  ctx.fillStyle = '#7a5a10';
  ctx.fillRect(crate.x - 18, crate.y - 4, 8, 8);
  ctx.fillRect(crate.x + 10, crate.y - 4, 8, 8);
  // The $ tag attached to the object, not floating apart from it.
  const tag = `$${state.level.crate.value}`;
  ctx.font = `800 12px ${FONT}`;
  const tw = ctx.measureText(tag).width + 14;
  pill(ctx, crate.x - tw / 2, crate.y + 28, tw, 18, '#1a1408', PALETTE.case);
  text(ctx, tag, crate.x, crate.y + 37, { size: 12, color: PALETTE.case, align: 'center', weight: 800 });
}

function drawExit(ctx, state) {
  const { exit } = state.level;
  const open = state.carrying;
  const w = 96;
  const h = 48;
  roundRect(ctx, exit.x - w / 2, exit.y - h / 2, w, h, 8);
  ctx.fillStyle = open ? PALETTE.exit : '#1e4a32';
  ctx.fill();
  ctx.strokeStyle = open ? '#b6ffcf' : '#3f8a5e';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  text(ctx, 'EXIT', exit.x, exit.y - 6, { size: 16, color: open ? '#06240f' : '#8fd0a6', align: 'center', weight: 900 });
  text(ctx, open ? 'REAR DOOR OPEN' : 'NEEDS THE CRATE', exit.x, exit.y + 13, { size: 9, color: open ? '#06240f' : '#5f9e78', align: 'center', weight: 700 });
}

function drawPlayer(ctx, state) {
  const p = state.player;
  // A soft ring shows cover state: green inside the band or behind cover, amber when seen.
  ctx.beginPath();
  ctx.arc(p.x, p.y, PLAYER.radius + 7, 0, Math.PI * 2);
  ctx.fillStyle = state.hiddenInBand ? 'rgba(70, 209, 122, 0.18)' : state.visibleBy ? 'rgba(224, 66, 50, 0.22)' : 'rgba(240, 169, 59, 0.16)';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(p.x, p.y, PLAYER.radius, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.player;
  ctx.fill();
  ctx.strokeStyle = '#241505';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Facing: a small hood point.
  ctx.beginPath();
  ctx.moveTo(p.x + Math.cos(p.facing) * (PLAYER.radius + 2), p.y + Math.sin(p.facing) * (PLAYER.radius + 2));
  ctx.lineTo(p.x + Math.cos(p.facing + 2.4) * 8, p.y + Math.sin(p.facing + 2.4) * 8);
  ctx.lineTo(p.x + Math.cos(p.facing - 2.4) * 8, p.y + Math.sin(p.facing - 2.4) * 8);
  ctx.closePath();
  ctx.fillStyle = '#241505';
  ctx.fill();
  if (p.carrying) text(ctx, '$', p.x, p.y - PLAYER.radius - 8, { size: 11, color: PALETTE.case, align: 'center', weight: 800 });
  if (state.hiddenInBand) text(ctx, 'HIDDEN', p.x, p.y + PLAYER.radius + 12, { size: 9, color: PALETTE.calm, align: 'center', weight: 800 });
}

/** The whole bed. */
export function drawField(ctx, state, solids) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(LAYOUT.field.x, LAYOUT.field.y, LAYOUT.field.w, LAYOUT.field.h);
  ctx.clip();
  drawBed(ctx);
  drawShade(ctx, state);
  for (const cover of state.level.covers) drawCover(ctx, cover);
  for (const guard of state.guards) {
    guard.solids = solids;
    drawGuard(ctx, guard);
  }
  drawCrate(ctx, state);
  drawExit(ctx, state);
  drawPlayer(ctx, state);
  ctx.restore();
  roundRect(ctx, LAYOUT.field.x, LAYOUT.field.y, LAYOUT.field.w, LAYOUT.field.h, 10);
  ctx.strokeStyle = PALETTE.panelLine;
  ctx.lineWidth = 2;
  ctx.stroke();
}
