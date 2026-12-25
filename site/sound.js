/* All sound is made here, live. Nothing is a recording, so there is nothing to license. */
window.soundscape = (ctx, dest) => {
  const g = (v, to) => { const n = ctx.createGain(); n.gain.value = v; n.connect(to); return n; };
  const filt = (type, f, q, to) => { const n = ctx.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; n.connect(to); return n; };
  const osc = (type, f, det, to) => { const n = ctx.createOscillator(); n.type = type; n.frequency.value = f; n.detune.value = det; n.connect(to); n.start(); return n; };
  const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -14; lim.ratio.value = 8; lim.attack.value = .004; lim.release.value = .3;
  const master = g(.62, dest); lim.connect(master);
  // a long, dark hall
  const len = 4.5 * ctx.sampleRate | 0, ir = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let lp = 0; for (let i = 0; i < len; i++) { const k = i / len; lp += ((Math.random() * 2 - 1) - lp) * (.5 - .42 * k); d[i] = lp * Math.pow(1 - k, 2.6); } }
  const hall = ctx.createConvolver(); hall.buffer = ir; hall.connect(g(.55, lim));
  const bus = g(1, lim), wet = g(1, hall);
  const noiseLen = 6 * ctx.sampleRate | 0, nb = ctx.createBuffer(2, noiseLen, ctx.sampleRate);
  for (let c = 0; c < 2; c++) { const d = nb.getChannelData(c); let b = 0; for (let i = 0; i < noiseLen; i++) { b = b * .985 + (Math.random() * 2 - 1) * .13; d[i] = b; } }
  const noise = to => { const n = ctx.createBufferSource(); n.buffer = nb; n.loop = true; n.connect(to); n.start(0, Math.random() * 5); return n; };
  const lfo = (f, amt, param) => { const o = ctx.createOscillator(), a = ctx.createGain(); o.frequency.value = f; a.gain.value = amt; o.connect(a); a.connect(param); o.start(); };

  // the black hole: a deep beating rumble
  const hole = g(0, bus), hf = filt('lowpass', 170, .8, hole);
  hole.connect(g(.35, wet));
  osc('sine', 36.7, 0, g(.62, hf)); osc('sine', 37.35, 0, g(.5, hf)); osc('triangle', 73.4, 5, g(.30, hf)); osc('sawtooth', 55, -7, g(.10, hf)); osc('triangle', 110, 4, g(.09, hf)); noise(filt('lowpass', 90, 1, g(1.1, hf)));
  lfo(.09, 45, hf.frequency);
  // the galaxy: a slow open chord
  const pad = g(0, wet), pf = filt('lowpass', 1500, .4, pad); pad.connect(g(.35, bus));
  [[146.83, .20], [220, .17], [329.63, .11], [369.99, .09], [440, .07], [659.26, .035]].forEach(([f, v], i) => { const n = g(v, pf); osc('triangle', f, -6, g(.5, n)); osc('sine', f, 6, g(.6, n)); lfo(.05 + i * .023, v * .55, n.gain); });
  // moving: wind that follows the scroll
  const wind = g(0, bus), wf = filt('bandpass', 400, .9, wind); wind.connect(g(.5, wet)); noise(g(2.4, wf));
  // the engine at 1 g
  const eng = g(0, bus), ef = filt('lowpass', 200, 2, eng); eng.connect(g(.25, wet));
  const e1 = osc('sawtooth', 49, 0, g(.22, ef)), e2 = osc('sawtooth', 49, 11, g(.20, ef)), e3 = osc('sine', 24.5, 0, g(.5, ef)); noise(g(.5, ef));

  const to = (p, v, t) => p.setTargetAtTime(v, ctx.currentTime, t);
  const env = (n, a, peak, d) => { const t = ctx.currentTime; n.gain.setValueAtTime(.0001, t); n.gain.exponentialRampToValueAtTime(peak, t + a); n.gain.exponentialRampToValueAtTime(.0001, t + a + d); };
  return { master,
    /* near 0..1, galaxy 0..1, move 0..1, w = rapidity 0..11.5, fly 0..1 */
    set(s) {
      to(hole.gain, s.near * .2, .25); to(hf.frequency, 110 + 150 * s.near, .3);
      to(pad.gain, s.galaxy * .75, .6); to(pf.frequency, 500 + 1900 * s.galaxy, .5);
      to(wind.gain, Math.min(1, s.move) * .26, .12); to(wf.frequency, 260 + 1500 * Math.min(1, s.move), .18);
      to(eng.gain, s.fly * .19, .2); const k = Math.min(1, s.w / 9); to(ef.frequency, 130 + 1100 * k * k, .2);
      for (const [o, f] of [[e1, 49], [e2, 49], [e3, 24.5]]) to(o.frequency, f * (1 + 1.25 * k), .2);
    },
    boom() { const n = g(0, bus); n.connect(g(.8, wet)); const o = osc('sine', 82, 0, n), t = ctx.currentTime; o.frequency.setValueAtTime(82, t); o.frequency.exponentialRampToValueAtTime(27, t + 1.1); env(n, .012, .42, 2.6); o.stop(t + 3); },
    scratch(d = .5) { const n = g(0, bus), f = filt('bandpass', 2600, 1.6, n), t = ctx.currentTime, s = noise(g(5, f)); n.connect(g(.2, wet)); f.frequency.setValueAtTime(1900, t); f.frequency.linearRampToValueAtTime(3600, t + d * .55); f.frequency.linearRampToValueAtTime(2300, t + d); env(n, .03, .3, d); s.stop(t + d + .2); },
    tick() { const n = g(0, bus), o = osc('sine', 196, 0, n), t = ctx.currentTime; n.connect(g(.5, wet)); o.frequency.exponentialRampToValueAtTime(110, t + .08); env(n, .004, .13, .13); o.stop(t + .3); },
    ping(f) { const n = g(0, wet), o = osc('sine', f, 0, n), t = ctx.currentTime; n.connect(g(.4, bus)); env(n, .006, .16, .5); o.stop(t + .7); }
  };
};
