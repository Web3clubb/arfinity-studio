// Tiny generative score + UI sounds (Web Audio, no files). Starts only after a tap.
let ctx = null;
let master = null;
let bed = null;
let enabled = false;
let noiseBuf = null;
let beatTimer = 0;
let energy = 0.6;

function ensure() {
  if (ctx) return;
  const AC = window.AudioContext || window.webkitAudioContext;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0;
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -14;
  comp.ratio.value = 4;
  master.connect(comp).connect(ctx.destination);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}

function env(g, t, a, peak, rel) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t + a + rel);
}

function startBed() {
  if (bed) return;
  const t = ctx.currentTime;
  const out = ctx.createGain();
  out.gain.value = 0.0001;
  out.gain.exponentialRampToValueAtTime(0.32, t + 2);
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 380;
  lp.Q.value = 6;
  const lfo = ctx.createOscillator();
  const lfoG = ctx.createGain();
  lfo.frequency.value = 0.07;
  lfoG.gain.value = 180;
  lfo.connect(lfoG).connect(lp.frequency);
  const oscs = [55, 55.35, 82.4, 27.5].map((f, i) => {
    const o = ctx.createOscillator();
    o.type = i === 3 ? 'sine' : 'sawtooth';
    o.frequency.value = f;
    const g = ctx.createGain();
    g.gain.value = i === 3 ? 0.5 : 0.16;
    o.connect(g).connect(lp);
    o.start();
    return o;
  });
  lfo.start();
  lp.connect(out).connect(master);
  bed = { out, lp, oscs, lfo };

  // soft heartbeat pulse at 96bpm
  const beat = 60 / 96;
  let next = ctx.currentTime + 0.1;
  beatTimer = setInterval(() => {
    while (next < ctx.currentTime + 0.25) {
      kick(next, 0.22 * energy);
      next += beat;
    }
  }, 90);
}

function stopBed() {
  if (!bed) return;
  const t = ctx.currentTime;
  bed.out.gain.cancelScheduledValues(t);
  bed.out.gain.setValueAtTime(bed.out.gain.value, t);
  bed.out.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
  const b = bed;
  setTimeout(() => { b.oscs.forEach((o) => o.stop()); b.lfo.stop(); }, 800);
  bed = null;
  clearInterval(beatTimer);
}

function kick(t, vol) {
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.frequency.setValueAtTime(110, t);
  o.frequency.exponentialRampToValueAtTime(38, t + 0.22);
  env(g, t, 0.004, Math.max(0.0002, vol), 0.3);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + 0.4);
}

function noise(t, dur, f0, f1, vol, type = 'bandpass') {
  const src = ctx.createBufferSource();
  src.buffer = noiseBuf;
  const f = ctx.createBiquadFilter();
  f.type = type;
  f.Q.value = 1.2;
  f.frequency.setValueAtTime(f0, t);
  f.frequency.exponentialRampToValueAtTime(f1, t + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + dur * 0.6);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(g).connect(master);
  src.start(t);
  src.stop(t + dur + 0.05);
}

function tone(t, freq, dur, vol, type = 'sine') {
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.value = freq;
  env(g, t, 0.005, vol, dur);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + dur + 0.05);
}

export const audio = {
  get on() { return enabled; },
  async enable() {
    try {
      ensure();
      await ctx.resume();
      enabled = true;
      const t = ctx.currentTime;
      master.gain.cancelScheduledValues(t);
      master.gain.setValueAtTime(master.gain.value, t);
      master.gain.linearRampToValueAtTime(0.85, t + 0.3);
      startBed();
      return true;
    } catch (e) {
      enabled = false;
      return false;
    }
  },
  disable() {
    if (!ctx) return;
    enabled = false;
    const t = ctx.currentTime;
    master.gain.cancelScheduledValues(t);
    master.gain.setValueAtTime(master.gain.value, t);
    master.gain.linearRampToValueAtTime(0, t + 0.25);
    stopBed();
  },
  setEnergy(x) {
    energy = x;
    if (bed && ctx) bed.lp.frequency.setTargetAtTime(220 + 520 * x, ctx.currentTime, 0.6);
  },
  hit(kind) {
    if (!enabled || !ctx) return;
    const t = ctx.currentTime + 0.01;
    switch (kind) {
      case 'whoosh': noise(t, 0.7, 300, 4200, 0.35); break;
      case 'riser': noise(t, 2.2, 200, 7000, 0.22, 'highpass'); break;
      case 'boom': kick(t, 0.9); noise(t, 0.9, 900, 120, 0.25, 'lowpass'); break;
      case 'tick': tone(t, 1320, 0.06, 0.12, 'triangle'); break;
      case 'select': tone(t, 660, 0.09, 0.14, 'triangle'); tone(t + 0.05, 990, 0.12, 0.1, 'triangle'); break;
      case 'chime': [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(t + i * 0.07, f, 0.9, 0.13)); break;
      default: break;
    }
  },
};
