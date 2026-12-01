// Verdant Acres — staged screenshot scenes behind ?shot=cover|plant|market|rain.
// Each scene deterministically arranges a real world state (no fake pixels: the
// same rules, plots, crops and panels the player sees), so the frame is what a
// good game really looks like and the same seed always gives the same frame.
import { CROP_KEYS, CROPS } from './config.js';
import { SCREEN_PLAY, plotAt } from './world.js';

function plant(world, col, row, type, growth, water = 90) {
  const p = plotAt(world, col, row);
  if (!p) return;
  p.soil = 'tilled';
  p.water = water;
  p.crop = { type, growth, water, pest: false, fed: 0 };
}

function till(world, col, row) {
  const p = plotAt(world, col, row);
  if (!p) return;
  p.soil = 'tilled';
  p.water = 70;
}

/** Stage `name` on a fresh world and return the screen to draw. */
export function stageShot(name, world) {
  world.screen = SCREEN_PLAY;
  world.dayTime = 40;
  if (name === 'cover') {
    // Climax: late summer day, garden in full bloom, harvest under way.
    world.day = 6; world.seasonIdx = 1; world.weather = 'sunny'; world.weatherT = 30;
    world.coins = 342; world.stars = 12; world.unlockedCols = 10;
    world.decor.scarecrow = true; world.decor.fountain = true; world.decor.beehive = true;
    for (let i = 0; i < 3; i++) world.bees.push({ x: 200 + i * 220, y: 180 + i * 90, tx: 400, ty: 300, t: 2, phase: i * 2 });
    const ripe = ['tomato', 'pumpkin', 'strawberry', 'tomato', 'sunflower', 'pumpkin', 'strawberry', 'tomato', 'carrot', 'pumpkin'];
    const mid = ['lettuce', 'carrot', 'tomato', 'strawberry', 'sunflower', 'lettuce', 'carrot', 'tomato', 'lettuce', 'strawberry'];
    for (let row = 0; row < 6; row++) {
      for (let col = 0; col < 10; col++) {
        if (row < 3) plant(world, col, row, ripe[(col + row * 3) % ripe.length], 1);
        else if (row < 5) plant(world, col, row, mid[(col + row) % mid.length], 0.45 + ((col * 7 + row) % 40) / 100);
        else till(world, col, row);
      }
    }
    plant(world, 2, 5, 'carrot', 0.15);
    plant(world, 5, 5, 'lettuce', 0.2);
    world.basket = { carrot: 6, lettuce: 4, sunflower: 2, tomato: 9, strawberry: 7, pumpkin: 3 };
    world.orders[0] = { crop: 'tomato', qty: 3, reward: 48, stars: 1, t: 42, total: 60 };
    world.orders[1] = { crop: 'pumpkin', qty: 2, reward: 66, stars: 1, t: 55, total: 70 };
    world.orders[2] = { crop: 'strawberry', qty: 4, reward: 78, stars: 1, t: 30, total: 50 };
    world.stats = { planted: 58, harvested: 41, earned: 486, delivered: 9, sold: 33 };
    world.floaters.push({ x: 420, y: 200, text: '+30 🪙', color: '#ffe066', t: 1.4 });
    world.floaters.push({ x: 640, y: 300, text: '+2 🎃', color: '#ffe066', t: 1.4 });
    world.message = 'Harvest time! Ripe crops sparkle ✓';
    world.messageT = 3;
    return SCREEN_PLAY;
  }
  if (name === 'plant') {
    // Early spring morning: tilling and sowing the first beds.
    world.day = 1; world.seasonIdx = 0; world.weather = 'sunny'; world.weatherT = 25;
    world.coins = 34; world.stars = 0; world.unlockedCols = 8;
    world.selectedTool = 'seeds'; world.selectedSeed = 'carrot';
    for (let row = 0; row < 3; row++) for (let col = 0; col < 8; col++) till(world, col, row);
    plant(world, 0, 0, 'carrot', 0.08);
    plant(world, 1, 0, 'carrot', 0.12);
    plant(world, 2, 0, 'lettuce', 0.1);
    plant(world, 0, 1, 'sunflower', 0.15);
    plant(world, 1, 1, 'tomato', 0.05);
    world.basket = { carrot: 0, lettuce: 0, sunflower: 0, tomato: 0, strawberry: 0, pumpkin: 0 };
    world.message = 'Plant seeds on tilled soil — water them to grow!';
    world.messageT = 3;
    return SCREEN_PLAY;
  }
  if (name === 'market') {
    // Market day: basket full, orders ready, coins rolling in.
    world.day = 4; world.seasonIdx = 0; world.weather = 'cloudy'; world.weatherT = 20;
    world.coins = 186; world.stars = 6; world.unlockedCols = 10;
    world.decor.fountain = true;
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 10; col++) {
        plant(world, col, row, CROP_KEYS[(col + row) % CROP_KEYS.length], row < 2 ? 1 : 0.7);
      }
    }
    world.basket = { carrot: 12, lettuce: 8, sunflower: 5, tomato: 11, strawberry: 9, pumpkin: 4 };
    world.orders[0] = { crop: 'carrot', qty: 4, reward: 30, stars: 1, t: 48, total: 60 };
    world.orders[1] = { crop: 'tomato', qty: 3, reward: 48, stars: 1, t: 38, total: 60 };
    world.orders[2] = { crop: 'lettuce', qty: 2, reward: 22, stars: 1, t: 58, total: 70 };
    world.stats = { planted: 40, harvested: 28, earned: 312, delivered: 5, sold: 21 };
    world.message = 'Basket full — sell at the market or deliver orders!';
    world.messageT = 3;
    return SCREEN_PLAY;
  }
  // rain (default): autumn storm, rain waters every plot, gardener keeps working.
  world.day = 8; world.seasonIdx = 2; world.weather = 'rainy'; world.weatherT = 30;
  world.coins = 128; world.stars = 8; world.unlockedCols = 10;
  world.decor.scarecrow = true;
  world.selectedTool = 'harvest';
  for (let row = 0; row < 6; row++) {
    for (let col = 0; col < 10; col++) {
      if (row < 4) plant(world, col, row, ['pumpkin', 'carrot', 'tomato', 'lettuce'][(col + row) % 4], row < 2 ? 1 : 0.55, 100);
      else till(world, col, row);
    }
  }
  const aphid = plotAt(world, 4, 1);
  if (aphid && aphid.crop) aphid.pest = true;
  const weed = plotAt(world, 7, 4);
  if (weed) weed.weed = true;
  world.basket = { carrot: 5, lettuce: 3, sunflower: 1, tomato: 6, strawberry: 2, pumpkin: 4 };
  world.orders[0] = { crop: 'pumpkin', qty: 2, reward: 66, stars: 1, t: 25, total: 60 };
  world.orders[1] = { crop: 'carrot', qty: 3, reward: 24, stars: 1, t: 44, total: 60 };
  world.orders[2] = { crop: 'tomato', qty: 2, reward: 34, stars: 1, t: 52, total: 70 };
  world.stats = { planted: 52, harvested: 35, earned: 398, delivered: 7, sold: 27 };
  world.message = '🌧️ Rain waters every plot for free!';
  world.messageT = 3;
  return SCREEN_PLAY;
}
