'use client';
// Menu page: the category wheel, the section tabs that follow the scroll, the rolling pizza lineup with "watch it build",
// and the category scenes (the dish spins in with the scroll, cards are dealt, drag the dish to spin it).
// "Add" on any dish puts it in the ordering app's bag.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { scope, cl, reduced } from '@/lib/site/scope';
import { add as addToBag } from '@/lib/site/bag';

export type WheelItem = { ring: string; kick: string; title: string; desc: string; price: string; img: string; href: string; cta: string };
export type PieData = { n: string; d: string; x: number; g: string; img: string; shown: string };
const money = (v: number) => '$' + v.toFixed(2);
const abs = (u: string) => (u.startsWith('assets/') ? '/' + u : u);
const tokens = (d: string) => d.split(/,\s*|\s+&\s+|\s+and\s+/i).map(t => t.replace(/^and\s+/i, '').trim()).filter(Boolean);

// letters flip in, words never break apart; the last word of a multi-word title is drawn as an outline
function Flip({ text }: { text: string }) {
  const words = text.split(' ');
  let n = 0;
  const word = (w: string, k: number) => <span className="w" key={k}>{[...w].map((c, j) => <span className="ch" key={j} style={{ '--n': n++ } as React.CSSProperties}>{c}</span>)}</span>;
  const head = words.length > 1 ? words.slice(0, -1) : words, last = words.length > 1 ? words.slice(-1) : [];
  const out: ReactNode[] = [];
  head.forEach((w, i) => { if (i) out.push(' '); out.push(word(w, i)); });
  if (last.length) out.push(' ', <em key="e">{last.map((w, i) => word(w, 100 + i))}</em>);
  return <>{out}</>;
}

// a dish goes into the bag, and the button says so for a moment
function useAdded(): [boolean, () => void] {
  const [on, setOn] = useState(false), t = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(t.current), []);
  return [on, () => { setOn(true); clearTimeout(t.current); t.current = setTimeout(() => setOn(false), 900); }];
}
const pick = (n: string, p: number, i: string, from: Element | null) => addToBag({ kind: 'fixed', id: 'fixed', n, unit: p, img: abs(i) }, from);

export function PickButton({ n, p, i, label }: { n: string; p: number; i: string; label: string }) {
  const [added, flash] = useAdded();
  return <button type="button" className={'dc-add' + (added ? ' added' : '')} aria-label={label} onClick={e => { pick(n, p, i, e.currentTarget); flash(); }}><span aria-hidden="true">+</span></button>;
}

// ------------------------------------------------------------------ the category wheel
type WheelProps = { wheel: WheelItem[]; kick: ReactNode; title: ReactNode; desc: ReactNode; spin: ReactNode; go: ReactNode; dish: string };
type Dish = { id: number; src: string; alt: string; leaving?: boolean; first?: boolean };

function DishImg({ d, onGone }: { d: Dish; onGone: (id: number) => void }) {
  const ref = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const im = ref.current; if (!im || d.first || reduced()) return;
    im.animate([{ opacity: 0, transform: 'rotate(-140deg) scale(.45)' }, { opacity: 1, transform: 'none' }], { duration: 700, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' });
  }, [d.first]);
  useEffect(() => {
    const im = ref.current; if (!im || !d.leaving) return;
    if (reduced()) { onGone(d.id); return; }
    const tr = getComputedStyle(im).transform;
    const a = im.animate([{ opacity: 1, transform: tr === 'none' ? 'none' : tr }, { opacity: 0, transform: 'rotate(150deg) scale(.4)' }], { duration: 420, easing: 'ease-in', fill: 'forwards' });
    a.onfinish = () => onGone(d.id);
    return () => { a.onfinish = null; };
  }, [d.leaving, d.id, onGone]);
  return <img ref={ref} className={'mw-img' + (d.first ? ' drop' : '')} src={d.src} alt={d.alt} decoding="async" {...(d.first ? { width: 1300, height: 1301, fetchPriority: 'high' as const } : {})} />;
}

export function MenuWheel({ wheel, kick, title, desc, spin, go, dish }: WheelProps) {
  const N = wheel.length, STEP = 360 / N;
  const [cur, setCur] = useState(-1);
  const [dishes, setDishes] = useState<Dish[]>([{ id: 0, src: dish, alt: 'A pepperoni pizza', first: true }]);
  const wheelRef = useRef<HTMLDivElement>(null), labels = useRef<SVGGElement>(null), api = useRef<{ goTo: (i: number, turn?: number) => void; cur: () => number } | null>(null), uid = useRef(1);
  const gone = useRef((id: number) => setDishes(d => d.filter(x => x.id !== id))).current;

  useEffect(() => {
    const wh = wheelRef.current, lab = labels.current; if (!wh || !lab) return;
    const S = scope(), reduce = reduced(), ls = [...lab.querySelectorAll('.mw-l')];
    let ang = reduce ? 0 : 220, target = 0, c = -1, drag: any = null, raf = 0;
    const wrapTo = (a: number, ref: number) => a + Math.round((ref - a) / 360) * 360;
    const idxOf = (a: number) => ((Math.round(-a / STEP) % N) + N) % N;
    const paint = () => { lab.setAttribute('transform', `rotate(${ang.toFixed(2)} 300 300)`); const i = idxOf(ang); ls.forEach((l, k) => l.classList.toggle('on', k === i)); };
    const loop = () => {
      raf = 0;
      if (!drag) { ang += (target - ang) * (reduce ? 1 : .12); if (Math.abs(target - ang) < .03) ang = target; }
      paint();
      if (drag || ang !== target) raf = S.raf(loop);
    };
    const kick2 = () => { if (!raf) raf = S.raf(loop); };
    const center = () => { const r = wh.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
    const show = (i: number) => {
      if (i === c) return; c = i; setCur(i);
      const w = wheel[i];
      setDishes(d => [...d.map(x => ({ ...x, leaving: true })), { id: uid.current++, src: abs(w.img), alt: w.title }]);
    };
    const goTo = (i: number, extra = 0) => { i = ((i % N) + N) % N; target = wrapTo(-i * STEP, ang) - extra * 360; show(i); kick2(); };
    api.current = { goTo, cur: () => c };
    S.on(wh, 'keydown', (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); goTo(c + 1); }
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); goTo(c < 0 ? N - 1 : c - 1); }
    });
    S.on(wh, 'pointerdown', (e: PointerEvent) => {
      if (e.button > 0) return;
      const [cx, cy] = center();
      drag = { a: Math.atan2(e.clientY - cy, e.clientX - cx), v: 0, moved: 0, x: e.clientX, y: e.clientY, label: e.target instanceof Element ? e.target.closest('.mw-l') : null, t: performance.now() };
      try { wh.setPointerCapture(e.pointerId); } catch { /* gone */ }
      wh.classList.add('drag'); kick2();
    });
    S.on(wh, 'pointermove', (e: PointerEvent) => {
      if (!drag) return;
      const [cx, cy] = center(), a = Math.atan2(e.clientY - cy, e.clientX - cx);
      let d = (a - drag.a) * 57.2958; if (d > 180) d -= 360; if (d < -180) d += 360;
      const now = performance.now(), dt = Math.max(8, now - drag.t);
      drag.a = a; drag.t = now; drag.v = drag.v * .5 + (d / dt * 16) * .5; drag.moved = Math.max(drag.moved, Math.hypot(e.clientX - drag.x, e.clientY - drag.y));
      ang += d;
    });
    const up = () => {
      if (!drag) return; const d = drag; drag = null; wh.classList.remove('drag');
      if (d.moved < 6) { if (d.label) goTo(+d.label.dataset.i); else goTo(c < 0 ? 1 : c + 1); return; }
      const fling = ang + d.v * 9, i = idxOf(fling);
      target = wrapTo(-i * STEP, fling); show(i); kick2();
    };
    S.on(wh, 'pointerup', up); S.on(wh, 'pointercancel', up);
    paint(); kick2();
    return () => { api.current = null; S.stop(); };
  }, [N, STEP, wheel]);

  const A = () => api.current;
  const w = cur >= 0 ? wheel[cur] : null;
  const rows = 'Menu '.repeat(14);
  return (
    <section className="mw" id="top" aria-label="Menu categories">
      <div className="mw-rows" aria-hidden="true"><div>{rows}</div><div className="o">{rows}</div><div>{rows}</div><div className="o">{rows}</div></div>
      <div className="wrap mw-grid">
        <div className="mw-copy" aria-live="polite">
          <p className="kicker mw-kick"><span>{w ? `${String(cur + 1).padStart(2, '0')} / ${N} · ${w.kick}` : kick}</span></p>
          {w ? <h1 className="mw-title" key={cur}><Flip text={w.title} /></h1> : title}
          <p className="mw-desc">{w ? w.desc : desc}</p>
          <p className="mw-price">{w ? w.price : ''}</p>
          <p className="pills mw-pills">
            <button type="button" className="pill pill-cream mw-spin" onClick={() => { const a = A(); if (!a) return; const c = a.cur(); a.goTo(c < 0 ? 1 + Math.floor(Math.random() * (N - 1)) : c + 1 + Math.floor(Math.random() * (N - 1)), 1); }}>{spin} <span aria-hidden="true">↻</span></button>
            <a className="pill pill-line mw-go" href={w ? w.href : '#m-pies'}>{w ? w.cta : go} <b></b></a>
          </p>
        </div>
        <div className="mw-wheel-wrap">
          <div className="mw-wheel" id="mw-wheel" tabIndex={0} role="group" aria-roledescription="wheel" aria-label="Menu wheel. Use the left and right arrow keys to turn it." ref={wheelRef}>
            <svg className="mw-ring" viewBox="0 0 600 600" aria-hidden="true"><defs><path id="mw-path" d="M300,562 a262,262 0 1,1 0.01,0" /></defs>
              <circle cx="300" cy="300" r="296" className="mw-disc" /><circle cx="300" cy="300" r="226" className="mw-dash" />
              <g className="mw-labels" ref={labels}>{wheel.map((x, i) => <text className="mw-l" data-i={i} key={i}><textPath href="#mw-path" startOffset={`${(((i / N) + .5) % 1 * 100).toFixed(3)}%`} textAnchor="middle">{x.ring.toUpperCase()}</textPath></text>)}</g>
            </svg>
            <span className="mw-pointer" aria-hidden="true"></span>
            <div className="mw-dish">{dishes.map(d => <DishImg key={d.id} d={d} onGone={gone} />)}</div>
          </div>
          <div className="mw-arrows">
            <button type="button" className="mw-prev" aria-label="Previous category" onClick={() => { const a = A(); if (a) { const c = a.cur(); a.goTo(c < 0 ? N - 1 : c - 1); } }}><span aria-hidden="true">‹</span></button>
            <span className="mw-count" aria-hidden="true">{w ? `${cur + 1} of ${N}` : 'Spin me'}</span>
            <button type="button" className="mw-next" aria-label="Next category" onClick={() => { const a = A(); if (a) { const c = a.cur(); a.goTo(c < 0 ? 1 : c + 1); } }}><span aria-hidden="true">›</span></button>
          </div>
        </div>
        <ol className="mw-list" aria-label="Categories">{wheel.map((x, i) => <li key={i}><button type="button" data-i={i} aria-current={cur < 0 ? undefined : cur === i ? 'true' : 'false'} onClick={() => A() && A()!.goTo(i)}>{x.kick}</button></li>)}</ol>
      </div>
    </section>
  );
}

// ------------------------------------------------------------------ section tabs that follow the scroll
export function MenuTabs({ tabs }: { tabs: [string, string][] }) {
  const [on, setOn] = useState(0);
  const nav = useRef<HTMLElement>(null), strip = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const S = scope(), bar = document.getElementById('bar'), n = nav.current, s = strip.current; if (!n || !s) return;
    const secs = tabs.map(([k]) => document.getElementById(k));
    const under = () => { if (bar) n.style.top = `${bar.offsetHeight - 1}px`; };   // right under the header, whatever its height
    if (bar) { under(); S.ro(under).observe(bar); S.on(window, 'resize', under); }
    let last = -1;
    const run = () => {
      let cur = 0; secs.forEach((x, i) => { if (x && x.getBoundingClientRect().top < 190) cur = i; });
      if (cur !== last) { last = cur; setOn(cur); }
      const a = s.children[cur] as HTMLElement | undefined;
      if (a && s.scrollWidth > s.clientWidth) { const want = a.offsetLeft - s.clientWidth / 2 + a.offsetWidth / 2; if (Math.abs(s.scrollLeft - want) > 40) s.scrollTo({ left: want, behavior: 'smooth' }); }
    };
    S.on(window, 'scroll', run, { passive: true }); run();
    return () => S.stop();
  }, [tabs]);
  return <nav className="mtabs" aria-label="Menu sections" ref={nav}><div className="mtabs-in" ref={strip}>{tabs.map(([k, t], i) => <a href={`#${k}`} key={k} className={on === i ? 'on' : undefined}>{t}</a>)}</div></nav>;
}

// ------------------------------------------------------------------ watch it build (the dialog)
const SPR: [RegExp, string, number, number][] = [[/pepperoni/i, 'pepperoni', 4, .13], [/mushroom/i, 'mushroom', 3, .12], [/green pepper/i, 'pepper', 3, .14], [/olive/i, 'olive', 4, .07], [/tomato/i, 'tomato', 3, .1], [/jalape|hot pepper/i, 'chilli', 2, .15], [/spinach|arugula|basil|pesto/i, 'basil', 4, .11]];
type Wib = { pie: PieData; price: number; sizeLabel: string };
function WatchItBuild({ open, onClose }: { open: Wib | null; onClose: () => void }) {
  const dlg = useRef<HTMLDialogElement>(null), cv = useRef<HTMLCanvasElement>(null), drop = useRef<HTMLDivElement>(null), stage = useRef<HTMLDivElement>(null);
  const [steps, setSteps] = useState<{ t: string; on: boolean; done: boolean }[]>([]);
  const [run, setRun] = useState(0);
  const [added, flash] = useAdded();
  useEffect(() => { const d = dlg.current; if (!d) return; if (open && !d.open) d.showModal(); if (!open && d.open) d.close(); }, [open]);
  // the pizza is painted on in splats, step by step, as the toppings land
  useEffect(() => {
    const c = cv.current, dr = drop.current; if (!open || !c || !dr) return;
    const g = c.getContext('2d'); if (!g) return;
    const S = scope(), reduce = reduced(), fin = new Image();
    let splats: { x: number; y: number; r: number; t: number }[] = [], full = 0, raf = 0, seed = 3;
    const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    function draw() {
      raf = 0; const Sz = c!.width, now = performance.now();
      g!.globalCompositeOperation = 'source-over'; g!.clearRect(0, 0, Sz, Sz); g!.fillStyle = '#000';
      let busy = false;
      for (const s of splats) { const k = cl((now - s.t) / 520); if (k < 1) busy = true; const e = 1 - Math.pow(1 - k, 3); g!.beginPath(); g!.arc(s.x * Sz, s.y * Sz, s.r * Sz * e, 0, 6.283); g!.fill(); }
      if (full) { const k = cl((now - full) / 700); if (k < 1) busy = true; g!.beginPath(); g!.arc(Sz / 2, Sz / 2, Sz * .72 * (1 - Math.pow(1 - k, 3)), 0, 6.283); g!.fill(); }
      g!.globalCompositeOperation = 'source-in';
      if (fin.complete && fin.naturalWidth) g!.drawImage(fin, 0, 0, Sz, Sz);
      g!.globalCompositeOperation = 'source-over';
      if (busy) raf = S.raf(draw);
    }
    const redraw = () => { if (!raf) raf = S.raf(draw); };
    const sprinkle = ([, file, variants, size]: [RegExp, string, number, number], count: number) => {
      for (let i = 0; i < count; i++) {
        const r = 36 * Math.sqrt(rnd()), a = rnd() * 6.283, el = new Image();
        el.src = `/assets/img/toppings/${file}-${i % variants + 1}.webp`; el.alt = '';
        el.style.cssText = `left:${(50 + r * Math.cos(a)).toFixed(1)}%;top:${(50 + r * Math.sin(a)).toFixed(1)}%;width:${size * 100}%;--r0:${(rnd() * 360) | 0}deg;--r1:${(rnd() * 360) | 0}deg;--dl:${i * 70}ms`;
        dr.append(el);
      }
    };
    dr.textContent = ''; dr.classList.remove('fade');
    const tk = tokens(open.pie.d), all = ['Dough, sauce & cheese', ...tk], per = reduce ? 0 : 820, n = tk.length, PER = Math.max(6, Math.round(64 / Math.max(n, 1)));
    setSteps(all.map(t => ({ t, on: false, done: false })));
    const mark = (j: number, k: 'on' | 'done') => setSteps(s => s.map((x, i) => (i === j ? { ...x, [k]: true } : x)));
    fin.onload = redraw; fin.src = open.pie.img; redraw();
    mark(0, 'on'); S.later(() => mark(0, 'done'), per * .6);
    tk.forEach((t, j) => S.later(() => {
      mark(j + 1, 'on');
      for (let k = 0; k < PER; k++) { const r = .4 * Math.sqrt(rnd()), a = rnd() * 6.283; splats.push({ x: .5 + r * Math.cos(a), y: .5 + r * Math.sin(a), r: .06 + rnd() * .05, t: performance.now() + k * 18 }); }
      const s = SPR.find(([re]) => re.test(t)); if (s && !reduce) sprinkle(s, 5);
      redraw(); S.later(() => mark(j + 1, 'done'), per * .6);
    }, per * (j + 1)));
    S.later(() => { full = performance.now(); redraw(); dr.classList.add('fade'); }, per * (n + 1) + 200);
    return () => { S.stop(); };
  }, [open, run]);
  const p = open && open.pie;
  const words = p ? p.n.split(' ') : [];
  return (
    <dialog className="wib" id="wib" aria-labelledby="wib-title" ref={dlg} onClose={onClose} onClick={e => { if (e.target === dlg.current) onClose(); }}>
      <button type="button" className="wib-x" aria-label="Close" onClick={onClose}><span aria-hidden="true">×</span></button>
      <div className="wib-grid">
        <div className="wib-copy"><p className="kicker wib-kick">{p ? p.g + (p.x ? ` · +$${p.x}` : '') : ''}</p>
          <h2 id="wib-title">{p ? <>{words.slice(0, -1).join(' ') || p.n}{p.n.includes(' ') ? <> <em>{words[words.length - 1]}</em></> : null}</> : <>Watch it <em>build.</em></>}</h2>
          <ol className="wib-steps">{steps.map((s, i) => <li key={(p ? p.n : '') + run + '-' + i} className={[s.on ? 'on' : '', s.done ? 'done' : ''].filter(Boolean).join(' ') || undefined}>{s.t}</li>)}</ol></div>
        <div className="wib-stage" ref={stage}><img className="wib-base" src="/assets/img/cheese-pie.webp" alt="" /><canvas className="wib-canvas" width={900} height={900} ref={cv}></canvas><div className="wib-drop" ref={drop}></div></div>
        <div className="wib-side"><p className="wib-price">{open ? money(open.price) : ''}</p><p className="wib-size">{open ? open.sizeLabel : ''}</p>
          <p className="pills"><button type="button" className={'pill pill-red wib-add' + (added ? ' added' : '')} onClick={() => { if (!open) return; pick(`${open.pie.n} · ${open.sizeLabel}`, open.price, open.pie.img, stage.current); flash(); }}>Add to my picks <span aria-hidden="true">+</span></button>
            <button type="button" className="pill pill-line wib-replay" onClick={() => setRun(r => r + 1)}>Replay <span aria-hidden="true">↻</span></button></p></div>
      </div>
    </dialog>
  );
}

// ------------------------------------------------------------------ the pizza lineup: pizzas roll along a track like wheels
type LineupProps = { pies: PieData[]; sizes: [string, string, number][]; specialty: number; gourmet: number; watch: ReactNode; addLabel: ReactNode; note: string };
export function PizzaLineup({ pies, sizes, specialty, gourmet, watch, addLabel, note }: LineupProps) {
  const N = pies.length;
  const [cur, setCur] = useState(0);
  const [size, setSize] = useState(2);
  const [wib, setWib] = useState<Wib | null>(null);
  const [added, flash] = useAdded();
  const track = useRef<HTMLDivElement>(null), api = useRef<{ goTo: (i: number) => void } | null>(null), curRef = useRef(0), sizeRef = useRef(2);
  curRef.current = cur; sizeRef.current = size;
  const priceOf = (i: number, s: number) => sizes[s][2] + pies[i].x;
  const sizeLabel = (s: number) => `${sizes[s][0]} ${sizes[s][1]}`;
  const watchIt = () => { const i = curRef.current, s = sizeRef.current; setWib({ pie: pies[i], price: priceOf(i, s), sizeLabel: sizeLabel(s) }); };
  const watchRef = useRef(watchIt); watchRef.current = watchIt;

  useEffect(() => {
    const tr = track.current; if (!tr) return;
    const S = scope(), reduce = reduced(), els = [...tr.querySelectorAll<HTMLElement>('.mpz-pie')];
    let pos = 0, target = 0, drag: any = null, raf = 0, pz = 380, gap = 340;
    function render() {
      els.forEach((el, i) => {
        const d = i - pos, ad = Math.abs(d);
        if (ad > 3.2) { el.style.visibility = 'hidden'; return; }
        el.style.visibility = '';
        const s = 1 - Math.min(ad, 2.4) * .24, x = Math.sign(d) * (Math.min(ad, 1) * gap + Math.max(0, ad - 1) * gap * .62);
        const rot = x / (pz / 2) * 57.2958 + i * 47;
        el.style.transform = `translate3d(${x.toFixed(1)}px, ${(ad * ad * 6).toFixed(1)}px, 0) scale(${s.toFixed(3)}) rotate(${rot.toFixed(1)}deg)`;
        el.style.opacity = cl(2.9 - ad, 0, 1).toFixed(2); el.style.zIndex = String(40 - Math.round(ad * 10));
      });
    }
    const measure = () => { const w = innerWidth; pz = Math.round(cl(w < 600 ? w * .6 : w * .27, 220, 420)); gap = pz * (w < 600 ? .8 : .95); tr.style.setProperty('--pz', pz + 'px'); render(); };
    const loop = () => {
      raf = 0;
      if (!drag) { pos += (target - pos) * (reduce ? 1 : .12); if (Math.abs(target - pos) < .0015) pos = target; }
      render(); if (drag || pos !== target) raf = S.raf(loop);
    };
    const kick = () => { if (!raf) raf = S.raf(loop); };
    const goTo = (i: number) => { target = cl(Math.round(i), 0, N - 1); setCur(target); kick(); };
    api.current = { goTo };
    S.on(tr, 'keydown', (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') { e.preventDefault(); goTo(curRef.current + 1); } else if (e.key === 'ArrowLeft') { e.preventDefault(); goTo(curRef.current - 1); }
      else if (e.key === 'Enter' && e.target === tr) watchRef.current();
    });
    S.on(tr, 'pointerdown', (e: PointerEvent) => {
      const t = e.target instanceof Element ? e.target : null;
      if (e.button > 0 || (t && t.closest('.mpz-arrow'))) return;
      drag = { x: e.clientX, y: e.clientY, p: pos, v: 0, lx: e.clientX, t: performance.now(), moved: 0, pie: t && t.closest('.mpz-pie'), id: e.pointerId, live: false };
    });
    S.on(tr, 'pointermove', (e: PointerEvent) => {
      if (!drag) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.live) { if (Math.abs(dx) < 6) { if (Math.abs(dy) > 10) drag = null; return; } drag.live = true; try { tr.setPointerCapture(drag.id); } catch { /* gone */ } tr.classList.add('drag'); kick(); }
      const now = performance.now(); drag.v = (e.clientX - drag.lx) / Math.max(8, now - drag.t); drag.lx = e.clientX; drag.t = now; drag.moved = Math.abs(dx);
      pos = cl(drag.p - dx / gap, -.45, N - .55);
    });
    const up = () => {
      if (!drag) return; const d = drag; drag = null; tr.classList.remove('drag');
      if (!d.live) { if (d.pie) { const i = +d.pie.dataset.i; i === curRef.current ? watchRef.current() : goTo(i); } return; }
      goTo(pos - d.v * 9);
    };
    S.on(tr, 'pointerup', up); S.on(tr, 'pointercancel', up);
    S.on(tr, 'click', (e: MouseEvent) => { const b = e.target instanceof Element ? e.target.closest('.mpz-pie') as HTMLElement | null : null; if (b && e.detail === 0) { const i = +(b.dataset.i || 0); i === curRef.current ? watchRef.current() : goTo(i); } });
    S.on(window, 'resize', measure);
    measure();
    // the lineup rolls in from the right the first time it is seen
    if (!reduce) { pos = 3.2; render(); S.io((es, ob) => { if (es[0].isIntersecting) { ob.disconnect(); kick(); } }, { threshold: .3 }).observe(tr); }
    return () => { api.current = null; S.stop(); };
  }, [N]);

  const p = pies[cur], tk = tokens(p.d);
  return (
    <>
      <section className="mpz" id="m-pies">
        <div className="wrap mpz-head">
          <p className="kicker mpz-kick">{`${p.g} · ${cur + 1} of ${N}${p.x ? ` · +$${p.x}` : ''}`}</p>
          <h2 className="mpz-name" key={cur}><Flip text={p.n} /></h2>
          <div className="mpz-groups" role="group" aria-label="Jump to">
            <button type="button" className="chip" data-go="0" aria-pressed={p.g === 'Specialty'} onClick={() => api.current && api.current.goTo(0)}>Specialty Pizzas · {specialty}</button>
            <button type="button" className="chip" data-go={specialty} aria-pressed={p.g !== 'Specialty'} onClick={() => api.current && api.current.goTo(specialty)}>Gourmet Pizzas · {gourmet}</button>
          </div>
        </div>
        <div className="mpz-track" tabIndex={0} aria-roledescription="carousel" aria-label="Specialty and gourmet pizzas. Use the arrow keys to roll them." ref={track}>
          <div className="mpz-rail">{pies.map((x, i) => <button type="button" className="mpz-pie" data-i={i} tabIndex={-1} aria-label={x.n} aria-current={cur === i ? 'true' : 'false'} key={i}><img src={x.shown} alt="" loading={i < 3 ? 'eager' : 'lazy'} draggable={false} /></button>)}</div>
          <button type="button" className="mpz-arrow mpz-prev" aria-label="Previous pizza" onClick={() => api.current && api.current.goTo(curRef.current - 1)}><span aria-hidden="true">‹</span></button>
          <button type="button" className="mpz-arrow mpz-next" aria-label="Next pizza" onClick={() => api.current && api.current.goTo(curRef.current + 1)}><span aria-hidden="true">›</span></button>
        </div>
        <div className="wrap mpz-info">
          <p className="mpz-desc" aria-live="polite">{p.d}</p>
          <div className="mpz-tops" aria-hidden="true">{tk.map((t, k) => <span key={cur + '-' + k} style={{ '--n': k } as React.CSSProperties}>{t}</span>)}</div>
          <div className="mpz-sizes" role="group" aria-label="Size and price">{sizes.map(([s, n], i) => <button type="button" className="mpz-size" data-s={i} aria-pressed={i === size} key={i} onClick={() => setSize(i)}><b>{s}</b><span>{n}</span><em>{money(priceOf(cur, i))}</em></button>)}</div>
          <p className="mpz-cta"><button type="button" className="pill pill-ink mpz-watch" onClick={watchIt}>{watch} <span aria-hidden="true">▶</span></button>
            <button type="button" className={'pill pill-red mpz-add' + (added ? ' added' : '')} onClick={e => { const btn = e.currentTarget; const img = track.current && track.current.querySelectorAll('.mpz-pie img')[cur]; pick(`${p.n} · ${sizeLabel(size)}`, priceOf(cur, size), p.img, img || btn); flash(); }}>{addLabel} <span aria-hidden="true">+</span></button></p>
          <p className="mnote mnote-auto">{note}</p>
          <ul className="sr">{pies.map((x, i) => <li key={i}>{x.n}{x.x ? ` (+$${x.x})` : ''}: {x.d}</li>)}</ul>
        </div>
      </section>
      <WatchItBuild open={wib} onClose={() => setWib(null)} />
    </>
  );
}

// ------------------------------------------------------------------ category scenes: the dish spins in with the scroll, cards are dealt, drag the dish to spin it
export function SceneFx() {
  useEffect(() => {
    const S = scope(), reduce = reduced(), scenes = [...document.querySelectorAll<HTMLElement>('[data-scene]')];
    const st = scenes.map(s => ({ s, dish: s.querySelector<HTMLElement>('.msc-dish')!, dir: s.classList.contains('msc-flip') ? -1 : 1, spin: 0, v: 0, drag: null as any, vis: false })).filter(o => o.dish);
    const deal = S.io(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('dealt'); deal.unobserve(e.target); } }), { threshold: .18 });
    scenes.forEach(s => deal.observe(s));
    let raf = 0;
    const kick = () => { if (!raf) raf = S.raf(loop); };
    const vis = S.io(es => es.forEach(e => { const o = st.find(x => x.s === e.target); if (!o) return; o.vis = e.isIntersecting; if (o.vis) kick(); }), { rootMargin: '120px 0px' });
    scenes.forEach(s => vis.observe(s));
    function loop() {
      raf = 0; let any = false; const H = innerHeight, small = innerWidth < 900;
      for (const o of st) {
        if (!o.vis) continue; any = true;
        const r = (o.dish.parentElement as HTMLElement).getBoundingClientRect(), p = cl((H - r.top) / (H * .85)), e = 1 - Math.pow(1 - p, 3);
        if (!o.drag) { o.spin += o.v; o.v *= .95; if (Math.abs(o.v) < .01) o.v = 0; }
        const x = reduce ? 0 : (1 - e) * (small ? 30 : 50) * o.dir, rot = reduce ? o.spin : (1 - e) * 220 * o.dir + (r.top + r.height / 2 - H / 2) * -.06 + o.spin;
        o.dish.style.transform = `translate3d(${x.toFixed(2)}%, 0, 0) rotate(${rot.toFixed(2)}deg) scale(${(reduce ? 1 : .72 + e * .28).toFixed(3)})`;
      }
      if (any) raf = S.raf(loop);
    }
    st.forEach(o => {
      S.on(o.dish, 'pointerdown', (e: PointerEvent) => { if (e.button > 0) return; o.drag = { x: e.clientX, s: o.spin, lx: e.clientX, live: false, id: e.pointerId, y: e.clientY }; });
      S.on(o.dish, 'pointermove', (e: PointerEvent) => {
        if (!o.drag) return; const dx = e.clientX - o.drag.x;
        if (!o.drag.live) { if (Math.abs(dx) < 5) { if (Math.abs(e.clientY - o.drag.y) > 10) o.drag = null; return; } o.drag.live = true; try { o.dish.setPointerCapture(o.drag.id); } catch { /* gone */ } }
        o.v = (e.clientX - o.drag.lx) * .5; o.drag.lx = e.clientX; o.spin = o.drag.s + dx * .7; kick();
      });
      const up = () => { if (!o.drag) return; const was = o.drag.live; o.drag = null; if (!was) { o.v = 26; kick(); } };
      S.on(o.dish, 'pointerup', up); S.on(o.dish, 'pointercancel', up);
      S.on(o.dish, 'keydown', (e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); o.v = 26; kick(); } });
    });
    S.on(window, 'scroll', kick, { passive: true });
    return () => S.stop();
  }, []);
  return null;
}
