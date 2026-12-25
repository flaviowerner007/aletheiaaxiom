{
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches || !window.gsap || !window.ScrollTrigger;
const root = document.documentElement;
root.classList.toggle('still', calm);

/* ---------- The flight: constant 1 g, flip halfway, stop on the far side ---------- */
const G = 1.0323;                 // 1 g in light-years per year squared
const L = 1 / G;                  // c squared over g, in light-years
const DIST = 100000;              // width of the Milky Way, in light-years
const HALF = Math.acosh(1 + DIST / 2 / L) / G; // ship years to the midpoint
function trip(p) {                // p = 0..1 along the scroll
  const back = p > .5, q = (back ? 1 - p : p) * 2;
  const tau = HALF * Math.pow(q, 3), w = G * tau; // w = rapidity
  const d = L * (Math.cosh(w) - 1), t = L * Math.sinh(w), T = 2 * L * Math.sinh(G * HALF);
  return { w, ship: back ? 2 * HALF - tau : tau, dist: back ? DIST - d : d, earth: back ? T - t : t };
}
const int = n => Math.round(n).toLocaleString('en-US');
const num = n => n < 1 ? n.toFixed(2) : n < 10 ? n.toFixed(1) : int(n);
function speed(w) {
  const gap = 200 * Math.exp(-2 * w) / (1 + Math.exp(-2 * w)); // percent short of light speed
  if (gap >= 100) return '0%';
  const digits = Math.min(8, Math.max(0, Math.ceil(-Math.log10(gap))));
  return (100 - gap).toFixed(digits) + '%';
}

const cv = $('#sky'), space = window.spaceEngine && spaceEngine(cv, () => { if (calm) still(); });
if (!space) cv.remove();
const lerp = (a, b, t) => a + (b - a) * t, ease = (x, a, b) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };

const st = { p: 0 }, dot = $('#dot'), out = { ship: $('#o-ship'), earth: $('#o-earth'), speed: $('#o-speed'), dist: $('#o-dist') };
function readout(p) {
  const t = trip(p);
  out.ship.textContent = t.ship.toFixed(1) + ' years';
  out.earth.textContent = num(t.earth) + ' years';
  out.speed.textContent = speed(t.w);
  out.dist.textContent = num(t.dist) + ' ly';
  const turn = ease(p, .505, .60);
  dot.style.opacity = turn < 1 && p < .60 ? Math.max(0, Math.min(1, (t.w - 2.4) / 2.5)) : 0;
  dot.style.transform = `translate(calc(-50% + ${(turn * 75).toFixed(2)}vw),-50%) scale(${(1.25 - Math.min(t.w, 11.5) / 14).toFixed(3)})`;
  return t;
}
/* ---------- Camera ---------- */
/* s counts powers of ten, from 210 million km to 50,000 light-years. in: the arrival on load. end: the finale */
const END = 9.352, KM = 2.1e8, LY = 9.4607e12, cam = { s: 0, in: 1, flood: 0 }, fin = { a: 0 }, ptr = { x: 0, y: 0, tx: 0, ty: 0 };
const paper = $('#newest').classList.contains('paper');
addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { ptr.tx = e.clientX / innerWidth - .5; ptr.ty = e.clientY / innerHeight - .5; } }, { passive: true });
function shot(p) {
  const asp = innerWidth / innerHeight, tall = asp < 1, s = cam.s, t = trip(p), back = p > .5, half = DIST / 2, left = Math.abs(half - t.dist) / half, i = cam.in, side = ease(s, 6.5, END) * (1 - ease(t.w, .3, 2.4)), k = 1 - ease(s, .2, 3.4), g = ease(s, 1, END);
  return { logD: 1.217 + s + .62 * i + Math.log10(Math.max(.02, left)), side: t.dist > half ? -1 : 1, back, W: back ? -t.w : t.w, w: t.w,
    inc: lerp(.125, .88, ease(s, 1, 8.4)) + ptr.y * .15 + .55 * i * i, spin: ptr.x * .5 + g * 1.5 + p * .25 - i * 1.5, tilt: lerp(tall ? -.34 : -.21, -.30, g) - i * .25,
    K: lerp(tall ? .62 + .1 * asp : Math.min(1.04, .4 + .38 * asp), .33 * Math.max(1, asp) * (tall ? 1.05 : 1), ease(s, 7.2, END)),
    x: (tall ? .06 : .235 * asp) * k + (asp > 1.25 ? .17 * asp : 0) * side, y: .19 * k - (tall ? .04 : .02) * side,
    bg: 1 - ease(s, .1, .9), hole: 1 - ease(s, 1.85, 2.15), core: ease(s, 1.3, 2.1) * (back ? .3 : 1) * (1 - .75 * ease(s, 8, END)), haze: ease(s, 1.2, 4) * (1 - ease(s, 8.2, END)),
    gain: Math.pow(ease(s, 7.4, 8.7), 1.6) * lerp(.42, 1.2, ease(s, 8.3, END)), near: 1 - ease(s, 8.5, 9.25), stars: 1 - .88 * ease(s, 7.6, END),
    bloom: lerp(.065, .085, ease(s, 7, END)), expo: 1.05 * (1 - i * i), flood: paper ? cam.flood : 0, floodC: [.965, .804, .573] };
}
function finale() {
  const tall = innerWidth < innerHeight, a = fin.a;
  return { logD: Math.log10(36 - 23 * a), side: 1, back: false, W: 0, w: 0, inc: 1.02 - .5 * a + ptr.y * .12, spin: 1.2 + ptr.x * .4 - a * .7, tilt: .12, K: tall ? 1.02 : 1.9, x: 0, y: 0, bg: 1, hole: 1, core: 0, haze: 0, gain: 0, near: 0, stars: 1, bloom: .06, expo: .95, flood: 0, floodC: [0, 0, 0] };
}
const far10 = $('#o-far'), say = n => n < 1e9 ? int(n / 1e6) + ' million km' : n < 1e12 ? num(n / 1e9) + ' billion km' : n < LY * .1 ? num(n / 1e12) + ' trillion km'
  : n / LY < 10 ? (n / LY).toFixed(1) + ' light-years' : int(+(n / LY).toPrecision(2)) + ' light-years';
const farOut = () => { far10.textContent = say(KM * Math.pow(10, cam.s)); };
function still() { if (space && space.ready(true)) { space.size(); cam.in = 0; const o = shot(0); space.draw({ ...o, logD0: o.logD, W0: 0, x0: o.x, y0: o.y, moving: false, speed: 0 }, 9000); } }
let snd = null, flipped = false, endOn = false, seen = true, last = 0, trail = null, begun = false;
new IntersectionObserver(e => { seen = e[0].isIntersecting; if (!seen && snd) quiet(); }).observe($('.stage'));
const quiet = () => snd.set({ near: 0, galaxy: .14, move: 0, w: 0, fly: 0 });
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(60, now - last) / 1000; last = now;
  if (!(seen || endOn) || document.hidden || !space || !space.ready()) return;
  if (!begun) { begun = true; cv.style.opacity = 1; gsap.to(cam, { in: 0, duration: scrollY > innerHeight * .5 ? .01 : 3.2, ease: 'power3.out' }); }
  const f = 1 - Math.exp(-dt * 5); ptr.x += (ptr.tx - ptr.x) * f; ptr.y += (ptr.ty - ptr.y) * f;
  const o = endOn ? finale() : shot(st.p);
  if (!trail || Math.abs(o.W - trail.W) > 9) trail = { logD: o.logD, W: o.W, x: o.x, y: o.y };
  const g = 1 - Math.exp(-dt * 11); for (const k in trail) trail[k] += (o[k] - trail[k]) * g; // a shutter that stays open for about a tenth of a second
  const dz = Math.abs(o.logD - trail.logD), dw = Math.abs(o.W - trail.W), cut = (a, b, m) => a + Math.max(-m, Math.min(m, b - a));
  space.draw({ ...o, logD0: cut(o.logD, trail.logD, .5), W0: cut(o.W, trail.W, 1), x0: trail.x, y0: trail.y, moving: dz + dw > .002, speed: Math.min(1, dz * 2 + dw * .8) }, now);
  if (!snd) return;
  if (endOn) return snd.set({ near: .25 + .75 * fin.a, galaxy: 0, move: 0, w: 0, fly: 0 });
  const p = st.p; snd.set({ near: 1 - ease(cam.s, .2, 4), galaxy: ease(cam.s, 6.5, END) * (p > .5 ? 1 - ease(o.w, .5, 4) : 1 - .85 * ease(o.w, .5, 4)), move: Math.min(1, dz * 2.4 + dw * .7), w: o.w, fly: p > .004 && p < .5 ? .35 + .65 * ease(o.w, 0, 6) : p >= .5 && p < .996 ? .3 * ease(o.w, .2, 5) : 0 });
  if ((p > .505) !== flipped) { flipped = p > .505; snd.boom(); }
}
if (space) addEventListener('resize', () => { space.size(); if (calm) still(); });

if (calm) { still(); readout(1); cam.s = END; farOut(); cam.s = 0; }
else {
  gsap.registerPlugin(ScrollTrigger);
  readout(0); requestAnimationFrame(frame);
  // the wheel moves the page like something with weight; touch keeps its own momentum
  if (window.Lenis) { const lenis = new Lenis({ lerp: .075, wheelMultiplier: .95 }); lenis.on('scroll', ScrollTrigger.update); gsap.ticker.add(t => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0);
    $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => { const to = $(a.getAttribute('href')); if (!to) return; e.preventDefault(); lenis.scrollTo(to, { duration: 1.4, easing: x => 1 - Math.pow(1 - x, 4) }); to.tabIndex = -1; to.focus({ preventScroll: true }); })); }
  const tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: '#flight', start: 'top top', end: 'bottom bottom', scrub: .9 } });
  // timeline runs 0..104: zoom 1..34, flight 36..96, flood of light 99..104
  tl.to('.hero', { autoAlpha: 0, y: -90, filter: 'blur(14px)', duration: 7 }, 1).to('.top', { autoAlpha: 0, duration: 5 }, 1)
    .to(cam, { s: END, duration: 33, ease: 'sine.inOut', onUpdate: farOut }, 1)
    .to('.scale', { autoAlpha: 1, duration: 2 }, 6).to('.scale', { autoAlpha: 0, duration: 2 }, 33)
    .to('.panel', { opacity: 1, duration: 3 }, 35.5)
    .to(st, { p: .5, duration: 28, onUpdate: () => readout(st.p) }, 36)
    .to(st, { p: .7, duration: 5.5, onUpdate: () => readout(st.p) }, 64) // the dark stretch after turning round goes by quickly
    .to(st, { p: 1, duration: 26.5, onUpdate: () => readout(st.p) }, 69.5);
  $$('.cap').forEach(c => {
    const [a, b] = c.dataset.at.split(',').map(Number);
    tl.fromTo(c, { autoAlpha: 0, y: 34, filter: 'blur(12px)' }, { autoAlpha: 1, y: 0, filter: 'blur(0px)', duration: 2.6, ease: 'power2.out' }, a);
    tl.to(c, { autoAlpha: 0, y: -26, filter: 'blur(10px)', duration: 2, ease: 'power1.in' }, b);
  });
  tl.to('.panel', { opacity: 0, duration: 1.6 }, 98.4).to('.stage', { '--shade': 0, duration: 1.6 }, 98.4).to(cam, { flood: 1, duration: 5, ease: 'power1.in' }, 99);

  gsap.from('.hero .mark path', { strokeDashoffset: 1, duration: .9, delay: .5, ease: 'power2.inOut' });
  $$('.draw path').forEach(p => gsap.from(p, { strokeDashoffset: 1, ease: 'none', scrollTrigger: { trigger: p.closest('.mark'), start: 'top 82%', end: 'top 48%', scrub: .5 } }));
  gsap.fromTo('.dam .pic img', { scale: 1.16 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '.dam', start: 'top bottom', end: 'top top', scrub: true } });
  gsap.fromTo('.new .plate img', { rotate: -1.6, scale: .95 }, { rotate: 0, scale: 1, ease: 'none', scrollTrigger: { trigger: '.new .plate', start: 'top bottom', end: 'center center', scrub: true } });
  document.fonts?.ready.then(() => ScrollTrigger.refresh());
}

/* ---------- Pi on a sphere: circumference over distance across = pi * sin(a) / a ---------- */
const r = $('#size'), C = 300, S = 250, tilt = .5;
function globe() {
  const deg = +r.value, a = deg * Math.PI / 180, ratio = Math.PI * Math.sin(a) / a;
  // view the ball from above at a tilt; the pole leans towards the reader
  const spot = (th, ph) => { const x = Math.sin(th) * Math.cos(ph), y = Math.sin(th) * Math.sin(ph), z = Math.cos(th);
    return [C + S * x, C - S * (z * Math.cos(tilt) - y * Math.sin(tilt)), z * Math.sin(tilt) + y * Math.cos(tilt)]; };
  const line = (f, m) => { let d = '', pen = false, h = '', hp = false;
    for (let i = 0; i <= m; i++) { const [x, y, z] = f(i / m), s = x.toFixed(1) + ' ' + y.toFixed(1);
      if (z >= -.001) { d += (pen ? 'L' : 'M') + s; pen = true; hp = false; } else { h += (hp ? 'L' : 'M') + s; hp = true; pen = false; } }
    return [d, h]; };
  const ring = line(t => spot(a, t * 6.2832), 120), across = line(t => spot(Math.abs(t * 2 - 1) * a, t < .5 ? Math.PI : 0), 80);
  $('#ring').setAttribute('d', ring[0]); $('#ring2').setAttribute('d', ring[1]); $('#across').setAttribute('d', across[0]);
  $('#pi').textContent = ratio.toFixed(2);
  r.setAttribute('aria-valuetext', `pi is ${ratio.toFixed(2)}`);
  $('#say').textContent = deg < 12 ? 'A small circle hardly notices the curve. You get the number from school.'
    : deg < 85 ? 'The way across now has to climb over the ball, so it gets longer. The edge can’t keep up.'
    : 'You’ve reached the equator. The edge is only twice as long as the way across. Here, pi is 2.';
}
{ let g = ''; const p = (th, ph) => { const x = Math.sin(th) * Math.cos(ph), y = Math.sin(th) * Math.sin(ph), z = Math.cos(th);
    return [C + S * x, C - S * (z * Math.cos(tilt) - y * Math.sin(tilt)), z * Math.sin(tilt) + y * Math.cos(tilt)]; };
  const run = f => { let pen = false; for (let i = 0; i <= 72; i++) { const [x, y, z] = f(i / 72); if (z > 0) { g += (pen ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1); pen = true; } else pen = false; } };
  for (let i = 1; i < 12; i++) run(t => p(i * Math.PI / 12, t * 6.2832));
  for (let i = 0; i < 24; i++) run(t => p(t * Math.PI, i * Math.PI / 12));
  $('#net').setAttribute('d', g); }
r.addEventListener('input', globe); globe();

/* ---------- How far you have moved since the page opened ---------- */
const born = performance.now(), far = { you: [$('#k-you'), 369.8], sun: [$('#k-earth'), 29.78], light: [$('#k-light'), 299792.458] };
let mv = false;
new IntersectionObserver(e => { mv = e[0].isIntersecting; }).observe($('.move'));
const tick = () => { if (mv) for (const k in far) far[k][0].textContent = int((performance.now() - born) / 1000 * far[k][1]); };
tick(); for (const k in far) far[k][0].textContent = '0';
if (calm) setInterval(tick, 1000); else gsap.ticker.add(tick);

/* ---------- Finale: the words sit inside the shadow ---------- */
// one canvas serves both places: it moves down here while the finale is on screen
if (space && !calm) {
  const home = cv.parentNode, before = cv.nextSibling, hold = $('.hold');
  new IntersectionObserver(e => { const now = e[e.length - 1].isIntersecting; if (now === endOn) return; endOn = now; trail = null; if (now) hold.prepend(cv); else { home.insertBefore(cv, before); snd && quiet(); } space.size(); }, { rootMargin: '60px' }).observe($('.end'));
}
if (!calm) gsap.to(fin, { a: 1, ease: 'none', scrollTrigger: { trigger: '.end', start: 'top bottom', end: 'bottom bottom', scrub: .8 } });
if (!calm) gsap.from('.in', { autoAlpha: 0, scale: .82, ease: 'power1.out', scrollTrigger: { trigger: '.end', start: '25% top', end: '46% top', scrub: .4 } });

/* ---------- Film stills lean towards the pointer ---------- */
if (!calm && matchMedia('(hover:hover)').matches) $$('.films a').forEach(a => {
  const s = $('.shot', a);
  a.addEventListener('pointermove', e => { const b = s.getBoundingClientRect(), x = (e.clientX - b.left) / b.width - .5, y = Math.max(-.5, Math.min(.5, (e.clientY - b.top) / b.height - .5));
    s.style.transform = `perspective(900px) rotateY(${x * 13}deg) rotateX(${-y * 11}deg) translateZ(14px)`; });
  a.addEventListener('pointerleave', () => { s.style.transform = ''; });
});

/* ---------- Sound: off until asked for ---------- */
const sb = $('#sound'); let ac = null, on = false, eng = null;
if (!(window.AudioContext || window.webkitAudioContext) || !window.soundscape) sb.remove();
sb.addEventListener('click', () => {
  on = !on; sb.setAttribute('aria-pressed', on); $('span', sb).textContent = on ? 'Sound on' : 'Sound off';
  if (on) {
    if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); eng = soundscape(ac, ac.destination); eng.master.gain.value = 0; }
    ac.resume(); snd = eng; flipped = st.p > .505; if (calm || !seen) quiet();
    eng.master.gain.cancelScheduledValues(ac.currentTime); eng.master.gain.setTargetAtTime(.62, ac.currentTime, .5);
  } else { eng.master.gain.cancelScheduledValues(ac.currentTime); eng.master.gain.setTargetAtTime(0, ac.currentTime, .12); snd = null; setTimeout(() => { if (!on) ac.suspend(); }, 900); }
});
document.addEventListener('visibilitychange', () => { if (ac) document.hidden ? ac.suspend() : on && ac.resume(); });
$$('.films a,.early a,.first a').forEach(a => a.addEventListener('pointerenter', e => { if (snd && e.pointerType === 'mouse') snd.tick(); }));
const inked = new WeakSet(), ink = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting && !inked.has(e.target)) { inked.add(e.target); if (snd && scrollY > innerHeight) snd.scratch(); } }), { rootMargin: '0px 0px -30% 0px' });
$$('.mark').forEach(m => ink.observe(m));
let lastPing = 0; r.addEventListener('input', () => { const n = performance.now(); if (snd && n - lastPing > 70) { lastPing = n; snd.ping(110 * Math.PI * 2 / (Math.PI * Math.sin(r.value * Math.PI / 180) / (r.value * Math.PI / 180)) ); } });
}
