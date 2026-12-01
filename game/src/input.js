// Verdant Acres — mouse + keyboard input. Dispatches clicks to tools, seeds,
// orders, market, decor and plots; never touches simulation rules directly.
import { GRID, CROP_KEYS, TOOLS } from './config.js';
import { LAYOUT } from './render.js';
import {
  useTool, sellCrop, deliverOrder, buyDecor, buyExpand,
  startGame, resetWorld, SCREEN_TITLE, SCREEN_PLAY, SCREEN_YEAREND,
} from './world.js';

function inside(x, y, b) { return x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h; }

function plotFromPoint(x, y) {
  const col = Math.floor((x - GRID.x) / (GRID.cellW + GRID.gap));
  const row = Math.floor((y - GRID.y) / (GRID.cellH + GRID.gap));
  if (col < 0 || row < 0 || col >= GRID.cols || row >= GRID.rows) return null;
  const px = GRID.x + col * (GRID.cellW + GRID.gap);
  const py = GRID.y + row * (GRID.cellH + GRID.gap);
  if (x > px + GRID.cellW || y > py + GRID.cellH) return null;
  return { col, row };
}

/** Handle a click at logical canvas coordinates. */
export function handleClick(world, x, y) {
  if (world.screen === SCREEN_TITLE) { startGame(world); return; }
  if (world.screen === SCREEN_YEAREND) { resetWorld(world); return; }
  if (world.screen !== SCREEN_PLAY) return;

  for (const b of LAYOUT.tools) {
    if (inside(x, y, b)) { world.selectedTool = b.id; return; }
  }
  for (const b of LAYOUT.seeds) {
    if (inside(x, y, b)) { world.selectedSeed = b.crop; world.selectedTool = 'seeds'; return; }
  }
  for (let i = 0; i < LAYOUT.orders.length; i++) {
    if (inside(x, y, LAYOUT.orders[i])) { deliverOrder(world, i); return; }
  }
  for (const b of LAYOUT.market) {
    if (inside(x, y, b)) { sellCrop(world, b.crop); return; }
  }
  for (const b of LAYOUT.decor) {
    if (inside(x, y, b)) { buyDecor(world, b.id); return; }
  }
  if (inside(x, y, LAYOUT.expand)) { buyExpand(world); return; }

  const plot = plotFromPoint(x, y);
  if (plot) useTool(world, plot.col, plot.row);
}

/** Track hover for the plot highlight. */
export function handleMove(world, x, y) {
  world.hover = plotFromPoint(x, y);
}

/** Keyboard shortcuts: 1-7 tools, Q/E cycle seed, R restart at year end. */
export function handleKey(world, key) {
  const k = key.toLowerCase();
  if (world.screen === SCREEN_YEAREND && k === 'r') { resetWorld(world); return; }
  if (world.screen === SCREEN_TITLE && (k === 'enter' || k === ' ')) { startGame(world); return; }
  if (world.screen !== SCREEN_PLAY) return;
  const tool = TOOLS.find((t) => t.key === k);
  if (tool) { world.selectedTool = tool.id; return; }
  if (k === 'q' || k === 'e') {
    const i = CROP_KEYS.indexOf(world.selectedSeed);
    const next = (i + (k === 'e' ? 1 : CROP_KEYS.length - 1)) % CROP_KEYS.length;
    world.selectedSeed = CROP_KEYS[next];
    world.selectedTool = 'seeds';
  }
}
