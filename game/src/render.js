// Verdant Acres — Canvas 2D rendering. Draws only; never mutates the world.
import { VIEW, GRID, PANEL, TOOLBAR, CROPS, CROP_KEYS, TOOLS, WEATHERS, DECOR, SEASON_TINT, DAY_LEN, clamp } from './config.js';
import { plotAt, plotLocked, plotXY, seasonName, totalDays, SCREEN_TITLE, SCREEN_PLAY, SCREEN_DAYEND, SCREEN_YEAREND } from './world.js';

export const LAYOUT = {
  tools: TOOLS.map((t, i) => ({ id: t.id, x: 16 + i * 86, y: 656, w: 78, h: 56 })),
  seeds: CROP_KEYS.map((k, i) => ({ crop: k, x: 640 + i * 104, y: 720, w: 96, h: 56 })),
  seedRow: { x: 640, y: 656, w: 500, h: 56 },
  orders: [0, 1, 2].map((i) => ({ x: PANEL.x + 8, y: 108 + i * 64, w: PANEL.w - 16, h: 58 })),
  market: CROP_KEYS.map((k, i) => ({ crop: k, x: PANEL.x + 8, y: 344 + i * 30, w: PANEL.w - 16, h: 27 })),
  decor: Object.keys(DECOR).map((id, i) => ({ id, x: PANEL.x + 8 + i * 116, y: 552, w: 108, h: 54 })),
  expand: { x: PANEL.x + 8, y: 612, w: PANEL.w - 16, h: 22 },
};

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, size, color, align = 'left', weight = '700') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px "Trebuchet MS", Verdana, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

export function render(ctx, world) {
  const W = VIEW.w, H = VIEW.h;
  // sky
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  const tint = SEASON_TINT[world.seasonIdx];
  sky.addColorStop(0, world.weather === 'storm' ? '#5a6b7d' : tint);
  sky.addColorStop(1, '#eaf7d8');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  drawGarden(ctx, world);
  drawClouds(ctx, world);
  drawRightPanel(ctx, world);
  drawToolbar(ctx, world);
  drawHUD(ctx, world);
  drawWeatherFx(ctx, world);
  drawFloaters(ctx, world);

  if (world.screen === SCREEN_TITLE) drawTitle(ctx, world);
  else if (world.screen === SCREEN_DAYEND) drawDayEnd(ctx, world);
  else if (world.screen === SCREEN_YEAREND) drawYearEnd(ctx, world);
}

function drawGarden(ctx, world) {
  // lawn
  ctx.fillStyle = '#69b455';
  rr(ctx, 8, 68, 884, 566, 14); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  for (let i = 0; i < 24; i++) {
    const gx = 20 + ((i * 137) % 860), gy = 80 + ((i * 89) % 540);
    ctx.beginPath(); ctx.ellipse(gx, gy, 14, 5, 0, 0, Math.PI * 2); ctx.fill();
  }
  for (let row = 0; row < GRID.rows; row++) {
    for (let col = 0; col < GRID.cols; col++) {
      const { x, y, w, h } = plotXY(col, row);
      const p = plotAt(world, col, row);
      const locked = plotLocked(world, col);
      if (locked) {
        ctx.fillStyle = '#4c7a3f';
        rr(ctx, x, y, w, h, 10); ctx.fill();
        ctx.strokeStyle = '#2f5226'; ctx.lineWidth = 2; ctx.stroke();
        text(ctx, '🔒', x + w / 2, y + h / 2 - 6, 26, '#d8e8c8', 'center');
        text(ctx, '60c', x + w / 2, y + h - 14, 12, '#e8f5d8', 'center');
        continue;
      }
      // soil
      ctx.fillStyle = p.soil === 'tilled' ? (p.water > 60 ? '#5d3d1e' : '#7a5230') : '#57a047';
      rr(ctx, x, y, w, h, 10); ctx.fill();
      if (p.soil === 'tilled') {
        ctx.strokeStyle = 'rgba(0,0,0,0.18)'; ctx.lineWidth = 2;
        for (let f = 0; f < 3; f++) {
          ctx.beginPath(); ctx.moveTo(x + 8, y + 18 + f * 24); ctx.lineTo(x + w - 8, y + 18 + f * 24); ctx.stroke();
        }
      } else {
        ctx.fillStyle = 'rgba(255,255,255,0.15)';
        ctx.beginPath(); ctx.ellipse(x + 20, y + 16, 10, 4, 0, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(x + w - 22, y + h - 14, 12, 4, 0, 0, Math.PI * 2); ctx.fill();
      }
      if (p.crop) drawCrop(ctx, p, x, y, w, h, world);
      if (p.weed) drawWeed(ctx, x, y, w, h);
      // water meter
      if (p.soil === 'tilled') {
        ctx.fillStyle = 'rgba(0,0,0,0.25)';
        rr(ctx, x + 8, y + h - 10, w - 16, 5, 2); ctx.fill();
        ctx.fillStyle = '#4db2ff';
        rr(ctx, x + 8, y + h - 10, (w - 16) * (p.water / 100), 5, 2); ctx.fill();
      }
      // hover highlight
      if (world.hover && world.hover.col === col && world.hover.row === row && world.screen === SCREEN_PLAY) {
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 3;
        rr(ctx, x + 1, y + 1, w - 2, h - 2, 10); ctx.stroke();
      }
    }
  }
}

function drawCrop(ctx, p, x, y, w, h, world) {
  const c = CROPS[p.crop.type];
  const cx = x + w / 2, base = y + h - 16;
  const g = p.crop.growth;
  const stage = g >= 1 ? 4 : g >= 0.66 ? 3 : g >= 0.33 ? 2 : 1;
  const sway = Math.sin(world.elapsed * 2 + x * 0.05) * 2;
  // stem / leaves by stage
  ctx.strokeStyle = c.leaf; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(cx, base); ctx.lineTo(cx + sway, base - 14 - stage * 9); ctx.stroke();
  ctx.fillStyle = c.leaf;
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(cx + s * (8 + stage * 2), base - 10 - stage * 6, 9 + stage * 2, 4.5, s * 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  if (stage >= 2) {
    if (p.crop.type === 'carrot') {
      ctx.fillStyle = c.color;
      ctx.beginPath(); ctx.moveTo(cx - 9, base - 26); ctx.lineTo(cx + 9, base - 26); ctx.lineTo(cx, base - 8); ctx.closePath(); ctx.fill();
    } else if (p.crop.type === 'pumpkin') {
      ctx.fillStyle = c.color;
      ctx.beginPath(); ctx.ellipse(cx, base - 16, 17, 13, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#d96f00'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.ellipse(cx, base - 16, 9, 13, 0, 0, Math.PI * 2); ctx.stroke();
    } else if (p.crop.type === 'sunflower') {
      ctx.fillStyle = '#ffc93c';
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2;
        ctx.beginPath(); ctx.ellipse(cx + Math.cos(a) * 13, base - 34 + Math.sin(a) * 13, 7, 4, a, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = '#7a4a12';
      ctx.beginPath(); ctx.arc(cx, base - 34, 8, 0, Math.PI * 2); ctx.fill();
    } else if (p.crop.type === 'lettuce') {
      ctx.fillStyle = c.color;
      for (let k = 0; k < 3; k++) {
        ctx.beginPath(); ctx.arc(cx + (k - 1) * 9, base - 12 - k * 3, 8, 0, Math.PI * 2); ctx.fill();
      }
    } else {
      // tomato / strawberry: fruit dots
      ctx.fillStyle = c.color;
      const spots = p.crop.type === 'tomato' ? [[-10, -20], [8, -26], [0, -14]] : [[-9, -16], [9, -20], [0, -26]];
      for (const [dx, dy] of spots) { ctx.beginPath(); ctx.arc(cx + dx, base + dy, 6, 0, Math.PI * 2); ctx.fill(); }
    }
  }
  if (stage === 4) {
    // ripe glow + bounce marker
    const bounce = Math.abs(Math.sin(world.elapsed * 4 + x)) * 5;
    ctx.fillStyle = '#ffe066';
    ctx.beginPath(); ctx.arc(cx + w / 2 - 8, y + 12 - bounce, 5, 0, Math.PI * 2); ctx.fill();
    text(ctx, '✓', cx, y + 12 - bounce, 13, '#7a4a00', 'center');
  }
  if (p.crop.pest) {
    text(ctx, '🐛', cx - 14, y + 16, 18, '#fff', 'center');
    text(ctx, '!', cx + 16, y + 16, 20, '#ff2e63', 'center');
  }
  if (p.crop.fed > 0) text(ctx, '✦', cx + w / 2 - 10, y + h - 22, 14, '#ffd93d', 'center');
}

function drawWeed(ctx, x, y, w, h) {
  ctx.strokeStyle = '#2e7d32'; ctx.lineWidth = 3;
  for (const dx of [-12, 0, 12]) {
    ctx.beginPath(); ctx.moveTo(x + w / 2 + dx, y + h - 14);
    ctx.quadraticCurveTo(x + w / 2 + dx + 6, y + h - 34, x + w / 2 + dx - 2, y + h - 40); ctx.stroke();
  }
}

function drawRightPanel(ctx, world) {
  const x = PANEL.x, w = PANEL.w;
  ctx.fillStyle = 'rgba(255,251,235,0.94)';
  rr(ctx, x, 68, w, 568, 14); ctx.fill();
  ctx.strokeStyle = '#d9c48a'; ctx.lineWidth = 2; ctx.stroke();

  text(ctx, '📋 Town Orders', x + 14, 92, 19, '#5a3d1e');
  text(ctx, 'Deliver for coins + ★', x + w - 14, 92, 12, '#8a6d3b', 'right');
  world.orders.forEach((o, i) => {
    const b = LAYOUT.orders[i];
    const c = CROPS[o.crop];
    const have = world.basket[o.crop];
    const ready = have >= o.qty;
    ctx.fillStyle = ready ? '#e2f5c8' : '#fff';
    rr(ctx, b.x, b.y, b.w, b.h, 10); ctx.fill();
    ctx.strokeStyle = ready ? '#7cb342' : '#e0d3ae'; ctx.lineWidth = 1.5; ctx.stroke();
    text(ctx, c.emoji, b.x + 26, b.y + 24, 24, '#333', 'center');
    text(ctx, `${o.qty}x ${c.name}`, b.x + 52, b.y + 16, 15, '#333');
    text(ctx, `have ${have}  •  +${o.reward}c  +${o.stars}★`, b.x + 52, b.y + 38, 12, '#777');
    // timer bar
    ctx.fillStyle = '#eee'; rr(ctx, b.x + 52, b.y + 48, 150, 5, 2); ctx.fill();
    ctx.fillStyle = o.t < 12 ? '#e8442e' : '#7cb342';
    rr(ctx, b.x + 52, b.y + 48, 150 * clamp(o.t / o.total, 0, 1), 5, 2); ctx.fill();
    // deliver button
    ctx.fillStyle = ready ? '#43a047' : '#bdbdbd';
    rr(ctx, b.x + b.w - 78, b.y + 12, 66, 34, 8); ctx.fill();
    text(ctx, 'Deliver', b.x + b.w - 45, b.y + 30, 13, '#fff', 'center');
  });

  text(ctx, '🛒 Market — today\'s prices', x + 14, 330, 16, '#5a3d1e');
  text(ctx, '⭐ = season 1.5x', x + w - 14, 330, 11, '#8a6d3b', 'right');
  const seasonCrop = { Spring: 'strawberry', Summer: 'tomato', Autumn: 'pumpkin', Winter: 'carrot' }[seasonName(world)];
  CROP_KEYS.forEach((k, i) => {
    const b = LAYOUT.market[i];
    const c = CROPS[k];
    ctx.fillStyle = i % 2 ? '#f7efda' : '#fffdf4';
    rr(ctx, b.x, b.y, b.w, b.h, 6); ctx.fill();
    text(ctx, `${c.emoji} ${c.name}${k === seasonCrop ? ' ⭐' : ''}`, b.x + 8, b.y + 14, 14, '#333');
    text(ctx, `${world.prices[k]}c each`, b.x + 195, b.y + 14, 13, '#8a6d3b', 'right');
    text(ctx, `×${world.basket[k]}`, b.x + 265, b.y + 14, 13, '#555', 'right');
    ctx.fillStyle = world.basket[k] > 0 ? '#ef6c00' : '#bdbdbd';
    rr(ctx, b.x + b.w - 48, b.y + 3, 42, 21, 6); ctx.fill();
    text(ctx, 'Sell', b.x + b.w - 27, b.y + 14, 12, '#fff', 'center');
  });

  text(ctx, '🏡 Garden upgrades', x + 14, 536, 17, '#5a3d1e');
  Object.keys(DECOR).forEach((id, i) => {
    const b = LAYOUT.decor[i];
    const d = DECOR[id];
    const owned = world.decor[id];
    ctx.fillStyle = owned ? '#dcedc8' : '#fff';
    rr(ctx, b.x, b.y, b.w, b.h, 10); ctx.fill();
    ctx.strokeStyle = '#d9c48a'; ctx.lineWidth = 1.5; ctx.stroke();
    text(ctx, d.name, b.x + b.w / 2, b.y + 13, 13, '#333', 'center');
    text(ctx, owned ? 'Owned ✓' : `${d.cost} coins`, b.x + b.w / 2, b.y + 30, 12, owned ? '#558b2f' : '#8a6d3b', 'center');
    text(ctx, d.desc, b.x + b.w / 2, b.y + 46, 10, '#999', 'center');
  });
  const ex = LAYOUT.expand;
  const full = world.unlockedCols >= 10;
  ctx.fillStyle = full ? '#c8e6c9' : '#43a047';
  rr(ctx, ex.x, ex.y, ex.w, ex.h, 8); ctx.fill();
  text(ctx, full ? '✓ Garden fully expanded' : `➕ Expand garden — unlock 12 beds (${60} coins)`, ex.x + ex.w / 2, ex.y + 11, 12, full ? '#2e7d32' : '#fff', 'center');
}

function drawToolbar(ctx, world) {
  ctx.fillStyle = 'rgba(255,251,235,0.94)';
  rr(ctx, 8, TOOLBAR.y, 1264, TOOLBAR.h, 14); ctx.fill();
  ctx.strokeStyle = '#d9c48a'; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, '🧰 Tools  (keys 1-7)', 24, 668, 13, '#8a6d3b');
  TOOLS.forEach((t, i) => {
    const b = LAYOUT.tools[i];
    const sel = world.selectedTool === t.id;
    ctx.fillStyle = sel ? '#2e7d32' : '#fff';
    rr(ctx, b.x, b.y, b.w, b.h, 10); ctx.fill();
    ctx.strokeStyle = sel ? '#1b5e20' : '#d9c48a'; ctx.lineWidth = sel ? 3 : 1.5; ctx.stroke();
    text(ctx, t.icon, b.x + b.w / 2, b.y + 16, 20, '#333', 'center');
    text(ctx, `${t.name} [${t.key}]`, b.x + b.w / 2, b.y + 42, 12, sel ? '#fff' : '#333', 'center');
  });
  // message line: a live hint replaces the tool description while it shows
  if (world.messageT > 0 && world.screen === SCREEN_PLAY) {
    ctx.globalAlpha = Math.min(1, world.messageT);
    text(ctx, `💬 ${world.message}`, 24, 730, 14, '#bf360c');
    ctx.globalAlpha = 1;
  } else {
    const tool = TOOLS.find((t) => t.id === world.selectedTool);
    text(ctx, `➤ ${tool.name}: ${tool.desc}`, 24, 730, 13, '#5a3d1e');
  }
  text(ctx, '🌱 Seeds — click to choose, then plant (2)  •  Q/E cycle seed', 640, 668, 13, '#8a6d3b');
  CROP_KEYS.forEach((k, i) => {
    const b = LAYOUT.seeds[i];
    const c = CROPS[k];
    const sel = world.selectedSeed === k;
    ctx.fillStyle = sel ? '#ef6c00' : '#fff';
    rr(ctx, b.x, b.y, b.w, b.h, 10); ctx.fill();
    ctx.strokeStyle = sel ? '#bf360c' : '#d9c48a'; ctx.lineWidth = sel ? 3 : 1.5; ctx.stroke();
    text(ctx, `${c.emoji} ${c.name}`, b.x + b.w / 2, b.y + 14, 13, sel ? '#fff' : '#333', 'center');
    text(ctx, `${c.grow}s · sells ${c.price}c`, b.x + b.w / 2, b.y + 34, 11, sel ? '#ffe0b2' : '#8a6d3b', 'center');
    text(ctx, `${c.seed}c seed`, b.x + b.w / 2, b.y + 50, 10, sel ? '#fff' : '#999', 'center');
  });
  // basket summary
  const total = CROP_KEYS.reduce((s, k) => s + world.basket[k], 0);
  text(ctx, `🧺 Basket: ${total} produce  •  Stars: ${world.stars}★  •  Harvested: ${world.stats.harvested}`, 24, 764, 13, '#5a3d1e');
}

function drawHUD(ctx, world) {
  ctx.fillStyle = '#2e4a22';
  rr(ctx, 0, 0, VIEW.w, 62, 0); ctx.fill();
  text(ctx, '🌻 Verdant Acres', 16, 24, 24, '#ffe082');
  text(ctx, 'Plant • Water • Harvest • Sell', 16, 48, 12, '#c8e6c9');
  const season = seasonName(world);
  text(ctx, `📅 Day ${world.day}/${totalDays()} — ${season}`, 480, 24, 18, '#fff', 'center');
  // day progress
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  rr(ctx, 380, 44, 200, 8, 4); ctx.fill();
  ctx.fillStyle = '#ffd54f';
  rr(ctx, 380, 44, 200 * clamp(world.dayTime / DAY_LEN, 0, 1), 8, 4); ctx.fill();
  const w = WEATHERS[world.weather];
  text(ctx, `${w.icon} ${w.label}`, 640, 24, 18, '#fff', 'center');
  text(ctx, `${season === 'Spring' ? '🍓' : season === 'Summer' ? '🍅' : season === 'Autumn' ? '🎃' : '🥕'} pays 1.5x`, 640, 48, 12, '#ffe082', 'center');
  text(ctx, `🪙 ${world.coins} coins`, 1080, 24, 20, '#ffd54f', 'center');
  text(ctx, `⭐ ${world.stars}   🏆 best ${world.best}`, 1080, 48, 13, '#fff', 'center');
}

/** Clouds drift above the garden, drawn before the HUD so they never cover it. */
function drawClouds(ctx, world) {
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = 0; i < 3; i++) {
    const cx = ((i * 430 + world.elapsed * 12) % 1400) - 100;
    const cy = 30 + i * 18;
    ctx.beginPath(); ctx.ellipse(cx, cy, 42, 14, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx + 26, cy + 4, 30, 11, 0, 0, Math.PI * 2); ctx.fill();
  }
}

function drawWeatherFx(ctx, world) {
  if (world.weather === 'sunny') {
    const sx = 850, sy = 40;
    ctx.fillStyle = '#ffd54f';
    ctx.beginPath(); ctx.arc(sx, sy, 16, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffd54f'; ctx.lineWidth = 3;
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2 + world.elapsed * 0.2;
      ctx.beginPath(); ctx.moveTo(sx + Math.cos(a) * 22, sy + Math.sin(a) * 22);
      ctx.lineTo(sx + Math.cos(a) * 30, sy + Math.sin(a) * 30); ctx.stroke();
    }
  }
  if (world.weather === 'rainy' || world.weather === 'storm') {
    ctx.strokeStyle = 'rgba(120,180,255,0.7)'; ctx.lineWidth = 2;
    for (let i = 0; i < 46; i++) {
      const rx = (i * 97 + world.elapsed * 260) % 1280;
      const ry = (i * 173 + world.elapsed * 520) % 800;
      ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 8, ry + 22); ctx.stroke();
    }
    if (world.weather === 'storm') { ctx.fillStyle = 'rgba(40,50,70,0.18)'; ctx.fillRect(0, 0, VIEW.w, VIEW.h); }
  }
  // bees
  for (const b of world.bees) {
    ctx.fillStyle = '#ffcf3d';
    ctx.beginPath(); ctx.ellipse(b.x, b.y, 7, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#5a3d1e'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(b.x - 2, b.y - 5); ctx.lineTo(b.x - 2, b.y + 5); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(b.x + 2, b.y - 5); ctx.lineTo(b.x + 2, b.y + 5); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.beginPath(); ctx.ellipse(b.x - 3, b.y - 7, 5, 3, -0.4, 0, Math.PI * 2); ctx.fill();
  }
  // particles
  for (const pt of world.particles) {
    ctx.globalAlpha = clamp(pt.t, 0, 1);
    ctx.fillStyle = pt.color;
    ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawFloaters(ctx, world) {
  for (const f of world.floaters) {
    ctx.globalAlpha = clamp(f.t, 0, 1);
    text(ctx, f.text, f.x, f.y, 17, f.color, 'center');
  }
  ctx.globalAlpha = 1;
}

function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(20,35,15,0.72)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.fillStyle = '#fff8e1';
  rr(ctx, 240, 120, 800, 520, 20); ctx.fill();
  ctx.strokeStyle = '#8a6d3b'; ctx.lineWidth = 3; ctx.stroke();
  text(ctx, '🌻 Verdant Acres 🌻', 640, 180, 52, '#2e7d32', 'center');
  text(ctx, 'Plant • Water • Harvest • Sell — a garden sim', 640, 232, 22, '#5a3d1e', 'center');
  text(ctx, 'Six systems, one garden:', 640, 282, 18, '#333', 'center');
  const lines = [
    '🌱 Farming — till, plant 6 crops, water, harvest at 4 growth stages',
    '🌦️ Weather & seasons — rain waters free, seasons pay 1.5x for one crop',
    '🪙 Economy — seed shop, daily market prices, sell your basket',
    '🐛 Pests & weeds — aphids halt growth, weeds steal beds, spray & shovel',
    '📋 Town orders — deliver produce before the timer runs out, earn ★',
    '🏡 Upgrades — scarecrow, fountain, beehive bees, expand to 60 beds',
  ];
  lines.forEach((l, i) => text(ctx, l, 640, 316 + i * 30, 16, '#444', 'center'));
  ctx.fillStyle = '#43a047';
  rr(ctx, 490, 516, 300, 56, 12); ctx.fill();
  text(ctx, '▶  Click to start', 640, 545, 22, '#fff', 'center');
  text(ctx, 'Mouse: click tools & plots  •  Keys 1-7 tools, Q/E change seed', 640, 596, 14, '#777', 'center');
  text(ctx, '12 days, 4 seasons — how rich can your garden get?', 640, 622, 14, '#777', 'center');
}

function drawDayEnd(ctx, world) {
  ctx.fillStyle = 'rgba(20,35,15,0.6)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  const s = world.daySummary || { day: world.day, season: seasonName(world), harvested: 0, earned: 0, stars: 0 };
  ctx.fillStyle = '#fff8e1';
  rr(ctx, 390, 240, 500, 300, 18); ctx.fill();
  ctx.strokeStyle = '#8a6d3b'; ctx.lineWidth = 3; ctx.stroke();
  text(ctx, `🌙 Day ${s.day} complete — ${s.season}`, 640, 290, 28, '#2e7d32', 'center');
  text(ctx, `🧺 Harvested: ${s.harvested} produce`, 640, 340, 19, '#333', 'center');
  text(ctx, `🪙 Earned so far: ${s.earned} coins`, 640, 374, 19, '#333', 'center');
  text(ctx, `⭐ Reputation: ${s.stars} stars`, 640, 408, 19, '#333', 'center');
  text(ctx, `Next: Day ${world.day} of ${totalDays()}`, 640, 452, 17, '#777', 'center');
  text(ctx, '…', 640, 496, 24, '#999', 'center');
}

function drawYearEnd(ctx, world) {
  ctx.fillStyle = 'rgba(20,35,15,0.72)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  const s = world.yearSummary || world.stats;
  ctx.fillStyle = '#fff8e1';
  rr(ctx, 340, 170, 600, 430, 20); ctx.fill();
  ctx.strokeStyle = '#8a6d3b'; ctx.lineWidth = 3; ctx.stroke();
  text(ctx, '🎉 A year in the garden!', 640, 226, 36, '#2e7d32', 'center');
  text(ctx, `🪙 Final coins: ${s.coins}     ⭐ Stars: ${s.stars}`, 640, 282, 21, '#333', 'center');
  text(ctx, `🌱 Planted: ${s.planted}    🧺 Harvested: ${s.harvested}`, 640, 322, 19, '#444', 'center');
  text(ctx, `📋 Orders delivered: ${s.delivered}    🛒 Sold: ${s.sold}`, 640, 356, 19, '#444', 'center');
  text(ctx, `💰 Total earned: ${s.earned} coins`, 640, 390, 19, '#444', 'center');
  const verdict = s.stars >= 15 ? 'Master Gardener! 🏆' : s.stars >= 8 ? 'Fine Gardener 🌻' : 'Sprouting Gardener 🌱';
  text(ctx, verdict, 640, 436, 24, '#ef6c00', 'center');
  ctx.fillStyle = '#43a047';
  rr(ctx, 490, 480, 300, 56, 12); ctx.fill();
  text(ctx, '↻  Play again (R)', 640, 509, 20, '#fff', 'center');
  text(ctx, 'Press R or click to start a new year', 640, 566, 14, '#777', 'center');
}
