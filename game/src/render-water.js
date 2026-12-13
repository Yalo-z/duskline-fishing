// render-water.js — sky by phase, the pier and angler, living water,
// bobber, line and splashes. Solid colour bands only, so the game
// renders identically everywhere (and in its own screenshots).

import { PHASES } from "./spots-and-time.js";
import { drawFish, drawFishShadow } from "./render-fish.js";
import { SPECIES } from "./species-data.js";

export const W = 1280;
export const H = 800;
export const SCENE_W = 952;
export const WATER_Y = 452;
export const ROD_TIP = { x: 348, y: 268 };

function rect(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

export function drawSky(ctx, phase, t) {
  const p = PHASES[phase];
  const bands = 14;
  for (let i = 0; i < bands; i++) {
    const f = i / (bands - 1);
    const c = f < 0.55 ? mix(p.sky[0], p.sky[1], f / 0.55)
      : mix(p.sky[1], p.sky[2], (f - 0.55) / 0.45);
    rect(ctx, 0, (WATER_Y * i) / bands, SCENE_W, WATER_Y / bands + 1, c);
  }
  if (phase === 5 || phase === 0) { // stars
    ctx.fillStyle = "#ffffff";
    for (let i = 0; i < 70; i++) {
      const sx = (i * 137.5) % SCENE_W;
      const sy = (i * 89.3) % 300;
      ctx.globalAlpha = (phase === 5 ? 0.85 : 0.3) * (0.5 + 0.5 * Math.sin(t * 2 + i));
      ctx.fillRect(sx, sy, 2.4, 2.4);
    }
    ctx.globalAlpha = 1;
  }
  if (p.sun >= 0) {
    const sx = 130 + p.sun * 700;
    const sy = 330 - Math.sin(p.sun * Math.PI) * 215;
    ctx.fillStyle = "rgba(255,214,120,0.16)";
    ctx.beginPath(); ctx.arc(sx, sy, 58, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = phase === 4 || phase === 0 ? "#ff9e5e" : "#ffd873";
    ctx.beginPath(); ctx.arc(sx, sy, 36, 0, Math.PI * 2); ctx.fill();
  } else { // moon
    ctx.fillStyle = "rgba(230,238,255,0.12)";
    ctx.beginPath(); ctx.arc(790, 104, 52, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#eef2ff";
    ctx.beginPath(); ctx.arc(790, 104, 33, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "rgba(180,196,230,0.7)";
    ctx.beginPath(); ctx.arc(778, 96, 7, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(800, 116, 5, 0, Math.PI * 2); ctx.fill();
  }
  // distant hills + pine silhouettes
  ctx.fillStyle = phase >= 4 ? "#22314f" : "#4a7d8c";
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y);
  ctx.quadraticCurveTo(180, 330, 420, 404);
  ctx.quadraticCurveTo(640, 462, 800, 388);
  ctx.quadraticCurveTo(900, 350, SCENE_W, 402);
  ctx.lineTo(SCENE_W, WATER_Y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = phase >= 4 ? "#16233c" : "#35606e";
  for (let i = 0; i < 16; i++) {
    const px = 30 + i * 58 + ((i * 37) % 23);
    const ph = 34 + ((i * 53) % 30);
    const base = 424 - Math.sin(i * 1.3) * 16;
    ctx.beginPath();
    ctx.moveTo(px, base - ph);
    ctx.lineTo(px - 11, base);
    ctx.lineTo(px + 11, base);
    ctx.closePath();
    ctx.fill();
  }
}

export function mix(a, b, f) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  const c = pa.map((v, i) => Math.round(v + (pb[i] - v) * Math.max(0, Math.min(1, f))));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

export function drawWater(ctx, phase, t, spotId) {
  const p = PHASES[phase];
  const bands = 12;
  for (let i = 0; i < bands; i++) {
    rect(ctx, 0, WATER_Y + ((H - WATER_Y) * i) / bands, SCENE_W,
      (H - WATER_Y) / bands + 1, mix(p.water, p.deep, i / (bands - 1)));
  }
  // sun / moon glitter path
  const gx = phase === 5 ? 790 : 130 + p.sun * 700;
  ctx.fillStyle = phase >= 4 ? "rgba(255,190,110,0.5)" : "rgba(255,244,190,0.55)";
  for (let i = 0; i < 26; i++) {
    const gy = WATER_Y + 12 + i * 12.5;
    const gw = 16 + i * 4.5 + Math.sin(t * 2.4 + i * 1.7) * 12;
    ctx.globalAlpha = 0.3 - i * 0.009;
    ctx.fillRect(gx - gw / 2 + Math.sin(t * 1.6 + i * 2.3) * 14, gy, gw, 3.2);
  }
  ctx.globalAlpha = 1;
  // drifting wave strokes
  ctx.strokeStyle = "rgba(255,255,255,0.34)";
  ctx.lineWidth = 2.2;
  for (let row = 0; row < 7; row++) {
    for (let i = 0; i < 9; i++) {
      const wx = ((i * 127 + row * 61 + t * (14 + row * 4)) % (SCENE_W + 90)) - 45;
      const wy = WATER_Y + 26 + row * 44 + Math.sin(t * 1.8 + i + row) * 3;
      ctx.beginPath();
      ctx.moveTo(wx, wy);
      ctx.quadraticCurveTo(wx + 17, wy - 5, wx + 34, wy);
      ctx.stroke();
    }
  }
  if (spotId === "reeds") drawReeds(ctx, t, phase);
  if (spotId === "channel") { // deep channel marker buoys
    for (const bx of [640, 830]) {
      const by = WATER_Y + 8 + Math.sin(t * 2 + bx) * 4;
      rect(ctx, bx - 13, by, 26, 17, "#c0392b");
      rect(ctx, bx - 13, by + 6, 26, 5, "#f5f0e6");
      ctx.fillStyle = "#ffd54f";
      ctx.beginPath(); ctx.arc(bx, by - 7, 4.5, 0, Math.PI * 2); ctx.fill();
    }
  }
}

function drawReeds(ctx, t, phase) {
  ctx.strokeStyle = phase >= 4 ? "#2e4a38" : "#3e7d4e";
  ctx.lineWidth = 4;
  for (let i = 0; i < 26; i++) {
    const rx = 560 + ((i * 47) % 370);
    const rh = 74 + ((i * 31) % 66);
    const sway = Math.sin(t * 1.4 + i * 1.9) * 7;
    ctx.beginPath();
    ctx.moveTo(rx, WATER_Y + 66);
    ctx.quadraticCurveTo(rx + sway * 0.4, WATER_Y + 66 - rh * 0.6, rx + sway, WATER_Y + 66 - rh);
    ctx.stroke();
    if (i % 3 === 0) {
      ctx.fillStyle = "#7a4a2b";
      ctx.beginPath();
      ctx.ellipse(rx + sway, WATER_Y + 58 - rh, 5, 13, sway * 0.02, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

export function drawPierAndAngler(ctx, phase, t, rodBend, lanternOn) {
  // pier deck + posts
  rect(ctx, 0, WATER_Y + 58, 330, 20, "#6b4a2f");
  rect(ctx, 0, WATER_Y + 58, 330, 6, "#8a6544");
  for (let i = 0; i < 7; i++) rect(ctx, 8 + i * 47, WATER_Y + 58, 4, 20, "#54382a");
  for (const px of [36, 150, 262, 318]) rect(ctx, px, WATER_Y + 78, 15, 150, "#4e3626");
  // lantern post
  rect(ctx, 66, WATER_Y - 128, 9, 186, "#3d2b1f");
  rect(ctx, 66, WATER_Y - 128, 52, 8, "#3d2b1f");
  const lx = 112, ly = WATER_Y - 104 + Math.sin(t * 1.7) * 2.5;
  if (lanternOn) {
    ctx.fillStyle = "rgba(255,190,90,0.13)";
    ctx.beginPath(); ctx.arc(lx, ly, 54, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "rgba(255,210,130,0.16)";
    ctx.beginPath(); ctx.arc(lx, ly, 38, 0, Math.PI * 2); ctx.fill();
  }
  rect(ctx, lx - 13, ly - 19, 26, 38, "#2c2c34");
  rect(ctx, lx - 9, ly - 14, 18, 28, lanternOn ? "#ffca7a" : "#8fa3b0");
  rect(ctx, lx - 16, ly - 25, 32, 7, "#2c2c34");
  // tackle box + creel basket
  rect(ctx, 128, WATER_Y + 26, 54, 32, "#b5542d");
  rect(ctx, 128, WATER_Y + 26, 54, 9, "#8f3f20");
  ctx.strokeStyle = "#5d3a1a";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(238, WATER_Y + 58);
  ctx.lineTo(248, WATER_Y + 18);
  ctx.lineTo(292, WATER_Y + 18);
  ctx.lineTo(300, WATER_Y + 58);
  ctx.closePath();
  ctx.stroke();
  ctx.fillStyle = "rgba(160,110,60,0.5)";
  ctx.fill();
  // angler: seated silhouette with hat, rod bending under load
  const ax = 196, ay = WATER_Y + 58;
  ctx.fillStyle = phase >= 4 ? "#1d2739" : "#2e4055";
  ctx.beginPath(); ctx.arc(ax, ay - 118, 17, 0, Math.PI * 2); ctx.fill(); // head
  ctx.fillRect(ax - 27, ay - 132, 56, 7); // hat brim
  ctx.fillRect(ax - 15, ay - 148, 32, 17); // hat top
  ctx.beginPath(); // torso leaning into the rod
  ctx.moveTo(ax - 20, ay);
  ctx.quadraticCurveTo(ax - 26, ay - 70, ax - 4, ay - 104);
  ctx.lineTo(ax + 20, ay - 98);
  ctx.quadraticCurveTo(ax + 26, ay - 50, ax + 24, ay);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath(); // legs along the deck
  ctx.moveTo(ax - 6, ay - 6);
  ctx.lineTo(ax + 66, ay - 2);
  ctx.lineTo(ax + 68, ay + 10);
  ctx.lineTo(ax - 2, ay + 12);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = phase >= 4 ? "#1d2739" : "#2e4055";
  ctx.lineWidth = 13;
  ctx.lineCap = "round";
  ctx.beginPath(); // arms to the rod grip
  ctx.moveTo(ax + 12, ay - 88);
  ctx.lineTo(ax + 52, ay - 66);
  ctx.stroke();
  // rod: grip at (248, ay-66), tip bends toward the water under load
  const grip = { x: ax + 52, y: ay - 66 };
  const tip = { x: ROD_TIP.x - rodBend * 26, y: ROD_TIP.y + rodBend * 58 };
  ctx.strokeStyle = "#3a2a1c";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(grip.x - 26, grip.y + 16);
  ctx.quadraticCurveTo(300, 330 - rodBend * 10, tip.x, tip.y);
  ctx.stroke();
  ctx.fillStyle = "#c8a24a";
  ctx.beginPath(); ctx.arc(grip.x + 4, grip.y + 12, 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#7a5c1e";
  ctx.beginPath(); ctx.arc(grip.x + 4, grip.y + 12, 4.5, 0, Math.PI * 2); ctx.fill();
  return tip;
}

export function drawLine(ctx, tip, toX, toY, tension) {
  ctx.strokeStyle = tension > 0.72 ? "rgba(255,120,90,0.95)" : "rgba(240,248,255,0.9)";
  ctx.lineWidth = tension > 0.72 ? 3.2 : 2.1;
  const sag = (1 - Math.min(1, tension)) * 46;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo((tip.x + toX) / 2, Math.max(tip.y, toY) + sag, toX, toY);
  ctx.stroke();
}

export function drawBobber(ctx, x, y, dip, t) {
  const by = y + dip * 17 + Math.sin(t * 2.6 + x) * 2.4;
  ctx.strokeStyle = "rgba(255,255,255,0.55)";
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    ctx.globalAlpha = 0.55 - i * 0.16;
    ctx.beginPath();
    ctx.ellipse(x, y + 7, 15 + i * 13 + dip * 22, 4.5 + i * 3.4, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = "#e8e4da";
  ctx.beginPath(); ctx.arc(x, by, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#d63c2f";
  ctx.beginPath(); ctx.arc(x, by - 2, 13, Math.PI, Math.PI * 2); ctx.fill();
  rect(ctx, x - 2, by - 24, 4, 15, "#d63c2f");
  ctx.fillStyle = "#ffd54f";
  ctx.beginPath(); ctx.arc(x, by - 26, 4.5, 0, Math.PI * 2); ctx.fill();
  return by;
}

export function drawSplash(ctx, x, y, strength, t) {
  if (strength <= 0) return;
  ctx.fillStyle = "rgba(240,250,255,0.92)";
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * Math.PI - Math.PI;
    const r = (26 + ((i * 37) % 44)) * strength;
    const dx = Math.cos(a) * r * 1.35;
    const dy = Math.sin(a) * r * 0.85 - ((i * 23) % 26) * strength;
    ctx.beginPath();
    ctx.arc(x + dx, y + dy, 2.6 + (i % 4), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = "rgba(255,255,255,0.7)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(x, y + 6, 52 * strength + 14, 11 * strength + 4, 0, 0, Math.PI * 2);
  ctx.stroke();
}

// Ambient fish shadows cruising under the surface, plus the one that
// is coming for the bait.
export function drawShadows(ctx, t, focusSpecies, focusX) {
  const cruisers = [SPECIES[1], SPECIES[2], SPECIES[5]];
  cruisers.forEach((sp, i) => {
    const speed = 26 + i * 9;
    const span = SCENE_W + 260;
    const raw = (t * speed + i * 340) % span;
    const dir = i % 2 === 0 ? 1 : -1;
    const x = dir > 0 ? raw - 130 : SCENE_W + 130 - raw;
    drawFishShadow(ctx, x, WATER_Y + 92 + i * 58 + Math.sin(t + i * 2) * 9,
      76 + i * 20, dir, sp, t);
  });
  if (focusSpecies && focusX) {
    drawFishShadow(ctx, focusX - 66 + Math.sin(t * 1.3) * 16, WATER_Y + 54,
      118, 1, focusSpecies, t);
  }
}

export { drawFish };
