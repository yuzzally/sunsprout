// SUNSPROUT garden state: plots, seeds, harvest basket, days and seasons,
// and every action the player can take on a plot.
import {
  CROPS, PLOT_COUNT, TOTAL_DAYS, DAYS_PER_SEASON, DAY_SECONDS, START_COINS,
  PEST_REWARD, RAIN_CHANCE, PEST_CHANCE, WATER_DRY, GROW_WATERED, GROW_DRY,
  GROW_SEASON_BONUS, seasonOfDay, inSeason, sellValue,
} from './config.js';

export function emptyPlot() {
  return { crop: null, growth: 0, water: 0, pest: false };
}

export function newGarden(seed) {
  const rngState = seed;
  return {
    seed: rngState,
    screen: 'title', // title | play | pause | over
    day: 1,
    dayClock: 0, // seconds into the current day
    coins: START_COINS,
    coinsEarned: 0,
    score: 0,
    seeds: { pea: 4, tomato: 2, pumpkin: 1, berry: 1, corn: 3 },
    basket: { pea: 0, tomato: 0, pumpkin: 0, berry: 0, corn: 0 },
    harvested: 0,
    planted: 0,
    watered: 0,
    pestsSquashed: 0,
    plots: Array.from({ length: PLOT_COUNT }, () => emptyPlot()),
    weather: 'sunny', // sunny | rain
    rainToday: false,
    tool: 'hand', // hand | can
    seedPick: 0, // index into CROPS when tool is a seed
    toolSeed: false, // true when a seed (not the hand/can) is the active tool
    cursor: 0, // keyboard cursor plot index
    toast: '',
    toastUntil: 0,
    time: 0,
    over: false,
    finalScore: 0,
    muted: false,
  };
}

export function seasonIndex(state) {
  return seasonOfDay(state.day);
}

export function plotStage(plot) {
  if (plot.crop === null) return -1;
  const crop = CROPS[plot.crop];
  const frac = Math.min(1, plot.growth / crop.growDays);
  if (frac >= 1) return 4;
  if (frac >= 0.75) return 3;
  if (frac >= 0.45) return 2;
  if (frac > 0) return 1;
  return 0;
}

export function isReady(plot) {
  return plot.crop !== null && plotStage(plot) === 4;
}

export function plotAt(state, col, row) {
  return state.plots[row * 6 + col];
}

// ---- player actions, each returns a short event name for sound + toast ----

export function plantSeed(state, plotIndex) {
  const plot = state.plots[plotIndex];
  if (!plot || plot.crop !== null) return null;
  const crop = CROPS[state.seedPick];
  if (state.seeds[crop.id] <= 0) return 'noseed';
  if (state.coins < crop.seedPrice) return 'poor';
  state.seeds[crop.id] -= 1;
  state.coins -= crop.seedPrice;
  plot.crop = state.seedPick;
  plot.growth = 0;
  plot.water = 0.25;
  plot.pest = false;
  state.planted += 1;
  return 'plant';
}

export function waterPlot(state, plotIndex) {
  const plot = state.plots[plotIndex];
  if (!plot || plot.crop === null) return null;
  if (plot.water >= 0.99) return 'wet';
  plot.water = 1;
  state.watered += 1;
  return 'water';
}

export function harvestPlot(state, plotIndex) {
  const plot = state.plots[plotIndex];
  if (!plot || !isReady(plot)) return null;
  const crop = CROPS[plot.crop];
  state.basket[crop.id] += 1;
  state.harvested += 1;
  state.score += 10;
  state.plots[plotIndex] = emptyPlot();
  return 'harvest';
}

export function squashPest(state, plotIndex) {
  const plot = state.plots[plotIndex];
  if (!plot || !plot.pest) return null;
  plot.pest = false;
  state.coins += PEST_REWARD;
  state.coinsEarned += PEST_REWARD;
  state.score += 5;
  state.pestsSquashed += 1;
  return 'squash';
}

export function buySeed(state, cropIndex) {
  const crop = CROPS[cropIndex];
  if (state.coins < crop.seedPrice) return 'poor';
  state.coins -= crop.seedPrice;
  state.seeds[crop.id] += 1;
  return 'buy';
}

export function sellBasket(state) {
  let total = 0;
  let count = 0;
  for (const crop of CROPS) {
    const n = state.basket[crop.id];
    if (n > 0) {
      total += n * sellValue(crop, state.day);
      count += n;
      state.basket[crop.id] = 0;
    }
  }
  if (count === 0) return 0;
  state.coins += total;
  state.coinsEarned += total;
  state.score += total;
  state.toast = `Market paid $${total} for ${count} harvest`;
  state.toastUntil = state.time + 3;
  return total;
}

// ---- the day tick: growth, drying, weather, pests, season change ----

export function endDay(state, rng) {
  // Growth: watered crops grow, thirsty ones barely creep.
  for (const plot of state.plots) {
    if (plot.crop === null) continue;
    const crop = CROPS[plot.crop];
    let gain = plot.water >= 0.3 ? GROW_WATERED : GROW_DRY;
    if (inSeason(crop, state.day)) gain += GROW_SEASON_BONUS;
    plot.growth = Math.min(crop.growDays, plot.growth + gain);
    plot.water = Math.max(0, plot.water - (1 - WATER_DRY));
  }
  // The market buys the day's basket at dusk.
  sellBasket(state);
  state.day += 1;
  state.dayClock = 0;
  if (state.day > TOTAL_DAYS) {
    state.over = true;
    state.screen = 'over';
    state.finalScore = state.score;
    return 'over';
  }
  // New day weather: rain waters every bed for free.
  state.rainToday = rng() < RAIN_CHANCE;
  state.weather = state.rainToday ? 'rain' : 'sunny';
  if (state.rainToday) {
    for (const plot of state.plots) if (plot.crop !== null) plot.water = 1;
  }
  // Aphids arrive on a growing crop.
  if (rng() < PEST_CHANCE) {
    const hosts = state.plots.filter((p) => p.crop !== null && !p.pest && !isReady(p));
    if (hosts.length > 0) hosts[Math.floor(rng() * hosts.length)].pest = true;
  }
  state.toast = state.rainToday
    ? `Day ${state.day} — rain waters every bed!`
    : `Day ${state.day} — ${['Spring', 'Summer', 'Autumn', 'Winter'][seasonIndex(state)]}`;
  state.toastUntil = state.time + 3;
  return state.rainToday ? 'rain' : 'day';
}

// Real-time clock: days pass on their own unless the game is staged/frozen.
export function tick(state, dt, rng) {
  if (state.screen !== 'play' || state.over) return null;
  state.time += dt;
  state.dayClock += dt;
  if (state.dayClock >= DAY_SECONDS) {
    return endDay(state, rng);
  }
  return null;
}

export function dayProgress(state) {
  return Math.min(1, state.dayClock / DAY_SECONDS);
}

export function basketValue(state) {
  let total = 0;
  for (const crop of CROPS) total += state.basket[crop.id] * sellValue(crop, state.day);
  return total;
}

export function basketCount(state) {
  return CROPS.reduce((n, c) => n + state.basket[c.id], 0);
}

export function seasonName(state) {
  return ['Spring', 'Summer', 'Autumn', 'Winter'][seasonIndex(state)];
}
