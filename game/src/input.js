// Mouse and keyboard input for Sunnybrook Garden: clicking beds, packets and
// buttons, keys 1-4 for tools, Q-Y for seeds, Space to end the day.
import { CROP_LIST } from './crops.js';
import { say } from './state.js';
import { buySeed, endDay, sellAllHarvest, useToolOnPlot } from './garden.js';
import { hitTest, seedPacketRect } from './render.js';
import { playSound } from './audio.js';

const SEED_KEYS = ['q', 'w', 'e', 'r', 't', 'y'];

/** Convert a mouse event to game coordinates (the canvas is 1280x800). */
export function eventPoint(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * 1280,
    y: ((event.clientY - rect.top) / rect.height) * 800,
  };
}

function endDayWithSummary(state, now) {
  const summary = endDay(state);
  const parts = [];
  if (summary.newSeason) parts.push(`Welcome to ${summary.newSeason}!`);
  if (summary.rained) parts.push('Rain watered every bed.');
  if (summary.ripened > 0) parts.push(`${summary.ripened} crop${summary.ripened > 1 ? 's' : ''} ripened!`);
  else if (summary.grew > 0) parts.push(`${summary.grew} crop${summary.grew > 1 ? 's' : ''} grew.`);
  if (summary.weeds > 0) parts.push(`${summary.weeds} weed${summary.weeds > 1 ? 's' : ''} sprouted — hoe them!`);
  if (parts.length === 0) parts.push('A quiet night in the garden.');
  say(state, parts.join(' '), now);
  playSound('click', state.muted);
}

export function handleClick(state, canvas, event, now) {
  const { x, y } = eventPoint(canvas, event);
  if (state.showHelp) {
    state.showHelp = false;
    return;
  }
  const hit = hitTest(state, x, y);
  if (hit.kind === 'plot') {
    state.hover = hit.index;
    const before = state.plots[hit.index];
    const ok = useToolOnPlot(state, hit.index, now);
    if (ok) {
      if (state.tool === 'can') playSound('water', state.muted);
      else if (state.tool === 'trowel') playSound('plant', state.muted);
      else if (state.tool === 'basket') playSound('harvest', state.muted);
      else playSound('click', state.muted);
    } else if (state.tool === 'basket' && before.cropId) {
      say(state, 'Not ripe yet — water it and wait for tomorrow.', now);
      playSound('error', state.muted);
    } else if (state.tool === 'can' && !before.cropId) {
      say(state, 'Nothing planted here to water.', now);
      playSound('error', state.muted);
    }
    return;
  }
  if (hit.kind === 'tool') {
    state.tool = hit.id;
    playSound('click', state.muted);
    return;
  }
  if (hit.kind === 'seed') {
    // Clicking the count at the packet's right edge buys one more seed.
    const rect = seedPacketRect(CROP_LIST.findIndex((c) => c.id === hit.id));
    if (x > rect.x + rect.w - 44) {
      buySeed(state, hit.id, now);
      playSound('click', state.muted);
    } else {
      state.selectedSeed = hit.id;
      state.tool = 'trowel';
      playSound('click', state.muted);
    }
    return;
  }
  if (hit.kind === 'sell') {
    const earned = sellAllHarvest(state, now);
    if (earned > 0) playSound('sell', state.muted);
    return;
  }
  if (hit.kind === 'endday') {
    endDayWithSummary(state, now);
    return;
  }
  if (hit.kind === 'help') {
    state.showHelp = true;
    playSound('click', state.muted);
    return;
  }
  if (hit.kind === 'mute') {
    state.muted = !state.muted;
    playSound('click', state.muted);
  }
}

export function handleMouseMove(state, canvas, event) {
  const { x, y } = eventPoint(canvas, event);
  state.mouse = { x, y };
  const plot = hitTest(state, x, y);
  state.hover = plot.kind === 'plot' ? plot.index : null;
}

export function handleKey(state, event, now) {
  const key = event.key.toLowerCase();
  if (key === 'h') {
    state.showHelp = !state.showHelp;
    return;
  }
  if (key === 'm') {
    state.muted = !state.muted;
    return;
  }
  if (key === ' ') {
    event.preventDefault();
    endDayWithSummary(state, now);
    return;
  }
  if (key >= '1' && key <= '4') {
    state.tool = ['can', 'trowel', 'basket', 'hoe'][Number(key) - 1];
    playSound('click', state.muted);
    return;
  }
  const seedIndex = SEED_KEYS.indexOf(key);
  if (seedIndex >= 0 && seedIndex < CROP_LIST.length) {
    state.selectedSeed = CROP_LIST[seedIndex].id;
    state.tool = 'trowel';
    playSound('click', state.muted);
    return;
  }
  if (key === 'b') {
    const earned = sellAllHarvest(state, now);
    if (earned > 0) playSound('sell', state.muted);
  }
  if (key === 's') {
    // Quick-buy the selected seed.
    buySeed(state, state.selectedSeed, now);
  }
}
