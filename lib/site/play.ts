// Playfulness layer (was js/play.js): letters that jump, buttons that pull toward the pointer, logos/links/icons you can drag
// and fling, pizzas you can spin, toppings you can toss around, a ticker you can scrub, and a cursor that tells you what you
// can do. The letters themselves are drawn by the page (lib/site/markup.tsx letters()); this only makes them move.
import { scope, $, $$, cl, reduced, finePointer, type Scope } from './scope';

// the pointer, for scenes that lean with it (the hero on /inside reads it)
export const ptr = { tx: 0, ty: 0, x: 0, y: 0 };

const rand = (a: number, b: number) => a + Math.random() * (b - a);
const JUMP: Keyframe[] = [{ transform: 'none' }, { transform: 'translateY(-26%) rotate(-9deg) scale(1.16)', offset: .35 }, { transform: 'translateY(5%) rotate(3deg) scale(.95)', offset: .7 }, { transform: 'none' }];
const TWIRL: Keyframe[] = [{ transform: 'none' }, { transform: 'rotate(200deg) scale(1.45)', offset: .5 }, { transform: 'rotate(360deg) scale(1)' }];
const KINDS: [string, number][] = [['pepperoni', 4], ['basil', 4], ['mushroom', 3], ['olive', 4], ['tomato', 3], ['pepper', 3], ['mozzarella', 3], ['chilli', 2]];

function bump(l: any, delay = 0, frames = JUMP, dur = 520) {
  if (l._a && l._a.playState === 'running') return;
  l._a = l.animate(frames, { duration: dur, delay, easing: 'cubic-bezier(.3, .7, .3, 1)' });
}
const wave = (L: Element[], gap = 26) => L.forEach((l, i) => bump(l, i * gap));
const safe = (f: () => void) => { try { f(); } catch (e) { console.warn('play:', e); } };

export function startPlay(): () => void {
  if (reduced()) return () => {};
  const S = scope(), body = document.body, fine = finePointer();

  // ------------------------------------------------------------------ springy toys (magnetic pull, drag and spring back)
  const toys = new Set<any>(); let running = false;
  const wake = () => { if (!running) { running = true; S.raf(step); } };
  function step() {
    let busy = false;
    for (const t of toys) {
      if (!t.drag) { t.vx = (t.vx + (t.tx - t.x) * t.k) * t.d; t.vy = (t.vy + (t.ty - t.y) * t.k) * t.d; t.x += t.vx; t.y += t.vy; }
      const rest = !t.drag && Math.abs(t.tx - t.x) < .2 && Math.abs(t.ty - t.y) < .2 && Math.abs(t.vx) < .05 && Math.abs(t.vy) < .05;
      if (rest) { if (t.live) { t.live = false; t.x = t.tx; t.y = t.ty; t.vx = t.vy = 0; paint(t); } continue; }
      t.live = true; busy = true; paint(t);
    }
    running = busy; if (busy) S.raf(step);
  }
  function paint(t: any) {
    const s = t.el.style;
    if (!t.live && !t.x && !t.y) { s.translate = ''; s.rotate = ''; return; }
    s.translate = `${t.x.toFixed(2)}px ${t.y.toFixed(2)}px`;
    s.rotate = t.tilt ? `${cl(t.vx * t.tilt, -24, 24).toFixed(2)}deg` : '';
  }
  function toy(el: any, o: any = {}) {
    if (!el || el._toy) return el && el._toy;
    const t: any = { el, x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0, k: o.k || .15, d: o.d || .74, tilt: o.tilt ?? 1, drag: false, moved: false, live: false };
    el._toy = t; el.dataset.toy = o.drag ? 'drag' : 'magnet';
    S.then(() => { delete el._toy; delete el.dataset.toy; el.style.translate = ''; el.style.rotate = ''; el.classList.remove('held'); });
    if (o.magnet && fine) {
      S.on(el, 'pointermove', (e: PointerEvent) => {
        if (t.drag || e.pointerType !== 'mouse') return;
        const r = el.getBoundingClientRect();
        t.tx = (e.clientX - (r.left + r.width / 2 - t.x)) * o.magnet; t.ty = (e.clientY - (r.top + r.height / 2 - t.y)) * o.magnet; wake();
      });
      S.on(el, 'pointerleave', () => { if (!t.drag) { t.tx = t.ty = 0; wake(); } });
    }
    if (o.drag) {
      if (el.tagName === 'A' || el.tagName === 'IMG') el.draggable = false;
      if (o.touch) el.style.touchAction = 'none';
      S.on(el, 'pointerdown', (e: PointerEvent) => {
        if (e.button > 0 || (e.pointerType !== 'mouse' && !o.touch)) return;
        if (e.pointerType === 'mouse') e.preventDefault();
        t.drag = true; t.moved = false; t.px = t.lx = e.clientX; t.py = t.ly = e.clientY; t.sx = t.x; t.sy = t.y;
        try { el.setPointerCapture(e.pointerId); } catch { /* gone */ }
        el.classList.add('held'); body.classList.add('dragging'); wake();
      });
      S.on(el, 'pointermove', (e: PointerEvent) => {
        if (!t.drag) return;
        const dx = e.clientX - t.px, dy = e.clientY - t.py;
        if (!t.moved && Math.hypot(dx, dy) > 5) t.moved = true;
        t.vx = (e.clientX - t.lx) * .6; t.vy = (e.clientY - t.ly) * .6; t.lx = e.clientX; t.ly = e.clientY;
        t.x = t.sx + dx; t.y = t.sy + dy;
      });
      const up = () => { if (!t.drag) return; t.drag = false; t.tx = t.ty = 0; el.classList.remove('held'); body.classList.remove('dragging'); wake(); };
      S.on(el, 'pointerup', up); S.on(el, 'pointercancel', up); S.on(el, 'lostpointercapture', up);
      // a drag is not a click: dragging a link or logo never navigates
      S.on(el, 'click', (e: MouseEvent) => { if (t.moved) { e.preventDefault(); e.stopImmediatePropagation(); t.moved = false; } }, true);
    }
    toys.add(t); return t;
  }
  S.then(() => body.classList.remove('dragging'));

  // ------------------------------------------------------------------ letters that jump when touched, links whose letters ripple
  const JUMPY = 'main h1, main h2, [data-jump], .ticker-in span';
  const WAVY = '.links a, .sheet a, .foot nav a, .foot-more a, .fav-list a';
  S.on(document, 'pointerover', (e: PointerEvent) => {
    const el = e.target instanceof Element ? e.target : null; if (!el) return;
    if (el.classList.contains('l') && el.closest(JUMPY)) bump(el);
    const a = el.closest(WAVY);
    if (a && !(e.relatedTarget instanceof Node && a.contains(e.relatedTarget))) {
      const L = $$(a.matches('.fav-list a') ? 'h3 .l' : '.l', a);
      wave(L, a.matches('.fav-list a') ? 18 : 22);
    }
  });

  // ------------------------------------------------------------------ spinnable pizzas (drag round with a mouse, tap to flick on touch)
  function spin(el: any, apply: (a: number) => void) {
    if (!el) return;
    let a = 0, v = 0, drag = false, last = 0, raf = 0, kind = 'mouse';
    const ang = (e: PointerEvent) => { const r = el.getBoundingClientRect(); return Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)) * 57.2958; };
    const loop = () => { raf = 0; if (!drag) { a += v; v *= .962; } apply(a); if (drag || Math.abs(v) > .03) raf = S.raf(loop); };
    const go = () => { if (!raf) raf = S.raf(loop); };
    el.dataset.spin = ''; S.then(() => { delete el.dataset.spin; });
    S.on(el, 'pointerdown', (e: PointerEvent) => {
      kind = e.pointerType;
      if (kind !== 'mouse' || e.button) return;
      e.preventDefault(); drag = true; last = ang(e); v = 0;
      try { el.setPointerCapture(e.pointerId); } catch { /* gone */ }
      body.classList.add('dragging'); go();
    });
    S.on(el, 'pointermove', (e: PointerEvent) => { if (!drag) return; const n = ang(e); let d = n - last; if (d > 180) d -= 360; if (d < -180) d += 360; a += d; v = d; last = n; });
    const up = () => { if (!drag) return; drag = false; body.classList.remove('dragging'); go(); };
    S.on(el, 'pointerup', up); S.on(el, 'pointercancel', up); S.on(el, 'lostpointercapture', up);
    S.on(el, 'click', () => { if (kind !== 'mouse') { v += (v >= 0 ? 1 : -1) * 22; go(); } });
  }

  // ------------------------------------------------------------------ a box of toppings with gravity: they fall in, pile up, and can be grabbed and thrown
  function toyBox(host: HTMLElement, o: { floor: () => number; count: (small: boolean) => number; auto: boolean }) {
    const layer = S.add(document.createElement('div')); layer.className = 'toybox'; layer.setAttribute('aria-hidden', 'true'); host.append(layer);
    let bodies: any[] = [], W = 0, FLOOR = 0, raf = 0, visible = false, lastT = 0;
    const G = 2200, REST = .38;
    const measure = () => { W = host.clientWidth; FLOOR = o.floor(); };
    function spawn() {
      layer.textContent = ''; bodies = []; measure();
      const small = document.documentElement.clientWidth < 760, n = o.count(small);
      for (let i = 0; i < n; i++) {
        const [kind, nv] = KINDS[i % KINDS.length], el = new Image();
        el.src = `/assets/img/toppings/${kind}-${(i >> 3) % nv + 1}.webp`; el.alt = ''; el.draggable = false; el.className = 'tb-item';
        const w = small ? rand(46, 66) : rand(62, 94); el.style.width = w + 'px';
        layer.append(el);
        const b = { el, w, r: w * .4, x: rand(w, Math.max(w + 1, W - w)), y: -w * 1.2 - i * (small ? 60 : 48), vx: rand(-60, 60), vy: 0, a: rand(0, 360), va: rand(-200, 200), held: false, calm: 0, sleep: false, hist: [] as number[][], in: false } as any;
        grab(b); bodies.push(b);
      }
      go();
    }
    function grab(b: any) {
      const el = b.el;
      el.addEventListener('pointerdown', (e: PointerEvent) => {
        e.preventDefault(); b.held = true; b.sleep = false; b.calm = 0; b.hist = []; b.sx = e.clientX; b.sy = e.clientY;
        const r = host.getBoundingClientRect(); b.ox = e.clientX - r.left - b.x; b.oy = e.clientY - r.top - b.y;
        try { el.setPointerCapture(e.pointerId); } catch { /* gone */ }
        el.classList.add('held'); body.classList.add('dragging'); go();
      });
      el.addEventListener('pointermove', (e: PointerEvent) => {
        if (!b.held) return;
        const r = host.getBoundingClientRect(), now = performance.now();
        b.x = cl(e.clientX - r.left - b.ox, b.r, W - b.r); b.y = cl(e.clientY - r.top - b.oy, b.r, FLOOR - b.r); b.in = true;
        b.hist.push([now, b.x, b.y]); while (b.hist.length > 2 && now - b.hist[0][0] > 90) b.hist.shift();
      });
      const drop = (e?: PointerEvent) => {
        if (!b.held) return; b.held = false; el.classList.remove('held'); body.classList.remove('dragging');
        const h = b.hist, moved = e && Math.hypot(e.clientX - b.sx, e.clientY - b.sy) > 4;
        if (h.length > 1 && moved) {
          const [t0, x0, y0] = h[0], [t1, x1, y1] = h[h.length - 1], dt = Math.max(16, t1 - t0) / 1000;
          b.vx = cl((x1 - x0) / dt, -2600, 2600); b.vy = cl((y1 - y0) / dt, -2600, 2600);
        } else { b.vx = rand(-140, 140); b.vy = -rand(520, 720); }      // a tap makes it hop
        b.va = b.vx * .5 + rand(-200, 200); go();
      };
      el.addEventListener('pointerup', drop); el.addEventListener('pointercancel', drop); el.addEventListener('lostpointercapture', () => drop());
      if (fine) el.addEventListener('pointerenter', () => {
        if (b.held || body.classList.contains('dragging')) return;
        b.vy = -rand(420, 640); b.vx += rand(-160, 160); b.va += rand(-400, 400); b.sleep = false; b.calm = 0; go();
      });
    }
    function sim(dt: number) {
      for (const b of bodies) {
        if (b.held || b.sleep) continue;
        b.vy += G * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.va * dt; b.va *= .995;
        if (b.y > b.r) b.in = true;
        if (b.y + b.r > FLOOR) { b.y = FLOOR - b.r; b.vy = b.vy > 140 ? -b.vy * REST : Math.min(b.vy, 0); b.vx *= .955; b.va = b.vx / b.r * 57.3; }
        if (b.x < b.r) { b.x = b.r; b.vx = Math.abs(b.vx) * REST; }
        if (b.x > W - b.r) { b.x = W - b.r; b.vx = -Math.abs(b.vx) * REST; }
        if (b.in && b.y < b.r) { b.y = b.r; b.vy = Math.abs(b.vy) * REST; }
      }
      for (let i = 0; i < bodies.length; i++) for (let j = i + 1; j < bodies.length; j++) {
        const A = bodies[i], B = bodies[j]; if (A.sleep && B.sleep) continue;
        const dx = B.x - A.x, dy = B.y - A.y, m = A.r + B.r, d2 = dx * dx + dy * dy;
        if (d2 >= m * m || d2 === 0) continue;
        const d = Math.sqrt(d2), nx = dx / d, ny = dy / d, ov = m - d;
        const vn = (B.vx - A.vx) * nx + (B.vy - A.vy) * ny;
        if (Math.abs(vn) > 90) { if (!A.held) { A.sleep = false; A.calm = 0; } if (!B.held) { B.sleep = false; B.calm = 0; } }
        const ia = A.held || A.sleep ? 0 : 1, ib = B.held || B.sleep ? 0 : 1, s = ia + ib; if (!s) continue;
        A.x -= nx * ov * ia / s; A.y -= ny * ov * ia / s; B.x += nx * ov * ib / s; B.y += ny * ov * ib / s;
        if (vn < 0) { const imp = -(1 + REST) * vn / s; A.vx -= imp * nx * ia; A.vy -= imp * ny * ia; B.vx += imp * nx * ib; B.vy += imp * ny * ib; }
      }
      for (const b of bodies) {
        if (b.held || b.sleep) continue;
        if (b.y + b.r > FLOOR) b.y = FLOOR - b.r;
        b.calm = Math.abs(b.vx) + Math.abs(b.vy) < 26 ? b.calm + 1 : 0;
        if (b.calm > 45) { b.sleep = true; b.vx = b.vy = b.va = 0; }
      }
    }
    function frame(t: number) {
      raf = 0; if (!visible) return;
      const dt = lastT ? Math.min(.033, (t - lastT) / 1000) : .016; lastT = t;
      const n = Math.max(1, Math.ceil(dt / .0084)); for (let k = 0; k < n; k++) sim(dt / n);
      let active = false;
      for (const b of bodies) {
        b.el.style.transform = `translate3d(${b.x.toFixed(1)}px, ${b.y.toFixed(1)}px, 0) translate(-50%, -50%) rotate(${b.a.toFixed(1)}deg)`;
        if (b.held || !b.sleep) active = true;
      }
      if (active) raf = S.raf(frame); else lastT = 0;
    }
    function go() { if (!raf && visible) { lastT = 0; raf = S.raf(frame); } }
    S.on(window, 'resize', () => { if (!bodies.length) return; measure(); bodies.forEach(b => { b.x = cl(b.x, b.r, W - b.r); b.y = Math.min(b.y, FLOOR - b.r); b.sleep = false; b.calm = 0; }); go(); });
    const api = { show() { visible = true; spawn(); }, hide() { visible = false; layer.textContent = ''; bodies = []; } };
    if (o.auto) S.io(es => { visible = es[0].isIntersecting; if (visible) { if (!bodies.length) spawn(); else go(); } }, { threshold: .05 }).observe(host);
    return api;
  }

  // ------------------------------------------------------------------ wire everything up
  safe(() => {   // page photos can be grabbed and flung; they spring back
    $$('.phero-card').forEach(c => toy(c, { drag: true, k: .07, d: .82, tilt: 1.1 }));
    const bs = $('.badge-spin'); if (bs) toy(bs, { drag: true, touch: true, k: .09, d: .8, tilt: 1.4 });
    // the big closing line: grab any letter with the mouse and fling it; it springs home
    $$('.order-in h2 .l').forEach(l => toy(l, { drag: true, k: .085, d: .8, tilt: 1.6 }));
  });
  safe(() => {   // header links lean toward the pointer, footer links can be flung
    $$('.links a').forEach(a => toy(a, { magnet: .3, tilt: 0 }));
    $$('.foot nav a, .foot-more a').forEach(a => toy(a, { magnet: .28, drag: true, k: .1, d: .78, tilt: 1.2 }));
  });
  safe(() => {   // buttons and chips pull toward the pointer
    $$('.pill').forEach(p => toy(p, { magnet: .3, tilt: p.closest('.bar') ? 0 : .35 }));
    $$('.chip').forEach(c => toy(c, { magnet: .25, tilt: .4 }));
  });
  safe(() => {   // logos and little icons can be grabbed, flung and spun
    const logos = [$('.brand img'), $('.foot img')];
    logos.forEach(l => toy(l, { drag: true, touch: true, k: .08, d: .82, tilt: 1.6 }));
    logos.forEach(l => l && S.on(l, 'click', () => { if (!l._toy || !l._toy.moved) bump(l, 0, TWIRL, 700); }));
    $$('.stars .l').forEach(s => { toy(s, { drag: true, touch: true, k: .1, d: .8, tilt: 2 }); S.on(s, 'pointerenter', () => bump(s, 0, TWIRL, 600)); });
    const stat = $('.stat strong'); if (stat) toy(stat, { drag: true, k: .09, d: .8, tilt: 1.2 });
  });
  safe(() => {   // cards: a soft shine follows the pointer
    if (!fine) return;
    $$('.card').forEach(c => S.on(c, 'pointermove', (e: PointerEvent) => { const r = c.getBoundingClientRect(); c.style.setProperty('--gx', (e.clientX - r.left) + 'px'); c.style.setProperty('--gy', (e.clientY - r.top) + 'px'); }));
  });
  safe(() => {   // pizzas you can spin
    const hp = $('#pizza img'); if (hp) spin($('#pizza'), a => { hp.style.transform = `rotate(${a}deg)`; });
  });
  safe(() => {   // the green ticker: reacts to scroll speed and direction, and can be grabbed and scrubbed
    const tk = $('.ticker'), inner = $('.ticker-in'); if (!tk || !inner) return;
    tk.classList.add('js'); S.then(() => { tk.classList.remove('js', 'held'); inner.style.transform = ''; });
    let x = 0, v = 1, drag = false, px = 0, lastY = scrollY, vis = false, raf = 0, dir = 1, half = inner.scrollWidth / 2;
    S.on(window, 'resize', () => { half = inner.scrollWidth / 2; });
    const loop = () => {
      raf = 0; if (!vis) return;
      const dy = scrollY - lastY; lastY = scrollY; if (dy) dir = dy > 0 ? 1 : -1;
      if (!drag) { v += ((1.1 + Math.min(Math.abs(dy) * .25, 22)) * dir - v) * .08; x -= v; }
      if (half) { x %= half; if (x > 0) x -= half; }
      inner.style.transform = `translate3d(${x.toFixed(1)}px, 0, 0) skewX(${cl(-v * .7, -14, 14).toFixed(2)}deg)`;
      raf = S.raf(loop);
    };
    S.io(es => { vis = es[0].isIntersecting; if (vis && !raf) { lastY = scrollY; half = inner.scrollWidth / 2; raf = S.raf(loop); } }).observe(tk);
    S.on(tk, 'pointerdown', (e: PointerEvent) => { if (e.button > 0) return; drag = true; px = e.clientX; try { tk.setPointerCapture(e.pointerId); } catch { /* gone */ } tk.classList.add('held'); });
    S.on(tk, 'pointermove', (e: PointerEvent) => { if (!drag) return; const dx = e.clientX - px; px = e.clientX; x += dx; v = -dx; });
    const up = () => { drag = false; tk.classList.remove('held'); };
    S.on(tk, 'pointerup', up); S.on(tk, 'pointercancel', up);
  });
  safe(() => {   // toppings to toss around: above the footer, and inside the phone menu
    const order = $('.order'), foot = $('.foot');
    if (order && foot) toyBox(order, { floor: () => foot.offsetTop - 6, count: small => small ? 9 : 15, auto: true });
    const sheet = $('#sheet');
    if (sheet) {
      const box = toyBox(sheet, { floor: () => sheet.clientHeight - 20, count: () => 9, auto: false });
      S.mo(() => { sheet.hidden ? box.hide() : box.show(); }).observe(sheet, { attributes: true, attributeFilter: ['hidden'] });
    }
  });
  safe(() => {   // the hero leans gently with the pointer
    if (fine) S.on(window, 'pointermove', (e: PointerEvent) => { ptr.tx = e.clientX / innerWidth * 2 - 1; ptr.ty = e.clientY / innerHeight * 2 - 1; }, { passive: true });
  });
  safe(() => {   // a cursor that says what you can do
    if (!fine) return;
    const c = S.add(document.createElement('div')), sp = document.createElement('span');
    c.className = 'cursor'; c.setAttribute('aria-hidden', 'true'); c.append(sp); body.append(c);
    let x = -99, y = -99, tx = -99, ty = -99, raf = 0;
    const loop = () => { x += (tx - x) * .25; y += (ty - y) * .25; c.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`; raf = Math.abs(tx - x) + Math.abs(ty - y) > .3 ? S.raf(loop) : 0; };
    S.on(window, 'pointermove', (e: PointerEvent) => { if (e.pointerType !== 'mouse') return; tx = e.clientX; ty = e.clientY; c.classList.add('on'); if (!raf) raf = S.raf(loop); }, { passive: true });
    S.on(document.documentElement, 'mouseleave', () => c.classList.remove('on'));
    S.on(document, 'pointerover', (e: PointerEvent) => {
      const el = e.target instanceof Element ? e.target : null; let st = '', label = '';
      if (el) {
        if (el.closest('.r-panel.on')) { st = 'drag'; label = 'scrub'; }
        else if (el.closest('.r-panel')) { st = 'drag'; label = 'play'; }
        else if (el.closest('[data-spin]')) { st = 'drag'; label = 'spin'; }
        else if (el.closest('.tops img')) { st = 'drag'; label = 'boop'; }
        else if (el.closest('[data-toy="drag"], .tb-item, .ticker')) { st = 'drag'; label = el.closest('.tb-item') ? 'toss' : 'drag'; }
        else if (el.closest('a, button, .chip, [data-toy]')) st = 'link';
      }
      c.dataset.state = st; sp.textContent = label;
    });
    S.on(window, 'pointerdown', () => c.classList.add('down')); S.on(window, 'pointerup', () => c.classList.remove('down'));
  });
  return () => S.stop();
}

export type { Scope };
