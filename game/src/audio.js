// audio.js — synthesized WebAudio only: plops, nibbles, the strike
// splash, reel clicks, tension creaks and the landed-fish chime.

let ctx = null;
let muted = false;

export function ensureAudio() {
  if (!ctx && typeof AudioContext !== "undefined") ctx = new AudioContext();
  if (ctx && ctx.state === "suspended") ctx.resume();
  return ctx;
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

function tone(freq, dur, type, gain, slideTo) {
  if (muted || !ensureAudio()) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + dur);
}

function noise(dur, gain, lowpass) {
  if (muted || !ensureAudio()) return;
  const t = ctx.currentTime;
  const len = Math.floor(ctx.sampleRate * dur);
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (((i * 2654435761) % 1000) / 500 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = lowpass;
  const g = ctx.createGain();
  g.gain.value = gain;
  src.connect(filter).connect(g).connect(ctx.destination);
  src.start(t);
}

export const sfx = {
  cast() { noise(0.35, 0.12, 1800); tone(700, 0.3, "sine", 0.05, 240); },
  plop() { tone(320, 0.18, "sine", 0.16, 90); noise(0.15, 0.1, 900); },
  nibble() { tone(520, 0.09, "sine", 0.08, 380); },
  strike() { noise(0.4, 0.3, 1400); tone(180, 0.35, "triangle", 0.2, 70); },
  hook() { tone(880, 0.14, "triangle", 0.16, 1320); },
  reel() { tone(1550, 0.04, "square", 0.03); },
  creak() { tone(120, 0.22, "sawtooth", 0.06, 90); },
  snap() { noise(0.2, 0.35, 3000); tone(1600, 0.3, "sawtooth", 0.12, 200); },
  landed() { [523, 659, 784, 1046].forEach((f, i) =>
    setTimeout(() => tone(f, 0.28, "triangle", 0.16), i * 110)); },
  coin() { tone(1320, 0.12, "square", 0.08, 1760); },
  buy() { tone(784, 0.15, "triangle", 0.14); setTimeout(() => tone(1175, 0.2, "triangle", 0.14), 90); },
  denied() { tone(196, 0.2, "square", 0.08, 147); },
};
