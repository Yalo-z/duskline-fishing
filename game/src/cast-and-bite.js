// cast-and-bite.js — aiming, the power cast, and reading the bobber.
// Nibbles are lies; the real strike plunges. Hook too early and you
// scare it, too late and the bait is gone. Each species bites its way.

import { rollSpecies } from "./species-data.js";
import { phaseForCast, spotById, zoneForPower } from "./spots-and-time.js";

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// A cast in flight / waiting: where the bobber sits, who is coming,
// and the schedule of nibbles before the strike.
export function startCast(day, power, aimX, rng) {
  const phase = phaseForCast(day.castNumber);
  const zone = zoneForPower(power, day.gear.rod);
  const spot = spotById(day.spotId);
  const snagged = rng() < spot.snag && zone === 0;
  const species = rollSpecies(rng, day.spotId, phase, zone, day.gear.lure > 0);
  const nibbles = [];
  const nibbleCount = 1 + Math.floor(rng() * 3);
  let t = 0.9 + rng() * 1.6;
  for (let i = 0; i < nibbleCount; i++) {
    nibbles.push(t);
    t += 0.8 + rng() * 1.8;
  }
  return {
    power, aimX, zone, phase, species, snagged,
    bobberX: 430 + power * 430 + (aimX - 0.5) * 60,
    state: "flying", t: 0, nibbles, strikeAt: t + 0.4 + rng() * 1.4,
    strikeWindow: species.rarity === "legendary" ? 0.75 : 0.95,
    dip: 0, message: "",
  };
}

// Advance the waiting bobber. Returns events: "nibble" | "strike" | "gone".
export function tickBite(cast, dt) {
  cast.t += dt;
  cast.dip = Math.max(0, cast.dip - dt * 3.2);
  if (cast.state === "flying" && cast.t > 0.75) {
    cast.state = cast.snagged ? "snagged" : "waiting";
    cast.t = 0;
    return cast.snagged ? "snagged" : "landed";
  }
  if (cast.state !== "waiting") return null;
  if (cast.nibbles.length && cast.t >= cast.nibbles[0]) {
    cast.nibbles.shift();
    cast.dip = 0.45;
    return "nibble";
  }
  if (cast.t >= cast.strikeAt) {
    cast.state = "strike";
    cast.t = 0;
    cast.dip = 1;
    return "strike";
  }
  return null;
}

// The player pressed hook. Outcome depends on reading the bobber.
export function tryHook(cast) {
  if (cast.state === "strike") {
    return cast.t <= cast.strikeWindow ? "hooked" : "too-late";
  }
  if (cast.state === "waiting") return "too-early";
  return "nothing";
}

export function strikeExpired(cast) {
  return cast.state === "strike" && cast.t > cast.strikeWindow;
}
