// SUNSPROUT render: every pixel the game shows — garden beds, crops at
// five growth stages, HUD, seed + harvest panels, season calendar, screens.
import {
  VIEW_W, VIEW_H, COLS, ROWS, CROPS, SEASONS, DAYS_PER_SEASON, TOTAL_DAYS,
  seasonOfDay, dayInSeason, inSeason, sellValue, gradeFor,
} from './config.js';
import { plotStage, isReady, basketValue, basketCount, dayProgress, seasonIndex } from './state.js';

export const LAYOUT = {
  topBar: { x: 0, y: 0, w: VIEW_W, h: 56 },
  calendar: { x: 124, y: 60, w: 1144, h: 34 },
  left: { x: 8, y: 102, w: 198, h: 610 },
  garden: { x: 218, y: 102, w: 844, h: 538 },
  right: { x: 1074, y: 102, w: 198, h: 610 },
  bottom: { x: 218, y: 648, w: 844, h: 64 },
};

const CELL_W = LAYOUT.garden.w / COLS;
const CELL_H = LAYOUT.garden.h / ROWS;

export function plotRect(index) {
  const col = index % COLS;
  const row = Math.floor(index / COLS);
  return {
    x: LAYOUT.garden.x + col * CELL_W + 4,
    y: LAYOUT.garden.y + row * CELL_H + 4,
    w: CELL_W - 8,
    h: CELL_H - 8,
  };
}

export function seedCardRect(i) {
  return { x: LAYOUT.left.x + 6, y: 132 + i * 66, w: LAYOUT.left.w - 12, h: 60 };
}
export function toolCardRect(kind) {
  return { x: LAYOUT.left.x + 6, y: kind === 'hand' ? 490 : 556, w: LAYOUT.left.w - 12, h: 58 };
}
export function sellButtonRect() {
  return { x: LAYOUT.right.x + 6, y: 368, w: LAYOUT.right.w - 12, h: 36 };
}
export function endDayButtonRect() {
  return { x: LAYOUT.right.x + 6, y: 652, w: LAYOUT.right.w - 12, h: 48 };
}
export function plotIndexAt(x, y) {
  if (x < LAYOUT.garden.x || x >= LAYOUT.garden.x + LAYOUT.garden.w) return -1;
  if (y < LAYOUT.garden.y || y >= LAYOUT.garden.y + LAYOUT.garden.h) return -1;
  const col = Math.floor((x - LAYOUT.garden.x) / CELL_W);
  const row = Math.floor((y - LAYOUT.garden.y) / CELL_H);
  return row * COLS + col;
}

function inRect(x, y, r) {
  return x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function leaf(ctx, x, y, len, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(len / 2, 0, len / 2, len / 4.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// ---- one crop, drawn from its stage: seed, sprout, growing, mature, ready ----
export function drawCrop(ctx, crop, stage, x, y, s, t) {
  const base = y + 34 * s;
  ctx.save();
  ctx.translate(x, base);
  ctx.scale(s, s);
  if (stage === 0) {
    // Freshly sown: a little mound with two seed leaves.
    ctx.fillStyle = '#5a3d24';
    ctx.beginPath();
    ctx.ellipse(0, 0, 16, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = crop.leaf;
    ctx.beginPath();
    ctx.ellipse(-5, -5, 6, 3, -0.5, 0, Math.PI * 2);
    ctx.ellipse(5, -5, 6, 3, 0.5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    const height = [0, 32, 48, 58, 62][stage] * (crop.id === 'corn' ? 1.35 : 1);
    const sway = Math.sin(t * 1.4 + x * 0.05) * 1.5;
    // Stem.
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(sway, -height * 0.6, sway * 1.6, -height);
    ctx.stroke();
    // Leaves, more of them as the plant grows.
    const leaves = stage + 1;
    for (let i = 0; i < leaves; i++) {
      const a = -0.9 + (i / Math.max(1, leaves - 1)) * 1.8;
      const ly = -height * (0.35 + 0.55 * (i / leaves));
      leaf(ctx, sway * (ly / -height || 0), ly, 20 + stage * 3, a, crop.leaf);
    }
    if (stage >= 3) {
      // Buds: pale fruit that has not ripened yet.
      ctx.fillStyle = crop.fruitDark;
      ctx.globalAlpha = 0.55;
      ctx.beginPath();
      ctx.arc(-12, -height * 0.55, 5, 0, Math.PI * 2);
      ctx.arc(12, -height * 0.7, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    if (stage === 4) {
      // Ripe fruit, drawn per crop so each is recognisable at a glance.
      ctx.fillStyle = crop.fruit;
      if (crop.id === 'pumpkin') {
        ctx.beginPath();
        ctx.ellipse(0, -6, 22, 16, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = crop.fruitDark;
        ctx.beginPath();
        ctx.ellipse(-7, -8, 8, 12, 0.2, 0, Math.PI * 2);
        ctx.ellipse(7, -8, 8, 12, -0.2, 0, Math.PI * 2);
        ctx.fill();
      } else if (crop.id === 'corn') {
        ctx.fillStyle = crop.fruit;
        ctx.beginPath();
        ctx.ellipse(10, -height * 0.62, 8, 18, 0.25, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = crop.fruitDark;
        ctx.beginPath();
        ctx.ellipse(10, -height * 0.62, 3, 14, 0.25, 0, Math.PI * 2);
        ctx.fill();
      } else if (crop.id === 'pea') {
        ctx.fillStyle = crop.fruit;
        ctx.beginPath();
        ctx.ellipse(-10, -height * 0.5, 5, 11, -0.3, 0, Math.PI * 2);
        ctx.ellipse(11, -height * 0.62, 5, 11, 0.3, 0, Math.PI * 2);
        ctx.ellipse(0, -height * 0.4, 5, 11, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (crop.id === 'berry') {
        ctx.fillStyle = crop.fruit;
        for (const [dx, dy] of [[-11, -30], [10, -38], [0, -26], [-4, -44], [14, -24]]) {
          ctx.beginPath();
          ctx.arc(dx, dy, 5.5, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        // tomato: a cluster of round red fruit.
        ctx.fillStyle = crop.fruit;
        for (const [dx, dy, r] of [[-13, -30, 8], [12, -38, 8], [0, -46, 8], [-3, -24, 7]]) {
          ctx.beginPath();
          ctx.arc(dx, dy, r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = crop.fruitDark;
        ctx.beginPath();
        ctx.arc(-13, -30, 3, 0, Math.PI * 2);
        ctx.arc(12, -38, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  ctx.restore();
}

// ---- the watering can, drawn at the pointer when it is the active tool ----
export function drawCan(ctx, x, y, s, t, pouring) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  // Handle.
  ctx.strokeStyle = '#3d6b8e';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(6, -14, 12, Math.PI * 0.9, Math.PI * 1.9);
  ctx.stroke();
  // Body.
  ctx.fillStyle = '#5b9bc4';
  ctx.beginPath();
  ctx.moveTo(-16, -26);
  ctx.lineTo(14, -26);
  ctx.lineTo(18, 2);
  ctx.lineTo(-12, 2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#7ab5d9';
  ctx.fillRect(-16, -26, 30, 7);
  // Spout.
  ctx.strokeStyle = '#4a8ab5';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(14, -20);
  ctx.lineTo(30, -30);
  ctx.stroke();
  ctx.fillStyle = '#4a8ab5';
  ctx.beginPath();
  ctx.arc(32, -31, 4, 0, Math.PI * 2);
  ctx.fill();
  if (pouring) {
    // Falling droplets under the spout.
    ctx.fillStyle = '#7ec8f0';
    for (let i = 0; i < 4; i++) {
      const dy = ((t * 90 + i * 14) % 56) + 4;
      ctx.globalAlpha = 1 - dy / 60;
      ctx.beginPath();
      ctx.arc(32 + (i % 2) * 4 - 2, -24 + dy, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

function drawHand(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#fff';
  ctx.strokeStyle = '#8a6d3b';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#8a6d3b';
  ctx.font = 'bold 13px Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('✋', 0, 1);
  ctx.restore();
}

function drawSeedIcon(ctx, crop, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = crop.fruit;
  ctx.beginPath();
  ctx.arc(0, 0, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = crop.leaf;
  ctx.beginPath();
  ctx.ellipse(-4, -6, 5, 2.5, -0.6, 0, Math.PI * 2);
  ctx.ellipse(4, -6, 5, 2.5, 0.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// ---- HUD pieces ----

function drawTopBar(ctx, state) {
  const season = SEASONS[seasonIndex(state)];
  ctx.fillStyle = '#2e4a2a';
  ctx.fillRect(0, 0, VIEW_W, 56);
  ctx.fillStyle = '#fff8e7';
  ctx.font = 'bold 26px Verdana, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('🌱 SUNSPROUT', 14, 29);
  ctx.font = 'bold 20px Verdana, sans-serif';
  ctx.fillStyle = '#ffd94d';
  ctx.fillText(`🪙 ${state.coins}`, 250, 29);
  ctx.fillStyle = '#fff8e7';
  ctx.fillText(`SCORE ${state.score}`, 400, 29);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#fff8e7';
  ctx.fillText(`Day ${state.day} / ${TOTAL_DAYS}  ·  ${season.name}`, 1080, 22);
  ctx.font = '16px Verdana, sans-serif';
  ctx.fillStyle = state.weather === 'rain' ? '#9fd8ff' : '#ffd94d';
  ctx.fillText(state.weather === 'rain' ? '🌧 Rain — beds watered free' : '☀ Sunny', 1080, 42);
  ctx.textAlign = 'left';
}

function drawCalendar(ctx, state) {
  const cal = LAYOUT.calendar;
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  rr(ctx, 8, 58, VIEW_W - 16, 38, 8);
  ctx.fill();
  ctx.fillStyle = '#4a3b28';
  ctx.font = 'bold 12px Verdana, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('SEASON', 16, 70);
  ctx.fillText('CALENDAR', 16, 86);
  const cellW = cal.w / TOTAL_DAYS;
  for (let d = 1; d <= TOTAL_DAYS; d++) {
    const s = seasonOfDay(d);
    const x = cal.x + (d - 1) * cellW;
    ctx.fillStyle = SEASONS[s].accent;
    ctx.globalAlpha = d === state.day ? 1 : 0.45;
    rr(ctx, x + 1, cal.y + 3, cellW - 2, cal.h - 6, 4);
    ctx.fill();
    ctx.globalAlpha = 1;
    if (d === state.day) {
      ctx.strokeStyle = '#2e4a2a';
      ctx.lineWidth = 3;
      rr(ctx, x + 1, cal.y + 3, cellW - 2, cal.h - 6, 4);
      ctx.stroke();
    }
    ctx.fillStyle = '#2e2e2e';
    ctx.font = 'bold 12px Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(d), x + cellW / 2, cal.y + cal.h / 2);
  }
  ctx.textAlign = 'left';
}

function drawLeftPanel(ctx, state) {
  const p = LAYOUT.left;
  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  rr(ctx, p.x, p.y, p.w, p.h, 10);
  ctx.fill();
  ctx.fillStyle = '#2e4a2a';
  ctx.font = 'bold 15px Verdana, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('🌱 SEED INVENTORY', p.x + 10, 118);
  for (let i = 0; i < CROPS.length; i++) {
    const crop = CROPS[i];
    const r = seedCardRect(i);
    const active = state.toolSeed && state.seedPick === i;
    ctx.fillStyle = active ? '#ffe9a8' : '#f4eeda';
    rr(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.fill();
    if (active) {
      ctx.strokeStyle = '#e8a100';
      ctx.lineWidth = 3;
      rr(ctx, r.x, r.y, r.w, r.h, 8);
      ctx.stroke();
    }
    drawSeedIcon(ctx, crop, r.x + 22, r.y + 22, 1.4);
    ctx.fillStyle = '#2e2e2e';
    ctx.font = 'bold 14px Verdana, sans-serif';
    ctx.fillText(crop.name, r.x + 42, r.y + 16);
    ctx.font = '12px Verdana, sans-serif';
    ctx.fillStyle = '#6a5a44';
    const seasonTag = crop.season === -1 ? 'any season' : SEASONS[crop.season].name;
    const tag = inSeason(crop, state.day) ? `★ ${seasonTag}` : seasonTag;
    ctx.fillText(`${tag} · ${crop.growDays}d`, r.x + 42, r.y + 34);
    ctx.font = 'bold 13px Verdana, sans-serif';
    ctx.fillStyle = '#2e4a2a';
    ctx.textAlign = 'right';
    ctx.fillText(`x${state.seeds[crop.id]}`, r.x + r.w - 10, r.y + 16);
    ctx.fillStyle = '#8a6d1f';
    ctx.fillText(`$${crop.seedPrice}`, r.x + r.w - 10, r.y + 38);
    ctx.textAlign = 'left';
    // Key hint, bottom-left of the card.
    ctx.fillStyle = '#fff';
    ctx.fillRect(r.x + 4, r.y + r.h - 20, 16, 16);
    ctx.fillStyle = '#2e4a2a';
    ctx.font = 'bold 11px Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(i + 1), r.x + 12, r.y + r.h - 12);
    ctx.textAlign = 'left';
  }
  // Tool belt.
  ctx.fillStyle = '#2e4a2a';
  ctx.font = 'bold 15px Verdana, sans-serif';
  ctx.fillText('🛠 TOOL BELT', p.x + 10, 472);
  for (const [kind, label, sub] of [
    ['hand', 'Hand — harvest', 'click ripe crops'],
    ['can', 'Watering Can', 'click a crop to water'],
  ]) {
    const r = toolCardRect(kind);
    const active = state.tool === kind && !state.toolSeed;
    ctx.fillStyle = active ? '#cfe8ff' : '#e8eef2';
    rr(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.fill();
    if (active) {
      ctx.strokeStyle = '#2f7fb5';
      ctx.lineWidth = 3;
      rr(ctx, r.x, r.y, r.w, r.h, 8);
      ctx.stroke();
    }
    if (kind === 'can') drawCan(ctx, r.x + 28, r.y + 30, 0.85, 0, false);
    else drawHand(ctx, r.x + 28, r.y + 30);
    ctx.fillStyle = '#2e2e2e';
    ctx.font = 'bold 13px Verdana, sans-serif';
    ctx.fillText(label, r.x + 52, r.y + 20);
    ctx.font = '11px Verdana, sans-serif';
    ctx.fillStyle = '#6a5a44';
    ctx.fillText(sub, r.x + 52, r.y + 38);
    if (active) {
      ctx.fillStyle = '#2f7fb5';
      ctx.font = 'bold 11px Verdana, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(kind === 'can' ? '★ IN HAND' : '★ READY', r.x + r.w - 8, r.y + r.h - 8);
      ctx.textAlign = 'left';
    }
  }
  ctx.fillStyle = '#6a5a44';
  ctx.font = '11px Verdana, sans-serif';
  ctx.fillText('Keys: 1–5 pick seed · again to buy', p.x + 10, 632);
  ctx.fillText('H hand · N end day · S sell', p.x + 10, 648);
  ctx.fillText('Arrows + Space work a bed', p.x + 10, 664);
  ctx.fillText('Squash aphids for +$2!', p.x + 10, 680);
}

function drawRightPanel(ctx, state) {
  const p = LAYOUT.right;
  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  rr(ctx, p.x, p.y, p.w, p.h, 10);
  ctx.fill();
  ctx.fillStyle = '#2e4a2a';
  ctx.font = 'bold 15px Verdana, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('🧺 HARVEST BASKET', p.x + 10, 118);
  for (let i = 0; i < CROPS.length; i++) {
    const crop = CROPS[i];
    const y = 140 + i * 40;
    drawSeedIcon(ctx, crop, p.x + 22, y + 12, 1.1);
    ctx.fillStyle = '#2e2e2e';
    ctx.font = '13px Verdana, sans-serif';
    ctx.fillText(crop.name, p.x + 40, y + 12);
    ctx.textAlign = 'right';
    ctx.font = 'bold 13px Verdana, sans-serif';
    ctx.fillText(`x${state.basket[crop.id]}`, p.x + p.w - 10, y + 12);
    ctx.textAlign = 'left';
  }
  ctx.strokeStyle = '#d8cdb4';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(p.x + 10, 342);
  ctx.lineTo(p.x + p.w - 10, 342);
  ctx.stroke();
  ctx.fillStyle = '#2e4a2a';
  ctx.font = 'bold 14px Verdana, sans-serif';
  ctx.fillText(`Basket value: $${basketValue(state)}`, p.x + 10, 358);
  const sell = sellButtonRect();
  ctx.fillStyle = basketCount(state) > 0 ? '#e8a100' : '#b9b09a';
  rr(ctx, sell.x, sell.y, sell.w, sell.h, 8);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 15px Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SELL HARVEST  (S)', sell.x + sell.w / 2, sell.y + 19);
  ctx.textAlign = 'left';
  // Market prices.
  ctx.fillStyle = '#2e4a2a';
  ctx.font = 'bold 15px Verdana, sans-serif';
  ctx.fillText('🏪 MARKET PRICES', p.x + 10, 428);
  for (let i = 0; i < CROPS.length; i++) {
    const crop = CROPS[i];
    const y = 448 + i * 30;
    ctx.fillStyle = '#2e2e2e';
    ctx.font = '13px Verdana, sans-serif';
    ctx.fillText(crop.name, p.x + 10, y);
    ctx.textAlign = 'right';
    ctx.fillStyle = inSeason(crop, state.day) ? '#c47f00' : '#6a5a44';
    ctx.font = 'bold 13px Verdana, sans-serif';
    ctx.fillText(`$${sellValue(crop, state.day)}${inSeason(crop, state.day) ? ' ★' : ''}`, p.x + p.w - 10, y);
    ctx.textAlign = 'left';
  }
  ctx.fillStyle = '#6a5a44';
  ctx.font = '11px Verdana, sans-serif';
  ctx.fillText('★ = in season, pays +50%', p.x + 10, 606);
  // Day progress.
  ctx.fillStyle = '#2e4a2a';
  ctx.font = 'bold 13px Verdana, sans-serif';
  ctx.fillText(`Day ${dayInSeason(state.day)} of ${DAYS_PER_SEASON} — ${['Spring', 'Summer', 'Autumn', 'Winter'][seasonIndex(state)]}`, p.x + 10, 626);
  ctx.fillStyle = '#e0d6bd';
  rr(ctx, p.x + 10, 634, p.w - 20, 10, 5);
  ctx.fill();
  ctx.fillStyle = '#e8a100';
  rr(ctx, p.x + 10, 634, (p.w - 20) * dayProgress(state), 10, 5);
  ctx.fill();
  const end = endDayButtonRect();
  ctx.fillStyle = '#2e7d32';
  rr(ctx, end.x, end.y, end.w, end.h, 8);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 16px Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('END DAY  (N)', end.x + end.w / 2, end.y + 25);
  ctx.textAlign = 'left';
}

function drawGarden(ctx, state, input, t) {
  const g = LAYOUT.garden;
  const season = SEASONS[seasonIndex(state)];
  ctx.fillStyle = season.grass;
  rr(ctx, g.x - 6, g.y - 6, g.w + 12, g.h + 12, 12);
  ctx.fill();
  // Grass speckles.
  ctx.fillStyle = season.grassDark;
  for (let i = 0; i < 40; i++) {
    const gx = g.x + ((i * 137) % g.w);
    const gy = g.y + ((i * 89) % g.h);
    ctx.fillRect(gx, gy, 3, 3);
  }
  for (let i = 0; i < state.plots.length; i++) {
    const plot = state.plots[i];
    const r = plotRect(i);
    // Soil bed: darker and wet-looking when watered.
    const wet = plot.water >= 0.3;
    ctx.fillStyle = wet ? '#5f3d22' : season.soil;
    rr(ctx, r.x, r.y, r.w, r.h, 10);
    ctx.fill();
    ctx.fillStyle = wet ? '#6e4a2c' : '#8a6238';
    rr(ctx, r.x + 5, r.y + 5, r.w - 10, r.h - 10, 8);
    ctx.fill();
    // Furrows.
    ctx.strokeStyle = 'rgba(0,0,0,0.18)';
    ctx.lineWidth = 2;
    for (let f = 1; f <= 2; f++) {
      ctx.beginPath();
      ctx.moveTo(r.x + 8, r.y + (r.h / 3) * f);
      ctx.lineTo(r.x + r.w - 8, r.y + (r.h / 3) * f);
      ctx.stroke();
    }
    if (plot.crop !== null) {
      const crop = CROPS[plot.crop];
      const stage = plotStage(plot);
      drawCrop(ctx, crop, stage, r.x + r.w / 2, r.y + r.h / 2 - 6, 1.05, t);
      if (isReady(plot)) {
        // Sparkle on ripe crops.
        const tw = 0.6 + 0.4 * Math.sin(t * 4 + i);
        ctx.fillStyle = `rgba(255, 233, 120, ${tw})`;
        ctx.font = 'bold 18px Verdana, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('✦', r.x + r.w - 14, r.y + 18);
        ctx.textAlign = 'left';
      }
      if (plot.water < 0.3 && stage < 4) {
        // Thirsty marker.
        ctx.fillStyle = '#ffd94d';
        ctx.font = 'bold 15px Verdana, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('💧', r.x + 16, r.y + 20);
        ctx.textAlign = 'left';
      }
    }
    if (plot.pest) {
      // Aphid on the crop: a little green bug with legs.
      const px = r.x + r.w / 2 + 26;
      const py = r.y + r.h / 2 - 8;
      ctx.fillStyle = '#7ed321';
      ctx.beginPath();
      ctx.arc(px, py, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#4a7d12';
      ctx.lineWidth = 2;
      for (let l = -1; l <= 1; l++) {
        ctx.beginPath();
        ctx.moveTo(px - 6, py + l * 4);
        ctx.lineTo(px - 13, py + l * 6);
        ctx.moveTo(px + 6, py + l * 4);
        ctx.lineTo(px + 13, py + l * 6);
        ctx.stroke();
      }
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 11px Verdana, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('!', px, py - 14);
      ctx.textAlign = 'left';
    }
    // Keyboard cursor.
    if (i === state.cursor) {
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 3;
      rr(ctx, r.x - 2, r.y - 2, r.w + 4, r.h + 4, 11);
      ctx.stroke();
    }
  }
  // Hover highlight on the bed under the mouse.
  const hover = plotIndexAt(input.mouseX, input.mouseY);
  if (hover >= 0) {
    const r = plotRect(hover);
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 2;
    rr(ctx, r.x + 1, r.y + 1, r.w - 2, r.h - 2, 9);
    ctx.stroke();
  }
  // Rain streaks.
  if (state.weather === 'rain') {
    ctx.strokeStyle = 'rgba(180,220,255,0.7)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 40; i++) {
      const rx = g.x + ((i * 173 + t * 120) % g.w);
      const ry = g.y + ((i * 97 + t * 260) % g.h);
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 6, ry + 16);
      ctx.stroke();
    }
  }
}

function drawBottomBar(ctx, state) {
  const b = LAYOUT.bottom;
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  rr(ctx, b.x, b.y, b.w, b.h, 10);
  ctx.fill();
  ctx.fillStyle = '#4a3b28';
  ctx.font = '13px Verdana, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  const toolHint = state.toolSeed
    ? `Planting ${CROPS[state.seedPick].name} — click an empty bed`
    : state.tool === 'can'
      ? 'Watering can in hand — click a crop to water it'
      : 'Hand — click a ripe crop to harvest it';
  ctx.fillText(toolHint, b.x + 14, b.y + 18);
  ctx.fillText('Watered crops grow each day · dry crops stall · ripe crops sparkle ✦', b.x + 14, b.y + 42);
  if (state.toast && state.time < state.toastUntil) {
    ctx.fillStyle = '#2e7d32';
    ctx.font = 'bold 14px Verdana, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(state.toast, b.x + b.w - 14, b.y + 30);
    ctx.textAlign = 'left';
  }
}

// ---- full play frame ----

export function drawScene(ctx, state, input, t) {
  const season = SEASONS[seasonIndex(state)];
  ctx.fillStyle = season.sky;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Distant hills.
  ctx.fillStyle = season.grassDark;
  ctx.beginPath();
  ctx.moveTo(0, 720);
  ctx.lineTo(0, 640);
  ctx.quadraticCurveTo(320, 600, 640, 640);
  ctx.quadraticCurveTo(960, 680, 1280, 630);
  ctx.lineTo(1280, 720);
  ctx.closePath();
  ctx.globalAlpha = 0.35;
  ctx.fill();
  ctx.globalAlpha = 1;
  drawTopBar(ctx, state);
  drawCalendar(ctx, state);
  drawLeftPanel(ctx, state);
  drawGarden(ctx, state, input, t);
  drawRightPanel(ctx, state);
  drawBottomBar(ctx, state);
  // Custom pointer: the watering can rides at the mouse when it is in hand.
  if (state.tool === 'can' && !state.toolSeed) {
    drawCan(ctx, input.mouseX, input.mouseY, 1, t, plotIndexAt(input.mouseX, input.mouseY) >= 0);
  } else if (state.toolSeed) {
    drawSeedIcon(ctx, CROPS[state.seedPick], input.mouseX, input.mouseY, 1.6);
  } else {
    drawHand(ctx, input.mouseX, input.mouseY);
  }
}

// ---- screens ----

export function drawTitle(ctx, state, t) {
  // A garden backdrop: reuse the play scene, dimmed, behind the title card.
  const saved = state.screen;
  state.screen = 'play';
  drawScene(ctx, state, { mouseX: -100, mouseY: -100 }, t);
  state.screen = saved;
  ctx.fillStyle = 'rgba(30,50,25,0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = 'rgba(255,248,231,0.96)';
  rr(ctx, 290, 130, 700, 440, 18);
  ctx.fill();
  ctx.strokeStyle = '#2e4a2a';
  ctx.lineWidth = 4;
  rr(ctx, 290, 130, 700, 440, 18);
  ctx.stroke();
  ctx.fillStyle = '#2e4a2a';
  ctx.font = 'bold 58px Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('🌱 SUNSPROUT', 640, 210);
  ctx.font = '20px Verdana, sans-serif';
  ctx.fillStyle = '#5a4632';
  ctx.fillText('Grow a garden through four seasons', 640, 252);
  ctx.fillText('in one 20-day year — and sell the harvest!', 640, 282);
  ctx.font = '16px Verdana, sans-serif';
  ctx.textAlign = 'left';
  const lines = [
    'PLANT  — pick a seed (1–5) and click an empty bed',
    'WATER — grab the can (0) and click a crop to water it',
    'HARVEST — click a sparkling ripe crop with the hand (H)',
    'SEASONS — in-season crops grow faster and sell for +50%',
    'END DAY — press N or the green button; the market pays at dusk',
    'APHIDS — click the bug to squash it for +$2',
  ];
  lines.forEach((line, i) => ctx.fillText(line, 350, 330 + i * 30));
  ctx.textAlign = 'center';
  ctx.fillStyle = '#2e7d32';
  ctx.font = 'bold 22px Verdana, sans-serif';
  ctx.fillText('Click or press Enter to start', 640, 530);
  ctx.textAlign = 'left';
}

export function drawPause(ctx) {
  ctx.fillStyle = 'rgba(20,30,18,0.6)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#fff8e7';
  ctx.font = 'bold 48px Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PAUSED', VIEW_W / 2, VIEW_H / 2 - 10);
  ctx.font = '20px Verdana, sans-serif';
  ctx.fillText('Press P to keep gardening', VIEW_W / 2, VIEW_H / 2 + 32);
  ctx.textAlign = 'left';
}

export function drawOver(ctx, state) {
  ctx.fillStyle = 'rgba(30,50,25,0.45)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = 'rgba(255,248,231,0.97)';
  rr(ctx, 330, 110, 620, 500, 18);
  ctx.fill();
  ctx.strokeStyle = '#e8a100';
  ctx.lineWidth = 4;
  rr(ctx, 330, 110, 620, 500, 18);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#2e4a2a';
  ctx.font = 'bold 40px Verdana, sans-serif';
  ctx.fillText('🎉 HARVEST FESTIVAL', 640, 175);
  ctx.font = '20px Verdana, sans-serif';
  ctx.fillStyle = '#5a4632';
  ctx.fillText('The year is over — here is your garden\'s story', 640, 210);
  ctx.font = 'bold 56px Verdana, sans-serif';
  ctx.fillStyle = '#c47f00';
  ctx.fillText(`FINAL SCORE ${state.finalScore}`, 640, 285);
  ctx.font = 'bold 30px Verdana, sans-serif';
  ctx.fillStyle = '#2e7d32';
  ctx.fillText(`Garden Grade: ${gradeFor(state.finalScore)}`, 640, 330);
  ctx.font = '18px Verdana, sans-serif';
  ctx.fillStyle = '#2e2e2e';
  ctx.textAlign = 'left';
  const rows = [
    [`Crops harvested`, `${state.harvested}`],
    [`Seeds planted`, `${state.planted}`],
    [`Beds watered`, `${state.watered}`],
    [`Aphids squashed`, `${state.pestsSquashed}`],
    [`Coins earned all year`, `$${state.coinsEarned}`],
    [`Coins in pocket`, `$${state.coins}`],
  ];
  rows.forEach(([label, value], i) => {
    const y = 372 + i * 30;
    ctx.fillText(label, 420, y);
    ctx.textAlign = 'right';
    ctx.font = 'bold 18px Verdana, sans-serif';
    ctx.fillText(value, 860, y);
    ctx.font = '18px Verdana, sans-serif';
    ctx.textAlign = 'left';
  });
  ctx.textAlign = 'center';
  ctx.fillStyle = '#2e7d32';
  ctx.font = 'bold 22px Verdana, sans-serif';
  ctx.fillText('Press R or click to plant a new year', 640, 580);
  ctx.textAlign = 'left';
}
