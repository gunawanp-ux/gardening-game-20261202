// Staged screenshot scenes (?shot=name). Each scene plays the real game forward
// from a fresh garden with the real rules — planting, watering, ending days,
// harvesting — so every screenshot is a genuine render of the game's own code
// at a moment a player could reach. The seed is fixed, so the frame replays.
import { CROPS, seasonOfDay } from './crops.js';
import { PLOT_COUNT, newGame } from './state.js';
import { buySeed, endDay, harvestPlot, isReady, plantSeed, sellAllHarvest, waterPlot } from './garden.js';
import { plotRect } from './render.js';

const NOW = 100000;

function waterAll(state) {
  for (let i = 0; i < PLOT_COUNT; i += 1) {
    if (state.plots[i].cropId) waterPlot(state, i, NOW);
  }
}

function plantList(state, entries) {
  for (const [index, cropId] of entries) {
    state.selectedSeed = cropId;
    plantSeed(state, index, NOW);
  }
}

function setMouseOverPlot(state, index) {
  const r = plotRect(index);
  state.mouse = { x: r.x + r.w / 2, y: r.y + r.h / 2 };
  state.hover = index;
}

function setMessage(state, text) {
  state.message = text;
  state.messageUntil = 1e12;
}

/** A day of play: plant what the rotation says, water everything, sleep. */
function autoDay(state, rotation) {
  let slot = 0;
  for (let i = 0; i < PLOT_COUNT; i += 1) {
    const plot = state.plots[i];
    if (plot.cropId || plot.weed) continue;
    const cropId = rotation[slot % rotation.length];
    slot += 1;
    // Keep a coin reserve: a garden that spends everything looks broke.
    if ((state.seeds[cropId] ?? 0) <= 0 && state.coins > CROPS[cropId].seedCost + 12) buySeed(state, cropId, NOW);
    state.selectedSeed = cropId;
    plantSeed(state, i, NOW);
  }
  waterAll(state);
  endDay(state);
}

/** Spring Day 6: beds at every stage, one basket of sunberries, can in hand. */
function stageCover(state) {
  plantList(state, [[0, 'sunberry'], [1, 'sunberry'], [2, 'sunberry'], [6, 'starcarrot'], [7, 'starcarrot'], [12, 'moonmelon'], [18, 'emberpepper']]);
  waterAll(state);
  endDay(state); // Day 2
  plantList(state, [[3, 'sunberry'], [13, 'cloudbean'], [19, 'frostturnip']]);
  waterAll(state);
  endDay(state); // Day 3
  plantList(state, [[8, 'starcarrot'], [14, 'moonmelon']]);
  waterAll(state);
  endDay(state); // Day 4 — sunberries ripen
  harvestPlot(state, 0, NOW);
  harvestPlot(state, 1, NOW);
  plantList(state, [[20, 'frostturnip']]);
  waterAll(state);
  endDay(state); // Day 5
  plantList(state, [[4, 'sunberry']]);
  waterAll(state);
  endDay(state); // Day 6
  state.tool = 'can';
  state.selectedSeed = 'moonmelon';
  setMouseOverPlot(state, 8);
  setMessage(state, 'Spring · Day 6 — water the thirsty beds!');
}

/** Spring Day 2: the first planting, trowel in hand over an empty bed. */
function stagePlanting(state) {
  plantList(state, [[0, 'sunberry'], [1, 'sunberry'], [6, 'starcarrot']]);
  waterAll(state);
  endDay(state); // Day 2
  plantList(state, [[12, 'moonmelon']]);
  state.tool = 'trowel';
  state.selectedSeed = 'emberpepper';
  setMouseOverPlot(state, 13);
  setMessage(state, 'Pick a seed packet, then click a bed to plant it.');
}

/** Summer Day 4: a full garden, ripe melons, a loaded basket. */
function stageHarvest(state) {
  const rotation = ['moonmelon', 'emberpepper', 'sunberry', 'starcarrot', 'moonmelon', 'emberpepper'];
  for (let d = 1; d <= 13; d += 1) autoDay(state, rotation);
  // Day 14 = Summer Day 4. Pick a couple, sell them for coins and goal
  // progress, then pick a few more so the basket stays loaded.
  let picked = 0;
  for (let i = 0; i < PLOT_COUNT && picked < 2; i += 1) {
    if (isReady(state.plots[i])) {
      harvestPlot(state, i, NOW);
      picked += 1;
    }
  }
  sellAllHarvest(state, NOW);
  picked = 0;
  for (let i = 0; i < PLOT_COUNT && picked < 4; i += 1) {
    if (isReady(state.plots[i])) {
      harvestPlot(state, i, NOW);
      picked += 1;
    }
  }
  state.tool = 'basket';
  state.selectedSeed = 'moonmelon';
  for (let i = 0; i < PLOT_COUNT; i += 1) {
    if (isReady(state.plots[i])) {
      setMouseOverPlot(state, i);
      break;
    }
  }
  setMessage(state, 'Summer · Day 4 — the melons are ripe! Harvest them!');
}

/** Autumn Day 7: golden grass, star carrots paying double, goal in sight. */
function stageAutumn(state) {
  const rotation = ['starcarrot', 'sunberry', 'emberpepper', 'frostturnip', 'starcarrot', 'cloudbean'];
  for (let d = 1; d <= 26; d += 1) autoDay(state, rotation);
  // Day 27 = Autumn Day 7. Pick a few, sell them for coins and goal
  // progress, then pick a few more so the basket stays loaded.
  let picked = 0;
  for (let i = 0; i < PLOT_COUNT && picked < 3; i += 1) {
    if (isReady(state.plots[i])) {
      harvestPlot(state, i, NOW);
      picked += 1;
    }
  }
  sellAllHarvest(state, NOW);
  picked = 0;
  for (let i = 0; i < PLOT_COUNT && picked < 3; i += 1) {
    if (isReady(state.plots[i])) {
      harvestPlot(state, i, NOW);
      picked += 1;
    }
  }
  waterAll(state);
  state.tool = 'can';
  state.selectedSeed = 'starcarrot';
  setMouseOverPlot(state, 7);
  setMessage(state, 'Autumn · Day 7 — Starcarrots sell double this season!');
}

/**
 * Build the named scene on a fresh state and return it. Unknown names fall
 * back to the cover scene.
 */
export function stageShot(name, seed) {
  const state = newGame(seed);
  if (name === 'planting') stagePlanting(state);
  else if (name === 'harvest') stageHarvest(state);
  else if (name === 'autumn') stageAutumn(state);
  else stageCover(state);
  return state;
}

/** One-line summary of a staged scene, for the console. */
export function describeScene(state) {
  const ready = state.plots.filter((p) => p.cropId && isReady(p)).length;
  const planted = state.plots.filter((p) => p.cropId).length;
  return `day ${state.day} (season ${seasonOfDay(state.day)}), ${planted} planted, ${ready} ready, ${state.coins}c`;
}
