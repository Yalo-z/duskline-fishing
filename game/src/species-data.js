// species-data.js — the ten original fish of Lantern Pier: where they
// live, when they feed, how they bite, how they fight, what they fetch.

export const SPECIES = [
  { id: "reedling", name: "Reedling", rarity: "common", spots: ["reeds"], phases: [0, 1, 2, 3],
    zone: [0, 1], len: [14, 24], value: 6, strength: 0.35, bite: "tap-tap",
    body: "#7fb069", belly: "#e9f5db", fin: "#588157", pattern: "stripes", shape: "small" },
  { id: "amber-perch", name: "Amber Perch", rarity: "common", spots: ["reeds", "pier"], phases: [0, 1, 2, 3, 4],
    zone: [0, 1, 2], len: [22, 38], value: 11, strength: 0.55, bite: "steady dip",
    body: "#e09f3e", belly: "#fbe8c8", fin: "#9e2b25", pattern: "bars", shape: "deep" },
  { id: "copper-carp", name: "Copper Carp", rarity: "common", spots: ["pier", "channel"], phases: [1, 2, 3],
    zone: [1, 2], len: [34, 58], value: 16, strength: 0.8, bite: "slow sink",
    body: "#b5651d", belly: "#f3d5a7", fin: "#7f4f24", pattern: "scales", shape: "deep" },
  { id: "golden-dace", name: "Golden Dace", rarity: "uncommon", spots: ["reeds", "pier"], phases: [0, 4],
    zone: [0, 1], len: [18, 30], value: 26, strength: 0.5, bite: "flash dip",
    body: "#f2c14e", belly: "#fff3d6", fin: "#e07a2f", pattern: "shine", shape: "small" },
  { id: "lantern-trout", name: "Lantern Trout", rarity: "uncommon", spots: ["pier"], phases: [4, 5],
    zone: [1, 2], len: [30, 52], value: 34, strength: 0.95, bite: "lantern rise",
    body: "#4a7fa5", belly: "#dceefb", fin: "#f4a261", pattern: "spots", shape: "long" },
  { id: "needle-pike", name: "Needle Pike", rarity: "uncommon", spots: ["reeds", "channel"], phases: [1, 3, 4],
    zone: [1, 2], len: [48, 82], value: 38, strength: 1.15, bite: "violent plunge",
    body: "#5a7d4f", belly: "#eef3d8", fin: "#33512c", pattern: "spots", shape: "long" },
  { id: "velvet-eel", name: "Velvet Eel", rarity: "rare", spots: ["channel"], phases: [4, 5],
    zone: [2], len: [55, 95], value: 55, strength: 1.05, bite: "barely a tremble",
    body: "#3d348b", belly: "#b8b3e8", fin: "#7678ed", pattern: "shine", shape: "eel" },
  { id: "moonwhisker", name: "Moonwhisker Catfish", rarity: "rare", spots: ["channel", "pier"], phases: [5],
    zone: [1, 2], len: [52, 90], value: 68, strength: 1.35, bite: "deep slow pull",
    body: "#546e7a", belly: "#cfd8dc", fin: "#37474f", pattern: "plain", shape: "catfish" },
  { id: "abyss-sturgeon", name: "Abyss Sturgeon", rarity: "rare", spots: ["channel"], phases: [2, 3, 5],
    zone: [2], len: [80, 140], value: 95, strength: 1.7, bite: "the bobber just leaves",
    body: "#455a64", belly: "#eceff1", fin: "#263238", pattern: "plates", shape: "long" },
  { id: "starfin", name: "Starfin", rarity: "legendary", spots: ["pier", "channel"], phases: [5],
    zone: [2], len: [40, 66], value: 180, strength: 1.5, bite: "a ring of light",
    body: "#283593", belly: "#e8eaf6", fin: "#ffd54f", pattern: "stars", shape: "deep" },
];

export const RARITY_COLOR = {
  common: "#a8c3a0", uncommon: "#7fd1e8", rare: "#c39bd3", legendary: "#ffd54f",
};

export function speciesById(id) {
  return SPECIES.find((s) => s.id === id) || SPECIES[0];
}

// Pick the fish that takes the bait: spot, phase and cast zone filter the
// table; the glow lure widens the rare end at dusk and night.
export function rollSpecies(rng, spotId, phase, zone, glowLure) {
  const pool = [];
  for (const sp of SPECIES) {
    if (!sp.spots.includes(spotId)) continue;
    if (!sp.phases.includes(phase)) continue;
    if (!sp.zone.includes(zone)) continue;
    let w = sp.rarity === "common" ? 30 : sp.rarity === "uncommon" ? 14
      : sp.rarity === "rare" ? 5 : 1.2;
    if (glowLure && phase >= 4 && (sp.rarity === "rare" || sp.rarity === "legendary")) w *= 2.6;
    pool.push([sp, w]);
  }
  if (!pool.length) return SPECIES[1];
  let total = 0;
  for (const [, w] of pool) total += w;
  let roll = rng() * total;
  for (const [sp, w] of pool) {
    roll -= w;
    if (roll <= 0) return sp;
  }
  return pool[pool.length - 1][0];
}

export function rollCatch(rng, sp) {
  const t = Math.pow(rng(), 1.4); // big ones are rarer
  const lengthCm = Math.round(sp.len[0] + t * (sp.len[1] - sp.len[0]));
  const weightKg = Math.round((Math.pow(lengthCm / 42, 3) * 0.9 + 0.05) * 100) / 100;
  const sizeBonus = 0.7 + t * 0.9;
  const value = Math.max(2, Math.round(sp.value * sizeBonus));
  return { speciesId: sp.id, name: sp.name, rarity: sp.rarity, lengthCm, weightKg, value };
}
