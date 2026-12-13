// render-ui.js — HUD, the catch-log panel (always on screen: the day's
// worth, counted), tackle shop, catch card and day-end summary.

import { PHASES, SPOTS, CASTS_PER_DAY, ZONE_NAMES, phaseForCast } from "./spots-and-time.js";
import { GEAR, gearPrice, logValue, bestCatch, speciesSeen, dayGrade } from "./log-and-shop.js";
import { RARITY_COLOR, speciesById } from "./species-data.js";
import { tensionZone } from "./fight-engine.js";
import {
  W, H, SCENE_W, WATER_Y, drawSky, drawWater, drawPierAndAngler,
  drawLine, drawBobber, drawSplash, drawShadows, drawFish,
} from "./render-water.js";

const PANEL_X = SCENE_W;
const INK = "#f4ead8";
const DIM = "#b9ac93";
const GOLD = "#ffd54f";

function rect(ctx, x, y, w, h, color) { ctx.fillStyle = color; ctx.fillRect(x, y, w, h); }
function text(ctx, str, x, y, font, color, align) {
  ctx.font = font; ctx.fillStyle = color; ctx.textAlign = align || "left";
  ctx.textBaseline = "alphabetic"; ctx.fillText(str, x, y);
}
function panelBox(ctx, x, y, w, h, fill) {
  rect(ctx, x, y, w, h, fill || "rgba(16,26,38,0.88)");
  ctx.strokeStyle = "rgba(255,213,79,0.4)"; ctx.lineWidth = 1.6;
  ctx.strokeRect(x, y, w, h);
}
function bar(ctx, x, y, w, h, frac, color, back) {
  rect(ctx, x, y, w, h, back || "rgba(0,0,0,0.45)");
  rect(ctx, x, y, Math.max(0, Math.min(1, frac)) * w, h, color);
  ctx.strokeStyle = "rgba(255,255,255,0.35)"; ctx.lineWidth = 1.2;
  ctx.strokeRect(x, y, w, h);
}

export function spotButtons() {
  return SPOTS.map((s, i) => ({ id: "spot:" + s.id, x: PANEL_X + 18, y: 196 + i * 44, w: 292, h: 38 }));
}
export function shopButtons(G) {
  const btns = [{ id: "sell", x: PANEL_X + 18, y: 168, w: 292, h: 40 }];
  GEAR.forEach((g, i) => btns.push({ id: "buy:" + g.id, x: PANEL_X + 18, y: 252 + i * 96, w: 292, h: 86 }));
  btns.push({ id: "close-shop", x: PANEL_X + 18, y: 646, w: 292, h: 42 });
  return btns;
}

function drawHud(ctx, G) {
  const day = G.day;
  const phase = phaseForCast(Math.min(day.castNumber, CASTS_PER_DAY));
  rect(ctx, 0, 0, SCENE_W, 58, "rgba(10,18,28,0.78)");
  text(ctx, "DUSKLINE", 20, 38, "bold 27px Georgia, serif", GOLD);
  const catches = day.soldCount + day.log.length;
  text(ctx, `${PHASES[phase].name}  ·  Cast ${Math.min(day.castNumber, CASTS_PER_DAY)}/${CASTS_PER_DAY}`,
    360, 38, "bold 19px sans-serif", INK, "center");
  text(ctx, `Catches: ${catches}`, SCENE_W - 196, 38, "bold 20px sans-serif", "#9fe8b1", "right");
  text(ctx, `Coins ${day.coins}`, SCENE_W - 22, 38, "bold 20px sans-serif", GOLD, "right");
}

function drawLogPanel(ctx, G) {
  const day = G.day;
  rect(ctx, PANEL_X, 0, W - PANEL_X, H, "#12202f");
  rect(ctx, PANEL_X, 0, 4, H, "#c8a24a");
  text(ctx, "CATCH LOG", PANEL_X + 18, 40, "bold 23px Georgia, serif", GOLD);
  const catches = day.soldCount + day.log.length;
  text(ctx, `${catches} caught · ${speciesSeen(day)}/10 species`, PANEL_X + 18, 66, "15px sans-serif", DIM);
  text(ctx, `Creel worth: ${logValue(day)} coins`, PANEL_X + 18, 90, "bold 17px sans-serif", "#9fe8b1");
  text(ctx, `Day's worth so far: ${day.earned + logValue(day)} coins`, PANEL_X + 18, 114, "15px sans-serif", INK);
  const best = bestCatch(day);
  if (best) text(ctx, `Best: ${best.name} ${best.lengthCm}cm · ${best.value}c`, PANEL_X + 18, 138, "14px sans-serif", DIM);

  text(ctx, "SPOT  (keys 1-3)", PANEL_X + 18, 182, "bold 14px sans-serif", DIM);
  for (const btn of spotButtons()) {
    const spot = SPOTS.find((s) => "spot:" + s.id === btn.id);
    const active = day.spotId === spot.id;
    panelBox(ctx, btn.x, btn.y, btn.w, btn.h, active ? "rgba(94,72,28,0.95)" : "rgba(24,38,54,0.95)");
    text(ctx, `${active ? "▶ " : ""}${spot.name}`, btn.x + 12, btn.y + 25, "bold 16px sans-serif", active ? GOLD : INK);
    text(ctx, spot.depth, btn.x + btn.w - 12, btn.y + 25, "13px sans-serif", DIM, "right");
  }
  const spot = SPOTS.find((s) => s.id === day.spotId);
  wrapText(ctx, spot.blurb, PANEL_X + 18, 352, 292, 15, DIM);

  text(ctx, "IN THE CREEL", PANEL_X + 18, 404, "bold 14px sans-serif", DIM);
  if (!day.log.length) {
    text(ctx, day.soldCount ? "Sold. The creel is empty again." : "Nothing yet — the water is waiting.",
      PANEL_X + 18, 430, "14px sans-serif", DIM);
  }
  day.log.slice(-7).reverse().forEach((c, i) => {
    const y = 430 + i * 30;
    const sp = speciesById(c.speciesId);
    drawFish(ctx, PANEL_X + 50, y - 6, 42, 1, sp, G.t + i, 0);
    text(ctx, c.name, PANEL_X + 86, y, "bold 14.5px sans-serif", RARITY_COLOR[c.rarity]);
    text(ctx, `${c.lengthCm}cm · ${c.value}c`, PANEL_X + 310, y, "14px sans-serif", INK, "right");
  });

  text(ctx, "GEAR", PANEL_X + 18, 664, "bold 14px sans-serif", DIM);
  const gearLine = GEAR.map((g) => `${g.name.split(" ")[1] || g.name} ${"●".repeat(day.gear[g.id])}${"○".repeat(g.max - day.gear[g.id])}`).join("  ");
  text(ctx, gearLine, PANEL_X + 18, 690, "14.5px sans-serif", INK);
  panelBox(ctx, PANEL_X + 18, 712, 292, 46, "rgba(94,72,28,0.9)");
  text(ctx, "TACKLE SHOP  (S)", PANEL_X + 164, 741, "bold 15.5px sans-serif", GOLD, "center");
}

function wrapText(ctx, str, x, y, maxW, size, color) {
  ctx.font = `${size}px sans-serif`;
  const words = str.split(" ");
  let line = "", ly = y;
  for (const word of words) {
    if (ctx.measureText ? ctx.measureText(line + word).width > maxW : (line + word).length * size * 0.6 > maxW) {
      text(ctx, line.trim(), x, ly, `${size}px sans-serif`, color);
      line = ""; ly += size + 5;
    }
    line += word + " ";
  }
  if (line.trim()) text(ctx, line.trim(), x, ly, `${size}px sans-serif`, color);
  return ly;
}

function drawShop(ctx, G) {
  const day = G.day;
  rect(ctx, PANEL_X, 0, W - PANEL_X, H, "#181126");
  rect(ctx, PANEL_X, 0, 4, H, "#ffd54f");
  text(ctx, "TACKLE SHOP", PANEL_X + 18, 42, "bold 24px Georgia, serif", GOLD);
  text(ctx, `Coins: ${day.coins}   ·   Day's worth: ${day.earned + logValue(day)}`,
    PANEL_X + 18, 72, "bold 16px sans-serif", INK);
  text(ctx, `Catches today: ${day.soldCount + day.log.length} · ${speciesSeen(day)}/10 species`,
    PANEL_X + 18, 98, "14.5px sans-serif", DIM);
  const best = bestCatch(day);
  if (best) text(ctx, `Best: ${best.name} ${best.lengthCm}cm · ${best.value}c`,
    PANEL_X + 18, 122, "14.5px sans-serif", DIM);
  text(ctx, "The shopkeeper weighs your creel:", PANEL_X + 18, 152, "14.5px sans-serif", DIM);
  for (const btn of shopButtons(G)) {
    if (btn.id === "sell") {
      panelBox(ctx, btn.x, btn.y, btn.w, btn.h, day.log.length ? "rgba(46,94,52,0.95)" : "rgba(30,34,44,0.95)");
      text(ctx, day.log.length ? `SELL CREEL — ${day.log.length} fish for ${logValue(day)} coins`
        : "Creel is empty — nothing to sell",
        btn.x + btn.w / 2, btn.y + 26, "bold 14px sans-serif", day.log.length ? "#c9f5d2" : DIM, "center");
    } else if (btn.id === "close-shop") {
      panelBox(ctx, btn.x, btn.y, btn.w, btn.h, "rgba(94,72,28,0.95)");
      text(ctx, "Back to the pier  (S / Esc)", btn.x + btn.w / 2, btn.y + 27, "bold 16px sans-serif", GOLD, "center");
    } else {
      const g = GEAR.find((x) => "buy:" + x.id === btn.id);
      const level = day.gear[g.id];
      const price = gearPrice(day, g.id);
      const afford = price !== null && day.coins >= price;
      panelBox(ctx, btn.x, btn.y, btn.w, btn.h, "rgba(30,26,52,0.95)");
      text(ctx, `${g.name}  ${"●".repeat(level)}${"○".repeat(g.max - level)}`,
        btn.x + 14, btn.y + 27, "bold 17px sans-serif", INK);
      text(ctx, price === null ? "MAX" : `${price} coins`, btn.x + btn.w - 14, btn.y + 27,
        "bold 16px sans-serif", price === null ? DIM : afford ? GOLD : "#e07a6a", "right");
      wrapText(ctx, g.blurb, btn.x + 14, btn.y + 52, btn.w - 28, 13.5, DIM);
    }
  }
  wrapText(ctx, G.message || "", PANEL_X + 18, 722, 292, 14, "#9fe8b1");
  text(ctx, "Click a row to buy.", PANEL_X + 18, 772, "13.5px sans-serif", DIM);
}

function drawBottom(ctx, G) {
  rect(ctx, 0, H - 92, SCENE_W, 92, "rgba(10,18,28,0.82)");
  if (G.screen === "fight" && G.fight) {
    const f = G.fight;
    const zone = tensionZone(f);
    const color = zone === "danger" ? "#ff5347" : zone === "hot" ? "#ff9e4f"
      : zone === "working" ? "#ffd54f" : "#7fd98f";
    text(ctx, "LINE TENSION", 24, H - 62, "bold 14px sans-serif", DIM);
    bar(ctx, 24, H - 54, 430, 20, f.tension / (f.tensionCap + 40), color);
    const capX = 24 + 430 * (f.tensionCap / (f.tensionCap + 40));
    rect(ctx, capX, H - 58, 3, 28, "#ff5347");
    text(ctx, "snap!", capX + 6, H - 62, "bold 12.5px sans-serif", "#ff8a7a");
    text(ctx, `DISTANCE ${Math.max(0, f.distance).toFixed(0)}m`, 500, H - 62, "bold 14px sans-serif", DIM);
    bar(ctx, 500, H - 54, 200, 20, 1 - f.distance / (f.maxDistance + 46), "#7fd1e8");
    text(ctx, f.mode === "surge" ? "! SURGE !" : f.mode === "run" ? "▶ RUNNING" : "● RESTING — REEL!",
      736, H - 38, "bold 19px sans-serif", f.mode === "rest" ? "#9fe8b1" : "#ffb59e");
    text(ctx, G.message, 24, H - 14, "16px sans-serif", INK);
  } else if (G.screen === "aim") {
    text(ctx, "CAST POWER", 24, H - 62, "bold 14px sans-serif", DIM);
    bar(ctx, 24, H - 54, 430, 20, G.power, G.power > 0.72 ? "#ff9e4f" : "#7fd98f");
    for (const [fx, label] of [[0.38, "mid"], [0.72, "far"]]) {
      rect(ctx, 24 + 430 * fx, H - 58, 2.5, 28, "#ffffff");
      text(ctx, label, 28 + 430 * fx, H - 62, "12.5px sans-serif", DIM);
    }
    text(ctx, G.message, 24, H - 14, "16px sans-serif", INK);
    text(ctx, "Hold SPACE / mouse, release to cast · A/D aim · 1-3 spot · S shop",
      SCENE_W - 22, H - 14, "13.5px sans-serif", DIM, "right");
  } else {
    text(ctx, G.message, 24, H - 48, "bold 19px sans-serif", INK);
    text(ctx, G.hint || "", 24, H - 18, "14.5px sans-serif", DIM);
  }
}

function drawCatchCard(ctx, G) {
  const c = G.lastCatch;
  if (!c) return;
  const sp = speciesById(c.speciesId);
  const x = 196, y = 128, w = 560, h = 330;
  panelBox(ctx, x, y, w, h, "rgba(12,24,36,0.94)");
  text(ctx, "CAUGHT!", x + w / 2, y + 46, "bold 30px Georgia, serif", GOLD, "center");
  drawFish(ctx, x + w / 2, y + 126, 310, 1, sp, G.t, -0.06);
  drawSplash(ctx, x + w / 2 - 120, y + 196, 0.7, G.t);
  drawSplash(ctx, x + w / 2 + 130, y + 196, 0.55, G.t);
  text(ctx, c.name, x + w / 2, y + 232, "bold 27px Georgia, serif", RARITY_COLOR[c.rarity], "center");
  text(ctx, `${c.rarity.toUpperCase()} · ${c.lengthCm} cm · ${c.weightKg} kg · worth ${c.value} coins`,
    x + w / 2, y + 264, "17px sans-serif", INK, "center");
  const catches = G.day.soldCount + G.day.log.length;
  text(ctx, `Catch #${catches} logged in the creel · worth ${logValue(G.day)} coins`,
    x + w / 2, y + 296, "bold 16px sans-serif", "#9fe8b1", "center");
}

function drawTitle(ctx, G) {
  rect(ctx, 0, 58, SCENE_W, WATER_Y - 58, "rgba(8,14,24,0.34)");
  text(ctx, "DUSKLINE", SCENE_W / 2, 196, "bold 76px Georgia, serif", GOLD, "center");
  text(ctx, "Lantern Pier Fishing — one day, twelve casts", SCENE_W / 2, 238, "21px Georgia, serif", INK, "center");
  const lines = [
    "Pick a spot and a time: dawn shallows, dusk lantern light, the deep night channel.",
    "Hold to cast far, read the bobber — nibbles lie, the plunge is real.",
    "Fight by reading: reel while it rests, give line when it surges.",
    "Log every catch, sell the creel, buy gear that changes the next cast.",
  ];
  lines.forEach((l, i) => text(ctx, l, SCENE_W / 2, 288 + i * 30, "16.5px sans-serif", INK, "center"));
  text(ctx, "Press SPACE or click to start the day", SCENE_W / 2, 440, "bold 20px sans-serif", "#9fe8b1", "center");
}

function drawDayEnd(ctx, G) {
  const day = G.day;
  const [grade, line] = dayGrade(day);
  rect(ctx, 0, 58, SCENE_W, H - 150, "rgba(8,14,24,0.55)");
  const x = 216, y = 120, w = 520, h = 420;
  panelBox(ctx, x, y, w, h, "rgba(12,24,36,0.96)");
  text(ctx, "THE DAY IS DONE", x + w / 2, y + 54, "bold 32px Georgia, serif", GOLD, "center");
  text(ctx, grade, x + w / 2, y + 150, "bold 84px Georgia, serif", "#9fe8b1", "center");
  text(ctx, line, x + w / 2, y + 188, "17px Georgia, serif", INK, "center");
  const catches = day.soldCount + day.log.length;
  const best = bestCatch(day);
  const rows = [
    `Catches logged: ${catches}   ·   Species: ${speciesSeen(day)}/10`,
    `Day's worth: ${day.earned + logValue(day)} coins (sold ${day.earned} + creel ${logValue(day)})`,
    best ? `Best fish: ${best.name}, ${best.lengthCm} cm, ${best.value} coins` : "Best fish: —",
    `Escaped: ${day.escaped}   ·   Lines snapped: ${day.snapped}`,
  ];
  rows.forEach((r, i) => text(ctx, r, x + w / 2, y + 238 + i * 34, "16.5px sans-serif", INK, "center"));
  text(ctx, "Press R for a new day", x + w / 2, y + 392, "bold 18px sans-serif", GOLD, "center");
}

export function drawGame(ctx, G) {
  const t = G.t;
  const day = G.day;
  const phase = phaseForCast(Math.min(day.castNumber, CASTS_PER_DAY));
  drawSky(ctx, phase, t);
  drawWater(ctx, phase, t, day.spotId);
  const focus = G.screen === "cast" && G.cast && G.cast.state === "waiting" ? G.cast.species : null;
  drawShadows(ctx, t, focus, G.cast ? G.cast.bobberX : 0);

  let rodBend = 0.12;
  if (G.screen === "aim" && G.charging) rodBend = 0.12 + G.power * 0.35;
  if (G.screen === "fight" && G.fight) rodBend = 0.35 + (G.fight.tension / G.fight.tensionCap) * 0.6;
  const tip = drawPierAndAngler(ctx, phase, t, rodBend, phase >= 4);

  if (G.screen === "aim") {
    // target rings on the water: near / mid / far
    for (const [rx, label] of [[520, "near"], [680, "mid"], [850, "far"]]) {
      ctx.strokeStyle = "rgba(255,255,255,0.5)"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(rx, WATER_Y + 26, 62, 13, 0, 0, Math.PI * 2); ctx.stroke();
      text(ctx, label, rx, WATER_Y + 58, "13px sans-serif", "rgba(255,255,255,0.75)", "center");
    }
    const tx = 430 + G.power * 430;
    ctx.strokeStyle = GOLD; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.ellipse(tx, WATER_Y + 26, 30, 8, 0, 0, Math.PI * 2); ctx.stroke();
    drawLine(ctx, tip, tx, WATER_Y + 22, 0.15);
  }

  if (G.screen === "cast" && G.cast) {
    const c = G.cast;
    if (c.state === "flying") {
      const f = Math.min(1, c.t / 0.75);
      const bx = tip.x + (c.bobberX - tip.x) * f;
      const by = tip.y + (WATER_Y + 24 - tip.y) * f - Math.sin(f * Math.PI) * 150;
      drawLine(ctx, tip, bx, by, 0.3);
      drawBobber(ctx, bx, by, 0, t);
    } else {
      drawLine(ctx, tip, c.bobberX, WATER_Y + 16, c.state === "strike" ? 0.85 : 0.25);
      drawBobber(ctx, c.bobberX, WATER_Y + 22, c.dip, t);
      if (c.state === "strike") {
        drawSplash(ctx, c.bobberX, WATER_Y + 26, 1, t);
        text(ctx, "!", c.bobberX, WATER_Y - 84, "bold 54px Georgia, serif", "#ff5347", "center");
        text(ctx, "STRIKE — HOOK IT!", c.bobberX, WATER_Y - 66, "bold 19px sans-serif", "#ffd54f", "center");
      }
    }
  }

  if (G.screen === "fight" && G.fight) {
    const f = G.fight;
    const fx = 620 + f.fishX;
    const fy = WATER_Y + 30 - f.leap * 128 + Math.sin(t * 3) * 5;
    drawLine(ctx, tip, fx - f.direction * 40, fy - 8, f.tension / f.tensionCap);
    drawSplash(ctx, fx, WATER_Y + 30, 0.45 + f.splash * 0.7, t);
    drawFish(ctx, fx, fy, 120 + f.species.strength * 95, f.direction, f.species, t,
      f.leap * -0.5);
    text(ctx, `${f.species.name} on the line!`, fx, fy - 92, "bold 21px Georgia, serif",
      RARITY_COLOR[f.species.rarity], "center");
  }

  if (G.screen === "catch") {
    drawLine(ctx, tip, 620, WATER_Y + 10, 0.2);
    drawCatchCard(ctx, G);
  }
  if (G.screen === "title") drawTitle(ctx, G);
  if (G.screen === "dayend") drawDayEnd(ctx, G);

  drawHud(ctx, G);
  if (G.screen === "shop") drawShop(ctx, G); else drawLogPanel(ctx, G);
  drawBottom(ctx, G);
  if (G.flash > 0) {
    ctx.globalAlpha = Math.min(0.35, G.flash);
    rect(ctx, 0, 0, SCENE_W, H, "#ffffff");
    ctx.globalAlpha = 1;
  }
}

export { ZONE_NAMES };
