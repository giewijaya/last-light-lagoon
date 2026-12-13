// The lagoon's rules: casting, waiting, reading the bite, and the reel fight.
// One state machine, fixed-step friendly, no rendering and no DOM — the same
// world drives the live game, the screenshot scenes and the headless tests.
//
// A cast is a chain of reads, not a mash: charge power to choose a spot, wait
// through fake nibbles for the real plunge, hook inside the window, then reel
// in the calm and give line during the surge the fish telegraphs first.

import { DAY, FIELD, GEAR, WEATHERS, ZONES, phaseAt, zoneAtX } from './config.js';
import { SPECIES, pickSpecies, rollCatch } from './species.js';
import { makeRng, pick, range } from './random.js';

export const ROD_TIP = { x: 356, y: 252 };

const QUESTS = [
  { kind: 'zone', zone: 'reeds', goal: 2, reward: 90, text: 'Catch 2 fish in the Reed Bed' },
  { kind: 'zone', zone: 'deep', goal: 2, reward: 140, text: 'Catch 2 fish in the Deep Channel' },
  { kind: 'earn', goal: 260, reward: 80, text: 'Earn 260 coins today' },
  { kind: 'rare', goal: 1, reward: 120, text: 'Catch a Rare fish or better' },
  { kind: 'distinct', goal: 3, reward: 100, text: 'Catch 3 different species' },
  { kind: 'perfect', goal: 2, reward: 90, text: 'Land 2 PERFECT hooks' },
];

export function createWorld(seed) {
  const rng = makeRng(seed || 1);
  const world = {
    rng,
    time: 0,
    screen: 'title', // title | play | summary
    overlay: null, // null | shop | log | help
    mode: 'idle', // idle | charging | casting | waiting | bite | reeling | catch | message
    holding: false,
    day: 1,
    minutes: DAY.startMin + 90,
    weather: WEATHERS[0],
    coins: 40,
    gear: { rod: 0, line: 0, lure: 0 },
    log: {}, // speciesId -> { count, best }
    totalCaught: 0,
    totalEarned: 0,
    bestCatch: null,
    perfectStreak: 0,
    dayCaught: [],
    dayEarned: 0,
    dayStats: null,
    quest: null,
    questDone: false,
    power: 0,
    powerDir: 1,
    bobber: { x: ROD_TIP.x, y: ROD_TIP.y, vx: 0, vy: 0 },
    castZone: ZONES[0],
    waitT: 0,
    nibbleAt: [],
    nibbleT: 0,
    biteT: 0,
    biteWindow: 0.95,
    hooked: null,
    hookGrade: '',
    fishDist: 0,
    fishStartDist: 0,
    fishStamina: 1,
    fishMaxStamina: 1,
    fishState: 'calm', // calm | telegraph | surge | tired
    fishStateT: 0,
    fishX: 800,
    fishY: 520,
    jumpT: -1,
    tension: 0,
    message: null,
    lastCatch: null,
    particles: [],
    ripples: [],
    ambient: [],
    shake: 0,
    events: [],
    toast: null,
  };
  resetDayStats(world);
  world.quest = QUESTS[0];
  spawnAmbient(world);
  return world;
}

function resetDayStats(world) {
  world.dayStats = { byZone: {}, rare: 0, distinct: [], perfect: 0 };
  world.dayCaught = [];
  world.dayEarned = 0;
  world.questDone = false;
}

export function gearStats(world) {
  return {
    rod: GEAR.rod[world.gear.rod],
    line: GEAR.line[world.gear.line],
    lure: GEAR.lure[world.gear.lure],
  };
}

export function clockText(world) {
  const h = Math.floor(world.minutes / 60);
  const m = Math.floor(world.minutes % 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function phase(world) { return phaseAt(world.minutes); }

export function questProgress(world) {
  const q = world.quest;
  const s = world.dayStats;
  if (!q) return 0;
  if (q.kind === 'zone') return Math.min(q.goal, s.byZone[q.zone] || 0);
  if (q.kind === 'earn') return Math.min(q.goal, world.dayEarned);
  if (q.kind === 'rare') return Math.min(q.goal, s.rare);
  if (q.kind === 'distinct') return Math.min(q.goal, s.distinct.length);
  if (q.kind === 'perfect') return Math.min(q.goal, s.perfect);
  return 0;
}

function spawnAmbient(world) {
  world.ambient = [];
  for (let i = 0; i < 11; i += 1) {
    const zone = pick(world.rng, ZONES);
    const sp = pickSpecies(world.rng, zone.id, phase(world).id, 1);
    world.ambient.push({
      sp,
      x: range(world.rng, zone.x0 + 30, zone.x1 - 30),
      y: FIELD.waterY + 46 + zone.depth * range(world.rng, 40, 230),
      dir: world.rng() < 0.5 ? -1 : 1,
      speed: range(world.rng, 14, 38),
      size: range(world.rng, 34, 74),
      phase: range(world.rng, 0, 6.28),
    });
  }
}

function burst(world, x, y, n, color, speed, gravity) {
  for (let i = 0; i < n; i += 1) {
    const a = world.rng() * Math.PI * 2;
    const v = range(world.rng, speed * 0.3, speed);
    world.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - speed * 0.55,
      life: range(world.rng, 0.4, 0.95), maxLife: 0.95, color,
      size: range(world.rng, 2, 5), gravity: gravity === undefined ? 520 : gravity,
    });
  }
}

function ripple(world, x, big) {
  world.ripples.push({ x, y: FIELD.waterY + 4, r: big ? 14 : 7, life: 1, big: !!big });
}

function say(world, text, sub, seconds) {
  world.message = { text, sub: sub || '', t: seconds || 2.2 };
}

function toast(world, text) {
  world.toast = { text, t: 3.2 };
}

export function startDay(world) {
  world.screen = 'play';
  world.overlay = null;
  world.mode = 'idle';
  world.minutes = DAY.startMin;
  world.weather = pick(world.rng, WEATHERS);
  world.quest = pick(world.rng, QUESTS);
  resetDayStats(world);
  spawnAmbient(world);
  say(world, `Day ${world.day} — ${world.weather.name}`, world.weather.blurb, 3);
}

export function nextDay(world) {
  world.day += 1;
  startDay(world);
}

/** The one button. What it means depends on the moment: charge, hook, reel,
 *  or put the fish in the creel and cast again. */
export function press(world) {
  world.holding = true;
  if (world.screen === 'title') { startDay(world); world.events.push('ui'); return; }
  if (world.screen === 'summary') { nextDay(world); world.events.push('ui'); return; }
  if (world.overlay) return;
  if (world.mode === 'idle') {
    world.mode = 'charging';
    world.power = 0;
    world.powerDir = 1;
  } else if (world.mode === 'waiting') {
    // Struck at a nibble: the fish bolts and the cast is spent.
    world.mode = 'message';
    world.perfectStreak = 0;
    say(world, 'Too soon!', 'That was only a nibble — the fish bolted.', 1.8);
    burst(world, world.bobber.x, FIELD.waterY, 16, '#cfeef2', 130);
    ripple(world, world.bobber.x, true);
    world.events.push('escape');
    world.messageT = 1.8;
  } else if (world.mode === 'bite') {
    hookFish(world);
  } else if (world.mode === 'catch') {
    finishCatch(world);
  } else if (world.mode === 'message' && world.messageT < 0.4) {
    backToIdle(world);
  }
}

export function release(world) {
  const wasHolding = world.holding;
  world.holding = false;
  if (!wasHolding) return;
  if (world.screen !== 'play' || world.overlay) return;
  if (world.mode === 'charging') launchCast(world);
}

function launchCast(world) {
  const stats = gearStats(world);
  const reach = 336 + world.power * 9.1 * stats.rod.reach; // power 0..100
  const targetX = Math.min(1246, reach);
  const flight = 0.85 + world.power * 0.004;
  world.bobber.x = ROD_TIP.x;
  world.bobber.y = ROD_TIP.y;
  world.bobber.vx = (targetX - ROD_TIP.x) / flight;
  world.bobber.vy = (FIELD.waterY - ROD_TIP.y) / flight - 0.5 * 980 * flight;
  world.mode = 'casting';
  world.minutes += DAY.castMinutes;
  world.events.push('cast');
}

function landBobber(world) {
  world.bobber.y = FIELD.waterY + 2;
  world.castZone = zoneAtX(world.bobber.x);
  world.mode = 'waiting';
  const stats = gearStats(world);
  const biteSpeed = stats.lure.bite * world.weather.bite;
  world.waitT = range(world.rng, 2.4, 5.6) / biteSpeed;
  const nibbles = 1 + Math.floor(world.rng() * 3);
  world.nibbleAt = [];
  for (let i = 0; i < nibbles; i += 1) {
    world.nibbleAt.push(world.waitT * (0.25 + 0.6 * (i + world.rng() * 0.7) / nibbles));
  }
  world.nibbleT = 0;
  burst(world, world.bobber.x, FIELD.waterY, 18, '#e8f7ee', 150);
  ripple(world, world.bobber.x, true);
  world.events.push('splash');
  toast(world, `${world.castZone.name} — ${world.castZone.blurb}`);
}

function startBite(world) {
  world.mode = 'bite';
  world.biteT = 0;
  const stats = gearStats(world);
  const rareBoost = stats.lure.rare * world.weather.rare;
  const caught = rollCatch(world.rng, pickSpecies(world.rng, world.castZone.id, phase(world).id, rareBoost));
  world.hooked = caught;
  world.biteWindow = Math.max(0.55, 0.95 - caught.species.rarity * 0.07);
  ripple(world, world.bobber.x, true);
  burst(world, world.bobber.x, FIELD.waterY, 12, '#ffffff', 110);
  world.events.push('bite');
  world.shake = Math.max(world.shake, 3);
}

function hookFish(world) {
  const reaction = world.biteT;
  world.hookGrade = reaction <= 0.32 ? 'PERFECT' : reaction <= 0.65 ? 'GREAT' : 'HOOKED';
  const sp = world.hooked.species;
  world.mode = 'reeling';
  world.fishStartDist = Math.max(4, (world.bobber.x - 330) / 27);
  world.fishDist = world.fishStartDist;
  const staminaScale = world.hookGrade === 'PERFECT' ? 0.72 : world.hookGrade === 'GREAT' ? 0.9 : 1.12;
  world.fishMaxStamina = sp.stamina * (0.95 + world.hooked.sizeFrac * 1.05) * staminaScale;
  world.fishStamina = world.fishMaxStamina;
  world.fishState = 'calm';
  world.fishStateT = range(world.rng, 1.4, 2.4);
  world.tension = 18;
  world.jumpT = -1;
  if (world.hookGrade === 'PERFECT') {
    world.perfectStreak += 1;
    world.dayStats.perfect += 1;
  } else {
    world.perfectStreak = 0;
  }
  burst(world, world.bobber.x, FIELD.waterY, 22, '#ffffff', 190);
  ripple(world, world.bobber.x, true);
  world.events.push(world.hookGrade === 'PERFECT' ? 'hookPerfect' : 'hook');
  world.shake = Math.max(world.shake, 4);
}

function fishEscapes(world, why) {
  world.mode = 'message';
  world.messageT = 2.1;
  world.perfectStreak = 0;
  const name = world.hooked ? world.hooked.species.name : 'fish';
  say(world, why === 'snap' ? 'Line snapped!' : 'It got away…',
    why === 'snap' ? `The ${name} was too much for this line.`
      : why === 'spooled' ? `The ${name} ran to open water.`
        : `The ${name} slipped the hook.`, 2.1);
  burst(world, world.fishX, FIELD.waterY, 20, '#cfeef2', 160);
  ripple(world, world.fishX, true);
  world.events.push(why === 'snap' ? 'snap' : 'escape');
  world.hooked = null;
  world.tension = 0;
}

function landFish(world) {
  const caught = world.hooked;
  const sp = caught.species;
  const perfectBonus = world.hookGrade === 'PERFECT' ? Math.round(caught.value * 0.15) : 0;
  const isNew = !world.log[sp.id];
  const entry = world.log[sp.id] || { count: 0, best: 0 };
  const isRecord = caught.kg > entry.best;
  entry.count += 1;
  entry.best = Math.max(entry.best, caught.kg);
  world.log[sp.id] = entry;
  const earned = caught.value + perfectBonus;
  world.coins += earned;
  world.totalCaught += 1;
  world.totalEarned += earned;
  world.dayEarned += earned;
  world.dayCaught.push({ id: sp.id, kg: caught.kg, value: earned });
  world.dayStats.byZone[world.castZone.id] = (world.dayStats.byZone[world.castZone.id] || 0) + 1;
  if (sp.rarity >= 2) world.dayStats.rare += 1;
  if (!world.dayStats.distinct.includes(sp.id)) world.dayStats.distinct.push(sp.id);
  if (!world.bestCatch || earned > world.bestCatch.value) {
    world.bestCatch = { id: sp.id, kg: caught.kg, value: earned };
  }
  world.lastCatch = { ...caught, earned, perfectBonus, isNew, isRecord, grade: world.hookGrade, zone: world.castZone };
  world.mode = 'catch';
  world.tension = 0;
  world.shake = Math.max(world.shake, 5);
  burst(world, 430, 330, 42, sp.rarity >= 3 ? '#ffd166' : '#bfeef2', 240, 340);
  world.events.push(`catch${sp.rarity}`);
  checkQuest(world);
}

function checkQuest(world) {
  if (world.questDone || !world.quest) return;
  if (questProgress(world) >= world.quest.goal) {
    world.questDone = true;
    world.coins += world.quest.reward;
    world.dayEarned += world.quest.reward;
    toast(world, `Quest complete! +${world.quest.reward} coins`);
    world.events.push('quest');
  }
}

function finishCatch(world) {
  world.hooked = null;
  backToIdle(world);
}

function backToIdle(world) {
  world.mode = 'idle';
  world.hooked = null;
  world.tension = 0;
  world.bobber.x = ROD_TIP.x;
  world.bobber.y = ROD_TIP.y;
  if (world.minutes >= DAY.endMin && world.screen === 'play') {
    world.screen = 'summary';
    world.events.push('quest');
  }
}

export function buyGear(world, column) {
  const tier = world.gear[column];
  const next = GEAR[column][tier + 1];
  if (!next) { world.events.push('denied'); return false; }
  if (world.coins < next.cost) { world.events.push('denied'); toast(world, `Need ${next.cost} coins for the ${next.name}`); return false; }
  world.coins -= next.cost;
  world.gear[column] = tier + 1;
  toast(world, `${next.name} equipped!`);
  world.events.push('buy');
  return true;
}

export function toggleOverlay(world, name) {
  if (world.screen !== 'play') return;
  world.overlay = world.overlay === name ? null : name;
  world.events.push('ui');
}

function updateReeling(world, dt) {
  const sp = world.hooked.species;
  const stats = gearStats(world);
  world.fishStateT -= dt;

  // The fish's rhythm: calm, a visible telegraph, the surge, then tired.
  if (world.fishStateT <= 0) {
    if (world.fishState === 'calm') {
      world.fishState = 'telegraph';
      world.fishStateT = 0.75;
    } else if (world.fishState === 'telegraph') {
      world.fishState = 'surge';
      world.fishStateT = range(world.rng, 0.85, 1.35);
      world.events.push('surge');
      ripple(world, world.fishX, true);
    } else if (world.fishState === 'surge') {
      world.fishState = 'tired';
      world.fishStateT = world.fishStamina <= 0 ? 2.6 : range(world.rng, 1.1, 1.7);
    } else {
      world.fishState = world.fishStamina <= 0 ? 'tired' : 'calm';
      world.fishStateT = world.fishStamina <= 0 ? 2.6 : range(world.rng, 1.5, 2.7) / (0.7 + sp.surge * 0.3);
    }
  }

  const surging = world.fishState === 'surge';
  const tired = world.fishState === 'tired';
  if (world.holding) {
    const reelRate = 2.7 * stats.rod.reel * (tired ? 1.75 : surging ? 0.35 : 1);
    world.fishDist -= reelRate * dt;
    const strain = (surging ? 72 * sp.surge : tired ? 10 : 31) * (0.75 + world.hooked.sizeFrac * 0.6);
    world.tension += strain * dt;
    if (!surging) world.fishStamina -= dt * (tired ? 0.55 : 0.34);
  } else {
    world.tension -= 64 * dt;
    const pull = surging ? 3.1 * sp.surge : tired ? 0.15 : 0.7 * sp.surge;
    world.fishDist += pull * dt;
    if (surging) world.fishStamina -= dt * 0.5; // it tires itself against a loose line
    else world.fishStamina += dt * 0.05;
  }
  world.fishStamina = Math.max(0, Math.min(world.fishMaxStamina, world.fishStamina));
  world.tension = Math.max(0, world.tension);

  // Where the fish is drawn: distance maps back onto the lagoon, depth by zone.
  world.fishX = 330 + world.fishDist * 27;
  const depthY = FIELD.waterY + 60 + world.castZone.depth * 150;
  world.fishY = depthY + Math.sin(world.time * 2.2) * 16 - (tired ? 26 : 0);

  // Near the dock it leaps — the moment every screenshot wants.
  if (world.jumpT < 0 && world.fishDist < 8 && world.rng() < dt * 0.55) {
    world.jumpT = 0;
    world.events.push('splash');
  }
  if (world.jumpT >= 0) {
    world.jumpT += dt / 0.85;
    if (world.jumpT >= 1) { world.jumpT = -1; ripple(world, world.fishX, true); burst(world, world.fishX, FIELD.waterY, 16, '#ffffff', 150); }
  }

  if (world.tension >= stats.line.tension) { fishEscapes(world, 'snap'); return; }
  if (world.fishDist > world.fishStartDist + 11) { fishEscapes(world, 'spooled'); return; }
  if (world.fishDist <= 0.4) landFish(world);
}

export function update(world, dt) {
  world.time += dt;
  world.shake = Math.max(0, world.shake - dt * 14);
  if (world.message) { world.message.t -= dt; if (world.message.t <= 0) world.message = null; }
  if (world.toast) { world.toast.t -= dt; if (world.toast.t <= 0) world.toast = null; }

  for (const p of world.particles) {
    p.life -= dt;
    p.vy += p.gravity * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }
  world.particles = world.particles.filter((p) => p.life > 0);
  for (const r of world.ripples) { r.r += dt * (r.big ? 66 : 42); r.life -= dt * 0.75; }
  world.ripples = world.ripples.filter((r) => r.life > 0);

  // Ambient fish cruise their home water; rain rings stipple the surface.
  for (const f of world.ambient) {
    f.x += f.dir * f.speed * dt;
    f.y += Math.sin(world.time * 1.4 + f.phase) * 6 * dt;
    if (f.x < 340) f.dir = 1;
    if (f.x > 1240) f.dir = -1;
  }
  if (world.weather.id === 'rain' && world.rng() < dt * 9) {
    ripple(world, range(world.rng, 340, 1240), false);
  }

  if (world.screen !== 'play' || world.overlay) return;

  switch (world.mode) {
    case 'charging': {
      world.power += world.powerDir * dt * 118;
      if (world.power >= 100) { world.power = 100; world.powerDir = -1; }
      if (world.power <= 0) { world.power = 0; world.powerDir = 1; }
      break;
    }
    case 'casting': {
      world.bobber.vy += 980 * dt;
      world.bobber.x += world.bobber.vx * dt;
      world.bobber.y += world.bobber.vy * dt;
      if (world.bobber.y >= FIELD.waterY && world.bobber.vy > 0) landBobber(world);
      break;
    }
    case 'waiting': {
      world.waitT -= dt;
      world.nibbleT = Math.max(0, world.nibbleT - dt);
      for (let i = world.nibbleAt.length - 1; i >= 0; i -= 1) {
        if (world.waitT <= world.nibbleAt[i]) {
          world.nibbleAt.splice(i, 1);
          world.nibbleT = 0.45;
          ripple(world, world.bobber.x, false);
          world.events.push('nibble');
        }
      }
      if (world.waitT <= 0) startBite(world);
      break;
    }
    case 'bite': {
      world.biteT += dt;
      if (world.biteT > world.biteWindow) fishEscapes(world, 'slipped');
      break;
    }
    case 'reeling':
      updateReeling(world, dt);
      break;
    case 'message': {
      world.messageT = (world.messageT || 0) - dt;
      if (world.messageT <= 0) backToIdle(world);
      break;
    }
    default:
      break;
  }
}

export function collectionCount(world) {
  return SPECIES.filter((s) => world.log[s.id]).length;
}

export function serialize(world) {
  return {
    coins: world.coins, gear: world.gear, log: world.log, day: world.day,
    totalCaught: world.totalCaught, totalEarned: world.totalEarned, bestCatch: world.bestCatch,
  };
}

export function restore(world, data) {
  if (!data) return;
  world.coins = data.coins ?? world.coins;
  world.gear = data.gear ?? world.gear;
  world.log = data.log ?? world.log;
  world.day = data.day ?? world.day;
  world.totalCaught = data.totalCaught ?? 0;
  world.totalEarned = data.totalEarned ?? 0;
  world.bestCatch = data.bestCatch ?? null;
}
