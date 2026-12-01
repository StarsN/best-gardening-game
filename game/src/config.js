// Verdant Acres — configuration: crops, tools, weather, seasons, economy.
// Pure data + tiny deterministic RNG. No network, no libraries.
export const VIEW = { w: 1280, h: 800 };
export const DAY_LEN = 75; // seconds per in-game day
export const DAYS_PER_SEASON = 3;
export const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
export const SEASON_CROP = { Spring: 'strawberry', Summer: 'tomato', Autumn: 'pumpkin', Winter: 'carrot' };
export const SEASON_TINT = ['#bfe8a8', '#ffe9a8', '#f7c98a', '#cfe4f7'];

// Grid geometry (logical 1280x800 canvas).
export const GRID = { cols: 10, rows: 6, x: 16, y: 76, cellW: 82, cellH: 86, gap: 6 };
export const PANEL = { x: 908, w: 356 };
export const TOOLBAR = { y: 648, h: 140 };

export const CROPS = {
  carrot:     { name: 'Carrot',     seed: 2,  price: 6,  grow: 14, water: 55, color: '#ff7f2a', leaf: '#3f9e4d', emoji: '🥕', desc: 'Fast & hardy' },
  lettuce:    { name: 'Lettuce',    seed: 3,  price: 8,  grow: 16, water: 60, color: '#7ed957', leaf: '#4c9a3f', emoji: '🥬', desc: 'Leafy & quick' },
  sunflower:  { name: 'Sunflower',  seed: 4,  price: 12, grow: 20, water: 50, color: '#ffc93c', leaf: '#3f9e4d', emoji: '🌻', desc: 'Lures bees (+growth)' },
  tomato:     { name: 'Tomato',     seed: 5,  price: 14, grow: 24, water: 70, color: '#e8442e', leaf: '#2f7d32', emoji: '🍅', desc: 'Summer favourite' },
  strawberry: { name: 'Strawberry', seed: 7,  price: 18, grow: 26, water: 75, color: '#ff4d6d', leaf: '#2f7d32', emoji: '🍓', desc: 'Spring sweetheart' },
  pumpkin:    { name: 'Pumpkin',    seed: 10, price: 30, grow: 34, water: 80, color: '#ff8c1a', leaf: '#2f7d32', emoji: '🎃', desc: 'Autumn jackpot' },
};
export const CROP_KEYS = Object.keys(CROPS);

export const TOOLS = [
  { id: 'hoe',        key: '1', name: 'Hoe',        icon: '⛏️', desc: 'Till grass into soil' },
  { id: 'seeds',      key: '2', name: 'Seeds',      icon: '🌱', desc: 'Plant selected seed' },
  { id: 'water',      key: '3', name: 'Water',      icon: '💧', desc: 'Water a plot' },
  { id: 'harvest',    key: '4', name: 'Harvest',    icon: '🧺', desc: 'Pick ripe crops' },
  { id: 'spray',      key: '5', name: 'Spray',      icon: '🧴', desc: 'Cure aphid pests' },
  { id: 'shovel',     key: '6', name: 'Shovel',     icon: '🪏', desc: 'Clear weeds & dead crops' },
  { id: 'fertilizer', key: '7', name: 'Feed',       icon: '✨', desc: 'Compost: 2x growth (5c)' },
];

export const WEATHERS = {
  sunny:  { label: 'Sunny',  growth: 1.25, icon: '☀️' },
  cloudy: { label: 'Cloudy', growth: 1.0,  icon: '☁️' },
  rainy:  { label: 'Rainy',  growth: 1.0,  icon: '🌧️' },
  storm:  { label: 'Storm',  growth: 0.8,  icon: '⛈️' },
};
export const WEATHER_KEYS = Object.keys(WEATHERS);

export const DECOR = {
  scarecrow: { name: 'Scarecrow', cost: 45, desc: 'No pests nearby' },
  fountain:  { name: 'Fountain',  cost: 60, desc: '+15% growth nearby' },
  beehive:   { name: 'Beehive',   cost: 50, desc: 'Bees pollinate crops' },
};

export const EXPAND_COST = 60; // unlock the last 2 garden columns
export const START_COINS = 40;

/** Deterministic RNG (mulberry32) so ?seed= replays the same garden. */
export function makeRng(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function pick(rng, arr) { return arr[Math.floor(rng() * arr.length)]; }
export function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
