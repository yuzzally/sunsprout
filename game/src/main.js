// SUNSPROUT main: fixed-step loop, screens, and every click and key.
// The game boots to its title; Enter or a click starts the year.
import { VIEW_W, VIEW_H, CROPS, COLS, ROWS } from './config.js';
import { mulberry32 } from './random.js';
import {
  newGarden, tick, endDay, plantSeed, waterPlot, harvestPlot, squashPest,
  buySeed, sellBasket, isReady, seasonName,
} from './state.js';
import { newInput, attachInput, drainEvents } from './input.js';
import { playSound, setMuted, startPad } from './audio.js';
import {
  drawScene, drawTitle, drawPause, drawOver, plotIndexAt, plotRect,
  seedCardRect, toolCardRect, sellButtonRect, endDayButtonRect,
} from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') || '7');

const state = newGarden(seed);
const input = newInput();
attachInput(canvas, input);

let rng = mulberry32(seed * 7919 + 13);
let lastTime = performance.now();
let elapsed = 0;

// A staged screenshot (?shot=...) builds its garden and freezes the clock.
if (shotName) {
  stageShot(state, shotName, seed);
  if (state.stagedMouse) {
    input.mouseX = state.stagedMouse.x;
    input.mouseY = state.stagedMouse.y;
  }
}

function say(text) {
  if (statusEl) statusEl.textContent = text;
}

function startGame() {
  const fresh = newGarden((Math.random() * 1e9) | 0);
  Object.assign(state, fresh);
  state.staged = false;
  delete state.stagedMouse;
  rng = mulberry32(state.seed * 7919 + 13);
  state.screen = 'play';
  playSound('click');
  startPad();
  say('Day 1 of Spring. Plant a seed in an empty bed.');
}

function usePlot(index) {
  const plot = state.plots[index];
  if (!plot) return;
  if (plot.pest) {
    const ev = squashPest(state, index);
    if (ev) { playSound('squash'); say('Squashed an aphid, plus 2 coins.'); }
    return;
  }
  if (state.toolSeed) {
    const ev = plantSeed(state, index);
    if (ev === 'plant') { playSound('plant'); say(`Planted ${CROPS[state.seedPick].name}. Water it to grow.`); }
    else if (ev === 'noseed') { playSound('error'); state.toast = 'No seeds of that kind — buy more!'; state.toastUntil = state.time + 2; }
    else if (ev === 'poor') { playSound('error'); state.toast = 'Not enough coins for that seed.'; state.toastUntil = state.time + 2; }
    else if (ev === null) { playSound('error'); }
    return;
  }
  if (state.tool === 'can') {
    const ev = waterPlot(state, index);
    if (ev === 'water') playSound('water');
    else if (ev === 'wet') { playSound('error'); state.toast = 'That bed is already soaked.'; state.toastUntil = state.time + 2; }
    return;
  }
  // Hand: harvest ripe crops, nothing else.
  if (isReady(plot)) {
    const ev = harvestPlot(state, index);
    if (ev) { playSound('harvest'); say('Harvested! It waits in the basket until dusk.'); }
  }
}

function handleClick(x, y) {
  if (state.screen === 'title') { startGame(); return; }
  if (state.screen === 'over') { startGame(); return; }
  if (state.screen === 'pause') { state.screen = 'play'; return; }
  // Seed cards: click once to pick the seed, click the picked one again
  // to buy another (same for the 1-5 keys).
  for (let i = 0; i < CROPS.length; i++) {
    const r = seedCardRect(i);
    if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) {
      if (state.toolSeed && state.seedPick === i) {
        const ev = buySeed(state, i);
        if (ev === 'buy') { playSound('buy'); say(`Bought one ${CROPS[i].name} seed.`); }
        else { playSound('error'); state.toast = 'Not enough coins for that seed.'; state.toastUntil = state.time + 2; }
      } else {
        state.toolSeed = true;
        state.seedPick = i;
        playSound('click');
        say(`${CROPS[i].name} selected. Click an empty bed to plant it.`);
      }
      return;
    }
  }
  // Tool belt.
  for (const kind of ['hand', 'can']) {
    const r = toolCardRect(kind);
    if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) {
      state.tool = kind;
      state.toolSeed = false;
      playSound('click');
      say(kind === 'can' ? 'Watering can in hand.' : 'Hand ready to harvest.');
      return;
    }
  }
  // Sell + end day buttons.
  const sell = sellButtonRect();
  if (x >= sell.x && x < sell.x + sell.w && y >= sell.y && y < sell.y + sell.h) {
    const paid = sellBasket(state);
    if (paid > 0) playSound('coin');
    else { playSound('error'); state.toast = 'Basket is empty — harvest something first.'; state.toastUntil = state.time + 2; }
    return;
  }
  const end = endDayButtonRect();
  if (x >= end.x && x < end.x + end.w && y >= end.y && y < end.y + end.h) {
    advanceDay();
    return;
  }
  // Garden beds.
  const index = plotIndexAt(x, y);
  if (index >= 0) {
    state.cursor = index;
    usePlot(index);
  }
}

function advanceDay() {
  const ev = endDay(state, rng);
  if (ev === 'over') { playSound('over'); say(`Harvest Festival! Final score ${state.finalScore}.`); }
  else if (ev === 'rain') playSound('rain');
  else playSound('day');
}

function dispatchKey(key) {
  const s = state;
  // Start / restart / work a bed: Enter or Space, in the order pressed.
  if (key === 'Enter' || key === ' ') {
    if (s.screen === 'title' || s.screen === 'over') { startGame(); return; }
    if (s.screen === 'play') { usePlot(s.cursor); return; }
  }
  if (key === 'p' || key === 'P' || key === 'Escape') {
    if (s.screen === 'play') { s.screen = 'pause'; playSound('click'); }
    else if (s.screen === 'pause') { s.screen = 'play'; playSound('click'); }
  }
  // Restart works from the Festival screen too.
  if (key === 'r' || key === 'R') {
    if (s.screen === 'over' || s.screen === 'play') { startGame(); return; }
  }
  if (s.screen !== 'play') return;
  if (key === 'm' || key === 'M') {
    s.muted = !s.muted;
    setMuted(s.muted);
    return;
  }
  if (key === 'n' || key === 'N') { advanceDay(); return; }
  if (key === 's' || key === 'S') {
    const paid = sellBasket(s);
    if (paid > 0) playSound('coin');
    return;
  }
  if (key === '0') { s.tool = 'can'; s.toolSeed = false; playSound('click'); return; }
  if (key === 'h' || key === 'H') { s.tool = 'hand'; s.toolSeed = false; playSound('click'); return; }
  const num = Number(key);
  if (key >= '1' && key <= '5' && Number.isInteger(num)) {
    const i = num - 1;
    if (s.toolSeed && s.seedPick === i) {
      const ev = buySeed(s, i);
      if (ev === 'buy') playSound('buy');
      else playSound('error');
    } else {
      s.toolSeed = true;
      s.seedPick = i;
      playSound('click');
    }
    return;
  }
  // Keyboard cursor: arrows move across the beds, Space/Enter works a bed.
  const col = s.cursor % COLS;
  const row = Math.floor(s.cursor / COLS);
  if (key === 'ArrowLeft' && col > 0) s.cursor -= 1;
  if (key === 'ArrowRight' && col < COLS - 1) s.cursor += 1;
  if (key === 'ArrowUp' && row > 0) s.cursor -= COLS;
  if (key === 'ArrowDown' && row < ROWS - 1) s.cursor += COLS;
}

// Keys and clicks dispatch in the order they arrived, so ArrowRight then
// Space moves the cursor and then works the new bed, and a tool key
// pressed just before a click applies to that click.
function handleEvents() {
  for (const ev of drainEvents(input)) {
    if (ev.type === 'click') handleClick(ev.x, ev.y);
    else dispatchKey(ev.key);
  }
}

function frame(now) {
  const dt = Math.min(0.1, (now - lastTime) / 1000);
  lastTime = now;
  elapsed += dt;
  handleEvents();
  if (!state.staged) {
    const ev = tick(state, dt, rng);
    if (ev === 'over') playSound('over');
    else if (ev === 'rain') playSound('rain');
    else if (ev === 'day') playSound('day');
  } else {
    state.time += dt;
  }
  if (state.screen === 'title') drawTitle(ctx, state, elapsed);
  else if (state.screen === 'pause') { drawScene(ctx, state, input, elapsed); drawPause(ctx); }
  else if (state.screen === 'over') { drawScene(ctx, state, input, elapsed); drawOver(ctx, state); }
  else drawScene(ctx, state, input, elapsed);
  // Staged screenshots freeze after the first painted frame.
  if (shotName && !window.__shotReady) {
    window.__shotReady = true;
  }
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);

// Read-only hooks for playtests and screenshots: the garden, its state,
// and the plot rects the tests click on.
window.__garden = {
  state,
  input,
  plotRect,
  seasonName: () => seasonName(state),
};
