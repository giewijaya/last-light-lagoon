// Keyboard and mouse, translated into the world's one-button language plus
// the panel keys. Space and mouse are the same gesture everywhere: hold to
// charge or reel, release to cast or give line, tap to strike.

import { FIELD } from './config.js';
import { buyGear, press, release, toggleOverlay } from './world.js';
import { shopButtons } from './panels.js';
import { isMuted, setMuted, unlockAudio } from './audio.js';

export function attachInput(canvas, world, onChange) {
  const isActionKey = (e) => e.code === 'Space' || e.code === 'Enter' || e.code === 'ArrowUp';

  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    unlockAudio();
    if (isActionKey(e)) {
      e.preventDefault();
      press(world);
      onChange();
      return;
    }
    const key = e.key.toLowerCase();
    if (key === 'b') toggleOverlay(world, 'shop');
    else if (key === 'l') toggleOverlay(world, 'log');
    else if (key === 'h') toggleOverlay(world, 'help');
    else if (key === 'escape') world.overlay = null;
    else if (key === 'm') setMuted(!isMuted());
    else if (world.overlay === 'shop' && ['1', '2', '3'].includes(key)) {
      buyGear(world, ['rod', 'line', 'lure'][Number(key) - 1]);
    }
    onChange();
  });

  window.addEventListener('keyup', (e) => {
    if (isActionKey(e)) {
      e.preventDefault();
      release(world);
      onChange();
    }
  });

  function toLogical(e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) / rect.width * FIELD.width,
      y: (e.clientY - rect.top) / rect.height * FIELD.height,
    };
  }

  canvas.addEventListener('pointerdown', (e) => {
    unlockAudio();
    canvas.setPointerCapture(e.pointerId);
    if (world.overlay === 'shop') {
      const p = toLogical(e);
      for (const btn of shopButtons()) {
        if (p.x >= btn.x && p.x <= btn.x + btn.w && p.y >= btn.y && p.y <= btn.y + btn.h) {
          buyGear(world, btn.column);
          onChange();
          return;
        }
      }
      return;
    }
    if (world.overlay) return;
    press(world);
    onChange();
  });

  canvas.addEventListener('pointerup', () => {
    release(world);
    onChange();
  });
  canvas.addEventListener('pointercancel', () => {
    release(world);
    onChange();
  });
}
