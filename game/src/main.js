// Boot, the fixed-step loop, canvas scaling, sound-event draining and the
// save file. The world and renderer do the real work; this file wires them
// to the browser and keeps the lagoon at a steady 60 steps a second.

import { FIELD, SAVE_KEY, STEP } from './config.js';
import { createWorld, restore, serialize, update } from './world.js';
import { draw } from './render.js';
import { attachInput } from './input.js';
import { stageShot } from './shots.js';
import { reelSound, sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') || 7);
const world = createWorld(seed);

if (shot) {
  stageShot(shot, world);
} else {
  try {
    const saved = localStorage.getItem(SAVE_KEY);
    if (saved) restore(world, JSON.parse(saved));
  } catch (err) {
    // A fresh lagoon is a fine lagoon.
  }
}

let saveTimer = 0;
function save() {
  if (shot) return;
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(serialize(world)));
  } catch (err) {
    // Private mode: play on without a save.
  }
}

function resize() {
  const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
  canvas.width = Math.round(FIELD.width * scale * (window.devicePixelRatio || 1));
  canvas.height = Math.round(FIELD.height * scale * (window.devicePixelRatio || 1));
  canvas.style.width = `${Math.round(FIELD.width * scale)}px`;
  canvas.style.height = `${Math.round(FIELD.height * scale)}px`;
}
window.addEventListener('resize', resize);
resize();

attachInput(canvas, world, save);

const EVENT_SOUNDS = {
  cast: () => sfx.cast(),
  splash: () => sfx.splash(false),
  nibble: () => sfx.nibble(),
  bite: () => sfx.bite(),
  hook: () => sfx.hook(false),
  hookPerfect: () => sfx.hook(true),
  escape: () => sfx.escape(),
  snap: () => sfx.snap(),
  catch0: () => sfx.catchFish(0),
  catch1: () => sfx.catchFish(1),
  catch2: () => sfx.catchFish(2),
  catch3: () => sfx.catchFish(3),
  catch4: () => sfx.catchFish(4),
  buy: () => sfx.buy(),
  denied: () => sfx.denied(),
  ui: () => sfx.ui(),
  quest: () => sfx.quest(),
  surge: () => sfx.surge(),
};

let last = performance.now();
let accumulator = 0;
let statusTimer = 0;

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;

  if (shot) {
    // Staged scenes hold their pose; only the light and water keep moving.
    world.time += dt;
  } else {
    accumulator += dt;
    while (accumulator >= STEP) {
      update(world, STEP);
      accumulator -= STEP;
    }
    while (world.events.length) {
      const event = world.events.shift();
      if (EVENT_SOUNDS[event]) EVENT_SOUNDS[event]();
      if (event.startsWith('catch') || event === 'buy' || event === 'quest') save();
    }
    reelSound(world.mode === 'reeling' && world.holding && !world.overlay,
      Math.min(1, world.tension / 130));
    saveTimer += dt;
    if (saveTimer > 5) { saveTimer = 0; save(); }
    statusTimer += dt;
    if (statusTimer > 1 && status) {
      statusTimer = 0;
      status.textContent = `Day ${world.day}, ${world.coins} coins, ${world.totalCaught} fish caught. Mode: ${world.mode}.`;
    }
  }

  ctx.setTransform(canvas.width / FIELD.width, 0, 0, canvas.height / FIELD.height, 0, 0);
  draw(ctx, world);
}
requestAnimationFrame(frame);
