// log-and-shop.js — the catch log (what the day was worth) and the
// tackle shop: gear that visibly changes the cast, the bite and the fight.

export const GEAR = [
  { id: "rod", name: "Carbon Rod", max: 3, prices: [40, 90, 170],
    blurb: "Far zone comes easier; reels 18% faster per level." },
  { id: "line", name: "Braided Line", max: 3, prices: [35, 80, 150],
    blurb: "+25 tension headroom per level before the snap." },
  { id: "lure", name: "Glow Lure", max: 1, prices: [60],
    blurb: "Rare dusk & night fish notice you 2.6x as often." },
  { id: "reel", name: "Smooth Reel", max: 2, prices: [50, 120],
    blurb: "Tension builds 20% slower while reeling, per level." },
];

export function newDay(seed) {
  return {
    seed, castNumber: 1, spotId: "pier", coins: 25, earned: 0,
    log: [], history: [], soldCount: 0, escaped: 0, snapped: 0,
    gear: { rod: 0, line: 0, lure: 0, reel: 0 },
  };
}

export function logValue(day) {
  return day.log.reduce((sum, c) => sum + c.value, 0);
}

// Species/best read the whole day's history, not the unsold creel:
// selling the creel must not erase what the day was worth.
export function bestCatch(day) {
  const all = day.history && day.history.length ? day.history : day.log;
  return all.reduce((best, c) => (!best || c.value > best.value ? c : best), null);
}

export function speciesSeen(day) {
  const all = day.history && day.history.length ? day.history : day.log;
  return new Set(all.map((c) => c.speciesId)).size;
}

// Sell the whole creel at the shop counter. Returns coins gained.
export function sellAll(day) {
  const gained = logValue(day);
  day.coins += gained;
  day.earned += gained;
  day.soldCount += day.log.length;
  day.log = [];
  return gained;
}

export function gearPrice(day, gearId) {
  const g = GEAR.find((x) => x.id === gearId);
  const level = day.gear[gearId];
  return level >= g.max ? null : g.prices[level];
}

export function buyGear(day, gearId) {
  const price = gearPrice(day, gearId);
  if (price === null || day.coins < price) return false;
  day.coins -= price;
  day.gear[gearId] += 1;
  return true;
}

export function dayGrade(day) {
  const worth = day.earned + logValue(day);
  const catches = day.soldCount + day.log.length;
  if (worth >= 320) return ["S", "A day the pier will talk about."];
  if (worth >= 240) return ["A", "Heavy creel, light heart."];
  if (worth >= 170) return ["B", "A fine day's fishing."];
  if (worth >= 110) return ["C", "Supper is sorted."];
  if (catches > 0) return ["D", "The fish mostly won."];
  return ["—", "The water kept its secrets."];
}
