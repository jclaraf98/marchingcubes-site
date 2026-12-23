// Runs the timeline animation and the film on the home page.
class Base {
constructor() { this.state = {}; }
setState(s) { Object.assign(this.state, s); const b = document.getElementById('timeline-toggle'); if (b) b.textContent = this.renderVals().label; }
}
class Component extends Base {
constructor(props) {
super(props);
this.state = { paused: false, still: false };
this.track = (el) => { this.el = el; };
this.film = (el) => { this.v = el; };
this.toggle = () => {
if (this.state.still) { this.setState({ still: false, paused: false }); this.paused = false; this.forced = true; this.t = 0; this.start(); return; }
const paused = this.paused = !this.paused;
this.setState({ paused });
if (paused) this.stop(); else this.start();
};
this.frame = (now) => {
if (!this.el) return;
this.t += Math.min(50, now - (this.last || now));
this.last = now;
this.draw();
this.raf = requestAnimationFrame(this.frame);
};
}
componentDidMount() {
if (this.v) {
const v = this.v, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
let seen = false, held = false, touched = 0;
v.muted = v.defaultMuted = true;
v.playsInline = true;
['muted', 'playsinline'].forEach((a) => v.setAttribute(a, ''));
const go = () => { if (seen && !held && !calm && v.paused) { const p = v.play(); if (p) p.catch(() => {}); } };
// only a pause the visitor makes themselves keeps it stopped
['pointerdown', 'keydown'].forEach((e) => v.addEventListener(e, () => { touched = Date.now(); }));
v.addEventListener('pause', () => { held = seen && Date.now() - touched < 1000; if (!held) setTimeout(go, 200); });
v.addEventListener('play', () => { held = false; });
v.addEventListener('canplay', go);
this.wake = go;
['pointerdown', 'scroll', 'focus'].forEach((e) => addEventListener(e, go, { passive: true, capture: true }));
document.addEventListener('visibilitychange', go);
if (!calm) { v.autoplay = true; v.preload = 'auto'; v.load(); }
this.vio = new IntersectionObserver((es) => { seen = es[es.length - 1].isIntersecting; if (seen) go(); else v.pause(); }, { threshold: 0.1 });
this.vio.observe(v);
}
this.t = 0;
this.mq = matchMedia('(prefers-reduced-motion: reduce)');
this.onMq = () => {
if (this.mq.matches && !this.forced) { this.stop(); if (this.el) this.el.classList.remove('play'); this.rest(); this.setState({ still: true }); }
else { this.setState({ still: false }); if (this.seen) this.start(); }
};
this.mq.addEventListener('change', this.onMq);
this.io = new IntersectionObserver((es) => {
this.seen = es[es.length - 1].isIntersecting;
if (this.seen) this.start(); else this.stop();
}, { threshold: 0.15 });
if (this.el) this.io.observe(this.el);
if (this.mq.matches) this.onMq();
}
componentWillUnmount() { this.stop(); if (this.vio) { this.vio.disconnect(); ['pointerdown', 'scroll', 'focus'].forEach((e) => removeEventListener(e, this.wake, { capture: true })); document.removeEventListener('visibilitychange', this.wake); } if (this.io) this.io.disconnect(); if (this.mq) this.mq.removeEventListener('change', this.onMq); }
start() {
if (this.raf || !this.el || !this.seen || this.paused || this.mq.matches && !this.forced) return;
this.el.classList.add('play');
this.last = 0;
this.raf = requestAnimationFrame(this.frame);
}
stop() { cancelAnimationFrame(this.raf); this.raf = 0; }
rest() { const f = this.el && this.el.querySelector('.fill'); if (f) { f.style.width = '100%'; f.style.height = '100%'; } }
draw() {
const el = this.el, S = 30, steps = [...el.querySelectorAll('.step')], cube = el.querySelector('.cube-run'), fill = el.querySelector('.fill'), rail = el.querySelector('.rail');
const down = rail.offsetHeight > rail.offsetWidth;
const at = steps.map((s) => down ? s.offsetTop + 13 : s.offsetLeft + 8);
// each step: roll in, then wait there (longest on the live day)
const roll = 1000, wait = [900, 900, 900, 900, 2200, 900, 3200];
let t = this.t, i = 0;
const total = wait.reduce((a, w) => a + w + roll, 0);
if (t > total) { this.t = t = 0; }
while (i < steps.length - 1 && t > roll + wait[i]) { t -= roll + wait[i]; i++; }
const from = i ? at[i - 1] : at[0] - (down ? 0 : 0), dist = at[i] - from;
const turns = Math.max(1, Math.round(Math.abs(dist) / S)), k = Math.min(1, t / roll) * turns;
let q = Math.min(turns - 1, Math.floor(k)), f = Math.min(1, k - q);
if (!dist) { q = 0; f = 0; }
f = f * f * (3 - 2 * f);
const pos = from + dist * (q + f) / turns, ang = (q + f) * 90;
const lift = S / Math.SQRT2 * Math.sin((45 + f * 90) * Math.PI / 180);
if (down) { const x = rail.offsetLeft - lift; cube.style.transform = `translate(${x - S / 2}px,${pos - S / 2}px) rotate(${-ang}deg)`; fill.style.width = '100%'; fill.style.height = Math.max(0, pos) + 'px'; }
else { const y = rail.offsetTop - lift; cube.style.transform = `translate(${pos - S / 2}px,${y - S / 2}px) rotate(${ang}deg)`; fill.style.height = '100%'; fill.style.width = (i === steps.length - 1 && t > roll ? Math.min(rail.offsetWidth, pos + (t - roll) * .3) : pos) + 'px'; }
const there = t >= roll * .8 || i === 0;
cube.style.background = i > 4 || i === 4 && there ? '#f4f7f3' : '#b3bfc0';
steps.forEach((s, n) => s.classList.toggle('on', n < i || n === i && there));
}
renderVals() {
return { film: this.film, yes: true, track: this.track, toggle: this.toggle, label: this.state.still ? 'Play timeline' : this.state.paused ? 'Play' : 'Pause' };
}
}
const home = new Component();
home.film(document.getElementById('film'));
home.track(document.getElementById('timeline'));
document.getElementById('timeline-toggle').addEventListener('click', home.toggle);
home.componentDidMount();
