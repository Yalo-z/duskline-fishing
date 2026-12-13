// input-controls.js — keyboard and mouse: hold/release cast, hook on
// the plunge, hold to reel, A/D lean, 1-3 spots, S shop, M mute.

import { spotButtons, shopButtons } from "./render-ui.js";
import { SPOTS } from "./spots-and-time.js";

export function attachInput(canvas, G, actions) {
  function press() {
    actions.ensureAudio();
    if (G.screen === "title") actions.startDay(G);
    else if (G.screen === "aim") { G.charging = true; G.power = 0.08; G.powerDir = 1; }
    else if (G.screen === "cast") actions.hookAttempt(G);
    else if (G.screen === "catch") actions.advanceFromCatch(G);
    else if (G.screen === "dayend") actions.startDay(G);
  }
  function release() {
    if (G.screen === "aim" && G.charging) actions.releaseCast(G);
  }

  window.addEventListener("keydown", (e) => {
    const k = e.key.toLowerCase();
    if (k === " " || k === "arrowup" || k === "arrowdown") e.preventDefault();
    if (e.repeat) return;
    if (k === " ") { G.keys.space = true; press(); }
    if (k === "a" || k === "arrowleft") G.keys.a = true;
    if (k === "d" || k === "arrowright") G.keys.d = true;
    if (k >= "1" && k <= "3" && ["aim", "title"].includes(G.screen)) {
      G.day.spotId = SPOTS[Number(k) - 1].id;
    }
    if (k === "s") actions.toggleShop(G);
    if (k === "escape" && G.screen === "shop") actions.toggleShop(G);
    if (k === "m") G.message = actions.toggleMute() ? "Sound off." : "Sound on.";
    if (k === "r" && G.screen === "dayend") actions.startDay(G);
    if (k === "enter" && G.screen === "title") actions.startDay(G);
  });
  window.addEventListener("keyup", (e) => {
    const k = e.key.toLowerCase();
    if (k === " ") { G.keys.space = false; release(); }
    if (k === "a" || k === "arrowleft") G.keys.a = false;
    if (k === "d" || k === "arrowright") G.keys.d = false;
  });

  function canvasPos(e) {
    const r = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / r.width) * canvas.width,
      y: ((e.clientY - r.top) / r.height) * canvas.height,
    };
  }
  canvas.addEventListener("mousedown", (e) => {
    actions.ensureAudio();
    const p = canvasPos(e);
    if (G.screen === "shop") {
      for (const btn of shopButtons(G)) {
        if (p.x >= btn.x && p.x <= btn.x + btn.w && p.y >= btn.y && p.y <= btn.y + btn.h) {
          actions.shopAction(G, btn.id);
          return;
        }
      }
      return;
    }
    if (!["aim", "title"].includes(G.screen)) { G.keys.mouse = true; press(); return; }
    for (const btn of spotButtons()) {
      if (p.x >= btn.x && p.x <= btn.x + btn.w && p.y >= btn.y && p.y <= btn.y + btn.h) {
        actions.shopAction(G, btn.id);
        return;
      }
    }
    if (p.x >= 970 && p.y >= 712 && p.y <= 758) { actions.toggleShop(G); return; }
    G.keys.mouse = true;
    press();
  });
  window.addEventListener("mouseup", () => {
    if (G.keys.mouse) { G.keys.mouse = false; release(); }
  });
  window.addEventListener("blur", () => { G.keys = {}; G.charging = false; });
  canvas.addEventListener("mousemove", (e) => {
    const p = canvasPos(e);
    G.aimX = Math.max(0, Math.min(1, (p.x - 430) / 430));
  });
}
