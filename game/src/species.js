// The twelve fish of the lagoon. Each one is a small argument for casting
// somewhere specific at a specific time: a home zone, favourite light, a body
// the renderer draws from these numbers, and a fighting style the reel
// mini-game reads (surge = how hard it runs, stamina = how long it argues).

export const SPECIES = [
  { id: 'sunminnow', name: 'Sun Minnow', rarity: 0, zones: ['shallows'], phases: ['dawn', 'morning', 'midday', 'golden', 'dusk'],
    kg: [0.05, 0.3], value: 6, surge: 0.5, stamina: 0.5, body: '#f2c14e', belly: '#fff3d6', fin: '#e08a3c', pattern: 'stripe', shape: 'slim',
    note: 'A coin with fins. Every angler starts here.' },
  { id: 'reedperch', name: 'Reed Perch', rarity: 0, zones: ['shallows', 'reeds'], phases: ['morning', 'midday', 'golden'],
    kg: [0.2, 0.9], value: 12, surge: 0.7, stamina: 0.8, body: '#7fae5a', belly: '#e8f0c8', fin: '#4e7a3a', pattern: 'bars', shape: 'deep',
    note: 'Stripes like the reeds it hides in.' },
  { id: 'mudcat', name: 'Mud Catfish', rarity: 0, zones: ['reeds', 'deep'], phases: ['dawn', 'dusk'],
    kg: [0.6, 2.4], value: 18, surge: 0.9, stamina: 1.3, body: '#6b5b73', belly: '#cbb8d4', fin: '#4a3d52', pattern: 'plain', shape: 'cat',
    note: 'Whiskers first, questions later.' },
  { id: 'glasscarp', name: 'Glass Carp', rarity: 1, zones: ['shallows', 'reeds'], phases: ['morning', 'golden'],
    kg: [0.8, 3.2], value: 34, surge: 1.0, stamina: 1.4, body: '#a8d8d0', belly: '#ffffff', fin: '#6fb3a8', pattern: 'scales', shape: 'carp',
    note: 'You can see yesterday\u2019s lunch through it.' },
  { id: 'emberkoi', name: 'Ember Koi', rarity: 1, zones: ['shallows'], phases: ['golden', 'dusk'],
    kg: [0.7, 2.8], value: 42, surge: 1.1, stamina: 1.2, body: '#f4f1e6', belly: '#ffffff', fin: '#e4572e', pattern: 'patches', shape: 'carp',
    note: 'Painted by the sunset, apparently.' },
  { id: 'pikereed', name: 'Reed Pike', rarity: 1, zones: ['reeds'], phases: ['dawn', 'morning', 'dusk'],
    kg: [1.0, 4.5], value: 48, surge: 1.5, stamina: 1.1, body: '#4e7a52', belly: '#d8e6b8', fin: '#33523a', pattern: 'spots', shape: 'pike',
    note: 'An ambush with a long memory.' },
  { id: 'moonbream', name: 'Moon Bream', rarity: 2, zones: ['reeds', 'deep'], phases: ['dusk'],
    kg: [0.9, 3.6], value: 95, surge: 1.2, stamina: 1.6, body: '#b9c6e8', belly: '#f2f4ff', fin: '#7d90c4', pattern: 'crescent', shape: 'deep',
    note: 'Only rises when the light gives up.' },
  { id: 'coppersturgeon', name: 'Copper Sturgeon', rarity: 2, zones: ['deep'], phases: ['midday', 'golden'],
    kg: [3.0, 11.0], value: 130, surge: 1.4, stamina: 2.4, body: '#b87347', belly: '#e8c39a', fin: '#7d4a2a', pattern: 'plates', shape: 'sturgeon',
    note: 'Armour-plated and entirely unbothered.' },
  { id: 'velveteel', name: 'Velvet Eel', rarity: 2, zones: ['deep', 'reeds'], phases: ['dusk', 'dawn'],
    kg: [0.8, 3.0], value: 110, surge: 1.7, stamina: 1.5, body: '#3d348b', belly: '#8d86c9', fin: '#241d5e', pattern: 'glowline', shape: 'eel',
    note: 'It ties the line in knots out of spite.' },
  { id: 'auroratrout', name: 'Aurora Trout', rarity: 3, zones: ['deep'], phases: ['dawn', 'golden'],
    kg: [1.5, 5.5], value: 240, surge: 1.9, stamina: 1.9, body: '#3fa7a0', belly: '#ffe3ec', fin: '#e86a92', pattern: 'rainbow', shape: 'trout',
    note: 'Wears the whole sky at once.' },
  { id: 'kingfisherbass', name: 'King Bass', rarity: 3, zones: ['reeds', 'deep'], phases: ['morning', 'golden'],
    kg: [2.5, 8.0], value: 280, surge: 2.1, stamina: 2.2, body: '#2e6f5e', belly: '#f7e8b0', fin: '#c9a227', pattern: 'crown', shape: 'bass',
    note: 'The lagoon\u2019s landlord. Rent is due.' },
  { id: 'lastlight', name: 'The Last Light', rarity: 4, zones: ['deep'], phases: ['dusk'],
    kg: [6.0, 14.0], value: 900, surge: 2.6, stamina: 3.2, body: '#ffb35c', belly: '#fff7e0', fin: '#e4572e', pattern: 'sunburst', shape: 'koi',
    note: 'One fish. One sunset. Every old angler swears they saw it.' },
];

export function speciesById(id) {
  return SPECIES.find((s) => s.id === id) || SPECIES[0];
}

/** Weighted pick for a bite in `zoneId` during `phaseId`. Off-habitat fish still
 *  wander in at a trickle, so no cast is ever truly empty; favourites dominate. */
export function pickSpecies(rng, zoneId, phaseId, rareBoost) {
  let total = 0;
  const weights = SPECIES.map((s) => {
    let w = [100, 38, 12, 4, 1][s.rarity];
    if (s.zones.includes(zoneId)) w *= 6; else w *= 0.12;
    if (s.phases.includes(phaseId)) w *= 5; else w *= 0.1;
    if (s.rarity >= 2) w *= rareBoost;
    total += w;
    return w;
  });
  let roll = rng() * total;
  for (let i = 0; i < SPECIES.length; i += 1) {
    roll -= weights[i];
    if (roll <= 0) return SPECIES[i];
  }
  return SPECIES[0];
}

/** A caught fish: size rolls toward the small end, value follows size. */
export function rollCatch(rng, species) {
  const t = Math.pow(rng(), 1.6);
  const kg = species.kg[0] + (species.kg[1] - species.kg[0]) * t;
  const sizeFrac = (kg - species.kg[0]) / (species.kg[1] - species.kg[0]);
  const value = Math.max(1, Math.round(species.value * (0.5 + sizeFrac * 1.25)));
  return { species, kg, value, sizeFrac };
}
