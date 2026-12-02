// SUNSPROUT tuning: crops, seasons, economy and day rhythm.
// Every number the garden runs on lives here, so balancing is one edit.
export const VIEW_W = 1280;
export const VIEW_H = 720;

export const COLS = 6;
export const ROWS = 4;
export const PLOT_COUNT = COLS * ROWS;

export const DAYS_PER_SEASON = 5;
export const SEASONS_PER_YEAR = 4;
export const TOTAL_DAYS = DAYS_PER_SEASON * SEASONS_PER_YEAR; // 20-day year
export const DAY_SECONDS = 40; // real seconds per garden day
export const START_COINS = 60;

export const SEASONS = [
  { name: 'Spring', short: 'SPR', sky: '#bfe3a8', grass: '#8fbf6a', grassDark: '#7aad58', accent: '#ff8fb3', soil: '#7a5230' },
  { name: 'Summer', short: 'SUM', sky: '#ffe9a8', grass: '#a5c94f', grassDark: '#8fb53e', accent: '#ff6b4a', soil: '#8a5a33' },
  { name: 'Autumn', short: 'AUT', sky: '#f7c98a', grass: '#c98f4a', grassDark: '#b57d3c', accent: '#ff9f1c', soil: '#6e4a2c' },
  { name: 'Winter', short: 'WIN', sky: '#cfe4f2', grass: '#a9c6b8', grassDark: '#93b3a4', accent: '#7ec8e3', soil: '#5f4630' },
];

// season: 0 Spring, 1 Summer, 2 Autumn, 3 Winter, -1 any season.
// growDays: days of watering needed to reach harvest. In-season crops grow
// one day faster and sell for 50% more; out-of-season crops grow slower.
export const CROPS = [
  { id: 'pea',     name: 'Pea Pod',     season: 0,  growDays: 2, seedPrice: 4, sellPrice: 10, leaf: '#5da83c', fruit: '#8fd14f', fruitDark: '#6db32e' },
  { id: 'tomato',  name: 'Sun Tomato',  season: 1,  growDays: 3, seedPrice: 6, sellPrice: 16, leaf: '#3f9142', fruit: '#e84a3a', fruitDark: '#c93325' },
  { id: 'pumpkin', name: 'Moon Pumpkin',season: 2,  growDays: 4, seedPrice: 8, sellPrice: 24, leaf: '#4a7d2e', fruit: '#f28c1e', fruitDark: '#d9730d' },
  { id: 'berry',   name: 'Frost Berry', season: 3,  growDays: 3, seedPrice: 6, sellPrice: 16, leaf: '#4a6fa5', fruit: '#7a5fd0', fruitDark: '#5f46b0' },
  { id: 'corn',    name: 'Golden Corn', season: -1, growDays: 3, seedPrice: 5, sellPrice: 14, leaf: '#6a9a2e', fruit: '#f2c531', fruitDark: '#d9a91c' },
];

export const PEST_REWARD = 2;      // coins for squashing one aphid
export const RAIN_CHANCE = 0.25;   // chance a new day brings rain
export const PEST_CHANCE = 0.30;   // chance a new day brings an aphid
export const WATER_DRY = 0.35;     // moisture left after a dry day ends
export const GROW_WATERED = 1;     // growth days per watered day
export const GROW_DRY = 0.25;      // growth days per thirsty day
export const GROW_SEASON_BONUS = 0.5; // extra growth per day in season

export function cropById(id) {
  return CROPS.find((c) => c.id === id);
}
export function seasonOfDay(day) {
  return Math.floor((day - 1) / DAYS_PER_SEASON) % SEASONS_PER_YEAR;
}
export function dayInSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}
export function inSeason(crop, day) {
  return crop.season === -1 || crop.season === seasonOfDay(day);
}
export function sellValue(crop, day) {
  return inSeason(crop, day) ? Math.round(crop.sellPrice * 1.5) : crop.sellPrice;
}
export function gradeFor(score) {
  if (score >= 1500) return 'S';
  if (score >= 1000) return 'A';
  if (score >= 600) return 'B';
  if (score >= 300) return 'C';
  return 'D';
}
