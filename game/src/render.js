// All canvas drawing for Sunnybrook Garden: the top bar with the season
// calendar, the sidebar with tools, seeds and the harvest basket, the four
// garden beds, and the watering can held at the cursor. It also owns the
// hit-test geometry input.js uses, so clicks land where the eye sees them.
import { CROPS, CROP_LIST, SEASONS, growthStage, sellPriceOf } from './crops.js';
import { PLOT_COLS, PLOT_ROWS, harvestCount, readyCount, seasonDay, seasonName } from './state.js';
import { TOOLS, isReady } from './garden.js';

export const VIEW_W = 1280;
export const VIEW_H = 800;
export const TOP_H = 72;
export const SIDE_W = 208;
export const GARDEN_X = 248;
export const GARDEN_Y = 108;
export const CELL = 150;
export const GAP = 14;

const TOOL_ORDER = ['can', 'trowel', 'basket', 'hoe'];
const SEASON_COLORS = ['#7ec850', '#ffb703', '#e07a2f', '#7fb3d5'];
const SEASON_DARK = ['#4c956c', '#d97706', '#9c4a1a', '#4a7fa5'];

export function plotRect(index) {
  const col = index % PLOT_COLS;
  const row = Math.floor(index / PLOT_COLS);
  return {
    x: GARDEN_X + col * (CELL + GAP),
    y: GARDEN_Y + row * (CELL + GAP),
    w: CELL,
    h: CELL,
  };
}

export function plotAt(px, py) {
  for (let i = 0; i < PLOT_COLS * PLOT_ROWS; i += 1) {
    const r = plotRect(i);
    if (px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h) return i;
  }
  return -1;
}

export function toolButtonRect(i) {
  return { x: 12, y: 96 + i * 48, w: 184, h: 42 };
}

export function seedPacketRect(i) {
  return { x: 12, y: 322 + i * 46, w: 184, h: 40 };
}

export function sellButtonRect() {
  return { x: 12, y: 716, w: 184, h: 36 };
}

export function endDayButtonRect() {
  return { x: 1080, y: 16, w: 176, h: 40 };
}

export function helpButtonRect() {
  return { x: 1014, y: 16, w: 60, h: 40 };
}

export function muteButtonRect() {
  return { x: 952, y: 16, w: 56, h: 40 };
}

function inRect(r, px, py) {
  return px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
}

export function hitTest(state, px, py) {
  const plot = plotAt(px, py);
  if (plot >= 0) return { kind: 'plot', index: plot };
  for (let i = 0; i < TOOL_ORDER.length; i += 1) {
    if (inRect(toolButtonRect(i), px, py)) return { kind: 'tool', id: TOOL_ORDER[i] };
  }
  for (let i = 0; i < CROP_LIST.length; i += 1) {
    if (inRect(seedPacketRect(i), px, py)) return { kind: 'seed', id: CROP_LIST[i].id };
  }
  if (inRect(sellButtonRect(), px, py)) return { kind: 'sell' };
  if (inRect(endDayButtonRect(), px, py)) return { kind: 'endday' };
  if (inRect(helpButtonRect(), px, py)) return { kind: 'help' };
  if (inRect(muteButtonRect(), px, py)) return { kind: 'mute' };
  return { kind: 'none' };
}

function roundRect(ctx, x, y, w, h, r) {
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
  ctx.ellipse(0, -len / 2, len * 0.32, len / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** The crop's little portrait, used in seed packets and the basket. */
export function drawCropIcon(ctx, crop, x, y, size) {
  ctx.save();
  ctx.translate(x, y);
  leaf(ctx, -size * 0.18, size * 0.1, size * 0.55, -0.7, crop.leaf);
  leaf(ctx, size * 0.18, size * 0.1, size * 0.55, 0.7, crop.leaf);
  ctx.fillStyle = crop.fruit;
  ctx.beginPath();
  ctx.arc(0, -size * 0.12, size * 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.beginPath();
  ctx.arc(-size * 0.1, -size * 0.22, size * 0.09, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawWeed(ctx, cx, cy, t) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = '#1d4d2b';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  for (let i = -2; i <= 2; i += 1) {
    const sway = Math.sin(t / 500 + i) * 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(i * 9 + sway, -26, i * 13 + sway, -44 - Math.abs(i) * -4);
    ctx.stroke();
  }
  ctx.fillStyle = '#e5383b';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('!', 0, -52);
  ctx.restore();
}

/** Draw one crop plant at growth stage 0..3, rooted at (cx, baseY). */
export function drawPlant(ctx, crop, stage, cx, baseY, t, ready) {
  const bob = ready ? Math.sin(t / 240) * 3 : 0;
  ctx.save();
  ctx.translate(cx, baseY + bob);
  if (stage === 0) {
    ctx.fillStyle = '#5b3a1e';
    for (const dx of [-14, 0, 14]) {
      ctx.beginPath();
      ctx.arc(dx, -6, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = crop.leaf;
    ctx.beginPath();
    ctx.arc(0, -12, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }
  // Stem.
  ctx.strokeStyle = crop.leaf;
  ctx.lineWidth = stage === 1 ? 4 : 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(6, -26, 0, stage === 1 ? -34 : -52);
  ctx.stroke();
  if (stage === 1) {
    leaf(ctx, -4, -18, 26, -0.9, crop.leaf);
    leaf(ctx, 4, -24, 26, 0.9, crop.leaf);
    ctx.restore();
    return;
  }
  // Bushy leaves.
  for (const [lx, ly, ang, len] of [
    [-22, -26, -1.0, 34], [22, -26, 1.0, 34], [-14, -44, -0.5, 30], [14, -44, 0.5, 30], [0, -52, 0, 30],
  ]) leaf(ctx, lx, ly, len, ang, crop.leaf);
  if (stage === 2) {
    ctx.fillStyle = crop.fruit;
    for (const [fx, fy] of [[-12, -34], [12, -38], [0, -46]]) {
      ctx.beginPath();
      ctx.arc(fx, fy, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }
  // Mature: big fruit, unmistakable.
  ctx.fillStyle = crop.fruit;
  for (const [fx, fy, fr] of [[-20, -30, 13], [18, -34, 13], [0, -48, 15], [-6, -20, 10]]) {
    ctx.beginPath();
    ctx.arc(fx, fy, fr, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.beginPath();
    ctx.arc(fx - 4, fy - 5, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = crop.fruit;
  }
  if (ready) {
    ctx.strokeStyle = '#ffd60a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, -32, 46, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffd60a';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('READY!', 0, -78);
  }
  ctx.restore();
}

/** The watering can, drawn held at the cursor (and big in the toolbelt). */
export function drawWateringCan(ctx, x, y, scale, tilt) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#3a86ff';
  ctx.beginPath();
  ctx.moveTo(-22, -14);
  ctx.lineTo(18, -14);
  ctx.lineTo(24, 16);
  ctx.lineTo(-16, 16);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2f6fd0';
  ctx.fillRect(-22, -18, 40, 7);
  ctx.strokeStyle = '#2f6fd0';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(18, -6);
  ctx.quadraticCurveTo(44, -14, 48, -34);
  ctx.stroke();
  ctx.fillStyle = '#8ecae6';
  ctx.beginPath();
  ctx.arc(50, -36, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#2f6fd0';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(-24, 0, 12, Math.PI * 0.6, Math.PI * 1.5);
  ctx.stroke();
  ctx.fillStyle = '#8ecae6';
  ctx.beginPath();
  ctx.arc(50, -22, 3, 0, Math.PI * 2);
  ctx.arc(56, -12, 3, 0, Math.PI * 2);
  ctx.arc(46, -10, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawTrowel(ctx, x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.rotate(-0.6);
  ctx.fillStyle = '#8d6e63';
  roundRect(ctx, -4, 8, 8, 22, 3);
  ctx.fill();
  ctx.fillStyle = '#b0bec5';
  ctx.beginPath();
  ctx.moveTo(-10, 10);
  ctx.quadraticCurveTo(-14, -22, 0, -26);
  ctx.quadraticCurveTo(14, -22, 10, 10);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawBasket(ctx, x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#b08968';
  ctx.beginPath();
  ctx.moveTo(-22, -6);
  ctx.lineTo(22, -6);
  ctx.lineTo(16, 18);
  ctx.lineTo(-16, 18);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#7f5539';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, -6, 18, Math.PI, 0);
  ctx.stroke();
  ctx.fillStyle = '#e5383b';
  ctx.beginPath();
  ctx.arc(-10, -10, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffb703';
  ctx.beginPath();
  ctx.arc(8, -12, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawHoe(ctx, x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.rotate(0.5);
  ctx.fillStyle = '#8d6e63';
  roundRect(ctx, -3, -24, 6, 40, 3);
  ctx.fill();
  ctx.fillStyle = '#90a4ae';
  ctx.beginPath();
  ctx.moveTo(-14, -24);
  ctx.lineTo(14, -24);
  ctx.lineTo(10, -10);
  ctx.lineTo(-10, -10);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawToolIcon(ctx, toolId, x, y, scale) {
  if (toolId === 'can') drawWateringCan(ctx, x, y, scale, 0);
  else if (toolId === 'trowel') drawTrowel(ctx, x, y, scale);
  else if (toolId === 'basket') drawBasket(ctx, x, y, scale);
  else drawHoe(ctx, x, y, scale);
}

function drawSeasonIcon(ctx, seasonIndex, x, y, size) {
  ctx.save();
  ctx.translate(x, y);
  if (seasonIndex === 0) {
    // Spring leaf.
    leaf(ctx, 0, 0, size, -0.4, '#57a773');
  } else if (seasonIndex === 1) {
    // Summer sun.
    ctx.fillStyle = '#ffb703';
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.42, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffb703';
    ctx.lineWidth = 3;
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * size * 0.55, Math.sin(a) * size * 0.55);
      ctx.lineTo(Math.cos(a) * size * 0.75, Math.sin(a) * size * 0.75);
      ctx.stroke();
    }
  } else if (seasonIndex === 2) {
    // Autumn leaf.
    leaf(ctx, 0, 0, size, -0.4, '#e07a2f');
  } else {
    // Winter snowflake.
    ctx.strokeStyle = '#a8d8ea';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    for (let i = 0; i < 3; i += 1) {
      const a = (i / 3) * Math.PI;
      ctx.beginPath();
      ctx.moveTo(-Math.cos(a) * size * 0.6, -Math.sin(a) * size * 0.6);
      ctx.lineTo(Math.cos(a) * size * 0.6, Math.sin(a) * size * 0.6);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawWeatherIcon(ctx, weather, x, y, size) {
  ctx.save();
  ctx.translate(x, y);
  if (weather === 'Sunny') {
    ctx.fillStyle = '#ffb703';
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.35, 0, Math.PI * 2);
    ctx.fill();
  } else if (weather === 'Cloudy') {
    ctx.fillStyle = '#b0bec5';
    ctx.beginPath();
    ctx.arc(-size * 0.2, 0, size * 0.28, 0, Math.PI * 2);
    ctx.arc(size * 0.15, -size * 0.08, size * 0.32, 0, Math.PI * 2);
    ctx.arc(size * 0.25, size * 0.05, size * 0.24, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = '#90a4ae';
    ctx.beginPath();
    ctx.arc(-size * 0.2, -size * 0.1, size * 0.26, 0, Math.PI * 2);
    ctx.arc(size * 0.15, -size * 0.18, size * 0.3, 0, Math.PI * 2);
    ctx.arc(size * 0.25, -size * 0.05, size * 0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#3a86ff';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    for (const dx of [-14, 0, 14]) {
      ctx.beginPath();
      ctx.moveTo(dx, size * 0.2);
      ctx.lineTo(dx - 3, size * 0.42);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawTopBar(ctx, state, t) {
  ctx.fillStyle = '#2d6a4f';
  ctx.fillRect(0, 0, VIEW_W, TOP_H);
  ctx.fillStyle = '#1b4332';
  ctx.fillRect(0, TOP_H - 4, VIEW_W, 4);

  // Title.
  leaf(ctx, 34, 34, 30, -0.5, '#b7e4c7');
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText('Sunnybrook Garden', 56, 42);

  // Season calendar: name, icon, 10 day cells, star-crop badge.
  const seasonIndex = (Math.floor((state.day - 1) / 10)) % 4;
  const calX = 360;
  drawSeasonIcon(ctx, seasonIndex, calX + 16, 36, 34);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillText(seasonName(state), calX + 38, 30);
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillStyle = '#d8f3dc';
  ctx.fillText(`Day ${seasonDay(state)} of 10 · ${state.weather}`, calX + 38, 50);
  const cellX = calX + 185;
  for (let d = 1; d <= 10; d += 1) {
    const x = cellX + (d - 1) * 30;
    const done = d < seasonDay(state);
    const today = d === seasonDay(state);
    ctx.fillStyle = today ? '#ffd60a' : done ? '#95d5b2' : 'rgba(255,255,255,0.22)';
    roundRect(ctx, x, 18, 26, 36, 6);
    ctx.fill();
    if (today) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      roundRect(ctx, x, 18, 26, 36, 6);
      ctx.stroke();
    }
    ctx.fillStyle = today ? '#1b4332' : '#ffffff';
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(d), x + 13, 41);
  }
  const starCrop = CROP_LIST.find((c) => c.season === seasonIndex);
  ctx.fillStyle = '#ffd60a';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`★ Star crop: ${starCrop.name} sells ×2`, cellX, 68 - 4);

  // Coins, mute, help, end day.
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffd60a';
  ctx.beginPath();
  ctx.arc(872, 36, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1b4332';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText('¢', 872, 41);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText(`${state.coins} coins`, 940, 43);

  const mute = muteButtonRect();
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  roundRect(ctx, mute.x, mute.y, mute.w, mute.h, 8);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(state.muted ? 'Muted' : 'Sound', mute.x + mute.w / 2, mute.y + 26);

  const help = helpButtonRect();
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  roundRect(ctx, help.x, help.y, help.w, help.h, 8);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.fillText('?', help.x + help.w / 2, help.y + 27);

  const end = endDayButtonRect();
  ctx.fillStyle = '#ffb703';
  roundRect(ctx, end.x, end.y, end.w, end.h, 10);
  ctx.fill();
  ctx.fillStyle = '#1b4332';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillText('☀ End Day', end.x + end.w / 2, end.y + 27);
}

function drawSidebar(ctx, state, t) {
  ctx.fillStyle = '#f4ead5';
  ctx.fillRect(0, TOP_H, SIDE_W, VIEW_H - TOP_H);
  ctx.fillStyle = '#d8c9a3';
  ctx.fillRect(SIDE_W - 4, TOP_H, 4, VIEW_H - TOP_H);

  ctx.fillStyle = '#2d6a4f';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('TOOLS  (keys 1–4)', 12, 88);

  for (let i = 0; i < TOOL_ORDER.length; i += 1) {
    const tool = TOOLS[TOOL_ORDER[i]];
    const r = toolButtonRect(i);
    const selected = state.tool === tool.id;
    ctx.fillStyle = selected ? '#2d6a4f' : '#ffffff';
    roundRect(ctx, r.x, r.y, r.w, r.h, 9);
    ctx.fill();
    if (selected) {
      ctx.strokeStyle = '#ffd60a';
      ctx.lineWidth = 3;
      roundRect(ctx, r.x, r.y, r.w, r.h, 9);
      ctx.stroke();
    }
    drawToolIcon(ctx, tool.id, r.x + 26, r.y + 22, selected ? 0.85 : 0.7);
    ctx.fillStyle = selected ? '#ffffff' : '#1b4332';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillText(tool.name, r.x + 52, r.y + 18);
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillStyle = selected ? '#ffd60a' : '#6c757d';
    ctx.fillText(selected ? '★ IN HAND' : `press ${tool.key}`, r.x + 52, r.y + 33);
  }

  ctx.fillStyle = '#2d6a4f';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillText('SEED PACKETS  (click to pick)', 12, 312);
  for (let i = 0; i < CROP_LIST.length; i += 1) {
    const crop = CROP_LIST[i];
    const r = seedPacketRect(i);
    const selected = state.selectedSeed === crop.id;
    ctx.fillStyle = selected ? '#fff3b0' : '#ffffff';
    roundRect(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.fill();
    if (selected) {
      ctx.strokeStyle = '#ffb703';
      ctx.lineWidth = 2.5;
      roundRect(ctx, r.x, r.y, r.w, r.h, 8);
      ctx.stroke();
    }
    drawCropIcon(ctx, crop, r.x + 22, r.y + 20, 26);
    ctx.fillStyle = '#1b4332';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillText(crop.name, r.x + 42, r.y + 17);
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillStyle = '#6c757d';
    ctx.fillText(`${crop.growDays} days · ${crop.seedCost}c`, r.x + 42, r.y + 31);
    ctx.fillStyle = '#2d6a4f';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`×${state.seeds[crop.id] ?? 0}`, r.x + r.w - 10, r.y + 25);
    ctx.textAlign = 'left';
  }

  ctx.fillStyle = '#2d6a4f';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillText('HARVEST BASKET', 12, 622);
  let totalValue = 0;
  for (let i = 0; i < CROP_LIST.length; i += 1) {
    const crop = CROP_LIST[i];
    const count = harvestCount(state, crop.id);
    totalValue += count * sellPriceOf(crop, state.day);
  }
  // Compact two-column harvest grid.
  for (let i = 0; i < CROP_LIST.length; i += 1) {
    const crop = CROP_LIST[i];
    const count = harvestCount(state, crop.id);
    const price = sellPriceOf(crop, state.day);
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = 12 + col * 94;
    const y = 630 + row * 28;
    ctx.fillStyle = count > 0 ? '#ffffff' : '#e9e2cf';
    roundRect(ctx, x, y, 90, 24, 7);
    ctx.fill();
    drawCropIcon(ctx, crop, x + 13, y + 12, 17);
    ctx.fillStyle = count > 0 ? '#1b4332' : '#8a8a7a';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillText(`×${count}`, x + 25, y + 16);
    ctx.fillStyle = '#6c757d';
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillText(`${price}c`, x + 56, y + 16);
  }
  const sell = sellButtonRect();
  ctx.fillStyle = totalValue > 0 ? '#e07a2f' : '#b8b09a';
  roundRect(ctx, sell.x, sell.y, sell.w, sell.h, 9);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`Sell All  (+${totalValue}c)`, sell.x + sell.w / 2, sell.y + 24);
  ctx.textAlign = 'left';

  // Season goal bar.
  const goalY = 766;
  ctx.fillStyle = '#2d6a4f';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.fillText(`Season goal: earn ${state.seasonGoal}c`, 12, goalY);
  ctx.fillStyle = '#d8c9a3';
  roundRect(ctx, 12, goalY + 6, 184, 12, 6);
  ctx.fill();
  const frac = Math.min(1, state.seasonEarned / state.seasonGoal);
  ctx.fillStyle = state.goalMet ? '#ffd60a' : '#7ec850';
  if (frac > 0) {
    roundRect(ctx, 12, goalY + 6, Math.max(12, 184 * frac), 12, 6);
    ctx.fill();
  }
  ctx.fillStyle = '#1b4332';
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillText(state.goalMet ? `✓ Goal met! +25c bonus` : `${state.seasonEarned}/${state.seasonGoal}c`, 12, goalY + 30);
}

function drawGarden(ctx, state, t) {
  // Lawn, tinted by season: fresh green spring, deep summer green,
  // golden autumn grass, pale winter ground.
  const seasonIndex = Math.floor((state.day - 1) / 10) % 4;
  const lawn = ['#8ac926', '#69b34c', '#d9a441', '#cfe8ef'][seasonIndex];
  const lawnDot = ['#7ec850', '#5da244', '#c98f2d', '#b5d3de'][seasonIndex];
  ctx.fillStyle = lawn;
  ctx.fillRect(SIDE_W, TOP_H, VIEW_W - SIDE_W, VIEW_H - TOP_H);
  ctx.fillStyle = lawnDot;
  for (let i = 0; i < 40; i += 1) {
    const gx = SIDE_W + 20 + ((i * 137) % (VIEW_W - SIDE_W - 40));
    const gy = TOP_H + 20 + ((i * 89) % (VIEW_H - TOP_H - 40));
    ctx.beginPath();
    ctx.arc(gx, gy, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  // Bed labels in the strip between sidebar and beds.
  ctx.fillStyle = '#1b4332';
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.textAlign = 'center';
  for (let row = 0; row < PLOT_ROWS; row += 1) {
    const r = plotRect(row * PLOT_COLS);
    ctx.fillText('ABCD'[row], 228, r.y + r.h / 2 + 6);
  }
  ctx.textAlign = 'left';
  // Plots.
  for (let i = 0; i < PLOT_COLS * PLOT_ROWS; i += 1) {
    const r = plotRect(i);
    const plot = state.plots[i];
    ctx.fillStyle = plot.moisture > 0 ? '#5d3a24' : '#8a5a3b';
    roundRect(ctx, r.x, r.y, r.w, r.h, 12);
    ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    roundRect(ctx, r.x + 8, r.y + r.h - 22, r.w - 16, 12, 6);
    ctx.fill();
    if (plot.moisture > 0) {
      ctx.fillStyle = '#48cae4';
      for (const [dx, dy] of [[-40, 30], [30, 44], [10, -38]]) {
        ctx.beginPath();
        ctx.arc(r.x + r.w / 2 + dx, r.y + r.h / 2 + dy, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    const cx = r.x + r.w / 2;
    const baseY = r.y + r.h - 28;
    if (plot.weed) {
      drawWeed(ctx, cx, baseY, t);
    } else if (plot.cropId) {
      const crop = CROPS[plot.cropId];
      const stage = growthStage(crop, plot.progress);
      drawPlant(ctx, crop, stage, cx, baseY, t, isReady(plot));
      if (plot.progress > 0 && plot.progress < crop.growDays) {
        const frac = plot.progress / crop.growDays;
        ctx.fillStyle = 'rgba(0,0,0,0.35)';
        roundRect(ctx, cx - 30, r.y + 12, 60, 7, 3);
        ctx.fill();
        ctx.fillStyle = '#ffd60a';
        roundRect(ctx, cx - 30, r.y + 12, 60 * frac, 7, 3);
        ctx.fill();
      }
    } else {
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.font = '13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('empty bed', cx, baseY - 8);
    }
    if (state.hover === i) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      roundRect(ctx, r.x - 2, r.y - 2, r.w + 4, r.h + 4, 14);
      ctx.stroke();
    }
  }
  ctx.textAlign = 'left';
  // Toast message.
  if (state.message && t < state.messageUntil) {
    ctx.font = 'bold 16px system-ui, sans-serif';
    const w = ctx.measureText(state.message).width + 32;
    const x = (VIEW_W + SIDE_W) / 2 - w / 2;
    ctx.fillStyle = 'rgba(27,67,50,0.92)';
    roundRect(ctx, x, VIEW_H - 52, w, 36, 10);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.fillText(state.message, (VIEW_W + SIDE_W) / 2, VIEW_H - 29);
    ctx.textAlign = 'left';
  }
}

function drawHand(ctx, state) {
  if (!state.mouse) return;
  const { x, y } = state.mouse;
  if (x < SIDE_W || y < TOP_H) return;
  const tool = TOOLS[state.tool];
  if (state.tool === 'can') {
    drawWateringCan(ctx, x + 8, y - 6, 0.8, -0.35);
  } else if (state.tool === 'trowel') {
    drawTrowel(ctx, x + 6, y - 4, 0.8);
  } else if (state.tool === 'basket') {
    drawBasket(ctx, x + 6, y - 4, 0.8);
  } else {
    drawHoe(ctx, x + 6, y - 4, 0.8);
  }
  ctx.fillStyle = 'rgba(27,67,50,0.9)';
  ctx.font = 'bold 12px system-ui, sans-serif';
  const label = `${tool.name}${state.tool === 'trowel' ? ` · ${CROPS[state.selectedSeed].name}` : ''}`;
  const w = ctx.measureText(label).width + 14;
  roundRect(ctx, x + 18, y + 18, w, 22, 7);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.fillText(label, x + 25, y + 33);
}

function drawHelp(ctx, state) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const w = 620;
  const h = 470;
  const x = (VIEW_W - w) / 2;
  const y = (VIEW_H - h) / 2;
  ctx.fillStyle = '#fffdf5';
  roundRect(ctx, x, y, w, h, 16);
  ctx.fill();
  ctx.fillStyle = '#2d6a4f';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('How to play Sunnybrook Garden', VIEW_W / 2, y + 48);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#1b4332';
  ctx.font = '15px system-ui, sans-serif';
  const lines = [
    '1. Pick a seed packet, then click a bed with the Trowel (2) to plant it.',
    '2. Water it with the Watering Can (1) — only watered crops grow overnight.',
    '3. Click End Day (Space) to grow the garden. Rain waters everything!',
    '4. Harvest ripe crops with the Basket (3), then Sell All for coins.',
    '5. Each season has a Star Crop that sells for double — plant it in season.',
    '6. Weeds sprout on empty beds: clear them with the Hoe (4).',
    '7. Earn 120c in a season to meet the goal and win a +25c bonus.',
    '',
    'Keys: 1–4 tools · Q W E R T Y pick seeds · Space end day · H help · M mute',
    'Mouse: click beds, packets and buttons. No account, no network — just garden.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, x + 36, y + 92 + i * 30));
  ctx.fillStyle = '#6c757d';
  ctx.font = '13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Click anywhere or press H to close', VIEW_W / 2, y + h - 24);
  ctx.textAlign = 'left';
}

/** Draw the whole game for the current state at canvas time `t` (ms). */
export function render(ctx, state, t) {
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  drawTopBar(ctx, state, t);
  drawSidebar(ctx, state, t);
  drawGarden(ctx, state, t);
  drawHand(ctx, state);
  if (state.showHelp) drawHelp(ctx, state);
}

/** One-line status for the page title / debugging. */
export function statusLine(state) {
  return `${seasonName(state)} Day ${seasonDay(state)} · ${state.coins}c · ${readyCount(state)} ready`;
}
