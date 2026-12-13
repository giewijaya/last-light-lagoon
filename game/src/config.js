// Last Light Lagoon — every tuning number, zone, gear tier and colour in one place.
// The playfield is a fixed 1280x720 logical lagoon; the renderer scales it to the
// window, so no rule below depends on the screen size. The waterline splits the
// frame: sky, dock and angler above it, a cross-section of the lagoon below it,
// so the player can read the fish they are trying to fool.

export const FIELD = { width: 1280, height: 720, waterY: 398, dockEndX: 318 };
export const STEP = 1 / 60;

/** The three casting spots. Distance is power: a soft cast drops in the shallows,
 *  a full swing reaches the deep channel. Each spot favours different species. */
export const ZONES = [
  { id: 'shallows', name: 'Sunny Shallows', x0: 336, x1: 566, depth: 0.35, blurb: 'Warm, bright, forgiving' },
  { id: 'reeds', name: 'Reed Bed', x0: 566, x1: 872, depth: 0.62, blurb: 'Shy fish hide in the green' },
  { id: 'deep', name: 'Deep Channel', x0: 872, x1: 1252, depth: 1.0, blurb: 'Cold water, heavyweight fish' },
];

export function zoneAtX(x) {
  for (const z of ZONES) if (x >= z.x0 && x < z.x1) return z;
  return x < ZONES[0].x0 ? ZONES[0] : ZONES[ZONES.length - 1];
}

/** One day on the lagoon: 06:00 to 19:00. Every cast costs time, so the clock is
 *  a real decision — dawn and dusk fish are worth planning a day around. */
export const DAY = { startMin: 6 * 60, endMin: 19 * 60, castMinutes: 34 };

/** Light phases keyed by the clock. `sky` is [top, horizon], `water` [surface, deep]. */
export const PHASES = [
  { id: 'dawn', name: 'Dawn', from: 6 * 60, sun: 0.06, sky: ['#3a4a7a', '#f7b267'], water: ['#2e7d8c', '#123a52'], glow: '#ffd9a0' },
  { id: 'morning', name: 'Morning', from: 8.5 * 60, sun: 0.3, sky: ['#5aa7d6', '#cfeef2'], water: ['#35a3a5', '#14506b'], glow: '#fff3c4' },
  { id: 'midday', name: 'Midday', from: 11.5 * 60, sun: 0.55, sky: ['#4a9fd8', '#e8f7ee'], water: ['#2fb3a3', '#0f4c63'], glow: '#ffffff' },
  { id: 'golden', name: 'Golden Hour', from: 15.5 * 60, sun: 0.8, sky: ['#5b5fa6', '#ffb35c'], water: ['#2b8a94', '#123a5c'], glow: '#ffcf87' },
  { id: 'dusk', name: 'Dusk', from: 17.75 * 60, sun: 0.97, sky: ['#2c2a55', '#e86a5e'], water: ['#1f5f7a', '#0b2742'], glow: '#ffb37a' },
];

export function phaseAt(minutes) {
  let current = PHASES[0];
  for (const p of PHASES) if (minutes >= p.from) current = p;
  return current;
}

export const WEATHERS = [
  { id: 'calm', name: 'Calm', bite: 1.0, rare: 1.0, blurb: 'Glass water. Honest fishing.' },
  { id: 'breeze', name: 'Breeze', bite: 1.15, rare: 1.1, blurb: 'Ripples hide the line.' },
  { id: 'rain', name: 'Soft Rain', bite: 1.3, rare: 1.45, blurb: 'Rain wakes the big ones.' },
];

/** Gear is bought in order down each column. Every tier changes a number the
 *  player can feel: cast reach, the tension red-line, bite speed, rare odds. */
export const GEAR = {
  rod: [
    { name: 'Bamboo Rod', cost: 0, reach: 0.82, reel: 1.0, blurb: 'Your grandfather\u2019s. It bends.' },
    { name: 'Cedar Rod', cost: 180, reach: 0.92, reel: 1.18, blurb: 'Longer casts, quicker winch.' },
    { name: 'Carbon Rod', cost: 520, reach: 1.0, reel: 1.38, blurb: 'Feather light, deep-channel reach.' },
    { name: 'Emberglass Rod', cost: 1400, reach: 1.08, reel: 1.6, blurb: 'Glows at dusk. Fish respect it.' },
  ],
  line: [
    { name: 'Hemp Line', cost: 0, tension: 100, blurb: 'Snaps if you bully it.' },
    { name: 'Braided Line', cost: 150, tension: 122, blurb: 'A wider red-line to play with.' },
    { name: 'Silksteel Line', cost: 460, tension: 148, blurb: 'Surges feel like suggestions.' },
    { name: 'Moonthread Line', cost: 1200, tension: 180, blurb: 'Nearly unbreakable. Nearly.' },
  ],
  lure: [
    { name: 'Bread Crumb', cost: 0, bite: 1.0, rare: 1.0, blurb: 'The classics still work.' },
    { name: 'Copper Spoon', cost: 160, bite: 1.25, rare: 1.25, blurb: 'Flashes like a fleeing fry.' },
    { name: 'Firefly Jig', cost: 480, bite: 1.5, rare: 1.6, blurb: 'Dusk fish cannot leave it alone.' },
    { name: 'Aurora Lure', cost: 1300, bite: 1.8, rare: 2.1, blurb: 'It hums a song only fish hear.' },
  ],
};

export const RARITY = [
  { id: 'common', name: 'Common', stars: 1, color: '#b8c7c9' },
  { id: 'uncommon', name: 'Uncommon', stars: 2, color: '#7fd08c' },
  { id: 'rare', name: 'Rare', stars: 3, color: '#5cc8e6' },
  { id: 'epic', name: 'Epic', stars: 4, color: '#c792ea' },
  { id: 'legendary', name: 'Legendary', stars: 5, color: '#ffd166' },
];

export const FONT = '"Avenir Next", "Trebuchet MS", system-ui, sans-serif';
export const TITLE_FONT = 'Georgia, "Times New Roman", serif';
export const BEST_KEY = 'last-light-lagoon.best';
export const SAVE_KEY = 'last-light-lagoon.save';
