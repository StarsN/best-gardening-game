// Verdant Acres — world simulation: farming, weather, seasons, pests, orders, economy.
// All rules live here; render.js only draws, input.js only dispatches.
import {
  CROPS, CROP_KEYS, DAY_LEN, DAYS_PER_SEASON, SEASONS, SEASON_CROP,
  WEATHERS, WEATHER_KEYS, DECOR, EXPAND_COST, GRID, START_COINS,
  makeRng, pick, clamp,
} from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_DAYEND = 'dayend';
export const SCREEN_YEAREND = 'yearend';

export function newPlot() {
  return { soil: 'grass', crop: null, weed: false, water: 0, fed: 0 };
}

export function createWorld(seed = 1) {
  const rng = makeRng(seed);
  const plots = [];
  for (let i = 0; i < GRID.cols * GRID.rows; i++) plots.push(newPlot());
  const world = {
    seed, rng,
    screen: SCREEN_TITLE,
    day: 1, dayTime: 0, seasonIdx: 0,
    coins: START_COINS, stars: 0,
    weather: 'sunny', weatherT: 18,
    plots, unlockedCols: 8,
    basket: {}, orders: [], prices: {},
    decor: { scarecrow: false, fountain: false, beehive: false },
    bees: [], particles: [], floaters: [],
    stats: { planted: 0, harvested: 0, earned: 0, delivered: 0, sold: 0 },
    selectedTool: 'hoe', selectedSeed: 'carrot',
    message: '', messageT: 0,
    hover: null, // {col,row} or null
    pestT: 9, weedT: 12, orderT: 0, beeT: 0,
    daySummary: null, yearSummary: null,
    best: 0, elapsed: 0,
  };
  for (const k of CROP_KEYS) world.basket[k] = 0;
  rollPrices(world);
  for (let i = 0; i < 3; i++) world.orders.push(makeOrder(world));
  return world;
}

export function seasonName(world) { return SEASONS[world.seasonIdx]; }
export function totalDays() { return DAYS_PER_SEASON * SEASONS.length; }
export function isYearDone(world) { return world.day > totalDays(); }

export function plotAt(world, col, row) {
  if (col < 0 || row < 0 || col >= GRID.cols || row >= GRID.rows) return null;
  return world.plots[row * GRID.cols + col];
}
export function plotLocked(world, col) { return col >= world.unlockedCols; }
export function plotXY(col, row) {
  return {
    x: GRID.x + col * (GRID.cellW + GRID.gap),
    y: GRID.y + row * (GRID.cellH + GRID.gap),
    w: GRID.cellW, h: GRID.cellH,
  };
}

function rollPrices(world) {
  for (const k of CROP_KEYS) {
    const base = CROPS[k].price;
    const seasonBonus = SEASON_CROP[seasonName(world)] === k ? 1.5 : 1;
    world.prices[k] = Math.max(1, Math.round(base * seasonBonus * (0.85 + world.rng() * 0.4)));
  }
}

function makeOrder(world) {
  const crop = pick(world.rng, CROP_KEYS);
  const qty = 2 + Math.floor(world.rng() * 3);
  const total = 50 + Math.floor(world.rng() * 50);
  return { crop, qty, reward: world.prices[crop] * qty + 6, stars: 1, t: total, total };
}

export function say(world, msg) { world.message = msg; world.messageT = 3.2; }

export function addFloater(world, x, y, text, color = '#fff') {
  world.floaters.push({ x, y, text, color, t: 1.4 });
}
export function burst(world, x, y, color, n = 10) {
  for (let i = 0; i < n; i++) {
    world.particles.push({
      x, y, vx: (world.rng() - 0.5) * 160, vy: -40 - world.rng() * 120,
      color, t: 0.6 + world.rng() * 0.5, size: 2 + world.rng() * 3,
    });
  }
}

/** Apply the selected tool to a plot. Returns true when something happened. */
export function useTool(world, col, row) {
  const p = plotAt(world, col, row);
  if (!p || world.screen !== SCREEN_PLAY) return false;
  if (plotLocked(world, col)) { say(world, '🔒 Locked bed — buy Expand Garden first!'); return false; }
  const { x, y, w, h } = plotXY(col, row);
  const cx = x + w / 2, cy = y + h / 2;
  const tool = world.selectedTool;

  if (tool === 'hoe') {
    if (p.soil === 'grass' && !p.crop) { p.soil = 'tilled'; p.water = 30; burst(world, cx, cy, '#8a5a2b', 8); return true; }
    say(world, p.crop ? 'Already planted here' : 'Already tilled'); return false;
  }
  if (tool === 'seeds') {
    const c = CROPS[world.selectedSeed];
    if (p.soil !== 'tilled') { say(world, 'Till the grass first (Hoe)'); return false; }
    if (p.crop) { say(world, 'Something already grows here'); return false; }
    if (p.weed) { say(world, 'Clear the weeds first (Shovel)'); return false; }
    if (world.coins < c.seed) { say(world, `Need ${c.seed} coins for ${c.name} seeds`); return false; }
    world.coins -= c.seed;
    p.crop = { type: world.selectedSeed, growth: 0, water: p.water, pest: false, fed: 0 };
    world.stats.planted++;
    burst(world, cx, cy, '#7ed957', 8);
    return true;
  }
  if (tool === 'water') {
    if (!p.crop && p.soil !== 'tilled') { say(world, 'Nothing to water here'); return false; }
    if (p.water >= 99) { say(world, 'Already soaked'); return false; }
    p.water = 100; if (p.crop) p.crop.water = 100;
    burst(world, cx, cy - 10, '#4db2ff', 12);
    return true;
  }
  if (tool === 'harvest') {
    if (!p.crop) { say(world, 'Nothing to harvest here'); return false; }
    if (p.crop.growth < 1) { say(world, `${CROPS[p.crop.type].name} is not ripe yet`); return false; }
    const type = p.crop.type;
    const bonus = world.decor.scarecrow ? 1 : 1;
    const yieldN = 1 + (type === 'pumpkin' ? 1 : 0);
    world.basket[type] += yieldN * bonus;
    world.stats.harvested += yieldN;
    addFloater(world, cx, y + 8, `+${yieldN} ${CROPS[type].emoji}`, '#ffe066');
    burst(world, cx, cy, CROPS[type].color, 14);
    p.crop = null; p.water = 40;
    return true;
  }
  if (tool === 'spray') {
    if (p.crop && p.crop.pest) { p.crop.pest = false; p.crop.health = 1; burst(world, cx, cy, '#b388ff', 10); say(world, 'Aphids gone — crop saved!'); return true; }
    say(world, 'No pests on this plot'); return false;
  }
  if (tool === 'shovel') {
    if (p.weed) { p.weed = false; world.coins += 1; addFloater(world, cx, y + 8, '+1 compost', '#a8e063'); return true; }
    if (p.crop && p.crop.growth < 1 && p.crop.pest) { p.crop = null; say(world, 'Removed the ruined crop'); return true; }
    say(world, 'Nothing to clear here'); return false;
  }
  if (tool === 'fertilizer') {
    if (!p.crop) { say(world, 'Feed a growing crop'); return false; }
    if (p.crop.fed > 0) { say(world, 'Already fed'); return false; }
    if (world.coins < 5) { say(world, 'Need 5 coins for compost'); return false; }
    world.coins -= 5; p.crop.fed = 1;
    burst(world, cx, cy, '#ffd93d', 12);
    say(world, 'Compost fed — 2x growth!');
    return true;
  }
  return false;
}

/** Sell everything of one crop from the basket at today's price. */
export function sellCrop(world, crop) {
  const n = world.basket[crop];
  if (!n) { say(world, `No ${CROPS[crop].name} in your basket`); return false; }
  const gain = n * world.prices[crop];
  world.coins += gain; world.basket[crop] = 0;
  world.stats.earned += gain; world.stats.sold += n;
  say(world, `Sold ${n}x ${CROPS[crop].name} for ${gain} coins!`);
  return true;
}

/** Deliver an order when the basket holds enough. */
export function deliverOrder(world, idx) {
  const o = world.orders[idx];
  if (!o) return false;
  if (world.basket[o.crop] < o.qty) { say(world, `Need ${o.qty}x ${CROPS[o.crop].name} (have ${world.basket[o.crop]})`); return false; }
  world.basket[o.crop] -= o.qty;
  world.coins += o.reward; world.stars += o.stars;
  world.stats.delivered++; world.stats.earned += o.reward;
  say(world, `Order done! +${o.reward} coins, +${o.stars} ★`);
  world.orders[idx] = makeOrder(world);
  return true;
}

export function buyDecor(world, id) {
  const d = DECOR[id];
  if (!d || world.decor[id]) return false;
  if (world.coins < d.cost) { say(world, `Need ${d.cost} coins for ${d.name}`); return false; }
  world.coins -= d.cost; world.decor[id] = true;
  if (id === 'beehive') for (let i = 0; i < 3; i++) world.bees.push(makeBee(world));
  say(world, `${d.name} placed! ${d.desc}`);
  return true;
}

export function buyExpand(world) {
  if (world.unlockedCols >= GRID.cols) { say(world, 'Garden is fully expanded'); return false; }
  if (world.coins < EXPAND_COST) { say(world, `Need ${EXPAND_COST} coins to expand`); return false; }
  world.coins -= EXPAND_COST; world.unlockedCols = GRID.cols;
  say(world, 'Garden expanded! 12 new beds');
  return true;
}

function makeBee(world) {
  return { x: 100 + world.rng() * 700, y: 120 + world.rng() * 400, tx: 0, ty: 0, t: 0, phase: world.rng() * 6 };
}

/** One simulation step (dt seconds). Pure rules; rendering never mutates. */
export function step(world, dt) {
  world.elapsed += dt;
  if (world.messageT > 0) world.messageT -= dt;
  for (const f of world.floaters) { f.t -= dt; f.y -= 22 * dt; }
  world.floaters = world.floaters.filter((f) => f.t > 0);
  for (const pt of world.particles) { pt.t -= dt; pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += 260 * dt; }
  world.particles = world.particles.filter((pt) => pt.t > 0);

  if (world.screen !== SCREEN_PLAY) return;

  // --- day clock ---
  world.dayTime += dt;
  if (world.dayTime >= DAY_LEN) endDay(world);

  // --- weather ---
  world.weatherT -= dt;
  if (world.weatherT <= 0) {
    world.weather = pick(world.rng, WEATHER_KEYS);
    world.weatherT = 16 + world.rng() * 14;
    if (world.weather === 'rainy' || world.weather === 'storm') {
      for (const p of world.plots) if (p.soil === 'tilled') { p.water = 100; if (p.crop) p.crop.water = 100; }
      say(world, world.weather === 'rainy' ? '🌧️ Rain! All plots watered' : '⛈️ Storm! Plots soaked, weeds may sprout');
    }
  }

  // --- crops grow ---
  const wMul = WEATHERS[world.weather].growth;
  for (let i = 0; i < world.plots.length; i++) {
    const p = world.plots[i];
    const col = i % GRID.cols;
    if (col >= world.unlockedCols) continue;
    if (p.water > 0) p.water = Math.max(0, p.water - dt * 1.6);
    if (!p.crop) continue;
    const c = CROPS[p.crop.type];
    p.crop.water = p.water;
    if (p.crop.pest) continue; // pests halt growth
    if (p.water <= 0) continue; // thirsty crops stall
    let rate = dt / c.grow * wMul;
    if (p.crop.fed > 0) rate *= 2;
    if (world.decor.fountain) rate *= 1.15;
    if (nearBee(world, i)) rate *= 1.25;
    if (nearSunflower(world, i)) rate *= 1.1;
    p.crop.growth = clamp(p.crop.growth + rate, 0, 1);
  }

  // --- pests & weeds ---
  world.pestT -= dt;
  if (world.pestT <= 0) {
    world.pestT = 8 + world.rng() * 8;
    const growing = world.plots.map((p, i) => ({ p, i })).filter(({ p, i }) => p.crop && !p.crop.pest && i % GRID.cols < world.unlockedCols);
    if (growing.length && !world.decor.scarecrow) {
      const target = pick(world.rng, growing);
      target.p.pest = true;
      say(world, `🐛 Aphids on your ${CROPS[target.p.crop.type].name}! Spray them (5)`);
    }
  }
  world.weedT -= dt;
  if (world.weedT <= 0) {
    world.weedT = 10 + world.rng() * 10;
    const empty = world.plots.map((p, i) => ({ p, i })).filter(({ p, i }) => p.soil === 'tilled' && !p.crop && !p.weed && i % GRID.cols < world.unlockedCols);
    if (empty.length) pick(world.rng, empty).p.weed = true;
  }

  // --- orders tick ---
  for (let i = 0; i < world.orders.length; i++) {
    const o = world.orders[i];
    o.t -= dt;
    if (o.t <= 0) world.orders[i] = makeOrder(world);
  }

  // --- bees wander & pollinate ---
  for (const b of world.bees) {
    b.t -= dt;
    if (b.t <= 0) {
      b.tx = 60 + world.rng() * 760; b.ty = 110 + world.rng() * 420; b.t = 2 + world.rng() * 2;
    }
    b.x += (b.tx - b.x) * dt * 0.7;
    b.y += (b.ty - b.y) * dt * 0.7 + Math.sin(world.elapsed * 6 + b.phase) * 12 * dt;
  }
}

function nearBee(world, idx) {
  if (!world.bees.length) return false;
  const { x, y } = plotXY(idx % GRID.cols, Math.floor(idx / GRID.cols));
  return world.bees.some((b) => Math.abs(b.x - (x + 41)) < 130 && Math.abs(b.y - (y + 43)) < 130);
}
function nearSunflower(world, idx) {
  const col = idx % GRID.cols, row = Math.floor(idx / GRID.cols);
  for (let r = Math.max(0, row - 1); r <= Math.min(GRID.rows - 1, row + 1); r++) {
    for (let c = Math.max(0, col - 1); c <= Math.min(GRID.cols - 1, col + 1); c++) {
      const p = plotAt(world, c, r);
      if (p && p.crop && p.crop.type === 'sunflower' && p.crop.growth > 0.5) return true;
    }
  }
  return false;
}

function endDay(world) {
  world.dayTime = 0;
  world.daySummary = {
    day: world.day, season: seasonName(world),
    harvested: world.stats.harvested, earned: world.stats.earned, stars: world.stars,
  };
  world.day += 1;
  if (world.day > totalDays()) {
    world.yearSummary = { ...world.stats, coins: world.coins, stars: world.stars };
    world.screen = SCREEN_YEAREND;
    return;
  }
  if ((world.day - 1) % DAYS_PER_SEASON === 1) {
    world.seasonIdx = (world.seasonIdx + 1) % SEASONS.length;
    say(world, `🍂 New season: ${seasonName(world)} — ${CROPS[SEASON_CROP[seasonName(world)]].name} pays 1.5x!`);
  }
  rollPrices(world);
  world.screen = SCREEN_DAYEND;
  world.dayEndT = 4;
}

/** Advance the day-end interlude; call every frame while screen is dayend. */
export function stepDayEnd(world, dt) {
  world.dayEndT -= dt;
  for (const f of world.floaters) { f.t -= dt; f.y -= 22 * dt; }
  world.floaters = world.floaters.filter((f) => f.t > 0);
  if (world.dayEndT <= 0) world.screen = SCREEN_PLAY;
}

export function startGame(world) {
  world.screen = SCREEN_PLAY;
  say(world, 'Welcome to Verdant Acres! Till soil with the Hoe (1)');
}

export function resetWorld(world) {
  const fresh = createWorld(world.seed + 1);
  Object.keys(fresh).forEach((k) => { world[k] = fresh[k]; });
  world.screen = SCREEN_PLAY;
}
