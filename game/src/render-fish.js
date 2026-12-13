// render-fish.js — every species drawn from its own shape, colours and
// pattern, so a Lantern Trout never looks like a Copper Carp.

function bodyPath(ctx, len, h, shape) {
  const x = len / 2;
  ctx.beginPath();
  if (shape === "eel") {
    ctx.moveTo(-x, 0);
    ctx.quadraticCurveTo(-x * 0.3, -h * 0.9, x * 0.55, -h * 0.32);
    ctx.quadraticCurveTo(x, -h * 0.1, x, 0);
    ctx.quadraticCurveTo(x, h * 0.25, x * 0.4, h * 0.45);
    ctx.quadraticCurveTo(-x * 0.4, h * 0.8, -x, 0);
  } else if (shape === "deep") {
    ctx.moveTo(-x, 0);
    ctx.quadraticCurveTo(-x * 0.2, -h, x * 0.7, -h * 0.55);
    ctx.quadraticCurveTo(x, -h * 0.2, x, 0);
    ctx.quadraticCurveTo(x, h * 0.35, x * 0.6, h * 0.7);
    ctx.quadraticCurveTo(-x * 0.2, h, -x, 0);
  } else {
    ctx.moveTo(-x, 0);
    ctx.quadraticCurveTo(0, -h * 0.72, x * 0.82, -h * 0.3);
    ctx.quadraticCurveTo(x, 0, x * 0.82, h * 0.3);
    ctx.quadraticCurveTo(0, h * 0.72, -x, 0);
  }
  ctx.closePath();
}

function tailAndFins(ctx, len, h, sp, wag) {
  const x = len / 2;
  ctx.fillStyle = sp.fin;
  ctx.beginPath(); // tail
  ctx.moveTo(-x + 4, 0);
  ctx.lineTo(-x - len * 0.19, -h * 0.68 + wag);
  ctx.lineTo(-x - len * 0.13, 0);
  ctx.lineTo(-x - len * 0.19, h * 0.68 + wag);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath(); // dorsal fin
  ctx.moveTo(-len * 0.12, -h * 0.62);
  ctx.quadraticCurveTo(len * 0.08, -h * 1.25, len * 0.26, -h * 0.5);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath(); // pectoral fin
  ctx.moveTo(len * 0.18, h * 0.25);
  ctx.quadraticCurveTo(len * 0.06, h * 0.78, -len * 0.05, h * 0.66);
  ctx.quadraticCurveTo(len * 0.05, h * 0.45, len * 0.18, h * 0.25);
  ctx.fill();
}

function pattern(ctx, len, h, sp) {
  const x = len / 2;
  if (sp.pattern === "bars" || sp.pattern === "stripes") {
    ctx.fillStyle = sp.fin;
    ctx.globalAlpha = 0.55;
    for (let i = 0; i < 4; i++) {
      const bx = -x * 0.55 + i * len * 0.2;
      ctx.fillRect(bx, -h * 0.62, len * 0.07, h * 1.24);
    }
    ctx.globalAlpha = 1;
  } else if (sp.pattern === "spots" || sp.pattern === "stars") {
    ctx.fillStyle = sp.pattern === "stars" ? "#ffd54f" : sp.fin;
    const pts = [[-0.3, -0.25], [-0.05, 0.15], [0.2, -0.3], [0.38, 0.1], [-0.45, 0.2], [0.05, -0.45]];
    for (const [px, py] of pts) {
      ctx.beginPath();
      ctx.arc(px * len, py * h, Math.max(2.5, len * 0.028), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (sp.pattern === "scales" || sp.pattern === "plates") {
    ctx.strokeStyle = sp.fin;
    ctx.globalAlpha = 0.5;
    ctx.lineWidth = 1.6;
    for (let row = -1; row <= 1; row++) {
      for (let i = 0; i < 5; i++) {
        ctx.beginPath();
        ctx.arc(-x * 0.6 + i * len * 0.19, row * h * 0.42, len * 0.09, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  } else if (sp.pattern === "shine") {
    ctx.fillStyle = "#ffffff";
    ctx.globalAlpha = 0.35;
    ctx.beginPath();
    ctx.ellipse(0, -h * 0.32, len * 0.34, h * 0.2, -0.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
}

// Draw a fish centred at (x, y), head pointing dir (+1 right, -1 left).
export function drawFish(ctx, x, y, len, dir, sp, t, tilt) {
  const h = len * (sp.shape === "deep" ? 0.34 : sp.shape === "eel" ? 0.13
    : sp.shape === "catfish" ? 0.3 : sp.shape === "small" ? 0.26 : 0.2);
  const wag = Math.sin(t * 7 + x * 0.01) * h * 0.22;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((tilt || 0) * dir);
  ctx.scale(dir, 1);
  tailAndFins(ctx, len, h, sp, wag);
  bodyPath(ctx, len, h, sp.shape);
  ctx.fillStyle = sp.body;
  ctx.fill();
  ctx.strokeStyle = "rgba(255,246,220,0.65)"; // rim light: reads at thumbnail size
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = sp.belly;
  ctx.globalAlpha = 0.55;
  ctx.beginPath();
  ctx.ellipse(len * 0.02, h * 0.52, len * 0.34, h * 0.34, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  pattern(ctx, len, h, sp);
  if (sp.shape === "catfish") { // whiskers
    ctx.strokeStyle = sp.belly;
    ctx.lineWidth = 2.4;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(len * 0.46, s * h * 0.18);
      ctx.quadraticCurveTo(len * 0.68, s * h * 0.5, len * 0.6, s * h * 0.95);
      ctx.stroke();
    }
  }
  ctx.fillStyle = sp.body === "#0a2536" ? "#0a2536" : "#ffffff";
  ctx.beginPath();
  ctx.arc(len * 0.34, -h * 0.18, Math.min(9, Math.max(3, len * 0.045)), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#10222e";
  ctx.beginPath();
  ctx.arc(len * 0.36, -h * 0.18, Math.min(5, Math.max(1.8, len * 0.026)), 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(16,34,46,0.55)";
  ctx.lineWidth = 2;
  ctx.beginPath(); // gill curve + mouth
  ctx.arc(len * 0.22, 0, h * 0.55, -0.9, 0.9);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(len * 0.47, h * 0.08, len * 0.035, 0.4, 2.4);
  ctx.stroke();
  ctx.restore();
}

// A dark underwater silhouette of the same fish.
export function drawFishShadow(ctx, x, y, len, dir, sp, t) {
  ctx.save();
  ctx.globalAlpha = 0.2;
  const ghost = { ...sp, body: "#0a2536", belly: "#0a2536", fin: "#0a2536", pattern: "plain", shape: sp.shape };
  drawFish(ctx, x, y, len, dir, ghost, t, 0);
  ctx.restore();
}
