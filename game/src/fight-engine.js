// fight-engine.js — the fight is reading, not mashing. The fish runs,
// rests and surges (telegraphed); reel while it rests, give line while
// it runs, lean against its direction. Tension past the line's limit
// for too long snaps it; distance zero lands the fish.

export function startFight(species, zone, gear, rng) {
  return {
    species, gear,
    distance: 34 + zone * 16 + species.strength * 10, // metres of line out
    maxDistance: 34 + zone * 16 + species.strength * 10,
    stamina: 55 + species.strength * 55,
    maxStamina: 55 + species.strength * 55,
    tension: 22, tensionCap: 100 + gear.line * 25,
    overTensionTime: 0, slackTime: 0,
    mode: "run", modeT: 0, modeDur: 1.4 + rng() * 1.2,
    direction: rng() < 0.5 ? -1 : 1, // which way it pulls
    fishX: 0, leap: 0, splash: 0, rng,
    message: "It's on! Reel when it rests — give line when it runs.",
  };
}

function nextMode(f) {
  const r = f.rng();
  if (f.stamina < f.maxStamina * 0.3) {
    f.mode = r < 0.65 ? "rest" : "run";
  } else if (f.mode === "rest") {
    f.mode = r < 0.35 ? "surge" : "run";
  } else {
    f.mode = r < 0.55 ? "rest" : r < 0.8 ? "run" : "surge";
  }
  f.modeT = 0;
  f.modeDur = f.mode === "surge" ? 0.9 + f.rng() * 0.7
    : f.mode === "rest" ? 1.5 + f.rng() * 1.4
    : 1.3 + f.rng() * 1.3;
  if (f.rng() < 0.6) f.direction *= -1;
  f.message = f.mode === "surge" ? "It SURGES — let go of the reel!"
    : f.mode === "run" ? "It's running — ease off, lean against it."
    : "It's resting — REEL! Hold SPACE.";
}

// input: { reeling: bool, lean: -1|0|1 }
// returns "landed" | "snapped" | "escaped" | null
export function tickFight(f, input, dt) {
  f.modeT += dt;
  if (f.modeT >= f.modeDur) nextMode(f);
  const s = f.species.strength;
  const leanHelp = input.lean === -f.direction ? 1 : input.lean === f.direction ? -1 : 0;

  let tensionDelta = -14; // line relaxes on its own
  if (f.mode === "run") tensionDelta += 12 * s;
  if (f.mode === "surge") tensionDelta += 30 * s;
  if (input.reeling) {
    const reelRate = (f.mode === "rest" ? 13 : f.mode === "run" ? 4.5 : 1.2)
      * (1 + f.gear.rod * 0.18);
    f.distance -= reelRate * dt;
    f.stamina -= (f.mode === "rest" ? 9 : 3.5) * dt;
    tensionDelta += (f.mode === "rest" ? 30 : f.mode === "run" ? 46 : 62) * (1 - f.gear.reel * 0.2);
  } else if (f.mode !== "rest") {
    f.distance += (f.mode === "surge" ? 7 : 3.2) * s * dt; // it takes line
    f.stamina -= 1.2 * dt;
  }
  if (f.mode !== "rest") tensionDelta -= leanHelp * 13;
  f.tension = Math.max(0, Math.min(f.tensionCap + 40, f.tension + tensionDelta * dt));
  // Giving line always saves the line: a snap punishes reeling into a
  // surge, never a player who lets go and leans right.
  if (!input.reeling) f.tension = Math.min(f.tension, f.tensionCap);

  if (f.tension > f.tensionCap) {
    f.overTensionTime += dt;
    if (f.overTensionTime > 0.85) return "snapped";
  } else {
    f.overTensionTime = Math.max(0, f.overTensionTime - dt * 2);
  }
  f.fishX += f.direction * dt * (f.mode === "rest" ? 14 : 46);
  f.fishX = Math.max(-190, Math.min(190, f.fishX));
  if (Math.abs(f.fishX) >= 189) f.direction *= -1;
  f.leap = f.mode === "surge" ? Math.min(1, f.leap + dt * 3) : Math.max(0, f.leap - dt * 2.4);
  f.splash = Math.max(0, f.splash - dt * 1.6);
  if (f.mode === "surge" && f.splash <= 0) f.splash = 0.8;

  // A slack line lets the hook fall out: keep some tension, always.
  if (!input.reeling && f.tension < 6 && f.mode !== "surge") {
    f.slackTime += dt;
    f.message = "Line slack — the hook is slipping! Reel a little.";
    if (f.slackTime > 2.6) return "escaped";
  } else f.slackTime = Math.max(0, f.slackTime - dt * 2);
  if (f.distance <= 0) return "landed";
  if (f.distance > f.maxDistance + 46) return "escaped";
  if (f.stamina <= 0) f.distance = Math.min(f.distance, 6); // spent fish comes in
  return null;
}

export function tensionZone(f) {
  const r = f.tension / f.tensionCap;
  return r > 1 ? "danger" : r > 0.72 ? "hot" : r > 0.4 ? "working" : "safe";
}
