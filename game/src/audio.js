// Procedural WebAudio: a low house-drone, heartbeat that follows dread,
// soft footsteps, pickup chimes and a sting when a haunt is close. No files.
let ctx = null, master = null, droneNodes = null;
export let muted = false;

export function initAudio() {
  if (ctx) { if (ctx.state === "suspended") ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
    const osc = ctx.createOscillator(), osc2 = ctx.createOscillator(), g = ctx.createGain();
    osc.type = "sine"; osc.frequency.value = 55;
    osc2.type = "triangle"; osc2.frequency.value = 55 * 1.5 + 0.7;
    g.gain.value = 0.045;
    const lfo = ctx.createOscillator(), lg = ctx.createGain();
    lfo.frequency.value = 0.07; lg.gain.value = 0.02;
    lfo.connect(lg); lg.connect(g.gain);
    osc.connect(g); osc2.connect(g); g.connect(master);
    osc.start(); osc2.start(); lfo.start();
    droneNodes = { osc, osc2, g };
  } catch { ctx = null; }
}

export function setMuted(m) {
  muted = m;
  if (master) master.gain.value = m ? 0 : 0.5;
}

function tone(freq, dur, type = "sine", vol = 0.12, slide = 0) {
  if (!ctx || muted) return;
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq + slide), t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02);
}

export const sfx = {
  pickup() { tone(880, 0.18, "sine", 0.1); setTimeout(() => tone(1318, 0.24, "sine", 0.09), 70); },
  sigil() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.4, "triangle", 0.11), i * 95)); },
  hurt() { tone(140, 0.35, "sawtooth", 0.16, -70); },
  sting() { tone(1174, 0.7, "sawtooth", 0.05, -500); tone(1244, 0.7, "sawtooth", 0.045, -520); },
  heartbeat(intensity) { tone(52, 0.16, "sine", 0.16 + intensity * 0.2); setTimeout(() => tone(46, 0.13, "sine", 0.1 + intensity * 0.14), 150); },
  step(sprint) { tone(sprint ? 82 : 68, 0.07, "triangle", sprint ? 0.05 : 0.028, -18); },
  door() { tone(196, 0.5, "triangle", 0.08, -60); },
  bell() { tone(659, 1.4, "sine", 0.09); tone(1318, 0.9, "sine", 0.03); },
  salt() { tone(1567, 0.3, "sine", 0.07, 300); },
  death() { tone(220, 2.2, "sawtooth", 0.12, -180); tone(110, 2.6, "sine", 0.16, -60); },
  dawn() { [392, 523, 659, 784].forEach((f, i) => setTimeout(() => tone(f, 0.9, "triangle", 0.1), i * 160)); },
};
