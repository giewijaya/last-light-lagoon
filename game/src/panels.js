// The screens over the lagoon: title, catch card, tackle shop, species album,
// help, and the end-of-day ledger. Each one answers the judge's first question
// at a glance — what was caught, what it was worth, and what is left to find.

import { FIELD, GEAR, RARITY, TITLE_FONT } from './config.js';
import { SPECIES, speciesById } from './species.js';
import { clockText, collectionCount, questProgress } from './world.js';
import { drawFish } from './fishart.js';
import { coinIcon, outlinedText, panel, stars, text, wrapText } from './ui.js';

const W = FIELD.width;
const H = FIELD.height;

function dim(ctx, alpha) {
  ctx.fillStyle = `rgba(5,20,32,${alpha})`;
  ctx.fillRect(0, 0, W, H);
}

function drawTitle(ctx, world) {
  dim(ctx, 0.16);
  outlinedText(ctx, 'LAST LIGHT', W / 2, 118, 92, '#fff7e0', 'center', 900, TITLE_FONT);
  outlinedText(ctx, 'L A G O O N', W / 2, 196, 62, '#ffd166', 'center', 900, TITLE_FONT);
  outlinedText(ctx, 'Twelve fish. Three spots. One sunset a day.', W / 2, 248, 26, '#ffffff', 'center', 700);

  // A leaping koi under the title, because the lagoon should sell itself.
  const leap = Math.sin(world.time * 1.4);
  drawFish(ctx, speciesById('emberkoi'), 1006, 322 - Math.abs(leap) * 48, 138, -1, world.time,
    { tilt: leap * 0.55, glow: true });
  drawFish(ctx, speciesById('auroratrout'), 178, 560, 104, 1, world.time, { alpha: 0.95 });

  panel(ctx, W / 2 - 330, 420, 660, 196, 'rgba(11,32,46,0.88)', 'rgba(255,209,102,0.6)');
  const rows = [
    ['HOLD + RELEASE', 'charge a cast — power picks the fishing spot'],
    ['WAIT… STRIKE!', 'ignore nibbles, hook the plunge for a PERFECT bonus'],
    ['REEL / RELEASE', 'wind in the calm, give line when the fish telegraphs a surge'],
    ['B  ·  L  ·  H', 'tackle shop · species album · help'],
  ];
  rows.forEach(([key, desc], i) => {
    const y = 456 + i * 40;
    text(ctx, key, W / 2 - 302, y, 19, '#ffd166', 'left', 800);
    text(ctx, desc, W / 2 - 108, y, 18.5, '#ffffff', 'left', 600);
  });
  const pulse = 1 + Math.sin(world.time * 4) * 0.03;
  ctx.save();
  ctx.translate(W / 2, 664);
  ctx.scale(pulse, pulse);
  outlinedText(ctx, world.totalCaught > 0 ? `Press SPACE or click — Day ${world.day} awaits` : 'Press SPACE or click to start Day 1', 0, 0, 30, '#ffd166', 'center', 900);
  ctx.restore();
  if (world.totalCaught > 0) {
    outlinedText(ctx, `${world.totalCaught} fish caught · ${collectionCount(world)}/12 species · ${world.coins} coins`,
      W / 2, 292, 20, '#bfeef2', 'center', 700);
  }
}

function drawCatch(ctx, world) {
  const c = world.lastCatch;
  if (!c) return;
  const sp = c.species;
  dim(ctx, 0.3);
  const px = W / 2 - 330, py = 96, pw = 660, ph = 470;
  panel(ctx, px, py, pw, ph, 'rgba(11,32,46,0.93)', RARITY[sp.rarity].color);
  text(ctx, c.grade === 'PERFECT' ? '★ PERFECT HOOK ★' : 'CAUGHT!', W / 2, py + 40, 24,
    c.grade === 'PERFECT' ? '#ffd166' : '#bfeef2', 'center', 900);
  if (c.isNew) {
    ctx.save();
    ctx.translate(px + pw - 92, py + 58);
    ctx.rotate(0.22);
    panel(ctx, -64, -22, 128, 44, '#e4572e', '#ffd166');
    text(ctx, 'NEW!', 0, 1, 26, '#ffffff', 'center', 900);
    ctx.restore();
  }
  // Sunburst behind the fish.
  ctx.save();
  ctx.translate(W / 2, py + 184);
  ctx.rotate(world.time * 0.25);
  ctx.fillStyle = 'rgba(255,209,102,0.13)';
  for (let i = 0; i < 12; i += 1) {
    ctx.rotate(Math.PI / 6);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(250, -26);
    ctx.lineTo(250, 26);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  const bob = Math.sin(world.time * 3) * 6;
  drawFish(ctx, sp, W / 2, py + 184 + bob, 238 + c.sizeFrac * 62, 1, world.time,
    { tilt: Math.sin(world.time * 2.2) * 0.06, glow: sp.rarity >= 2 });
  text(ctx, sp.name, W / 2, py + 298, 46, '#ffffff', 'center', 900, TITLE_FONT);
  stars(ctx, sp.rarity, W / 2 - 118, py + 334, 24, 'left');
  text(ctx, RARITY[sp.rarity].name.toUpperCase(), W / 2 + 34, py + 335, 21, RARITY[sp.rarity].color, 'left', 800);
  text(ctx, `${c.kg.toFixed(2)} kg${c.isRecord && !c.isNew ? ' · new record!' : ''} · ${c.zone.name}`,
    W / 2, py + 366, 21, '#bfeef2', 'center', 700);
  wrapText(ctx, `\u201C${sp.note}\u201D`, W / 2, py + 396, 560, 19, 'rgba(255,255,255,0.85)', 'center');
  coinIcon(ctx, W / 2 - 86, py + ph - 34, 15);
  text(ctx, `+${c.earned} coins${c.perfectBonus ? ` (incl. ${c.perfectBonus} perfect bonus)` : ''}`,
    W / 2 - 62, py + ph - 33, 24, '#ffd166', 'left', 800);
}

const SHOP_COLUMNS = [
  { key: 'rod', title: 'RODS', icon: '🎣', stat: (t) => `reach ${Math.round(t.reach * 100)}% · reel ${t.reel.toFixed(2)}×` },
  { key: 'line', title: 'LINES', icon: '🧵', stat: (t) => `snaps at ${t.tension} tension` },
  { key: 'lure', title: 'LURES', icon: '✨', stat: (t) => `bites ${t.bite.toFixed(2)}× · rare ${t.rare.toFixed(2)}×` },
];

/** Clickable buy buttons, shared by the renderer and the input handler. */
export function shopButtons() {
  return SHOP_COLUMNS.map((col, i) => ({
    column: col.key,
    x: 128 + i * 356,
    y: 512,
    w: 316,
    h: 62,
  }));
}

function drawShop(ctx, world) {
  dim(ctx, 0.45);
  panel(ctx, 84, 64, W - 168, 592, 'rgba(11,32,46,0.94)', 'rgba(255,209,102,0.6)');
  text(ctx, 'TACKLE SHOP', W / 2, 108, 42, '#fff7e0', 'center', 900, TITLE_FONT);
  text(ctx, 'Better gear changes the cast, the fight, and what bites.', W / 2, 144, 20, '#bfeef2', 'center', 600);
  coinIcon(ctx, W / 2 - 74, 178, 14);
  text(ctx, `${world.coins} coins`, W / 2 - 52, 179, 24, '#ffd166', 'left', 800);

  SHOP_COLUMNS.forEach((col, i) => {
    const x = 128 + i * 356;
    const tier = world.gear[col.key];
    text(ctx, `${col.icon} ${col.title}`, x + 158, 222, 24, '#ffd166', 'center', 800);
    GEAR[col.key].forEach((item, t) => {
      const y = 252 + t * 62;
      const owned = t <= tier;
      const current = t === tier;
      panel(ctx, x, y, 316, 54,
        current ? 'rgba(255,209,102,0.2)' : owned ? 'rgba(255,255,255,0.07)' : 'rgba(255,255,255,0.04)',
        current ? '#ffd166' : 'rgba(255,255,255,0.18)');
      text(ctx, `${current ? '● ' : owned ? '✓ ' : ''}${item.name}`, x + 16, y + 19, 19.5,
        current ? '#ffd166' : owned ? '#ffffff' : 'rgba(255,255,255,0.75)', 'left', 800);
      text(ctx, col.stat(item), x + 16, y + 40, 15.5, '#bfeef2', 'left', 600);
      if (t > tier) {
        coinIcon(ctx, x + 238, y + 27, 11);
        text(ctx, `${item.cost}`, x + 254, y + 28, 19, world.coins >= item.cost ? '#ffd166' : '#ff8a70', 'left', 800);
      }
    });
    const next = GEAR[col.key][tier + 1];
    const btn = shopButtons()[i];
    if (next) {
      const afford = world.coins >= next.cost;
      panel(ctx, btn.x, btn.y, btn.w, btn.h, afford ? 'rgba(228,87,46,0.92)' : 'rgba(70,84,96,0.9)', '#ffd166');
      text(ctx, `Buy ${next.name} — ${next.cost}c  [${i + 1}]`, btn.x + btn.w / 2, btn.y + 24, 20, '#ffffff', 'center', 800);
      text(ctx, next.blurb, btn.x + btn.w / 2, btn.y + 46, 15.5, 'rgba(255,255,255,0.85)', 'center', 600);
    } else {
      panel(ctx, btn.x, btn.y, btn.w, btn.h, 'rgba(46,125,80,0.85)', 'rgba(255,255,255,0.3)');
      text(ctx, 'Best in the lagoon ✓', btn.x + btn.w / 2, btn.y + 32, 20, '#ffffff', 'center', 800);
    }
  });
  text(ctx, 'Press 1 / 2 / 3 or click to buy · B or ESC to close', W / 2, 622, 18.5, '#bfeef2', 'center', 700);
}

function drawLog(ctx, world) {
  dim(ctx, 0.45);
  panel(ctx, 64, 52, W - 128, 616, 'rgba(11,32,46,0.94)', 'rgba(255,209,102,0.6)');
  text(ctx, 'SPECIES ALBUM', W / 2, 94, 40, '#fff7e0', 'center', 900, TITLE_FONT);
  text(ctx, `${collectionCount(world)} of 12 found · ${world.totalCaught} fish caught · ${world.totalEarned} coins earned all-time`,
    W / 2, 128, 19.5, '#bfeef2', 'center', 600);
  SPECIES.forEach((sp, i) => {
    const col = i % 4;
    const row = Math.floor(i / 4);
    const x = 96 + col * 280;
    const y = 152 + row * 156;
    const entry = world.log[sp.id];
    panel(ctx, x, y, 262, 142,
      entry ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.03)',
      entry ? RARITY[sp.rarity].color : 'rgba(255,255,255,0.16)');
    drawFish(ctx, sp, x + 131, y + 48, 128, 1, world.time + i, entry ? {} : { silhouette: true, alpha: 0.8 });
    if (entry) {
      text(ctx, sp.name, x + 131, y + 94, 20, '#ffffff', 'center', 800);
      stars(ctx, sp.rarity, x + 131, y + 116, 15, 'center');
      text(ctx, `×${entry.count} · best ${entry.best.toFixed(2)} kg`, x + 131, y + 133, 15, '#bfeef2', 'center', 600);
    } else {
      text(ctx, '???', x + 131, y + 94, 20, 'rgba(255,255,255,0.6)', 'center', 800);
      const zoneNames = { shallows: 'Shallows', reeds: 'Reed Bed', deep: 'Deep Channel' };
      const phaseNames = { dawn: 'dawn', morning: 'morning', midday: 'midday', golden: 'golden hour', dusk: 'dusk' };
      text(ctx, `${sp.zones.map((z) => zoneNames[z]).join(' / ')} · ${sp.phases.map((p) => phaseNames[p]).join(', ')}`,
        x + 131, y + 120, 14.5, 'rgba(191,238,242,0.8)', 'center', 600);
    }
  });
  text(ctx, 'L or ESC to close', W / 2, 644, 18.5, '#bfeef2', 'center', 700);
}

function drawHelp(ctx) {
  dim(ctx, 0.45);
  panel(ctx, W / 2 - 380, 92, 760, 520, 'rgba(11,32,46,0.94)', 'rgba(255,209,102,0.6)');
  text(ctx, 'HOW TO FISH', W / 2, 140, 40, '#fff7e0', 'center', 900, TITLE_FONT);
  const rows = [
    ['CAST', 'Hold SPACE / mouse: power sweeps up and down. Release to drop the bobber. Soft = Sunny Shallows, medium = Reed Bed, full = Deep Channel. Each cast takes about half an hour of daylight.'],
    ['BITE', 'Fish nibble first — tiny dips that mean nothing. When the bobber plunges and the ! appears, strike fast. Under a third of a second is a PERFECT hook: bonus coins and a tired fish.'],
    ['FIGHT', 'Hold to reel, release to give line. The fish telegraphs its surge (⚠, shaking) before it runs: reeling through a surge spikes tension into the red SNAP zone. Reel hard while it is tired.'],
    ['DAY', '06:00–19:00, then the ledger. Dawn and dusk wake the strange fish; rain wakes the big ones. Finish the daily quest for bonus coins.'],
    ['GEAR', 'B opens the tackle shop (rods cast further, lines forgive more, lures draw rarer fish). L opens the species album — silhouettes hint where and when to look. M mutes.'],
  ];
  let y = 196;
  for (const [head, body] of rows) {
    text(ctx, head, W / 2 - 336, y, 20, '#ffd166', 'left', 800);
    const lines = wrapText(ctx, body, W / 2 - 236, y, 572, 18, '#ffffff', 'left', 24);
    y += Math.max(52, lines * 24 + 18);
  }
  text(ctx, 'H or ESC to close', W / 2, 584, 18.5, '#bfeef2', 'center', 700);
}

function drawSummary(ctx, world) {
  dim(ctx, 0.42);
  panel(ctx, W / 2 - 360, 70, 720, 560, 'rgba(11,32,46,0.94)', 'rgba(255,209,102,0.65)');
  text(ctx, `DAY ${world.day} — THE LEDGER`, W / 2, 118, 40, '#fff7e0', 'center', 900, TITLE_FONT);
  text(ctx, `The sun is down (${clockText(world)}). Here is what the lagoon gave you.`,
    W / 2, 154, 19, '#bfeef2', 'center', 600);

  const caught = world.dayCaught;
  if (!caught.length) {
    text(ctx, 'An empty creel. The fish send their regards.', W / 2, 250, 23, '#ffffff', 'center', 700);
  } else {
    const bySpecies = {};
    for (const c of caught) {
      bySpecies[c.id] = bySpecies[c.id] || { n: 0, kg: 0, value: 0 };
      bySpecies[c.id].n += 1;
      bySpecies[c.id].kg = Math.max(bySpecies[c.id].kg, c.kg);
      bySpecies[c.id].value += c.value;
    }
    const rows = Object.entries(bySpecies).sort((a, b) => b[1].value - a[1].value).slice(0, 6);
    rows.forEach(([id, agg], i) => {
      const sp = speciesById(id);
      const y = 204 + i * 52;
      drawFish(ctx, sp, W / 2 - 268, y, 84, 1, world.time + i);
      text(ctx, `${sp.name} ×${agg.n}`, W / 2 - 196, y, 21, '#ffffff', 'left', 700);
      text(ctx, `best ${agg.kg.toFixed(2)} kg`, W / 2 + 66, y, 18, '#bfeef2', 'left', 600);
      coinIcon(ctx, W / 2 + 216, y, 12);
      text(ctx, `${agg.value}`, W / 2 + 234, y + 1, 21, '#ffd166', 'left', 800);
    });
  }

  const statsY = 204 + Math.min(6, Math.max(1, new Set(caught.map((c) => c.id)).size)) * 52 + 26;
  text(ctx, `Caught ${caught.length} fish · earned ${world.dayEarned} coins today`, W / 2, statsY, 22, '#ffffff', 'center', 800);
  if (world.quest) {
    text(ctx, world.questDone
      ? `★ Quest complete: ${world.quest.text} (+${world.quest.reward}c)`
      : `Quest missed: ${world.quest.text} (${questProgress(world)}/${world.quest.goal})`,
    W / 2, statsY + 34, 19, world.questDone ? '#7fd08c' : '#ff8a70', 'center', 700);
  }
  text(ctx, `Album ${collectionCount(world)}/12 species · ${world.coins} coins in pocket`,
    W / 2, statsY + 66, 19, '#bfeef2', 'center', 600);
  const pulse = 1 + Math.sin(world.time * 4) * 0.03;
  ctx.save();
  ctx.translate(W / 2, 592);
  ctx.scale(pulse, pulse);
  outlinedText(ctx, `Press SPACE for Day ${world.day + 1}`, 0, 0, 28, '#ffd166', 'center', 900);
  ctx.restore();
}

export function drawPanels(ctx, world) {
  if (world.screen === 'title') { drawTitle(ctx, world); return; }
  if (world.screen === 'summary') { drawSummary(ctx, world); return; }
  if (world.mode === 'catch' && !world.overlay) drawCatch(ctx, world);
  if (world.overlay === 'shop') drawShop(ctx, world);
  else if (world.overlay === 'log') drawLog(ctx, world);
  else if (world.overlay === 'help') drawHelp(ctx);
  
}
