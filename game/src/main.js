// Verdant Acres — boot + game loop. Static files only: no network, no libraries.
import { VIEW } from './config.js';
import { createWorld, step, stepDayEnd, SCREEN_PLAY, SCREEN_DAYEND } from './world.js';
import { render } from './render.js';
import { handleClick, handleMove, handleKey } from './input.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || '1') || 1;
const shot = params.get('shot');
const world = createWorld(seed);
if (shot) stageShot(shot, world);
world.best = Number(localStorage.getItem('verdant-acres-best') || '0') || 0;

function fit() {
  const scale = Math.min(innerWidth / VIEW.w, innerHeight / VIEW.h);
  canvas.width = VIEW.w;
  canvas.height = VIEW.h;
  canvas.style.width = `${Math.floor(VIEW.w * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW.h * scale)}px`;
}
fit();
addEventListener('resize', fit);

function toLogical(e) {
  const r = canvas.getBoundingClientRect();
  return {
    x: ((e.clientX - r.left) / r.width) * VIEW.w,
    y: ((e.clientY - r.top) / r.height) * VIEW.h,
  };
}
canvas.addEventListener('click', (e) => {
  const p = toLogical(e);
  handleClick(world, p.x, p.y);
  announce();
});
canvas.addEventListener('mousemove', (e) => {
  const p = toLogical(e);
  handleMove(world, p.x, p.y);
});
addEventListener('keydown', (e) => {
  if ([' ', 'ArrowUp', 'ArrowDown'].includes(e.key)) e.preventDefault();
  handleKey(world, e.key);
  announce();
});

function announce() {
  if (!statusEl) return;
  statusEl.textContent =
    `Day ${world.day}, ${world.coins} coins, ${world.stars} stars. ` +
    `Basket: ${Object.values(world.basket).reduce((a, b) => a + b, 0)} produce. ${world.message}`;
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (!shot) {
    if (world.screen === SCREEN_PLAY) step(world, dt);
    else if (world.screen === SCREEN_DAYEND) stepDayEnd(world, dt);
    else step(world, dt); // title / year-end: particles & floaters still animate
  } else {
    world.elapsed += dt; // staged scenes animate gently for the screenshot
  }
  render(ctx, world);
  if (world.screen === 'yearend' && world.yearSummary) {
    const score = world.yearSummary.coins + world.yearSummary.stars * 10;
    if (score > world.best) {
      world.best = score;
      try { localStorage.setItem('verdant-acres-best', String(score)); } catch { /* private mode */ }
    }
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
