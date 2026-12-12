// audio.js — tiny WebAudio synth: card snaps, hits, coins. No files.
let ctx = null;
function ac() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } }
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}
function tone(freq, dur, type = "sine", gain = 0.12, slide = 0) {
  const a = ac(); if (!a) return;
  const o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.value = freq;
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), a.currentTime + dur);
  g.gain.setValueAtTime(gain, a.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + dur);
  o.connect(g).connect(a.destination);
  o.start(); o.stop(a.currentTime + dur);
}
export const sfx = {
  play: () => tone(660, 0.09, "triangle", 0.1, 240),
  hit: () => { tone(180, 0.14, "sawtooth", 0.14, -110); tone(90, 0.18, "square", 0.08, -40); },
  block: () => tone(320, 0.12, "triangle", 0.1, -60),
  hurt: () => tone(140, 0.22, "sawtooth", 0.16, -70),
  heal: () => { tone(523, 0.16, "sine", 0.1); setTimeout(() => tone(784, 0.2, "sine", 0.1), 90); },
  coin: () => { tone(988, 0.08, "square", 0.06); setTimeout(() => tone(1319, 0.14, "square", 0.06), 70); },
  turn: () => tone(440, 0.1, "triangle", 0.08, -120),
  win: () => [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.3, "triangle", 0.12), i * 140)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.35, "triangle", 0.12), i * 170)),
};
