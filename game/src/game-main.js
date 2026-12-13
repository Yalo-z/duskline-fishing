// game-main.js — Duskline: one day, twelve casts. State machine over
// title -> aim -> cast (read the bobber) -> fight (read the fish) ->
// catch card -> shop / next cast -> day end. Fixed-step simulation.

import { mulberry32, startCast, tickBite, tryHook, strikeExpired } from "./cast-and-bite.js";
import { startFight, tickFight } from "./fight-engine.js";
import { newDay, sellAll, buyGear } from "./log-and-shop.js";
import { rollCatch } from "./species-data.js";
import { CASTS_PER_DAY, PHASES, phaseForCast, ZONE_NAMES } from "./spots-and-time.js";
import { drawGame } from "./render-ui.js";
import { sfx, ensureAudio, toggleMute } from "./audio.js";
import { attachInput } from "./input-controls.js";
import { buildShowcase } from "./showcase-states.js";

export function newGame(seed) {
  return {
    screen: "title", day: newDay(seed), rng: mulberry32(seed),
    cast: null, fight: null, lastCatch: null,
    power: 0.55, powerDir: 1, charging: false, aimX: 0.5,
    keys: {}, t: 0, flash: 0, reelClickT: 0, creakT: 0,
    message: "", hint: "",
  };
}

function aimMessage(G) {
  const phase = PHASES[phaseForCast(G.day.castNumber)];
  G.message = `${phase.name} at the pier. Hold SPACE to charge, release to cast.`;
  const tip = phase.name === "Night" ? "Glow lures earn their keep now."
    : phase.name === "Dusk" ? "Lantern light draws the trout in."
    : phase.name === "Dawn" ? "Golden Dace feed in the shallows."
    : "Far casts reach the deep fish.";
  G.hint = `1-3 spot · S shop · M mute · ${tip}`;
}

export function startDay(G) {
  G.day = newDay(G.day.seed);
  G.rng = mulberry32(G.day.seed);
  G.screen = "aim";
  G.cast = null; G.fight = null; G.lastCatch = null;
  aimMessage(G);
}

function nextCast(G, note) {
  G.day.castNumber += 1;
  G.cast = null; G.fight = null;
  if (G.day.castNumber > CASTS_PER_DAY) {
    G.screen = "dayend";
    G.message = "The lantern burns low. The day is done.";
    G.hint = "R — a new day";
    return;
  }
  G.screen = "aim";
  aimMessage(G);
  if (note) G.message = note + " " + G.message;
}

export function releaseCast(G) {
  G.cast = startCast(G.day, G.power, G.aimX, G.rng);
  G.screen = "cast";
  G.charging = false;
  sfx.cast();
  G.message = `Cast ${ZONE_NAMES[G.cast.zone]}… watch the bobber. Nibbles lie.`;
  G.hint = "SPACE / click to hook — only on the plunge!";
}

export function hookAttempt(G) {
  if (G.screen !== "cast" || !G.cast) return;
  const outcome = tryHook(G.cast);
  if (outcome === "hooked") {
    G.fight = startFight(G.cast.species, G.cast.zone, G.day.gear, G.rng);
    G.screen = "fight";
    G.flash = 0.35;
    sfx.hook();
    G.message = G.fight.message;
    G.hint = "Hold SPACE to reel · A/D lean against the run · release on a surge";
  } else if (outcome === "too-early") {
    sfx.plop();
    nextCast(G, "Too early — you scared it off.");
  } else if (outcome === "too-late") {
    nextCast(G, "Too late — bait gone.");
  }
}

function landFish(G) {
  const caught = rollCatch(G.rng, G.fight.species);
  G.day.log.push(caught);
  G.day.history.push(caught);
  G.lastCatch = caught;
  G.screen = "catch";
  G.flash = 0.4;
  sfx.landed();
  G.message = `${caught.name} in the creel!`;
  G.hint = "SPACE / click — next cast · S — sell & shop";
}

export function advanceFromCatch(G) {
  G.lastCatch = null;
  nextCast(G);
}

export function toggleShop(G) {
  G.charging = false;
  if (G.screen === "shop") {
    G.screen = G.returnTo || "aim";
    if (G.screen === "aim") aimMessage(G);
    if (G.screen === "dayend") {
      G.message = "The lantern burns low. The day is done.";
      G.hint = "R — a new day";
    }
  } else if (["aim", "catch", "title", "dayend"].includes(G.screen)) {
    if (G.screen === "catch") {
      G.lastCatch = null; G.cast = null; G.fight = null;
      G.day.castNumber += 1;
      G.returnTo = G.day.castNumber > CASTS_PER_DAY ? "dayend" : "aim";
    } else {
      G.returnTo = G.screen;
    }
    G.screen = "shop";
    G.message = "The shopkeeper nods at your creel.";
  }
}

export function shopAction(G, id) {
  if (id === "sell") {
    const gained = sellAll(G.day);
    if (gained > 0) { sfx.coin(); G.message = `Sold! +${gained} coins. Day's worth climbs.`; }
    else { sfx.denied(); G.message = "Nothing in the creel to sell."; }
  } else if (id === "close-shop") {
    toggleShop(G);
  } else if (id.startsWith("buy:")) {
    if (buyGear(G.day, id.slice(4))) { sfx.buy(); G.message = "New gear rigged. Feel it on the next cast."; }
    else { sfx.denied(); G.message = "Not enough coins — or already maxed."; }
  } else if (id.startsWith("spot:")) {
    G.day.spotId = id.slice(5);
    if (G.screen === "aim") aimMessage(G);
  }
}

const FIXED_DT = 1 / 60;
export function stepGame(G, dt) {
  G.t += dt;
  G.flash = Math.max(0, G.flash - dt * 1.4);
  if (G.screen === "aim") {
    if (G.keys.a) G.aimX = Math.max(0, G.aimX - dt * 0.7);
    if (G.keys.d) G.aimX = Math.min(1, G.aimX + dt * 0.7);
    if (G.charging) {
      G.power += G.powerDir * dt * 0.85;
      if (G.power >= 1) { G.power = 1; G.powerDir = -1; }
      if (G.power <= 0.05) { G.power = 0.05; G.powerDir = 1; }
    }
  } else if (G.screen === "cast" && G.cast) {
    const event = tickBite(G.cast, dt);
    if (event === "landed") { sfx.plop(); G.message = "Bobber down. Wait for the plunge…"; }
    if (event === "snagged") nextCast(G, "Snagged in the reeds! Cast farther out.");
    if (event === "nibble") { sfx.nibble(); G.message = "Nibble… not yet. That was a lie."; }
    if (event === "strike") {
      sfx.strike();
      G.flash = 0.3;
      G.message = `STRIKE! ${G.cast.species.bite} — HOOK IT NOW!`;
    }
    if (G.cast && strikeExpired(G.cast)) nextCast(G, "It spat the hook. Too slow.");
  } else if (G.screen === "fight" && G.fight) {
    const input = {
      reeling: !!(G.keys.space || G.keys.mouse),
      lean: G.keys.a ? -1 : G.keys.d ? 1 : 0,
    };
    if (input.reeling) {
      G.reelClickT -= dt;
      if (G.reelClickT <= 0) { sfx.reel(); G.reelClickT = 0.09; }
    }
    G.creakT -= dt;
    if (G.fight.tension > G.fight.tensionCap * 0.85 && G.creakT <= 0) {
      sfx.creak();
      G.creakT = 0.26;
    }
    const outcome = tickFight(G.fight, input, dt);
    G.message = G.fight.message;
    if (outcome === "landed") landFish(G);
    else if (outcome === "snapped") {
      G.day.snapped += 1; sfx.snap();
      nextCast(G, "SNAP! The line gave. Ease off during surges.");
    } else if (outcome === "escaped") {
      G.day.escaped += 1; sfx.plop();
      nextCast(G, "It slipped the hook and is gone.");
    }
  }
}

function boot() {
  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d", { alpha: false });
  const params = new URLSearchParams(location.search);
  const seed = Number(params.get("seed") || 20261213) >>> 0;
  const shot = params.get("shot");
  let G;
  if (shot) {
    G = buildShowcase(shot, seed);
    const render = () => {
      drawGame(ctx, G);
      requestAnimationFrame(() => { window.__SHOT_READY = true; });
    };
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(render);
    else render();
    return;
  }
  G = newGame(seed);
  attachInput(canvas, G, {
    startDay, releaseCast, hookAttempt, advanceFromCatch, toggleShop, shopAction,
    ensureAudio, toggleMute,
  });
  let last = performance.now();
  let acc = 0;
  function frame(now) {
    acc += Math.min(0.1, (now - last) / 1000);
    last = now;
    while (acc >= FIXED_DT) { stepGame(G, FIXED_DT); acc -= FIXED_DT; }
    drawGame(ctx, G);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

if (typeof document !== "undefined") boot();
