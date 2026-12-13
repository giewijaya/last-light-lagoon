// The lagoon itself: sky and light by the clock, layered hills, a lighthouse,
// the dock and its angler, and the cross-section water where every fish is
// visible before it is catchable. HUD and fight UI sit on top, kept out of
// the water's way. Panels (title, shop, album, summary) live in panels.js.

import { FIELD, GEAR, RARITY, TITLE_FONT, ZONES, zoneAtX } from './config.js';
import { ROD_TIP, clockText, collectionCount, gearStats, phase, questProgress } from './world.js';
import { drawFish } from './fishart.js';
import { bar, coinIcon, keyCap, outlinedText, panel, stars, text } from './ui.js';
import { drawPanels } from './panels.js';

const W = FIELD.width;
const H = FIELD.height;
const WY = FIELD.waterY;

function lerp(a, b, t) { return a + (b - a) * t; }

function drawSky(ctx, world) {
  const p = phase(world);
  const grad = ctx.createLinearGradient(0, 0, 0, WY);
  grad.addColorStop(0, p.sky[0]);
  grad.addColorStop(1, p.sky[1]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, WY + 2);

  // Stars fade in as dusk falls.
  if (p.id === 'dusk' || p.id === 'dawn') {
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    for (let i = 0; i < 70; i += 1) {
      const x = (i * 173) % W;
      const y = (i * 97) % 210;
      const tw = 0.4 + 0.6 * Math.abs(Math.sin(world.time * 1.5 + i));
      ctx.globalAlpha = (p.id === 'dusk' ? 0.85 : 0.4) * tw;
      ctx.fillRect(x, y, 2.4, 2.4);
    }
    ctx.globalAlpha = 1;
  }

  // Sun travels the arc of the day; at dusk it kisses the water.
  const sunX = lerp(210, 1080, p.sun);
  const sunY = WY - 46 - Math.sin(p.sun * Math.PI) * 235;
  const glow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 190);
  glow.addColorStop(0, 'rgba(255,240,200,0.95)');
  glow.addColorStop(0.25, 'rgba(255,205,130,0.45)');
  glow.addColorStop(1, 'rgba(255,205,130,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
  ctx.beginPath();
  ctx.arc(sunX, sunY, p.id === 'midday' ? 34 : 44, 0, Math.PI * 2);
  ctx.fillStyle = p.id === 'dusk' ? '#ff9a5c' : '#fff3c4';
  ctx.fill();
  world._sunX = sunX;

  // Clouds drift; rain clouds hang lower and greyer.
  const rainy = world.weather.id === 'rain';
  for (let i = 0; i < 6; i += 1) {
    const cx = ((i * 263 + world.time * (6 + i * 2.2)) % (W + 320)) - 160;
    const cy = 52 + (i % 3) * 44 + (rainy ? 26 : 0);
    const s = 0.8 + (i % 3) * 0.35;
    ctx.fillStyle = rainy ? 'rgba(70,84,104,0.85)' : 'rgba(255,255,255,0.82)';
    for (const [ox, oy, r] of [[0, 0, 34], [36, 6, 26], [-38, 8, 24], [8, -14, 26]]) {
      ctx.beginPath();
      ctx.ellipse(cx + ox * s, cy + oy * s, r * s * 1.5, r * s * 0.62, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Birds cross in a loose V, wings beating.
  ctx.strokeStyle = 'rgba(23,40,54,0.75)';
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  for (let i = 0; i < 5; i += 1) {
    const bx = ((world.time * 26 + i * 46) % (W + 240)) - 120 - Math.abs(i - 2) * 30;
    const by = 92 + Math.abs(i - 2) * 17 + Math.sin(world.time * 2 + i) * 4;
    const flap = Math.sin(world.time * 9 + i * 1.7) * 7;
    ctx.beginPath();
    ctx.moveTo(bx - 13, by + flap);
    ctx.quadraticCurveTo(bx - 4, by - 4, bx, by);
    ctx.quadraticCurveTo(bx + 4, by - 4, bx + 13, by + flap);
    ctx.stroke();
  }
}

function ridge(ctx, baseY, amp, color, seed, pines) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, WY + 2);
  for (let x = 0; x <= W; x += 32) {
    const y = baseY - Math.abs(Math.sin(x * 0.004 + seed)) * amp - Math.sin(x * 0.011 + seed * 2) * amp * 0.32;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(W, WY + 2);
  ctx.closePath();
  ctx.fill();
  if (pines) {
    ctx.fillStyle = color;
    for (let x = 24; x < W; x += 47) {
      const y = baseY - Math.abs(Math.sin(x * 0.004 + seed)) * amp - Math.sin(x * 0.011 + seed * 2) * amp * 0.32;
      const h = 20 + ((x * 7) % 17);
      ctx.beginPath();
      ctx.moveTo(x, y - h);
      ctx.lineTo(x + 8, y + 2);
      ctx.lineTo(x - 8, y + 2);
      ctx.closePath();
      ctx.fill();
    }
  }
}

function drawHillsAndLighthouse(ctx, world) {
  const p = phase(world);
  const dark = p.id === 'dusk' || p.id === 'dawn';
  ridge(ctx, WY - 58, 118, dark ? '#3c4470' : '#6d93a8', 1.7, false);
  ridge(ctx, WY - 26, 74, dark ? '#2c3358' : '#4d7a72', 4.2, true);

  // Lighthouse on the right-hand rocks; its beam wakes at dusk.
  const lx = 1188;
  ctx.fillStyle = dark ? '#232a4a' : '#3d5a52';
  ctx.beginPath();
  ctx.moveTo(lx - 78, WY + 4);
  ctx.lineTo(lx - 34, WY - 34);
  ctx.lineTo(lx + 40, WY - 30);
  ctx.lineTo(lx + 86, WY + 4);
  ctx.closePath();
  ctx.fill();
  for (let i = 0; i < 4; i += 1) {
    ctx.fillStyle = i % 2 ? '#e4572e' : '#f7f3e8';
    const y0 = WY - 30 - i * 30;
    ctx.beginPath();
    ctx.moveTo(lx - 17 + i * 1.6, y0);
    ctx.lineTo(lx + 17 - i * 1.6, y0);
    ctx.lineTo(lx + 15 - i * 1.6, y0 - 30);
    ctx.lineTo(lx - 15 + i * 1.6, y0 - 30);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#26313d';
  ctx.fillRect(lx - 14, WY - 162, 28, 14);
  ctx.beginPath();
  ctx.moveTo(lx - 17, WY - 162);
  ctx.lineTo(lx, WY - 182);
  ctx.lineTo(lx + 17, WY - 162);
  ctx.closePath();
  ctx.fill();
  const lampOn = p.id === 'dusk' || p.id === 'dawn';
  ctx.fillStyle = lampOn ? '#ffd166' : '#cfe3ea';
  ctx.fillRect(lx - 8, WY - 158, 16, 10);
  if (lampOn) {
    const sweep = Math.sin(world.time * 0.45) * 0.5;
    ctx.save();
    ctx.translate(lx, WY - 153);
    ctx.rotate(Math.PI + sweep * 0.35);
    const beam = ctx.createLinearGradient(0, 0, 430, 0);
    beam.addColorStop(0, 'rgba(255,225,150,0.5)');
    beam.addColorStop(1, 'rgba(255,225,150,0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(430, -52);
    ctx.lineTo(430, 52);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

function drawWater(ctx, world) {
  const p = phase(world);
  const grad = ctx.createLinearGradient(0, WY, 0, H);
  grad.addColorStop(0, p.water[0]);
  grad.addColorStop(1, p.water[1]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, WY, W, H - WY);

  // Sun glitter path on the surface.
  const sunX = world._sunX || 800;
  for (let i = 0; i < 46; i += 1) {
    const y = WY + 8 + (i * 29) % 120;
    const spread = 26 + (y - WY) * 0.85;
    const x = sunX + Math.sin(i * 12.9 + world.time * 2.4) * spread;
    ctx.fillStyle = `rgba(255,226,160,${0.34 - (y - WY) / 420})`;
    ctx.fillRect(x, y, 15 + (i % 4) * 7, 2.6);
  }

  // God-rays slanting into the deep.
  ctx.save();
  ctx.globalAlpha = p.id === 'midday' || p.id === 'morning' ? 0.13 : 0.07;
  ctx.fillStyle = '#fff7d6';
  for (let i = 0; i < 5; i += 1) {
    const x = 420 + i * 185 + Math.sin(world.time * 0.3 + i) * 12;
    ctx.beginPath();
    ctx.moveTo(x, WY);
    ctx.lineTo(x + 52, WY);
    ctx.lineTo(x + 150, H);
    ctx.lineTo(x + 40, H);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Sandy shallows shelf, then the lagoon floor.
  ctx.fillStyle = 'rgba(240,214,150,0.5)';
  ctx.beginPath();
  ctx.moveTo(318, H);
  ctx.lineTo(318, WY + 128);
  ctx.quadraticCurveTo(470, WY + 178, 620, H);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(16,44,62,0.55)';
  ctx.beginPath();
  ctx.moveTo(560, H);
  ctx.quadraticCurveTo(900, H - 64, W, H - 30);
  ctx.lineTo(W, H);
  ctx.closePath();
  ctx.fill();

  // Rocks and coral in the deep.
  for (const [x, y, r, c] of [[930, 672, 46, '#2c4a5e'], [1040, 690, 34, '#35586c'], [1160, 664, 52, '#2c4a5e'], [700, 692, 30, '#35586c']]) {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.55, 0, Math.PI, 0);
    ctx.fill();
  }
  ctx.strokeStyle = '#e88ca0';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  for (const bx of [968, 1128, 1210]) {
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.moveTo(bx, 678);
      ctx.quadraticCurveTo(bx + i * 16, 648, bx + i * 26, 624 + Math.abs(i) * 12);
      ctx.stroke();
    }
  }

  // Reeds mark the middle spot; kelp sways in the deep.
  for (let x = 586; x < 862; x += 26) {
    const hgt = 96 + ((x * 13) % 64);
    const sway = Math.sin(world.time * 1.3 + x * 0.05) * 7;
    ctx.strokeStyle = 'rgba(46,125,80,0.9)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x, H - 18);
    ctx.quadraticCurveTo(x + sway, H - hgt * 0.6, x + sway * 1.6, WY + 66 - (hgt - 96));
    ctx.stroke();
    ctx.strokeStyle = 'rgba(120,190,110,0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + 7, H - 14);
    ctx.quadraticCurveTo(x + 7 - sway, H - hgt * 0.5, x + 4 - sway * 1.4, WY + 92 - (hgt - 96) * 0.7);
    ctx.stroke();
  }
  for (let x = 900; x < 1246; x += 44) {
    const sway = Math.sin(world.time * 0.9 + x * 0.04) * 13;
    ctx.strokeStyle = 'rgba(30,110,105,0.75)';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(x, H - 8);
    ctx.bezierCurveTo(x + sway, H - 90, x - sway, H - 150, x + sway * 1.3, WY + 118);
    ctx.stroke();
  }

  // Bubbles rising.
  ctx.fillStyle = 'rgba(220,245,255,0.5)';
  for (let i = 0; i < 26; i += 1) {
    const x = 360 + ((i * 211) % 860);
    const y = H - ((world.time * (14 + (i % 5) * 6) + i * 67) % (H - WY - 30));
    ctx.beginPath();
    ctx.arc(x + Math.sin(world.time * 2 + i) * 4, y, 1.8 + (i % 3), 0, Math.PI * 2);
    ctx.fill();
  }

  // Surface line with moving wavelets.
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  for (let x = 318; x <= W; x += 16) {
    const y = WY + Math.sin(x * 0.045 + world.time * 2.6) * 2.6;
    if (x === 318) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();

  // Zone buoys with names — the spots are part of the strategy, so label them.
  for (const zone of ZONES) {
    const cx = (zone.x0 + zone.x1) / 2;
    const bob = Math.sin(world.time * 2 + cx * 0.02) * 3;
    ctx.fillStyle = '#e4572e';
    ctx.beginPath();
    ctx.moveTo(cx - 11, WY + bob);
    ctx.lineTo(cx + 11, WY + bob);
    ctx.lineTo(cx + 6, WY - 15 + bob);
    ctx.lineTo(cx - 6, WY - 15 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(cx - 8, WY - 9 + bob, 16, 4);
    outlinedText(ctx, zone.name.toUpperCase(), cx, WY + 30, 16, 'rgba(255,255,255,0.92)', 'center', 800);
  }
}

function drawDockAndAngler(ctx, world) {
  const p = phase(world);
  // Posts down into the water.
  ctx.fillStyle = '#5d4230';
  for (const x of [36, 150, 262]) ctx.fillRect(x, WY - 8, 17, 150);
  ctx.fillStyle = 'rgba(20,50,66,0.35)';
  for (const x of [36, 150, 262]) ctx.fillRect(x, WY + 60, 17, 90);
  // Planks.
  for (let i = 0; i < 7; i += 1) {
    ctx.fillStyle = i % 2 ? '#8a6440' : '#976f47';
    ctx.fillRect(0, WY - 22 + i * 0.1, 330 - i * 2, 15);
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.fillRect(0, WY - 8, 330, 3);
  }
  ctx.fillStyle = '#6e4f33';
  for (let x = 14; x < 326; x += 44) ctx.fillRect(x, WY - 22, 3, 15);

  // Sign, lantern, bucket and creel — the dock tells the story.
  ctx.fillStyle = '#5d4230';
  ctx.fillRect(52, WY - 118, 9, 96);
  ctx.save();
  ctx.translate(96, WY - 104);
  ctx.rotate(-0.03);
  panel(ctx, -62, -21, 128, 42, 'rgba(94,64,40,0.96)', 'rgba(255,209,102,0.7)');
  text(ctx, 'LAST LIGHT', 0, -8, 16, '#ffe9b8', 'center', 800, TITLE_FONT);
  text(ctx, 'LAGOON', 0, 10, 16, '#ffe9b8', 'center', 800, TITLE_FONT);
  ctx.restore();

  const lanternOn = p.id === 'dusk' || p.id === 'dawn' || p.id === 'golden';
  ctx.fillStyle = '#3a3f4a';
  ctx.fillRect(292, WY - 86, 7, 64);
  ctx.fillRect(282, WY - 104, 27, 7);
  if (lanternOn) {
    const glow = ctx.createRadialGradient(295, WY - 84, 3, 295, WY - 84, 74);
    glow.addColorStop(0, 'rgba(255,205,110,0.85)');
    glow.addColorStop(1, 'rgba(255,205,110,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(215, WY - 162, 160, 160);
  }
  ctx.fillStyle = lanternOn ? '#ffd166' : '#9fb6c0';
  ctx.beginPath();
  ctx.roundRect(285, WY - 97, 21, 25, 5);
  ctx.fill();
  ctx.strokeStyle = '#3a3f4a';
  ctx.lineWidth = 2.4;
  ctx.stroke();

  // Bucket with the day's catch peeking out, and a coiled rope.
  ctx.fillStyle = '#7d8b96';
  ctx.beginPath();
  ctx.moveTo(150, WY - 52); ctx.lineTo(196, WY - 52); ctx.lineTo(190, WY - 22); ctx.lineTo(156, WY - 22);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#aebbc4';
  ctx.fillRect(148, WY - 56, 50, 7);
  if (world.dayCaught.length) {
    const sp = world.dayCaught[world.dayCaught.length - 1];
    drawFish(ctx, { ...sp, shape: 'slim', body: '#f2c14e', belly: '#fff3d6', fin: '#e08a3c', pattern: 'stripe' },
      173, WY - 58, 44, 1, world.time, { tilt: -0.5 });
  }
  ctx.strokeStyle = '#c9a86a';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.ellipse(96, WY - 26, 26, 8, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(96, WY - 30, 18, 6, 0, 0, Math.PI * 2);
  ctx.stroke();

  // A gull supervises from the end post.
  const gullBob = Math.sin(world.time * 2.2) * 1.6;
  ctx.fillStyle = '#f4f7f8';
  ctx.beginPath();
  ctx.ellipse(318, WY - 42 + gullBob, 17, 11, -0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(332, WY - 52 + gullBob, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8a33c';
  ctx.beginPath();
  ctx.moveTo(339, WY - 52 + gullBob);
  ctx.lineTo(350, WY - 49 + gullBob);
  ctx.lineTo(339, WY - 47 + gullBob);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#17242e';
  ctx.beginPath(); ctx.arc(334, WY - 54 + gullBob, 1.8, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#e8a33c';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(314, WY - 32 + gullBob); ctx.lineTo(314, WY - 22);
  ctx.moveTo(322, WY - 32 + gullBob); ctx.lineTo(322, WY - 22);
  ctx.stroke();

  drawAngler(ctx, world);
}

function rodBend(world) {
  if (world.mode === 'charging') return world.power / 100 * 0.9;
  if (world.mode === 'casting') return -0.35;
  if (world.mode === 'reeling') return 0.45 + Math.min(0.75, world.tension / 130);
  if (world.mode === 'bite') return 0.55;
  return 0.12 + Math.sin(world.time * 1.6) * 0.03;
}

function drawAngler(ctx, world) {
  const baseX = 238;
  const baseY = WY - 22;
  const bend = rodBend(world);
  const lean = bend * 9;
  const breathe = Math.sin(world.time * 2) * 1.6;

  // Legs and boots.
  ctx.strokeStyle = '#33475b';
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(baseX, baseY - 58);
  ctx.lineTo(baseX - 12, baseY - 4);
  ctx.moveTo(baseX + 6, baseY - 58);
  ctx.lineTo(baseX + 24, baseY - 4);
  ctx.stroke();
  ctx.fillStyle = '#26313d';
  ctx.fillRect(baseX - 24, baseY - 9, 24, 9);
  ctx.fillRect(baseX + 14, baseY - 9, 26, 9);

  // Coat: a warm mustard slicker.
  ctx.fillStyle = '#e8a33c';
  ctx.beginPath();
  ctx.moveTo(baseX - 24, baseY - 52);
  ctx.quadraticCurveTo(baseX - 30 + lean * 0.4, baseY - 108 + breathe, baseX - 6 + lean, baseY - 122 + breathe);
  ctx.quadraticCurveTo(baseX + 22 + lean, baseY - 120 + breathe, baseX + 26, baseY - 88);
  ctx.quadraticCurveTo(baseX + 28, baseY - 62, baseX + 24, baseY - 50);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.14)';
  ctx.fillRect(baseX + 2 + lean * 0.6, baseY - 118 + breathe, 4, 64);
  // Scarf.
  ctx.fillStyle = '#c94f42';
  ctx.beginPath();
  ctx.ellipse(baseX + 8 + lean, baseY - 118 + breathe, 17, 8, 0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(baseX - 8 + lean, baseY - 114 + breathe, 11, 30 + Math.sin(world.time * 3) * 3);

  // Head and sou'wester hat.
  const headX = baseX + 10 + lean;
  const headY = baseY - 138 + breathe;
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath();
  ctx.arc(headX, headY, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7a4a2a';
  ctx.beginPath();
  ctx.arc(headX + 3, headY + 8, 12, 0.15, Math.PI - 0.4);
  ctx.fill();
  ctx.fillStyle = '#17242e';
  ctx.beginPath(); ctx.arc(headX + 8, headY - 2, 2.2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#d98a2b';
  ctx.beginPath();
  ctx.ellipse(headX, headY - 11, 27, 8, 0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(headX - 1, headY - 13, 15, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#c94f42';
  ctx.fillRect(headX - 16, headY - 16, 31, 5);

  // Arms to the rod grip.
  const gripX = baseX + 44 + lean;
  const gripY = baseY - 96 + breathe - bend * 8;
  ctx.strokeStyle = '#e8a33c';
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.moveTo(baseX + 16 + lean, baseY - 104 + breathe);
  ctx.quadraticCurveTo(baseX + 38, baseY - 92, gripX, gripY);
  ctx.stroke();
  ctx.strokeStyle = '#d98a2b';
  ctx.beginPath();
  ctx.moveTo(baseX + 8 + lean, baseY - 100 + breathe);
  ctx.quadraticCurveTo(baseX + 30, baseY - 78, gripX - 14, gripY + 12);
  ctx.stroke();
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath(); ctx.arc(gripX, gripY, 7, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(gripX - 14, gripY + 12, 6.5, 0, Math.PI * 2); ctx.fill();

  // The rod: a bending quadratic to the tip. Emberglass glows.
  const stats = gearStats(world);
  const tipX = ROD_TIP.x + bend * 26;
  const tipY = ROD_TIP.y + bend * 44;
  world._tipX = tipX;
  world._tipY = tipY;
  const rodColors = ['#9a7b4f', '#7a4a2a', '#33475b', '#e4572e'];
  ctx.strokeStyle = rodColors[world.gear.rod];
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  if (world.gear.rod === 3) { ctx.shadowColor = '#ffb35c'; ctx.shadowBlur = 12; }
  ctx.beginPath();
  ctx.moveTo(gripX - 22, gripY + 20);
  ctx.quadraticCurveTo(lerp(gripX, tipX, 0.55), lerp(gripY, tipY, 0.55) - 26 + bend * 30, tipX, tipY);
  ctx.stroke();
  ctx.shadowBlur = 0;
  // Reel.
  ctx.fillStyle = '#26313d';
  ctx.beginPath(); ctx.arc(gripX - 4, gripY + 14, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c9a227';
  ctx.beginPath(); ctx.arc(gripX - 4, gripY + 14, 4.5, 0, Math.PI * 2); ctx.fill();
  void stats;
}

function drawLineAndBobber(ctx, world) {
  const tipX = world._tipX || ROD_TIP.x;
  const tipY = world._tipY || ROD_TIP.y;
  let endX = null;
  let endY = null;
  if (world.mode === 'casting' || world.mode === 'waiting' || world.mode === 'bite') {
    endX = world.bobber.x;
    endY = world.bobber.y;
    if (world.mode === 'waiting') {
      const dip = world.nibbleT > 0 ? Math.sin((0.45 - world.nibbleT) / 0.45 * Math.PI) * 9 : 0;
      endY = WY + 2 + Math.sin(world.time * 2.6) * 2.4 + dip;
      world._bobberDrawY = endY;
    }
    if (world.mode === 'bite') {
      endY = WY + 16 + Math.sin(world.time * 26) * 3;
      world._bobberDrawY = endY;
    }
  } else if (world.mode === 'reeling' && world.hooked) {
    const pos = fishDrawPos(world);
    const fishSize = 92 + world.hooked.sizeFrac * 88;
    endX = pos.x - fishSize * 0.46;
    endY = pos.y + fishSize * 0.04;
  }
  if (endX === null) return;

  const taut = world.mode === 'reeling' || world.mode === 'bite';
  const sag = taut ? 4 : 42;
  const vib = world.mode === 'reeling' && world.fishState === 'surge' ? Math.sin(world.time * 60) * 2.2 : 0;
  ctx.strokeStyle = taut && world.tension > 75 ? 'rgba(255,120,90,0.95)' : 'rgba(255,255,255,0.88)';
  ctx.lineWidth = taut ? 2.2 : 1.7;
  ctx.beginPath();
  ctx.moveTo(tipX, tipY);
  ctx.quadraticCurveTo((tipX + endX) / 2, Math.max(tipY, endY) + sag + vib, endX, endY);
  ctx.stroke();

  if (world.mode !== 'reeling') {
    // Red-and-white bobber.
    ctx.save();
    ctx.translate(endX, endY);
    ctx.rotate(world.mode === 'bite' ? Math.sin(world.time * 20) * 0.4 : Math.sin(world.time * 2.6) * 0.14);
    ctx.fillStyle = '#f4f7f8';
    ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e4572e';
    ctx.beginPath(); ctx.arc(0, 0, 10, Math.PI, 0); ctx.fill();
    ctx.fillRect(-1.6, -19, 3.2, 10);
    ctx.fillStyle = '#ffd166';
    ctx.beginPath(); ctx.arc(0, -20, 4, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  if (world.mode === 'bite') {
    const pulse = 1 + Math.sin(world.time * 18) * 0.16;
    outlinedText(ctx, '!', endX, WY - 64, 64 * pulse, '#ffd166', 'center', 900);
    ctx.strokeStyle = 'rgba(255,209,102,0.8)';
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.ellipse(endX, WY + 6, 30 + Math.sin(world.time * 10) * 7, 9, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

export function fishDrawPos(world) {
  if (world.jumpT >= 0) {
    const t = world.jumpT;
    return {
      x: world.fishX - t * 46,
      y: WY - Math.sin(t * Math.PI) * 128 + 6,
      tilt: lerp(-0.85, 0.75, t),
      airborne: true,
    };
  }
  return { x: world.fishX, y: world.fishY, tilt: world.fishState === 'surge' ? 0.16 : 0, airborne: false };
}

function drawFishInWater(ctx, world) {
  // Ambient neighbours.
  for (const f of world.ambient) {
    drawFish(ctx, f.sp, f.x, f.y + Math.sin(world.time * 1.7 + f.phase) * 5, f.size, f.dir, world.time,
      { alpha: 0.82, phase: f.phase });
  }
  // The interested shadow circling the bobber while you wait.
  if ((world.mode === 'waiting' || world.mode === 'bite') && world.hooked === null || world.mode === 'waiting') {
    const bx = world.bobber.x;
    const orbit = world.mode === 'bite' ? 8 : 54 - Math.min(40, (5 - Math.max(0, world.waitT)) * 9);
    const sx = bx + Math.cos(world.time * 1.9) * orbit;
    const sy = WY + 74 + world.castZone.depth * 70 + Math.sin(world.time * 2.6) * 12;
    const dir = Math.cos(world.time * 1.9 + 0.4) > Math.cos(world.time * 1.9) ? 1 : -1;
    drawFish(ctx, { shape: 'carp', body: '#000', belly: '#000', fin: '#000', pattern: 'plain' },
      sx, sy, 96, dir, world.time, { silhouette: true, alpha: 0.55 });
  }
  // The hooked fish, fighting.
  if (world.mode === 'reeling' && world.hooked) {
    const pos = fishDrawPos(world);
    const size = 92 + world.hooked.sizeFrac * 88;
    if (pos.airborne) {
      ctx.fillStyle = 'rgba(10,40,56,0.35)';
      ctx.beginPath();
      ctx.ellipse(pos.x, WY + 12, size * 0.42, 9, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    drawFish(ctx, world.hooked.species, pos.x, pos.y, size, -1, world.time * (world.fishState === 'surge' ? 1.9 : 1),
      { tilt: pos.tilt, glow: world.hooked.species.rarity >= 3 });
    if (world.fishState === 'telegraph') {
      outlinedText(ctx, '⚠', pos.x, pos.y - 74, 40, '#ffd166', 'center', 900);
    }
  }
}

function drawEffects(ctx, world) {
  for (const r of world.ripples) {
    ctx.strokeStyle = `rgba(230,250,255,${Math.max(0, r.life) * 0.65})`;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, r.r, r.r * 0.26, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (const p of world.particles) {
    ctx.globalAlpha = Math.max(0, Math.min(1, p.life / p.maxLife));
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  if (world.weather.id === 'rain' && world.screen === 'play') {
    ctx.strokeStyle = 'rgba(200,230,245,0.5)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    for (let i = 0; i < 90; i += 1) {
      const x = (i * 149 + world.time * 320) % (W + 80) - 40;
      const y = (i * 211 + world.time * 780) % (WY + 60);
      ctx.moveTo(x, y);
      ctx.lineTo(x - 7, y + 22);
    }
    ctx.stroke();
  }
  if (phase(world).id === 'dusk') {
    for (let i = 0; i < 22; i += 1) {
      const x = 60 + ((i * 197) % 1150) + Math.sin(world.time * 0.9 + i * 2.4) * 26;
      const y = WY - 30 - ((i * 61) % 150) + Math.cos(world.time * 1.2 + i) * 13;
      const tw = 0.35 + 0.65 * Math.abs(Math.sin(world.time * 2.4 + i * 1.9));
      ctx.fillStyle = `rgba(255,230,140,${tw})`;
      ctx.beginPath();
      ctx.arc(x, y, 2.7, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawHud(ctx, world) {
  if (world.screen !== 'play') return;
  const p = phase(world);
  panel(ctx, 16, 14, 372, 62, 'rgba(11,32,46,0.78)', 'rgba(255,255,255,0.22)');
  text(ctx, `DAY ${world.day}`, 34, 36, 21, '#ffd166', 'left', 800);
  text(ctx, `${clockText(world)} · ${p.name}`, 34, 60, 19, '#ffffff', 'left', 700);
  text(ctx, world.weather.name, 372, 36, 19, '#bfeef2', 'right', 700);
  // Day progress: dawn to dusk.
  const frac = Math.min(1, Math.max(0, (world.minutes - 360) / (1140 - 360)));
  bar(ctx, 254, 53, 118, 10, frac, '#ffb35c');

  if (world.quest) {
    panel(ctx, 404, 14, 472, 62, 'rgba(11,32,46,0.78)', 'rgba(255,209,102,0.4)');
    text(ctx, world.questDone ? '✓ QUEST COMPLETE' : '★ DAILY QUEST', 640, 34, 17, '#ffd166', 'center', 800);
    text(ctx, `${world.quest.text}  (${questProgress(world)}/${world.quest.goal})  +${world.quest.reward}c`,
      640, 59, 18.5, '#ffffff', 'center', 700);
  }

  panel(ctx, 892, 14, 372, 62, 'rgba(11,32,46,0.78)', 'rgba(255,255,255,0.22)');
  coinIcon(ctx, 928, 38, 13);
  text(ctx, `${world.coins}`, 950, 39, 25, '#ffd166', 'left', 800);
  text(ctx, `🐟 ${world.totalCaught} caught · ${collectionCount(world)}/12 species`, 950, 63, 17.5, '#ffffff', 'left', 700);
  text(ctx, 'B Shop · L Album', 1248, 38, 17.5, '#bfeef2', 'right', 700);

  if (world.toast) {
    ctx.globalAlpha = Math.min(1, world.toast.t);
    panel(ctx, W / 2 - 300, 88, 600, 44, 'rgba(11,32,46,0.82)', 'rgba(255,209,102,0.55)');
    text(ctx, world.toast.text, W / 2, 111, 20, '#ffe9b8', 'center', 700);
    ctx.globalAlpha = 1;
  }
  if (world.message && world.mode !== 'catch') {
    outlinedText(ctx, world.message.text, W / 2, 196, 52, '#ffffff', 'center', 900, TITLE_FONT);
    if (world.message.sub) outlinedText(ctx, world.message.sub, W / 2, 240, 23, '#ffe9b8', 'center', 700);
  }
}

function drawPrompt(ctx, world) {
  if (world.screen !== 'play' || world.overlay) return;
  let main = '';
  let sub = '';
  if (world.mode === 'idle') {
    main = 'Hold SPACE or mouse to charge your cast';
    sub = 'Power picks the spot: Shallows · Reed Bed · Deep Channel';
  } else if (world.mode === 'charging') {
    const stats = gearStats(world);
    const x = Math.min(1246, 336 + world.power * 9.1 * stats.rod.reach);
    main = `Release to cast into the ${zoneAtX(x).name}`;
    sub = zoneAtX(x).blurb;
  } else if (world.mode === 'waiting') {
    main = world.nibbleT > 0 ? 'A nibble… wait for it' : 'Watch the bobber…';
    sub = 'Strike only when it plunges — nibbles are lies';
  } else if (world.mode === 'bite') {
    main = 'HOOK IT!';
    sub = 'SPACE / click — fast for a PERFECT hook';
  } else if (world.mode === 'catch') {
    main = 'Into the creel it goes';
    sub = 'SPACE / click to cast again';
  }
  if (!main) return;
  panel(ctx, W / 2 - 340, H - 74, 680, 58, 'rgba(11,32,46,0.82)', 'rgba(255,255,255,0.25)');
  text(ctx, main, W / 2, H - 56, 23, world.mode === 'bite' ? '#ffd166' : '#ffffff', 'center', 800);
  text(ctx, sub, W / 2, H - 31, 17.5, '#bfeef2', 'center', 600);
}

function drawCharge(ctx, world) {
  if (world.mode !== 'charging') return;
  const stats = gearStats(world);
  const targetX = Math.min(1246, 336 + world.power * 9.1 * stats.rod.reach);
  // Dotted arc to the landing ring.
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = 1; i < 14; i += 1) {
    const t = i / 14;
    const x = lerp(ROD_TIP.x, targetX, t);
    const y = lerp(ROD_TIP.y, WY, t) - Math.sin(t * Math.PI) * (120 + world.power * 1.5);
    ctx.beginPath();
    ctx.arc(x, y, 3.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.ellipse(targetX, WY + 6, 34 + Math.sin(world.time * 8) * 5, 10, 0, 0, Math.PI * 2);
  ctx.stroke();
  // Power bar with zone bands.
  const bx = 430, bw = 560;
  panel(ctx, bx - 18, 128, bw + 36, 74, 'rgba(11,32,46,0.85)', 'rgba(255,209,102,0.5)');
  text(ctx, 'CAST POWER', bx, 148, 17, '#ffd166', 'left', 800);
  text(ctx, zoneAtX(targetX).name, bx + bw, 148, 19, '#ffffff', 'right', 800);
  const bands = [['#7fd08c', 0, 0.27], ['#5cc8e6', 0.27, 0.63], ['#c792ea', 0.63, 1]];
  for (const [color, a, b] of bands) {
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.32;
    ctx.fillRect(bx + bw * a, 164, bw * (b - a), 22);
    ctx.globalAlpha = 1;
  }
  bar(ctx, bx, 164, bw, 22, world.power / 100, world.power > 88 ? '#e4572e' : '#ffd166', 'rgba(255,255,255,0.08)');
}

function drawFight(ctx, world) {
  if (world.mode !== 'reeling' || !world.hooked) return;
  const stats = gearStats(world);
  const sp = world.hooked.species;
  const bx = 330, bw = 620;
  panel(ctx, bx - 22, H - 132, bw + 44, 116, 'rgba(11,32,46,0.88)', 'rgba(255,209,102,0.55)');

  const stateLabel = {
    calm: 'Reel it in — hold SPACE',
    telegraph: 'It\u2019s gathering… get ready to let go!',
    surge: 'SURGE! Release the line!',
    tired: 'It\u2019s tired — reel hard!',
  }[world.fishState];
  const stateColor = { calm: '#ffffff', telegraph: '#ffd166', surge: '#ff8a70', tired: '#7fd08c' }[world.fishState];
  text(ctx, stateLabel, W / 2, H - 112, 24, stateColor, 'center', 800);
  if (world.hookGrade) {
    text(ctx, `${world.hookGrade} HOOK`, bx, H - 112, 18, world.hookGrade === 'PERFECT' ? '#ffd166' : '#bfeef2', 'left', 800);
  }
  text(ctx, `${world.fishDist.toFixed(1)} m`, bx + bw, H - 112, 20, '#ffffff', 'right', 800);

  // Tension: the red zone is where this line dies.
  text(ctx, 'LINE TENSION', bx, H - 82, 15.5, '#bfeef2', 'left', 800);
  const cap = stats.line.tension;
  bar(ctx, bx + 128, H - 92, bw - 128, 20, world.tension / cap,
    world.tension / cap > 0.8 ? '#e4572e' : world.tension / cap > 0.55 ? '#ffb35c' : '#7fd08c');
  const redX = bx + 128 + (bw - 128) * (100 / cap);
  ctx.fillStyle = 'rgba(228,87,46,0.35)';
  ctx.fillRect(redX, H - 92, bx + bw - redX, 20);
  text(ctx, 'SNAP', bx + bw - 4, H - 82, 13.5, '#ffb0a0', 'right', 800);

  // Fish stamina.
  text(ctx, sp.name.toUpperCase(), bx, H - 48, 15.5, RARITY[sp.rarity].color, 'left', 800);
  bar(ctx, bx + 128, H - 58, bw - 128, 16, world.fishStamina / world.fishMaxStamina, '#5cc8e6');
  stars(ctx, sp.rarity, bx + bw - 92, H - 32, 15, 'left');
  text(ctx, 'hold = reel · release = give line', bx, H - 32, 15.5, 'rgba(255,255,255,0.75)', 'left', 600);
  void GEAR;
}

export function draw(ctx, world) {
  ctx.save();
  if (world.shake > 0.1) {
    ctx.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake);
  }
  drawSky(ctx, world);
  drawHillsAndLighthouse(ctx, world);
  drawWater(ctx, world);
  drawFishInWater(ctx, world);
  drawDockAndAngler(ctx, world);
  drawLineAndBobber(ctx, world);
  drawEffects(ctx, world);
  ctx.restore();

  // Soft vignette to seat the scene.
  const vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, H * 0.95);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(4,18,28,0.34)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, W, H);

  drawHud(ctx, world);
  drawCharge(ctx, world);
  drawFight(ctx, world);
  drawPrompt(ctx, world);
  drawPanels(ctx, world);
  if (world.screen === 'play' && !world.overlay && world.mode === 'idle') {
    keyCap(ctx, 'H help', 1216, H - 34);
  }
}
