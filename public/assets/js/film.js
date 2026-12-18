// Sanpeggio's Pizza logo animation. Deterministic: draw(t) paints the frame for time t (seconds).
// draw(t, { t: earlier, k }) blends the chefs, the pizza and the camera from an earlier moment into this one (k from 0 to 1):
// the app's opening uses it to go straight from the chefs arriving to the logo forming.
(function () {   // kept to itself: the page has its own globals
const W = 1280, H = 720, FPS = 24, DUR = 10;
const C = { red: '#E30613', green: '#17652D', cream: '#FFE9BD', ink: '#4D201C', white: '#FFFFFF', wall: '#FFF8EA', cheese: '#FFF3D2' };
const D = Math.PI / 180, TAU = Math.PI * 2;
let K2 = 0.64, OX = (W - 1610 * K2) / 2, OY = (H - 993 * K2) / 2;
let LAY = { kx: 1, cs: 1, pz: 1, st: 1, so: 0, pan: 720 }, VIEW = { s: 1, ox: 0, oy: 0 }, CSSV = { vw: 1280, vh: 720, dpr: 1 };
const fin = (x, y) => [OX + x * K2, OY + y * K2];
const mx = x => 640 + (x - 640) * LAY.kx;
const CT = 590;                                                            // counter top
const PIV = { L: [640, 566], M: [828, 566], R: [1075, 590] };
const HATP = { L: [585, 372], M: [852, 318], R: [1150, 418] };
const FEAT = { L: { brows: ['L-brow1', 'L-brow2'], eye: 'L-eye' }, M: { brows: ['M-brow1', 'M-brow2'], eye: 'M-eye' }, R: { brows: ['R-brow1', 'R-brow2'], eye: 'R-eye' } };
const ARMP = [914, 484];

// ---------------------------------------------------------------- maths
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const u = (t, a, b) => cl((t - a) / (b - a));
const mix = (a, b, k) => a + (b - a) * k;
const E = {
  lin: x => x, in: x => x * x * x, out: x => 1 - Math.pow(1 - x, 3), out4: x => 1 - Math.pow(1 - x, 4),
  io: x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2,
  back: x => 1 + 2.70158 * Math.pow(x - 1, 3) + 1.70158 * Math.pow(x - 1, 2),
  back2: x => 1 + 3.6 * Math.pow(x - 1, 3) + 2.6 * Math.pow(x - 1, 2),
  step: x => x < 1 ? 0 : 1,
};
function kf(t, keys) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    if (t <= keys[i][0]) { const [t0, v0] = keys[i - 1], [t1, v1, e] = keys[i]; return mix(v0, v1, E[e || 'io'](u(t, t0, t1))); }
  }
  return keys[keys.length - 1][1];
}
const pulse = (t, t0, d) => { const x = (t - t0) / d; return x < 0 || x > 1 ? 0 : Math.sin(Math.PI * x); };
const wob = (t, t0, f, damp, amp = 1) => t < t0 ? 0 : amp * Math.exp(-damp * (t - t0)) * Math.sin(TAU * f * (t - t0));
const hold = (t, a, b, r = .08) => u(t, a, a + r) * (1 - u(t, b, b + r));
function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let x = Math.imul(a ^ a >>> 15, 1 | a); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; }; }

// ---------------------------------------------------------------- assets
let SP = {}, IMG = {}, cv, ctx, SCALE = 1.5;
const load = src => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('image ' + src.slice(0, 60))); i.src = src; });
const svgURL = s => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s);

function pizzaSVG() {
  const r = 380; let g = '';
  g += `<circle r="${r}" fill="${C.cream}" stroke="${C.ink}" stroke-width="${r * .045}"/>`;
  g += `<circle r="${r * .8}" fill="${C.cheese}" stroke="${C.red}" stroke-width="${r * .075}"/>`;
  for (const [a, d] of [[20, .46], [95, .5], [160, .4], [215, .52], [285, .44], [335, .14]]) {
    const x = d * r * Math.cos(a * D), y = d * r * Math.sin(a * D);
    g += `<circle cx="${x}" cy="${y}" r="${r * .135}" fill="${C.red}" stroke="${C.ink}" stroke-width="${r * .028}"/><circle cx="${x - r * .04}" cy="${y - r * .04}" r="${r * .025}" fill="${C.ink}" opacity=".55"/>`;
  }
  for (const [a, d, tr] of [[55, .3, 30], [130, .58, -40], [250, .22, 80], [310, .6, 10]]) {
    const x = d * r * Math.cos(a * D), y = d * r * Math.sin(a * D), l = r * .16;
    g += `<path transform="translate(${x} ${y}) rotate(${tr})" d="M${-l} 0 Q0 ${-l * .9} ${l} 0 Q0 ${l * .9} ${-l} 0Z" fill="${C.green}" stroke="${C.ink}" stroke-width="${r * .02}"/>`;
  }
  for (const a of [40, 120, 200, 275, 330]) {
    g += `<path d="M${.88 * r * Math.cos(a * D)} ${.88 * r * Math.sin(a * D)} L${.95 * r * Math.cos((a + 9) * D)} ${.95 * r * Math.sin((a + 9) * D)}" stroke="${C.ink}" stroke-width="${r * .025}" stroke-linecap="round" opacity=".7"/>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="840" height="840" viewBox="-420 -420 840 840"><defs><filter id="k" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency="0.006" numOctaves="2" seed="7"/><feDisplacementMap in="SourceGraphic" scale="22" xChannelSelector="R" yChannelSelector="G"/></filter></defs><g filter="url(#k)">${g}</g></svg>`;
}
function cloudSVG(seed) {
  const w = 600, h = 300, cx = 400, cy = 250, R = rng(seed), cs = [];
  for (let i = 0; i < 15; i++) { const a = i / 15 * TAU; cs.push([cx + Math.cos(a) * w * .4, cy + Math.sin(a) * h * .36, (w + h) * .085 + R() * (w + h) * .035]); }
  for (let i = 0; i < 9; i++) cs.push([cx + (R() - .5) * w * .5, cy + (R() - .5) * h * .4, (w + h) * .13]);
  let g = cs.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" stroke="${C.ink}" stroke-width="9"/>`).join('');
  g += cs.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r - 1}" fill="#fff"/>`).join('');
  for (const [dx, dy, rr, a0] of [[-.2, -.05, .1, 200 + seed * 37], [.16, .1, .12, 20 + seed * 51], [-.02, .16, .08, 100 + seed * 23], [.22, -.14, .07, 300 + seed * 11]]) {
    const r0 = (w + h) * rr, x0 = cx + dx * w, y0 = cy + dy * h;
    g += `<path d="M${x0 + r0 * Math.cos(a0 * D)} ${y0 + r0 * Math.sin(a0 * D)} A${r0} ${r0} 0 1 1 ${x0 + r0 * Math.cos((a0 + 200) * D)} ${y0 + r0 * Math.sin((a0 + 200) * D)}" fill="none" stroke="${C.ink}" stroke-width="5" stroke-linecap="round" opacity=".5"/>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1000" viewBox="0 0 800 500"><defs><filter id="k" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency="0.018" numOctaves="2" seed="${seed}"/><feDisplacementMap in="SourceGraphic" scale="8" xChannelSelector="R" yChannelSelector="G"/></filter></defs><g filter="url(#k)">${g}</g></svg>`;
}
async function init(canvas, base = 'assets/', o = {}) {
  cv = canvas; ctx = cv.getContext('2d');
  SP = await (await fetch(base + 'sprites/sprites.json')).json();
  const names = Object.keys(SP).filter(k => !k.startsWith('_')), ext = o.ext || '.png';
  await Promise.all(names.map(async n => { IMG[n] = await load(`${base}sprites/${n}${ext}`); }));
  IMG.logo = await load(base + (o.logo || 'img/logo.png'));
  IMG.pizza = await load(svgURL(pizzaSVG()));
  IMG.cloud = await Promise.all([3, 5, 8].map(s => load(svgURL(cloudSVG(s)))));
}
// fit the stage to any viewport: wide screens see the full stage, phones get a tighter, taller staging
function resize(vw, vh, dpr = 1) {
  cv.width = Math.round(vw * dpr); cv.height = Math.round(vh * dpr);
  const k = cl((1.2 - vw / vh) / .6), Wv = mix(1280, 640, k);
  const s = k > 0 ? vw / Wv : Math.min(vw / 1280, vh / 720);
  LAY = { kx: mix(1, .5, k), cs: mix(1, .9, k), pz: mix(1, .8, k), st: mix(1, .42, k), pan: Math.max(720, (vh / s) * mix(.5, .62, k)) };
  LAY.so = 720 - LAY.pan;
  K2 = Math.min(.64, Wv * .94 / 1610); OX = (W - 1610 * K2) / 2; OY = (H - 993 * K2) / 2;
  FL = fin(...PIV.L); FM = fin(...PIV.M); FR = fin(...PIV.R); SIGN_C = fin(803.3, 739.3); SIGN_RX = 335 * K2; SIGN_RY = 173.5 * K2;
  const oy = mix((vh - 720 * s) / 2, vh * .74 - 590 * s, k);
  VIEW = { s: s * dpr, ox: (vw / 2 - 640 * s) * dpr, oy: oy * dpr }; CSSV = { vw, vh, dpr, s, ox: vw / 2 - 640 * s, oy };
}
const logoRect = () => ({ x: CSSV.ox + OX * CSSV.s, y: CSSV.oy + OY * CSSV.s, w: 1610 * K2 * CSSV.s, h: 993 * K2 * CSSV.s,
  ovalX: CSSV.ox + fin(804, 506.2)[0] * CSSV.s, ovalY: CSSV.oy + fin(804, 506.2)[1] * CSSV.s, ovalR: 393.7 * K2 * CSSV.s });

// ---------------------------------------------------------------- drawing helpers
const spr = (n, dx = 0, dy = 0) => { const m = SP[n]; ctx.drawImage(IMG[n], m.x + dx, m.y + dy, m.w, m.h); };
function chef(c, s) {
  if (!s.vis) return;
  const [px, py] = PIV[c];
  ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.rot * D); ctx.scale(s.s * s.sx, s.s * s.sy); ctx.translate(-px, -py);
  spr(c + '-base');
  for (const b of FEAT[c].brows) spr(b, 0, -s.brow);
  const e = SP[FEAT[c].eye], ex = e.x + e.w / 2, ey = e.y + e.h / 2;
  ctx.save(); ctx.translate(ex, ey); ctx.scale(1, s.eye); ctx.translate(-ex, -ey); spr(FEAT[c].eye); ctx.restore();
  if (c === 'M') { ctx.save(); ctx.translate(...ARMP); ctx.rotate(s.arm * D); ctx.translate(-ARMP[0], -ARMP[1]); spr('M-arm'); ctx.restore(); }
  const [hx, hy] = HATP[c];
  ctx.save(); ctx.translate(hx, hy + s.hatDy); ctx.rotate(s.hat * D); ctx.translate(-hx, -hy); spr(c + '-hat'); ctx.restore();
  ctx.restore();
}
function chefPt(c, s, lx, ly, arm = false) {
  let x = lx, y = ly;
  if (arm) { const a = s.arm * D, dx = x - ARMP[0], dy = y - ARMP[1]; x = ARMP[0] + dx * Math.cos(a) - dy * Math.sin(a); y = ARMP[1] + dx * Math.sin(a) + dy * Math.cos(a); }
  const [px, py] = PIV[c], dx = (x - px) * s.s * s.sx, dy = (y - py) * s.s * s.sy, r = s.rot * D;
  return [s.x + dx * Math.cos(r) - dy * Math.sin(r), s.y + dx * Math.sin(r) + dy * Math.cos(r)];
}
function centred(n, x, y, rot, sc, flip = 1, alpha = 1) {
  const m = SP[n]; ctx.save(); ctx.globalAlpha *= alpha; ctx.translate(x, y); ctx.rotate(rot * D); ctx.scale(sc * flip, sc); ctx.drawImage(IMG[n], -m.w / 2, -m.h / 2, m.w, m.h); ctx.restore();
}
function inkLine(pts, w = 5, a = .8) { ctx.save(); ctx.globalAlpha *= a; ctx.strokeStyle = C.ink; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke(); ctx.restore(); }
function puff(x, y, r, a = 1) {
  if (a <= 0 || r <= 0) return; ctx.save(); ctx.globalAlpha *= a; ctx.fillStyle = '#fff'; ctx.strokeStyle = C.ink; ctx.lineWidth = 3.5;
  for (const [dx, dy, k] of [[0, 0, 1], [1.05, .3, .62], [-.8, .35, .5]]) { ctx.beginPath(); ctx.arc(x + dx * r, y + dy * r, r * k, 0, TAU); ctx.fill(); ctx.stroke(); }
  ctx.beginPath(); ctx.arc(x, y, r - 1.5, 0, TAU); ctx.fill(); ctx.restore();
}
function leaf(x, y, rot, l = 20, a = 1) { ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y); ctx.rotate(rot * D); ctx.beginPath(); ctx.moveTo(-l, 0); ctx.quadraticCurveTo(0, -l * .9, l, 0); ctx.quadraticCurveTo(0, l * .9, -l, 0); ctx.closePath(); ctx.fillStyle = C.green; ctx.fill(); ctx.strokeStyle = C.ink; ctx.lineWidth = 3; ctx.stroke(); ctx.restore(); }
function pep(x, y, r = 16, a = 1) { ctx.save(); ctx.globalAlpha *= a; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = C.red; ctx.fill(); ctx.strokeStyle = C.ink; ctx.lineWidth = 3.5; ctx.stroke(); ctx.restore(); }
function star(x, y, r, rot = 0, a = 1) {
  if (r <= 0 || a <= 0) return; ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y); ctx.rotate(rot * D); ctx.beginPath();
  for (let i = 0; i < 8; i++) { const rr = i % 2 ? r * .28 : r, an = i * 45 * D; i ? ctx.lineTo(rr * Math.cos(an), rr * Math.sin(an)) : ctx.moveTo(rr, 0); }
  ctx.closePath(); ctx.fillStyle = '#fff'; ctx.fill(); ctx.strokeStyle = C.ink; ctx.lineWidth = 3; ctx.lineJoin = 'round'; ctx.stroke(); ctx.restore();
}
function rays(cx, cy, r0, r1, n, off, a = 1) {
  if (a <= 0 || r1 <= r0) return; ctx.save(); ctx.globalAlpha *= a; ctx.fillStyle = C.red; ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const p = (off + i * 360 / n) * D, q = (off + (i + .46) * 360 / n) * D;
    ctx.moveTo(cx + r0 * Math.cos(p), cy + r0 * Math.sin(p)); ctx.lineTo(cx + r1 * Math.cos(p), cy + r1 * Math.sin(p)); ctx.lineTo(cx + r1 * Math.cos(q), cy + r1 * Math.sin(q)); ctx.lineTo(cx + r0 * Math.cos(q), cy + r0 * Math.sin(q)); ctx.closePath();
  }
  ctx.fill(); ctx.restore();
}
function steam(x, y, h, t, a, n = 3, spread = 46) {
  if (a <= 0) return;
  for (let i = 0; i < n; i++) {
    const bx = x + (i - (n - 1) / 2) * spread, hh = h * (1 - .18 * Math.abs(i - (n - 1) / 2));
    for (let sgm = 0; sgm < 4; sgm++) {
      const pts = [];
      for (let k = 0; k <= 6; k++) { const f = (sgm + k / 6) / 4, yy = y - hh * f; pts.push([bx + Math.sin(f * 7.5 - t * 5.5 + i * 1.7) * (5 + 13 * f), yy]); }
      inkLine(pts, 5, a * .5 * (1 - (sgm + .5) / 4.4));
    }
  }
}
function ellipsePath(cx, cy, rx, ry) { ctx.ellipse(cx, cy, rx, ry, 0, 0, TAU); }

// ---------------------------------------------------------------- performances
const T = { fin: 7.80 };          // moment everyone is in their logo place
let FL = fin(...PIV.L), FM = fin(...PIV.M), FR = fin(...PIV.R);

function stateL(t) {
  const s = { vis: t >= .1 && !(t > 4.24 && t < 5.05), sx: 1, sy: 1, eye: 1 };
  s.x = kf(t, [[.15, -260], [.60, 325, 'out'], [3.20, 325], [3.32, 305, 'out'], [3.50, 310], [3.62, 322, 'out'], [3.80, 315], [3.92, 285, 'out'], [4.10, 288], [4.19, 500, 'in'], [5.05, 500], [5.05, 440, 'step'], [5.18, 352, 'back'], [5.70, 352], [5.70, 300, 'step'], [7.00, 300]]);
  s.y = kf(t, [[0, 574], [5.05, 574], [5.05, 545, 'step'], [5.18, 512, 'back'], [5.70, 512], [5.70, 574, 'step'], [7.00, 574]]);
  s.rot = kf(t, [[.15, 26], [.60, 10, 'out'], [1.00, 10], [1.12, 13], [1.40, 13], [1.50, 6, 'out'], [1.80, 7], [1.98, 13], [2.02, 13], [2.13, -3, 'out'], [2.60, 15], [3.20, 15], [3.32, -8, 'out'], [3.50, -5], [3.62, 1, 'out'], [3.80, -4], [3.92, -16, 'out'], [4.10, -13], [4.19, 22, 'in'], [5.05, 22], [5.05, -18, 'step'], [5.18, -40, 'back'], [5.70, -40], [5.70, -5, 'step'], [6.50, -5], [6.58, 9, 'out'], [6.70, 9], [6.80, 13], [7.00, 11], [T.fin, 0]]);
  s.s = kf(t, [[0, 1.05], [5.05, 1.05], [5.05, .98, 'step'], [5.70, .98], [5.70, 1.05, 'step'], [7.00, 1.05]]);
  s.sx = 1 + .2 * (1 - E.out(u(t, .15, .55))) * (t < .7 ? 1 : 0) + .05 * (pulse(t, 3.20, .16) + pulse(t, 3.80, .16));
  s.sy = 1 - .08 * pulse(t, .57, .15) + wob(t, .72, 5, 9, .025) - .07 * pulse(t, 6.50, .14) - .05 * pulse(t, 2.03, .12);
  s.y += -6 * (pulse(t, 6.72, .09) + pulse(t, 6.82, .09) + pulse(t, 6.92, .09)) + 4 * (pulse(t, .70, .1) + pulse(t, .88, .1)) - 12 * pulse(t, 6.34, .2);
  s.rot += 3 * (pulse(t, .70, .1) + pulse(t, .88, .1));
  s.hat = kf(t, [[.15, -16], [.55, -16], [.68, 12, 'out'], [.82, -5], [.95, 0], [10, 0]]) + wob(t, 2.03, 4, 7, 9) + wob(t, 3.22, 4, 7, 10) + wob(t, 3.52, 4, 7, -8) + wob(t, 3.82, 4, 7, 14) + wob(t, 5.07, 4, 6, 16) + wob(t, 6.50, 4, 8, 8);
  s.hatDy = 0;
  s.brow = 3 * (pulse(t, .70, .12) + pulse(t, .88, .12)) + 4 * hold(t, 1.0, 1.3) + 6 * hold(t, 1.62, 1.85) + 7 * hold(t, 2.02, 2.7, .06) + 3 * hold(t, 2.76, 3.1) - 2 * hold(t, 3.2, 4.1) + 7 * hold(t, 5.05, 5.7) + 6 * hold(t, 5.7, 6.5) + 5 * hold(t, 6.68, 7.05);
  s.eye = 1 - .88 * (pulse(t, 1.28, .12) + pulse(t, 2.88, .12) + pulse(t, 6.62, .1));
  const fb = E.io(u(t, 7.0, T.fin)); s.x = mix(mx(s.x), FL[0], fb); s.y = mix(s.y, FL[1], fb); s.s = mix(s.s * LAY.cs, K2, fb);
  return s;
}
function stateR(t) {
  const s = { vis: t >= 1.05 && !(t > 4.24 && t < 5.05), sx: 1, sy: 1, eye: 1 };
  s.x = kf(t, [[1.10, 1560], [1.36, 945, 'out4'], [1.50, 975], [3.20, 975], [3.32, 962, 'out'], [3.50, 968], [3.62, 998, 'out'], [3.80, 992], [3.92, 1015, 'out'], [4.10, 1012], [4.19, 790, 'in'], [5.05, 790], [5.05, 850, 'step'], [5.18, 934, 'back'], [5.70, 934], [5.70, 1002, 'step'], [7.00, 1002]]);
  s.y = kf(t, [[0, 578], [5.05, 578], [5.05, 565, 'step'], [5.18, 536, 'back'], [5.70, 536], [5.70, 578, 'step'], [7.00, 578]]);
  s.rot = kf(t, [[1.10, -32], [1.36, -22, 'out'], [1.50, -10, 'out'], [1.62, -14], [1.80, -14], [1.98, -17], [2.02, -17], [2.13, -3, 'out'], [2.60, -18], [3.20, -18], [3.32, -22, 'out'], [3.50, -18], [3.62, 2, 'out'], [3.80, -2], [3.92, 8, 'out'], [4.10, 5], [4.19, -30, 'in'], [5.05, -30], [5.05, 14, 'step'], [5.18, 36, 'back'], [5.70, 36], [5.70, -7, 'step'], [6.50, -7], [6.58, -12, 'out'], [6.70, -12], [6.80, -16], [7.00, -14], [T.fin, 0]]);
  s.s = kf(t, [[0, 1.05], [5.05, 1.05], [5.05, .98, 'step'], [5.70, .98], [5.70, 1.05, 'step'], [7.00, 1.05]]);
  s.sx = 1 + .22 * (1 - E.out(u(t, 1.10, 1.4))) * (t < 1.5 ? 1 : 0) + .05 * (pulse(t, 3.50, .16) + pulse(t, 3.80, .16));
  s.sy = 1 - .09 * pulse(t, 1.36, .16) + wob(t, 1.52, 5, 9, .025) - .07 * pulse(t, 6.50, .14) - .05 * pulse(t, 2.03, .12);
  s.y += -6 * (pulse(t, 6.72, .09) + pulse(t, 6.82, .09) + pulse(t, 6.92, .09)) - 12 * pulse(t, 6.34, .2);
  s.hat = kf(t, [[1.10, 14], [1.34, 14], [1.44, -24, 'out'], [1.58, 8], [1.70, 0], [10, 0]]) + wob(t, 2.03, 4, 7, -9) + wob(t, 3.22, 4, 7, 8) + wob(t, 3.52, 4, 7, -12) + wob(t, 3.82, 4, 7, -14) + wob(t, 5.07, 4, 6, -16) + wob(t, 6.50, 4, 8, -8);
  s.hatDy = 0;
  s.brow = 6 * hold(t, 1.62, 1.85) + 7 * hold(t, 2.02, 2.7, .06) + 3 * hold(t, 2.76, 3.1) - 2 * hold(t, 3.2, 4.1) + 7 * hold(t, 5.05, 5.7) + 6 * hold(t, 5.7, 6.5) + 5 * hold(t, 6.68, 7.05);
  s.eye = 1 - .88 * (pulse(t, 1.74, .12) + pulse(t, 3.0, .12) + pulse(t, 6.64, .1));
  const fb = E.io(u(t, 7.0, T.fin)); s.x = mix(mx(s.x), FR[0], fb); s.y = mix(s.y, FR[1], fb); s.s = mix(s.s * LAY.cs, K2, fb);
  return s;
}
function stateM(t) {
  const s = { vis: t >= 1.98 && !(t > 4.24 && t < 5.05), sx: 1, sy: 1, eye: 1 };
  s.x = kf(t, [[2.0, 628], [3.20, 628], [3.32, 590, 'out'], [3.50, 600], [3.62, 672, 'out'], [3.80, 662], [3.92, 588, 'out'], [4.10, 596], [4.19, 640, 'in'], [5.70, 640], [5.70, 628, 'step'], [7.00, 628]]);
  s.y = kf(t, [[2.00, 940], [2.20, 452, 'out'], [2.34, 480], [2.48, 474], [4.10, 472], [4.19, 510, 'in'], [5.05, 510], [5.19, 402, 'back'], [5.70, 402], [5.70, 505, 'step'], [6.42, 505], [6.52, 438, 'out'], [7.00, 438]]);
  s.rot = kf(t, [[3.20, 0], [3.32, -8, 'out'], [3.50, -5], [3.62, 8, 'out'], [3.80, 5], [3.92, -10, 'out'], [4.10, -7], [4.19, 0], [10, 0]]);
  s.s = 1;
  s.sy = kf(t, [[2.0, 1.18], [2.2, 1.12], [2.3, .92, 'out'], [2.45, 1.02], [2.55, 1], [10, 1]]) - .06 * pulse(t, 6.52, .14) - .05 * hold(t, 3.2, 4.1) + .08 * pulse(t, 6.42, .12);
  s.sx = 1 + .05 * hold(t, 3.2, 4.1);
  s.y += -6 * (pulse(t, 6.72, .09) + pulse(t, 6.82, .09) + pulse(t, 6.92, .09)) + 9 * pulse(t, 6.50, .16);
  s.arm = kf(t, [[2.0, -30], [2.2, -30], [2.34, 9, 'out'], [2.5, -3], [2.62, 0], [3.2, 0], [4.19, 0], [4.2, 95, 'step'], [5.7, 95], [5.7, 0, 'step'], [7.0, 0], [7.5, -17], [7.84, -17], [7.90, 5, 'out'], [7.94, 0], [10, 0]])
    + 4 * Math.sin(TAU * 2.2 * t) * hold(t, 2.62, 3.1, .1) + wob(t, 3.22, 3.5, 6, -9) + wob(t, 3.52, 3.5, 6, 7) + wob(t, 3.82, 3.5, 6, -10) - 8 * pulse(t, 6.50, .2);
  s.hat = wob(t, 2.24, 4, 7, -14) + wob(t, 3.22, 3.5, 6, 20) + wob(t, 3.52, 3.5, 6, -22) + wob(t, 3.82, 3.5, 6, 22) + wob(t, 5.1, 4, 6, 12) + wob(t, 6.50, 4, 8, 7);
  s.hatDy = kf(t, [[2.0, 22], [2.2, 22], [2.3, -16, 'out'], [2.45, 0], [10, 0]]);
  s.brow = 6 * hold(t, 2.2, 3.1) + 8 * hold(t, 3.2, 4.1) + 7 * hold(t, 5.05, 5.7) + 6 * hold(t, 5.7, 6.5) + 5 * hold(t, 6.68, 7.05);
  s.eye = 1 - .88 * (pulse(t, 2.72, .12) + pulse(t, 6.63, .1));
  const fb = E.io(u(t, 7.0, T.fin)); s.x = mix(mx(s.x), FM[0], fb); s.y = mix(s.y, FM[1], fb); s.s = mix(s.s * LAY.cs, K2, fb);
  return s;
}
let SIGN_C = fin(803.3, 739.3), SIGN_RX = 335 * K2, SIGN_RY = 173.5 * K2;
function statePizza(t) {
  const p = { vis: (t >= 1.98 && t < 4.2) || (t >= 4.98 && t < 7.26), back: false, flip: 1, r: 122 * LAY.pz };
  p.x = kf(t, [[3.20, 640], [3.32, 618, 'out'], [3.50, 625], [3.62, 662, 'out'], [3.80, 655], [3.92, 650, 'out'], [4.10, 646], [4.16, 640, 'in'], [10, 640]]);
  p.y = kf(t, [[2.00, 800], [2.20, 498, 'out'], [2.34, 528], [2.48, 522], [3.20, 522], [3.32, 512], [4.10, 505], [4.20, 505], [4.97, 505], [4.98, 370, 'step'], [5.14, -140, 'lin'], [5.34, -300, 'lin'], [5.75, -378, 'out'], [6.05, -372], [6.50, 478, 'in'], [10, 478]]);
  p.sc = kf(t, [[5.34, 1], [5.70, 1.74, 'out'], [6.05, 1.74], [6.50, 1, 'in'], [10, 1]]);
  p.rot = kf(t, [[4.98, 0], [5.34, 300, 'lin'], [6.05, 470, 'out'], [6.50, 720, 'in'], [10, 720]]);
  p.sx = kf(t, [[3.20, 1], [3.32, 1.5, 'out'], [3.50, 1.4], [3.62, 1.9, 'out'], [3.80, 1.8], [3.92, 2.3, 'out'], [4.10, 2.25], [4.16, .85, 'in'], [4.97, .85], [4.98, .72, 'step'], [5.14, .8], [5.34, 1.1], [6.05, 1.12], [6.50, 1.3, 'in'], [6.56, 1.78, 'out'], [6.66, 1.55], [6.76, 1.66], [6.88, 1.62], [10, 1.62]]);
  p.sy = t < 4.2 ? Math.pow(p.sx, -.275) : kf(t, [[4.98, 1.4], [5.14, 1.3], [5.34, 1.0], [6.05, .98], [6.50, 1.05, 'in'], [6.56, .80, 'out'], [6.66, 1.04], [6.76, .95], [6.88, .98], [10, .98]]);
  if (t > 5.34 && t < 6.3) { const f = .06 * Math.sin(TAU * 1.1 * (t - 5.34)); p.sx += f; p.sy -= f * .8; }
  if (t < 3.2) { const b = wob(t, 2.22, 4, 6, .05); p.sx = 1 + b; p.sy = 1 - b; }
  if (t >= 3.2 && t < 4.2) { p.sx = 1 + (p.sx - 1) * LAY.st; p.sy = Math.pow(p.sx, -.275); }
  p.x = mx(p.x);
  if (t > 5.14 && t < 6.5) p.y += LAY.so * u(t, 5.14, 5.34) * (1 - E.in(u(t, 6.05, 6.5)));
  if (t >= 7.0) {                                   // the flip: front face folds away, the cream base opens out as the sign
    const f = Math.cos(Math.PI * E.io(u(t, 7.0, 7.26))), m = E.io(u(t, 7.0, 7.3));
    p.flip = Math.abs(f); p.back = f < 0;
    p.x = mix(640, SIGN_C[0], m); p.y = mix(478, SIGN_C[1], m); p.rx = mix(p.r * 1.62, SIGN_RX, m); p.ry = mix(p.r * .98, SIGN_RY, m);
  }
  return p;
}
function camera(t) {
  const c = {};
  c.zoom = kf(t, [[0, 1], [2.0, 1.03, 'lin'], [2.6, 1.12, 'out'], [4.10, 1.12], [4.32, 1.04], [5.2, 1.04], [5.36, 1], [5.4, 1], [6.1, 1.07, 'lin'], [6.42, 1], [7.0, 1], [7.70, 1.045], [7.94, 1], [10, 1]]);
  c.py = kf(t, [[5.20, 0], [5.36, -LAY.pan], [6.10, -LAY.pan], [6.42, 0], [10, 0]]) + wob(t, 6.50, 5, 9, 9);
  c.px = kf(t, [[3.20, 0], [3.32, -8, 'out'], [3.62, 8], [3.92, -10], [4.10, 0], [10, 0]]);
  const sh = 12 * Math.exp(-28 * Math.max(0, t - 4.18)) * (t >= 4.18 ? 1 : 0) + 6 * Math.exp(-40 * Math.max(0, t - 7.80)) * (t >= 7.80 ? 1 : 0);
  c.px += sh * Math.sin(t * 190); c.py += sh * Math.cos(t * 233);
  return c;
}

// cloud business
const CL = [640, 468];
const POPS = [['L-hat', -150, 4.30, .24, -30, 1], ['M-arm', -62, 4.38, .26, 20, 1], ['R-hat', -22, 4.50, .24, 30, 1], ['hand-L', -178, 4.56, .2, -90, 1], ['M-hat', -104, 4.66, .24, -8, 1], ['hand-L', -4, 4.74, .2, 90, -1], ['L-hat', -68, 4.82, .2, 25, 1]];
const BITS = [[4.20, -140, 1050, 'l', 30], [4.22, -35, 1150, 'p', 0], [4.30, -105, 1250, 'p', 0], [4.38, -160, 1000, 'p', 0], [4.46, -60, 1200, 'l', -40], [4.54, -122, 1300, 'l', 70], [4.62, -18, 1050, 'p', 0], [4.70, -150, 1150, 'l', 10], [4.78, -78, 1300, 'p', 0], [4.86, -30, 1100, 'l', 50]];

// ---------------------------------------------------------------- one frame
function blend(a, b, k) { const o = {}; for (const n in b) o[n] = typeof a[n] === 'number' && typeof b[n] === 'number' ? mix(a[n], b[n], k) : (k < .5 ? a[n] : b[n]); return o; }
function draw(t, from) {
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1;
  ctx.fillStyle = C.wall; ctx.fillRect(0, 0, cv.width, cv.height);
  const S = VIEW.s; ctx.setTransform(S, 0, 0, S, VIEW.ox, VIEW.oy);
  let cam = camera(t), L = stateL(t), M = stateM(t), R = stateR(t), P = statePizza(t);
  if (from && from.k < 1) { const f = from.t, k = from.k; cam = blend(camera(f), cam, k); L = blend(stateL(f), L, k); M = blend(stateM(f), M, k); R = blend(stateR(f), R, k); P = blend(statePizza(f), P, k); }
  const AX = 640, AY = 380;
  ctx.translate(AX, AY); ctx.scale(cam.zoom, cam.zoom); ctx.translate(-AX - cam.px, -AY - cam.py);

  // whip-pan streaks
  const whip = pulse(t, 5.20, .17) + pulse(t, 6.10, .33) * .5;
  if (whip > 0) for (let i = 0; i < 9; i++) { const x = 90 + i * 138 + 30 * Math.sin(i * 7), y0 = cam.py + 60 + 70 * ((i * 37) % 7); inkLine([[x, y0], [x, y0 + 190 + 40 * (i % 3)]], 5, .22 * whip); }

  // sky: red rays behind the tossed pizza
  const ra = u(t, 5.34, 5.5) * (1 - u(t, 6.02, 6.24));
  if (ra > 0) { const rr = E.out(u(t, 5.34, 5.62)); rays(P.x, P.y, 255 * LAY.pz, 255 * LAY.pz + 1400 * rr, 18, 4 + 14 * (t - 5.34), ra); ctx.fillStyle = C.wall; ctx.beginPath(); ctx.arc(P.x, P.y, 262 * LAY.pz, 0, TAU); ctx.fill(); }

  // the badge arriving behind the chefs
  if (t >= 7.08) {
    const [gx, gy] = fin(804, 496), [rx, ry] = fin(804, 506.2);
    const ry6 = u(t, 7.08, 7.22) * (1 - E.io(u(t, 7.3, 7.62)));
    if (ry6 > 0) rays(rx, ry, 120, 120 + 520 * (1 - E.io(u(t, 7.26, 7.62))), 18, 4 + 30 * (t - 7.08), .3 * ry6);
    const sweep = E.io(u(t, 7.26, 7.84)) * Math.PI;
    if (sweep > 0) {
      ctx.save(); ctx.beginPath(); ctx.moveTo(gx, gy); ctx.arc(gx, gy, 900, Math.PI / 2 - sweep, Math.PI / 2 + sweep); ctx.closePath(); ctx.clip();
      ctx.beginPath(); ellipsePath(gx, gy, 515.4 * K2, 426.6 * K2); ellipsePath(rx, ry, 479.5 * K2 - .5, 393.7 * K2 - .5); ctx.fillStyle = C.green; ctx.fill('evenodd'); ctx.restore();
    }
    const ov = E.out(u(t, 7.20, 7.70));
    if (ov > 0) { ctx.beginPath(); ellipsePath(rx, ry, 479.5 * K2 * ov, 393.7 * K2 * ov); ctx.fillStyle = C.red; ctx.fill(); }
  }

  chef('R', R); chef('M', M); chef('L', L);

  // counter
  const cy = kf(t, [[7.20, CT], [7.62, 790, 'in'], [10, 790]]);
  if (cy < 780) { ctx.fillStyle = C.green; ctx.fillRect(-6000, cy, 14000, 6000); ctx.fillStyle = C.ink; ctx.fillRect(-6000, cy - 2.5, 14000, 5); }

  // steam at centre, before the pizza exists
  steam(640, CT - 6, 170, t, kf(t, [[.05, 0], [.35, 1], [1.95, 1], [2.06, 0], [10, 0]]));

  // scuffle: things popping out of the flour cloud
  if (t > 4.16 && t < 5.7) {
    for (const [n, ang, t0, d, rot, flip] of POPS) {
      const k = pulse(t, t0, d); if (k <= 0) continue;
      const a = ang * D, re = 1 / Math.hypot(Math.cos(a) / 300, Math.sin(a) / 150), rad = mix(re - 40, re + 175, k);
      centred(n, CL[0] + rad * Math.cos(a), CL[1] + rad * Math.sin(a), rot + 40 * (t - t0), n === 'M-arm' ? .9 : 1.12, flip);
    }
    for (const [t0, ang, sp, kind, r0] of BITS) {
      const dt = t - t0; if (dt < 0 || dt > 1.1) continue;
      const a = ang * D, x = CL[0] + sp * Math.cos(a) * dt, y = CL[1] - 40 + sp * Math.sin(a) * dt + 1500 * dt * dt, al = 1 - u(dt, .75, 1.0);
      kind === 'l' ? leaf(x, y, r0 + 500 * dt, 18, al) : pep(x, y, 15, al);
    }
    const cs = kf(t, [[4.17, .15], [4.28, 1.12, 'out'], [4.37, 1], [10, 1]]), live = Math.min(t, 5.02);
    const ca = 1 - u(t, 5.38, 5.62);
    ctx.save(); ctx.globalAlpha = ca; const act = 1 - u(live, 4.9, 5.02); ctx.translate(CL[0] + 24 * act * Math.sin(TAU * 2.2 * live), CL[1] - 8 * act * Math.abs(Math.sin(TAU * 2.2 * live))); ctx.rotate(8 * act * Math.sin(TAU * 1.5 * live) * D); ctx.scale(cs * (1 + .08 * act * Math.sin(TAU * 3 * live)), cs * (1 - .08 * act * Math.sin(TAU * 3 * live)));
    ctx.drawImage(IMG.cloud[Math.floor(live * 8) % 3], -400, -250, 800, 500); ctx.restore();
    const pr = u(t, 4.98, 5.2); if (pr > 0 && pr < 1) { puff(600, 330 - 30 * pr, 16 + 10 * pr, 1 - pr); puff(690, 322 - 40 * pr, 13 + 10 * pr, 1 - pr); }
  }
  // flour settling when we come back down
  if (t > 5.8 && t < 7.1) { const a = 1 - u(t, 6.3, 7.0); puff(mx(182), 574 - 10 * u(t, 6.1, 7), 15, a); puff(mx(1118), 576 - 8 * u(t, 6.1, 7), 13, a); puff(mx(470), 580, 10, a * .8); puff(mx(820), 582, 9, a * .8); }

  // pizza, or the sign it becomes
  if (P.vis) {
    ctx.save(); ctx.translate(P.x, P.y);
    if (t < 7.0) { ctx.rotate(P.rot * D); ctx.scale(P.sx * (P.sc || 1), P.sy * (P.sc || 1)); const d = P.r * 840 / 380; ctx.drawImage(IMG.pizza, -d / 2, -d / 2, d, d); }
    else if (!P.back) { ctx.scale(P.rx / 122, P.ry / 122 * P.flip); const d = 122 * 840 / 380; ctx.drawImage(IMG.pizza, -d / 2, -d / 2, d, d); }
    else { const m = SP['sign-blank']; ctx.scale(P.rx / SIGN_RX * K2, P.ry / SIGN_RY * K2 * P.flip); ctx.drawImage(IMG['sign-blank'], m.x - 803.3, m.y - 739.3, m.w, m.h); }
    ctx.restore();
    if (t > 2.3 && t < 3.15) steam(P.x, P.y - P.r * P.sy - 2, 95, t, hold(t, 2.32, 3.0, .15), 3, 58);
    if (t > 5.3 && t < 6.2) steam(P.x, P.y - P.r * (P.sc || 1) - 6, 110, t, hold(t, 5.4, 6.0, .15) * .8, 3, 90);
    const grip = hold(t, 3.12, 4.12, .05) + hold(t, 6.53, 6.98, .05);
    if (grip > 0) { const ex = P.r * P.sx, hy = P.y - 6; centred('hand-L', P.x - ex + 16, hy, 62, .92 * grip, 1); centred('hand-L', P.x + ex - 16, hy, -62, .92 * grip, -1); }
  }
  // tension and impact marks
  const ten = hold(t, 3.25, 4.08, .05);
  if (ten > 0) for (const dx of [-120 * LAY.pz, 0, 120 * LAY.pz]) inkLine([[P.x + dx, P.y - P.r * P.sy - 14], [P.x + dx * 1.18, P.y - P.r * P.sy - 34 - 6 * Math.sin(t * 40 + dx)]], 5, .7 * ten);
  const popk = u(t, 2.04, 2.3); if (popk > 0 && popk < 1) for (const a of [200, 230, 310, 340]) inkLine([[640 + (150 + 30 * popk) * Math.cos(a * D), 500 + (150 + 30 * popk) * Math.sin(a * D)], [640 + (185 + 60 * popk) * Math.cos(a * D), 500 + (185 + 60 * popk) * Math.sin(a * D)]], 6, 1 - popk);
  const snap = u(t, 4.10, 4.2); if (snap > 0 && snap < 1) star(640, 500, 40 + 90 * snap, 20, 1 - snap);
  const land = u(t, 6.50, 6.78); if (land > 0 && land < 1) for (const [x0, y0, x1, y1] of [[430, 600, 398, 624], [850, 600, 882, 624], [560, 630, 548, 656], [720, 630, 732, 656]].map(q => [mx(q[0]), q[1], mx(q[2]), q[3]])) inkLine([[mix(x0, x1, land * .5), mix(y0, y1, land * .5)], [x1, y1]], 6, 1 - land);
  // entrances: speed lines and skid puffs
  const va = hold(t, .16, .5, .06); if (va > 0) for (const [dy, len] of [[-250, 120], [-190, 150], [-120, 110], [-60, 130]]) inkLine([[L.x - 190 - len, 574 + dy], [L.x - 190, 574 + dy]], 6, .55 * va);
  const vb = hold(t, 1.11, 1.36, .05); if (vb > 0) for (const [dy, len] of [[-250, 130], [-180, 160], [-110, 120], [-50, 140]]) inkLine([[R.x + 250, 578 + dy], [R.x + 250 + len, 578 + dy]], 6, .55 * vb);
  const sk = u(t, 1.36, 1.95); if (sk > 0 && sk < 1) { puff(R.x + 150 + 60 * sk, 578 - 14 * sk, 9 + 12 * sk, 1 - sk); puff(R.x + 205 + 80 * sk, 572 - 22 * sk, 7 + 10 * sk, 1 - sk); }
  // sky garnish
  if (t > 5.4 && t < 6.3) { const k = t - 5.4; leaf(mx(1000) + 26 * Math.sin(k * 5), -500 + LAY.so + 150 * k, 35 + 50 * Math.sin(k * 4), 24, hold(t, 5.42, 6.15, .1)); }
  for (const [t0, dx, dy, r] of [[5.48, -310, -150, 26], [5.66, 300, -190, 20], [5.86, -260, 170, 18], [6.0, 290, 120, 22]]) { const k = pulse(t, t0, .34); if (k > 0) star(640 + dx * LAY.kx, -372 + LAY.so + dy, r * k, 20 + 60 * (t - t0), k); }
  // cutter sparkles
  const [wx, wy] = chefPt('M', M, 1140, 152, true);
  let k1 = pulse(t, 2.27, .34); if (k1 > 0) star(wx + 34, wy - 30, 26 * k1, 30 * (t - 2.27), k1);

  // the wordmark arriving
  if (t >= 7.26) {
    ctx.save(); ctx.translate(OX, OY); ctx.scale(K2, K2);
    const sq = 1 + wob(t, 7.26, 5, 10, .05), st = wob(t, 7.80, 6, 12, .045);
    ctx.translate(803.3, 739.3); ctx.scale(sq + st, sq - st); ctx.translate(-803.3, -739.3);
    spr('sign-blank');
    for (let i = 0; i < SP._glyphs; i++) {
      const tg = 7.28 + i * .038, g = E.back2(u(t, tg, tg + .13)); if (g <= 0) continue;
      const m = SP['g' + i], gx = m.x + m.w / 2, gy = m.y + m.h / 2;
      ctx.save(); ctx.translate(gx, gy); ctx.scale(g, g); ctx.translate(-gx, -gy); spr('g' + i); ctx.restore();
    }
    const pa = u(t, 7.70, 7.76);
    if (pa > 0) { const m = SP['pizza-word'], gx = m.x + m.w / 2, gy = m.y + m.h / 2, ps = kf(t, [[7.70, 2.3], [7.80, 1, 'in'], [10, 1]]); ctx.save(); ctx.globalAlpha = pa; ctx.translate(gx, gy); ctx.scale(ps, ps); ctx.translate(-gx, -gy); spr('pizza-word'); ctx.restore(); }
    const ha = u(t, 7.66, 7.78); if (ha > 0) { ctx.globalAlpha = ha; spr('hands-front'); ctx.globalAlpha = 1; }
    ctx.restore();
    const dk = u(t, 7.80, 7.93); if (dk > 0 && dk < 1) { puff(SIGN_C[0] - 150 - 40 * dk, SIGN_C[1] + 62, 8 + 8 * dk, 1 - dk); puff(SIGN_C[0] + 140 + 40 * dk, SIGN_C[1] + 64, 7 + 8 * dk, 1 - dk); }
  }
  // the finished logo: the original file, untouched
  const fa = u(t, 7.94, 8.0);
  if (fa > 0) {
    ctx.globalAlpha = fa;
    if (fa >= 1) { ctx.fillStyle = C.wall; ctx.fillRect(-6000, -6000, 14000, 14000); }
    ctx.drawImage(IMG.logo, OX, OY, 1610 * K2, 993 * K2); ctx.globalAlpha = 1;
    const wk = pulse(t, 8.26, .2);
    if (wk > 0) { const e = SP['M-eye'], ex = e.x + e.w / 2, ey = e.y + e.h / 2; ctx.save(); ctx.translate(OX, OY); ctx.scale(K2, K2); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(ex, ey, e.w / 2 + 1, e.h / 2 + 1, 0, 0, TAU); ctx.fill(); ctx.translate(ex, ey); ctx.scale(1, 1 - .88 * wk); ctx.translate(-ex, -ey); spr('M-eye'); ctx.restore(); }
  }
  const [fx, fy] = fin(1140, 152); k1 = pulse(t, 7.90, .5); if (k1 > 0) star(fx + 30, fy - 26, 30 * k1, 40 * (t - 7.9), k1);

  ctx.setTransform(1, 0, 0, 1, 0, 0);
}

window.FILM = { init, resize, draw, logoRect, DUR };
})();
