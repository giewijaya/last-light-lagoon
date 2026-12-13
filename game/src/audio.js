// All sound is synthesised with WebAudio — no files, no network. A soft pluck
// for UI, a splash of filtered noise for the cast, a rising reel-whirr whose
// pitch follows line tension, and a little two-note chime when a fish lands.
// Everything is lazy: the context is created on the first user gesture.

let ctx = null;
let master = null;
let reelOsc = null;
let reelGain = null;
let muted = false;

function ensure() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return false;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.5;
  master.connect(ctx.destination);
  return true;
}

export function setMuted(value) {
  muted = value;
  if (master) master.gain.value = muted ? 0 : 0.5;
}
export function isMuted() { return muted; }
export function unlockAudio() { ensure(); }

function tone(freq, dur, type, vol, slideTo, delay) {
  if (!ensure()) return;
  const t0 = ctx.currentTime + (delay || 0);
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(vol || 0.2, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain); gain.connect(master);
  osc.start(t0); osc.stop(t0 + dur + 0.05);
}

function noise(dur, vol, filterFreq, delay) {
  if (!ensure()) return;
  const t0 = ctx.currentTime + (delay || 0);
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass'; filter.frequency.value = filterFreq || 900;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(vol || 0.25, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter); filter.connect(gain); gain.connect(master);
  src.start(t0);
}

export const sfx = {
  cast() { noise(0.35, 0.12, 2400); tone(620, 0.3, 'sine', 0.05, 180); },
  splash(big) { noise(big ? 0.5 : 0.3, big ? 0.4 : 0.22, 1100); tone(240, 0.25, 'sine', 0.1, 90); },
  nibble() { tone(880, 0.09, 'sine', 0.08, 660); },
  bite() { tone(1320, 0.16, 'triangle', 0.22, 1760); tone(1760, 0.2, 'triangle', 0.16, null, 0.09); },
  hook(perfect) { noise(0.2, 0.3, 1600); tone(perfect ? 1046 : 784, 0.22, 'triangle', 0.2, perfect ? 1568 : 1046); },
  escape() { tone(520, 0.4, 'sine', 0.14, 180); noise(0.3, 0.15, 800, 0.05); },
  snap() { noise(0.12, 0.4, 3800); tone(1900, 0.3, 'sawtooth', 0.08, 300); },
  catchFish(rarity) {
    const base = [523, 587, 659, 784, 1046][rarity] || 523;
    tone(base, 0.28, 'triangle', 0.22);
    tone(base * 1.25, 0.32, 'triangle', 0.2, null, 0.12);
    tone(base * 1.5, 0.5, 'triangle', 0.22, null, 0.24);
    if (rarity >= 3) tone(base * 2, 0.7, 'sine', 0.18, null, 0.4);
    noise(0.45, 0.2, 1200);
  },
  coin() { tone(1568, 0.12, 'square', 0.06); tone(2093, 0.22, 'square', 0.06, null, 0.07); },
  buy() { sfx.coin(); tone(784, 0.25, 'triangle', 0.16, null, 0.05); },
  denied() { tone(220, 0.2, 'square', 0.07, 185); },
  ui() { tone(740, 0.07, 'sine', 0.07); },
  quest() { tone(659, 0.2, 'triangle', 0.18); tone(880, 0.2, 'triangle', 0.18, null, 0.13); tone(1318, 0.45, 'triangle', 0.2, null, 0.26); },
  surge() { noise(0.4, 0.18, 700); tone(160, 0.4, 'sine', 0.12, 90); },
};

/** Continuous reel sound while the player holds: pitch tracks tension, so the
 *  ears learn the red-line before the eyes do. Call with active=false to stop. */
export function reelSound(active, tension01) {
  if (!active) {
    if (reelGain && ctx) reelGain.gain.setTargetAtTime(0, ctx.currentTime, 0.04);
    return;
  }
  if (!ensure()) return;
  if (!reelOsc) {
    reelOsc = ctx.createOscillator();
    reelOsc.type = 'sawtooth';
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass'; filter.frequency.value = 900; filter.Q.value = 2;
    reelGain = ctx.createGain();
    reelGain.gain.value = 0;
    reelOsc.connect(filter); filter.connect(reelGain); reelGain.connect(master);
    reelOsc.start();
  }
  reelOsc.frequency.setTargetAtTime(90 + tension01 * 260, ctx.currentTime, 0.03);
  reelGain.gain.setTargetAtTime(0.035 + tension01 * 0.05, ctx.currentTime, 0.03);
}
