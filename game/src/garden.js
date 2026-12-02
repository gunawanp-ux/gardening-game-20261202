// The gardening rules: planting, watering, harvesting, weeds, weather and the
// overnight step that grows every watered crop and turns the calendar.
import { CROPS, SEASONS, growthStage, seasonOfDay, sellPriceOf } from './crops.js';
import { PLOT_COUNT, emptyPlot, rollWeather, say } from './state.js';

export const TOOLS = {
  can: { id: 'can', name: 'Watering Can', key: '1', hint: 'Click a plot to water it' },
  trowel: { id: 'trowel', name: 'Trowel', key: '2', hint: 'Click a plot to plant the selected seed' },
  basket: { id: 'basket', name: 'Harvest Basket', key: '3', hint: 'Click a ripe crop to harvest it' },
  hoe: { id: 'hoe', name: 'Hoe', key: '4', hint: 'Click a weed to clear it' },
};

/** Is this plot's crop fully grown and ready to pick? */
export function isReady(plot) {
  if (!plot.cropId) return false;
  return plot.progress >= CROPS[plot.cropId].growDays;
}

/** Plant the selected seed in an empty, weed-free plot. Returns true on success. */
export function plantSeed(state, plotIndex, now) {
  const plot = state.plots[plotIndex];
  if (!plot || plot.cropId || plot.weed) return false;
  const cropId = state.selectedSeed;
  if ((state.seeds[cropId] ?? 0) <= 0) {
    say(state, `No ${CROPS[cropId].name} seeds left — buy more in the shop!`, now);
    return false;
  }
  state.seeds[cropId] -= 1;
  plot.cropId = cropId;
  plot.progress = 0;
  plot.moisture = 0;
  say(state, `Planted a ${CROPS[cropId].name} seed. Water it!`, now);
  return true;
}

/** Water a plot: moist soil lets its crop grow overnight. Returns true on success. */
export function waterPlot(state, plotIndex, now) {
  const plot = state.plots[plotIndex];
  if (!plot || !plot.cropId) return false;
  if (plot.moisture >= 2) {
    say(state, 'This soil is already soaked.', now);
    return false;
  }
  plot.moisture = 2;
  say(state, 'Splish! Watered.', now);
  return true;
}

/** Pick a ripe crop into the harvest basket. Returns true on success. */
export function harvestPlot(state, plotIndex, now) {
  const plot = state.plots[plotIndex];
  if (!plot || !isReady(plot)) return false;
  const crop = CROPS[plot.cropId];
  state.harvest[plot.cropId] += 1;
  state.totalHarvested += 1;
  state.plots[plotIndex] = emptyPlot();
  say(state, `Harvested a ${crop.name}! Sell it from your basket.`, now);
  return true;
}

/** Clear a weed from a plot. Returns true on success. */
export function clearWeed(state, plotIndex, now) {
  const plot = state.plots[plotIndex];
  if (!plot || !plot.weed) return false;
  plot.weed = false;
  say(state, 'Weed cleared. The bed is ready again.', now);
  return true;
}

/** Use the currently selected tool on a plot. Returns true if something happened. */
export function useToolOnPlot(state, plotIndex, now) {
  if (state.tool === 'can') return waterPlot(state, plotIndex, now);
  if (state.tool === 'trowel') return plantSeed(state, plotIndex, now);
  if (state.tool === 'basket') return harvestPlot(state, plotIndex, now);
  if (state.tool === 'hoe') return clearWeed(state, plotIndex, now);
  return false;
}

/** Buy one seed packet of a crop, if the player can afford it. */
export function buySeed(state, cropId, now) {
  const crop = CROPS[cropId];
  if (state.coins < crop.seedCost) {
    say(state, `Not enough coins for ${crop.name} seeds (${crop.seedCost}c).`, now);
    return false;
  }
  state.coins -= crop.seedCost;
  state.seeds[cropId] = (state.seeds[cropId] ?? 0) + 1;
  say(state, `Bought 1 ${crop.name} seed for ${crop.seedCost}c.`, now);
  return true;
}

/** Sell every harvested crop at today's prices. Returns coins earned. */
export function sellAllHarvest(state, now) {
  let earned = 0;
  let sold = 0;
  for (const cropId of Object.keys(state.harvest)) {
    const count = state.harvest[cropId];
    if (count <= 0) continue;
    const crop = CROPS[cropId];
    const price = sellPriceOf(crop, state.day);
    earned += count * price;
    sold += count;
    state.harvest[cropId] = 0;
  }
  if (sold === 0) {
    say(state, 'Nothing to sell yet — harvest a ripe crop first.', now);
    return 0;
  }
  state.coins += earned;
  state.totalEarned += earned;
  state.seasonEarned += earned;
  if (state.seasonEarned >= state.seasonGoal && !state.goalMet) {
    state.goalMet = true;
    state.coins += 25;
    say(state, `Sold ${sold} crops for ${earned}c — season goal met! Bonus +25c!`, now);
  } else {
    say(state, `Sold ${sold} crops for ${earned}c.`, now);
  }
  return earned;
}

/**
 * End the day: watered crops grow one step, soil dries a little, rain waters
 * everything, weeds may sprout on empty beds, the calendar turns and a new
 * season brings a fresh goal. Returns a short summary of what happened.
 */
export function endDay(state) {
  const summary = { grew: 0, ripened: 0, weeds: 0, rained: false };
  const wasRainy = state.weather === 'Rainy';
  if (wasRainy) summary.rained = true;
  for (let i = 0; i < PLOT_COUNT; i += 1) {
    const plot = state.plots[i];
    if (wasRainy && plot.cropId) plot.moisture = 2;
    if (plot.cropId) {
      const crop = CROPS[plot.cropId];
      const before = growthStage(crop, plot.progress);
      if (plot.moisture > 0 && plot.progress < crop.growDays) {
        plot.progress += 1;
        summary.grew += 1;
        if (growthStage(crop, plot.progress) > before && plot.progress >= crop.growDays) summary.ripened += 1;
      }
      plot.moisture = Math.max(0, plot.moisture - 1);
    } else if (!plot.weed && state.rng() < 0.08) {
      plot.weed = true;
      summary.weeds += 1;
    }
  }
  const oldSeason = seasonOfDay(state.day);
  state.day += 1;
  if (state.day > SEASONS.length * 10) {
    state.day = 1;
    state.year += 1;
  }
  rollWeather(state);
  if (seasonOfDay(state.day) !== oldSeason) {
    state.seasonEarned = 0;
    state.goalMet = false;
    summary.newSeason = SEASONS[seasonOfDay(state.day)];
  }
  return summary;
}
