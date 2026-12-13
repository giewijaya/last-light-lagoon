// Screenshot scenes behind ?shot=cover|title|catch|shop. Each stages a real
// moment of the real game — same world, same renderer — with the clock, gear
// and creel set so the frame shows what a good day on the lagoon looks like.

import { WEATHERS, ZONES } from './config.js';
import { speciesById } from './species.js';
import { update } from './world.js';

function seedProgress(world) {
  world.coins = 685;
  world.day = 3;
  world.totalCaught = 23;
  world.totalEarned = 1480;
  world.gear = { rod: 1, line: 1, lure: 1 };
  world.log = {
    sunminnow: { count: 6, best: 0.24 },
    reedperch: { count: 5, best: 0.81 },
    mudcat: { count: 3, best: 1.9 },
    glasscarp: { count: 3, best: 2.6 },
    emberkoi: { count: 2, best: 2.2 },
    pikereed: { count: 2, best: 3.8 },
    moonbream: { count: 1, best: 2.4 },
    auroratrout: { count: 1, best: 4.1 },
  };
  world.dayCaught = [
    { id: 'reedperch', kg: 0.7, value: 16 },
    { id: 'emberkoi', kg: 2.2, value: 74 },
  ];
  world.dayEarned = 90;
  world.dayStats.byZone = { reeds: 1, shallows: 1 };
  world.dayStats.distinct = ['reedperch', 'emberkoi'];
  world.quest = { kind: 'rare', goal: 1, reward: 120, text: 'Catch a Rare fish or better' };
}

export function stageShot(name, world) {
  seedProgress(world);
  // Let the lagoon settle: ambient fish spread out, ripples form.
  world.screen = 'play';
  for (let i = 0; i < 240; i += 1) update(world, 1 / 60);
  world.events.length = 0;
  world.message = null;
  world.toast = null;

  if (name === 'title') {
    world.screen = 'title';
    world.minutes = 16 * 60 + 42;
    world.weather = WEATHERS[1];
    return;
  }
  if (name === 'catch') {
    world.minutes = 18 * 60 + 8;
    world.weather = WEATHERS[0];
    world.mode = 'catch';
    world.castZone = ZONES[0];
    const sp = speciesById('emberkoi');
    world.lastCatch = {
      species: sp, kg: 2.47, value: 88, sizeFrac: 0.84, earned: 101,
      perfectBonus: 13, isNew: true, isRecord: true, grade: 'PERFECT', zone: ZONES[0],
    };
    world.hooked = world.lastCatch;
    return;
  }
  if (name === 'shop') {
    world.minutes = 10 * 60 + 20;
    world.weather = WEATHERS[0];
    world.mode = 'idle';
    world.overlay = 'shop';
    world.coins = 685;
    return;
  }
  // Cover: golden hour, an Aurora Trout airborne on a tight line.
  world.minutes = 16 * 60 + 54;
  world.weather = WEATHERS[1];
  world.mode = 'reeling';
  world.castZone = ZONES[2];
  const sp = speciesById('auroratrout');
  world.hooked = { species: sp, kg: 4.62, value: 392, sizeFrac: 0.78 };
  world.hookGrade = 'PERFECT';
  world.fishStartDist = 24;
  world.fishDist = 6.4;
  world.fishX = 330 + world.fishDist * 27;
  world.fishY = 540;
  world.fishMaxStamina = 2.4;
  world.fishStamina = 0.95;
  world.fishState = 'surge';
  world.fishStateT = 0.8;
  world.tension = 71;
  world.jumpT = 0.46;
  world.bobber.x = world.fishX;
  for (let i = 0; i < 26; i += 1) {
    world.particles.push({
      x: world.fishX + Math.sin(i * 12.9) * 52, y: 396 - (i % 6) * 9,
      vx: Math.sin(i * 7.3) * 60, vy: -50 - (i % 5) * 30,
      life: 0.8, maxLife: 0.95, color: '#ffffff', size: 3.2, gravity: 520,
    });
  }
  world.ripples.push({ x: world.fishX, y: 402, r: 44, life: 0.9, big: true });
  world.ripples.push({ x: world.fishX, y: 402, r: 22, life: 1, big: true });
}
