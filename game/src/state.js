// Game state for Sunnybrook Garden: coins, day, plots, seed and harvest
// inventories, weather and the season goal. Pure data plus the small helpers
// that read it; the rules that change it live in garden.js.
import { CROPS, CROP_LIST, DAYS_PER_SEASON, SEASON_GOAL_COINS, SEASONS, dayInSeason, seasonOfDay } from './crops.js';

export const PLOT_COLS = 6;
export const PLOT_ROWS = 4;
export const PLOT_COUNT = PLOT_COLS * PLOT_ROWS;
export const START_COINS = 40;
export const WEATHERS = ['Sunny', 'Cloudy', 'Rainy'];

/** A tiny seeded RNG (mulberry32) so screenshot scenes replay exactly. */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** One garden plot: empty soil, or a crop growing in it. */
export function emptyPlot() {
  return { cropId: null, progress: 0, moisture: 0, weed: false };
}

export function newGame(seed) {
  const rng = mulberry32(seed);
  const state = {
    seed,
    rng,
    coins: START_COINS,
    day: 1,
    year: 1,
    weather: 'Sunny',
    plots: Array.from({ length: PLOT_COUNT }, () => emptyPlot()),
    seeds: {},
    harvest: {},
    seasonEarned: 0,
    seasonGoal: SEASON_GOAL_COINS,
    goalMet: false,
    totalEarned: 0,
    totalHarvested: 0,
    tool: 'can',
    selectedSeed: 'sunberry',
    hover: null,
    message: '',
    messageUntil: 0,
    showHelp: false,
    muted: false,
    over: false,
  };
  for (const crop of CROP_LIST) {
    state.seeds[crop.id] = crop.id === 'sunberry' ? 6 : crop.id === 'starcarrot' ? 4 : 3;
    state.harvest[crop.id] = 0;
  }
  rollWeather(state);
  return state;
}

/** Pick tomorrow's weather from the state's RNG. */
export function rollWeather(state) {
  const r = state.rng();
  state.weather = r < 0.55 ? 'Sunny' : r < 0.8 ? 'Cloudy' : 'Rainy';
  return state.weather;
}

export function seasonName(state) {
  return SEASONS[seasonOfDay(state.day)];
}

export function seasonDay(state) {
  return dayInSeason(state.day);
}

export function seasonProgress(state) {
  return seasonDay(state) / DAYS_PER_SEASON;
}

/** Coins the current season's harvest has earned so far. */
export function goalProgress(state) {
  return Math.min(state.seasonEarned, state.seasonGoal);
}

export function seedCount(state, cropId) {
  return state.seeds[cropId] ?? 0;
}

export function harvestCount(state, cropId) {
  return state.harvest[cropId] ?? 0;
}

export function readyCount(state) {
  let n = 0;
  for (const plot of state.plots) {
    if (plot.cropId && plot.progress >= CROPS[plot.cropId].growDays) n += 1;
  }
  return n;
}

export function plantedCount(state) {
  let n = 0;
  for (const plot of state.plots) {
    if (plot.cropId) n += 1;
  }
  return n;
}

/** Show a short toast message (canvas time, in ms since the page loaded). */
export function say(state, text, now) {
  state.message = text;
  state.messageUntil = now + 2600;
}
