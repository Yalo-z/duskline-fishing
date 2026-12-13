// spots-and-time.js — three spots on one pier, six phases of one day.
// Spot and phase decide which fish feed; the day is twelve casts long.

export const PHASES = [
  { name: "Dawn", sky: ["#2b3a67", "#7a6a9b", "#e8a87c"], water: "#2e5a6e", deep: "#17384a", sun: 0.12 },
  { name: "Morning", sky: ["#7ec8e3", "#bfe6f2", "#fdf0d5"], water: "#2f7f9f", deep: "#175d78", sun: 0.38 },
  { name: "Noon", sky: ["#4fb3e8", "#a5ddf5", "#eaf9ff"], water: "#2793b8", deep: "#14617f", sun: 0.62 },
  { name: "Afternoon", sky: ["#5aa7d6", "#c4e3f2", "#ffe3b3"], water: "#2b7d9e", deep: "#174f6b", sun: 0.8 },
  { name: "Dusk", sky: ["#3b2d5c", "#b5546d", "#f2a65a"], water: "#2a4d6e", deep: "#122c42", sun: 0.95 },
  { name: "Night", sky: ["#0b1026", "#1b2447", "#2c3a63"], water: "#14334d", deep: "#081c2e", sun: -1 },
];

export const SPOTS = [
  { id: "reeds", name: "Reed Shallows", depth: "shallow", snag: 0.06,
    blurb: "Warm, weedy, full of small bold fish. Golden Dace at dawn." },
  { id: "pier", name: "Lantern Pier", depth: "mid-water", snag: 0.03,
    blurb: "Lantern light draws trout at dusk — and something at night." },
  { id: "channel", name: "Deep Channel", depth: "deep", snag: 0.1,
    blurb: "Cold and dark. Eels, catfish, sturgeon. Far casts only pay here." },
];

export const CASTS_PER_DAY = 12;
export const ZONE_NAMES = ["near", "mid", "far"];

export function phaseForCast(castNumber) {
  return Math.min(5, Math.floor((castNumber - 1) / 2));
}

export function spotById(id) {
  return SPOTS.find((s) => s.id === id) || SPOTS[1];
}

// Cast power 0..1 lands in a zone; a better rod stretches the far zone.
export function zoneForPower(power, rodLevel) {
  const farAt = 0.72 - rodLevel * 0.05;
  if (power >= farAt) return 2;
  if (power >= 0.38) return 1;
  return 0;
}
