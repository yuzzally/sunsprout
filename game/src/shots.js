// SUNSPROUT screenshot staging: deterministic garden states built from a
// seed, so each screenshot is a real render of the game's own code at a
// real play state. ?shot=cover|grow|harvest|seasons&seed=N
import { CROPS } from './config.js';
import { mulberry32 } from './random.js';
import { newGarden, emptyPlot } from './state.js';
import { plotRect } from './render.js';

// Fill a plot with a crop at a given growth stage (0 seed .. 4 ready).
function stagePlot(state, index, cropIndex, stage, water) {
  const plot = state.plots[index];
  plot.crop = cropIndex;
  const crop = CROPS[cropIndex];
  plot.growth = stage === 4 ? crop.growDays : (stage / 4) * crop.growDays;
  plot.water = water === undefined ? 0.8 : water;
  plot.pest = false;
}

export function stageShot(state, name, seed) {
  const rng = mulberry32(seed);
  // Start from a fresh garden, then sculpt the scene.
  const fresh = newGarden(seed);
  Object.assign(state, fresh);
  state.screen = 'play';
  state.over = false;

  if (name === 'cover') {
    // SPRING, day 3: beds at every stage, can in hand, a full basket.
    state.day = 3;
    state.coins = 128;
    state.score = 340;
    state.coinsEarned = 96;
    state.harvested = 9;
    state.seeds = { pea: 6, tomato: 4, pumpkin: 3, berry: 2, corn: 5 };
    state.basket = { pea: 4, tomato: 2, pumpkin: 0, berry: 1, corn: 3 };
    // Row 1: pea at stages 0..4 mixed with tomato.
    stagePlot(state, 0, 0, 0, 0.9);
    stagePlot(state, 1, 0, 1, 0.9);
    stagePlot(state, 2, 0, 2, 0.9);
    stagePlot(state, 3, 0, 3, 0.9);
    stagePlot(state, 4, 0, 4, 0.7);
    stagePlot(state, 5, 1, 1, 0.9);
    // Row 2: tomato growing, corn mid-stage, one thirsty bed.
    stagePlot(state, 6, 1, 2, 0.9);
    stagePlot(state, 7, 1, 3, 0.9);
    stagePlot(state, 8, 1, 4, 0.7);
    stagePlot(state, 9, 4, 2, 0.9);
    stagePlot(state, 10, 4, 3, 0.9);
    stagePlot(state, 11, 4, 1, 0.15);
    // Row 3: pumpkin + berry at several stages.
    stagePlot(state, 12, 2, 1, 0.9);
    stagePlot(state, 13, 2, 2, 0.9);
    stagePlot(state, 14, 2, 3, 0.9);
    stagePlot(state, 15, 3, 2, 0.9);
    stagePlot(state, 16, 3, 3, 0.9);
    stagePlot(state, 17, 3, 4, 0.7);
    // Row 4: a second pea row ripening + one empty bed to plant in.
    stagePlot(state, 18, 0, 3, 0.9);
    stagePlot(state, 19, 0, 4, 0.7);
    stagePlot(state, 20, 1, 2, 0.9);
    stagePlot(state, 21, 4, 4, 0.7);
    stagePlot(state, 22, 2, 2, 0.9);
    state.plots[23] = emptyPlot();
    // The watering can is in hand, hovering a thirsty bed, droplets falling.
    state.tool = 'can';
    state.toolSeed = false;
    const thirsty = plotRect(11);
    state.stagedMouse = { x: thirsty.x + thirsty.w / 2, y: thirsty.y + thirsty.h / 2 };
    state.cursor = 11;
  } else if (name === 'grow') {
    // SUMMER, day 8: a lush mid-season garden, hand tool, one aphid to squash.
    state.day = 8;
    state.coins = 96;
    state.score = 620;
    state.coinsEarned = 210;
    state.harvested = 18;
    state.seeds = { pea: 3, tomato: 5, pumpkin: 2, berry: 1, corn: 4 };
    state.basket = { pea: 2, tomato: 3, pumpkin: 1, berry: 0, corn: 2 };
    const plan = [
      [0, 1, 2], [1, 1, 3], [2, 1, 4], [3, 4, 2], [4, 4, 3], [5, 4, 4],
      [6, 0, 2], [7, 0, 3], [8, 1, 2], [9, 2, 3], [10, 2, 2], [11, 3, 1],
      [12, 1, 3], [13, 4, 3], [14, 0, 4], [15, 2, 4], [16, 3, 3], [17, 1, 2],
      [18, 4, 2], [19, 0, 1], [20, 1, 4], [21, 2, 1], [22, 3, 2], [23, 4, 3],
    ];
    for (const [idx, crop, stage] of plan) stagePlot(state, idx, crop, stage, 0.85);
    state.plots[11].pest = true;
    state.tool = 'hand';
    state.toolSeed = false;
    state.cursor = 11;
    state.stagedMouse = { x: 700, y: 420 };
  } else if (name === 'harvest') {
    // AUTUMN, day 13: pumpkins and tomatoes ripe everywhere, basket full.
    state.day = 13;
    state.coins = 240;
    state.score = 980;
    state.coinsEarned = 420;
    state.harvested = 31;
    state.seeds = { pea: 2, tomato: 3, pumpkin: 4, berry: 2, corn: 2 };
    state.basket = { pea: 3, tomato: 5, pumpkin: 4, berry: 2, corn: 3 };
    const plan = [
      [0, 2, 4], [1, 2, 4], [2, 2, 3], [3, 1, 4], [4, 1, 4], [5, 1, 3],
      [6, 2, 4], [7, 0, 4], [8, 4, 4], [9, 1, 4], [10, 2, 3], [11, 3, 2],
      [12, 2, 4], [13, 1, 3], [14, 4, 4], [15, 0, 4], [16, 2, 4], [17, 3, 4],
      [18, 1, 4], [19, 2, 3], [20, 4, 3], [21, 0, 2], [22, 2, 4], [23, 1, 4],
    ];
    for (const [idx, crop, stage] of plan) stagePlot(state, idx, crop, stage, 0.75);
    state.tool = 'hand';
    state.toolSeed = false;
    state.cursor = 0;
    state.stagedMouse = { x: 300, y: 300 };
    state.toast = 'Market paid $86 for 6 harvest';
    state.toastUntil = 9999;
  } else if (name === 'seasons') {
    // WINTER, day 18: the year's last season, frost berries ripe, snow palette.
    state.day = 18;
    state.coins = 312;
    state.score = 1240;
    state.coinsEarned = 580;
    state.harvested = 42;
    state.seeds = { pea: 1, tomato: 1, pumpkin: 2, berry: 5, corn: 1 };
    state.basket = { pea: 1, tomato: 2, pumpkin: 3, berry: 4, corn: 1 };
    const plan = [
      [0, 3, 4], [1, 3, 4], [2, 3, 3], [3, 3, 4], [4, 4, 3], [5, 3, 2],
      [6, 3, 4], [7, 2, 3], [8, 3, 4], [9, 0, 2], [10, 3, 3], [11, 4, 4],
      [12, 3, 2], [13, 3, 4], [14, 2, 4], [15, 3, 3], [16, 1, 2], [17, 3, 4],
      [18, 3, 4], [19, 4, 2], [20, 3, 3], [21, 2, 2], [22, 3, 4], [23, 3, 1],
    ];
    for (const [idx, crop, stage] of plan) stagePlot(state, idx, crop, stage, 0.7);
    state.toolSeed = true;
    state.seedPick = 3; // frost berry selected, ready to plant
    state.tool = 'hand';
    state.cursor = 5;
    state.stagedMouse = { x: 900, y: 500 };
    state.toast = 'Day 18 — Winter';
    state.toastUntil = 9999;
  }
  // Freeze the day clock so the staged frame never advances on its own.
  state.dayClock = 0;
  state.staged = true;
  void rng;
}
