// showcase-states.js — deterministic ?shot= scenes for screenshots.
// Each is a real game state built through the same cast / fight / log
// code as play, frozen at a fixed time — never a separate art path.

import { mulberry32, startCast } from "./cast-and-bite.js";
import { startFight } from "./fight-engine.js";
import { newDay } from "./log-and-shop.js";
import { rollCatch, speciesById } from "./species-data.js";

function baseGame(seed) {
  return {
    screen: "aim", day: newDay(seed), rng: mulberry32(seed),
    cast: null, fight: null, lastCatch: null,
    power: 0.55, powerDir: 1, charging: false, aimX: 0.5,
    keys: {}, t: 2.4, flash: 0, reelClickT: 0, creakT: 0, message: "", hint: "",
  };
}

function seedLog(G, speciesIds) {
  for (const id of speciesIds) {
    const c = rollCatch(G.rng, speciesById(id));
    G.day.log.push(c);
    G.day.history.push(c);
  }
}

export function buildShowcase(kind, seed) {
  if (!["fight", "bite", "catch", "shop"].includes(kind)) {
    throw new Error("unknown shot: " + kind);
  }
  const G = baseGame(seed ?? 7);
  if (kind === "bite") {
    // Dawn in the Reed Shallows: the plunge, rings, shadow rushing up.
    G.day.castNumber = 1;
    G.day.spotId = "reeds";
    seedLog(G, ["reedling"]);
    G.cast = startCast(G.day, 0.62, 0.5, G.rng);
    G.cast.species = speciesById("golden-dace");
    G.cast.state = "strike";
    G.cast.dip = 1;
    G.cast.bobberX = 712;
    G.screen = "cast";
    G.t = 3.1;
    G.message = "STRIKE! flash dip — HOOK IT NOW!";
    G.hint = "SPACE / click to hook — only on the plunge!";
  } else if (kind === "catch") {
    // Noon in the Deep Channel: a sturgeon lands, counted in the log.
    G.day.castNumber = 5;
    G.day.spotId = "channel";
    G.day.coins = 64;
    G.day.gear = { rod: 1, line: 1, lure: 0, reel: 0 };
    seedLog(G, ["copper-carp", "needle-pike", "amber-perch"]);
    const caught = rollCatch(G.rng, speciesById("abyss-sturgeon"));
    caught.lengthCm = 118; caught.weightKg = 19.4; caught.value = 104;
    G.day.log.push(caught);
    G.day.history.push(caught);
    G.lastCatch = caught;
    G.screen = "catch";
    G.t = 1.8;
    G.message = "Abyss Sturgeon in the creel!";
    G.hint = "SPACE / click — next cast · S — sell & shop";
  } else if (kind === "shop") {
    // Night: sell the creel, buy the glow lure, chase the Starfin.
    G.day.castNumber = 11;
    G.day.spotId = "pier";
    G.day.coins = 148;
    G.day.earned = 132;
    G.day.soldCount = 5;
    G.day.gear = { rod: 1, line: 2, lure: 0, reel: 1 };
    seedLog(G, ["lantern-trout", "moonwhisker", "velvet-eel", "copper-carp"]);
    G.screen = "shop";
    G.t = 4.2;
    G.message = "The shopkeeper weighs your creel and whistles.";
  } else {
    // Cover — dusk at Lantern Pier: a Lantern Trout leaps on a hot line.
    G.day.castNumber = 9;
    G.day.spotId = "pier";
    G.day.coins = 87;
    G.day.earned = 96;
    G.day.soldCount = 4;
    G.day.gear = { rod: 1, line: 1, lure: 1, reel: 1 };
    seedLog(G, ["amber-perch", "golden-dace", "copper-carp", "lantern-trout"]);
    G.fight = startFight(speciesById("lantern-trout"), 2, G.day.gear, G.rng);
    G.fight.mode = "surge";
    G.fight.direction = 1;
    G.fight.fishX = 96;
    G.fight.leap = 0.92;
    G.fight.splash = 0.9;
    G.fight.tension = 108;
    G.fight.distance = 21;
    G.fight.message = "It SURGES — let go of the reel, lean left!";
    G.screen = "fight";
    G.t = 2.7;
    G.message = G.fight.message;
    G.hint = "Hold SPACE to reel · A/D lean against the run";
  }
  return G;
}
