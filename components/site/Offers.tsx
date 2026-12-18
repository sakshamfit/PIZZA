'use client';
// Offers: flick or spin the deal pizza; the slice that stops under the pointer lifts out and its deal opens.
// Below: scratch cards for every deal, and codes that copy with a tap.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { scope, cl, reduced } from '@/lib/site/scope';
import { ORDER } from '@/lib/site/links';
import { Jump } from '@/lib/site/markup';
import type { Deal } from '@/lib/site/model';

const C = 320, R = 280;
const rad = (a: number) => a * Math.PI / 180, pt = (a: number, r: number) => [C + Math.cos(rad(a)) * r, C + Math.sin(rad(a)) * r];
const smooth = (): ScrollBehavior => (reduced() ? 'auto' : 'smooth');

export function CodeButton({ name, code }: { name: string; code: string }) {
  const [copied, setCopied] = useState(false);
  const t = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(t.current), []);
  const copy = async () => {
    try { await navigator.clipboard.writeText(code); } catch { /* not allowed here */ }
    setCopied(true); clearTimeout(t.current); t.current = setTimeout(() => setCopied(false), 1800);
  };
  return <button type="button" className={'code' + (copied ? ' copied' : '')} data-code={code} onClick={copy}><span>{name}</span><b>{code}</b><i>{copied ? 'Copied' : 'Copy'}</i></button>;
}

type WheelProps = { deals: Deal[]; labels: string[]; copy: ReactNode; spinIt: ReactNode; seeAll: ReactNode; sideKick: ReactNode; pie: string };
export function SpinSection({ deals, labels, copy, spinIt, seeAll, sideKick, pie }: WheelProps) {
  const N = labels.length, STEP = 360 / N;
  const [sel, setSel] = useState(-1);
  const [used, setUsed] = useState(false);
  const wheel = useRef<HTMLDivElement>(null), rot = useRef<HTMLDivElement>(null);
  const api = useRef<{ randomSpin: () => void; goTo: (i: number) => void } | null>(null);

  // the slices, the cuts between them and the labels, drawn once from the deals
  const geo = labels.map((label, i) => {
    const a = -90 + i * STEP, [x1, y1] = pt(a - STEP / 2, R), [x2, y2] = pt(a + STEP / 2, R), [lx, ly] = pt(a, 184), [ex, ey] = pt(a - STEP / 2, R + 2);
    const P = (aa: number) => `${(50 + Math.cos(rad(aa)) * 76).toFixed(2)}% ${(50 + Math.sin(rad(aa)) * 76).toFixed(2)}%`;
    return { a, hole: `M${C},${C} L${x1.toFixed(1)},${y1.toFixed(1)} A${R},${R} 0 0 1 ${x2.toFixed(1)},${y2.toFixed(1)} Z`, ex: ex.toFixed(1), ey: ey.toFixed(1),
      lx: +lx.toFixed(1), ly: +ly.toFixed(1), r: i * STEP, w: Math.max(110, label.length * 14 + 34), clip: `polygon(50% 50%, ${P(a - STEP / 2)}, ${P(a)}, ${P(a + STEP / 2)})` };
  });
  const tagAt = (i: number, k: number) => { const g = geo[i], a = rad(g.a); return `translate(${(g.lx + Math.cos(a) * 62 * k).toFixed(1)} ${(g.ly + Math.sin(a) * 62 * k).toFixed(1)}) rotate(${g.r})`; };

  useEffect(() => {
    const wh = wheel.current, ro = rot.current; if (!wh || !ro || !N) return;
    const S = scope(), reduce = reduced();
    let ang = 0, vel = 0, mode = 'idle', tw: any = null, drag: any = null, cur = -1, raf = 0, last = 0, usedL = false, vis = true;
    const idxAt = (a: number) => ((Math.round(-a / STEP) % N) + N) % N;
    const nearest = (base: number, ref: number) => base + Math.round((ref - base) / 360) * 360;
    const center = () => { const r = wh.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
    const apply = () => { ro.style.transform = `rotate(${ang.toFixed(2)}deg)`; };
    const lower = () => { if (cur < 0) return; cur = -1; setSel(-1); };
    const lift = (i: number) => {
      cur = i; setSel(i);
      if (innerWidth < 1100) S.later(() => { const d = document.getElementById(`deal-${deals[i].key}`); if (d) d.scrollIntoView({ behavior: smooth(), block: 'nearest' }); }, 350);
    };
    function loop(now: number) {
      raf = 0; const dt = last ? Math.min(.05, (now - last) / 1000) : .016; last = now;
      if (mode === 'free') { ang += vel * dt; vel *= Math.exp(-1.15 * dt); if (Math.abs(vel) < 30) settleTo(nearest(-idxAt(ang + vel * .15) * STEP, ang), 480); }
      else if (mode === 'tween') { const k = tw.d ? cl((now - tw.t0) / tw.d) : 1, e = 1 - Math.pow(1 - k, 3); ang = tw.a + (tw.b - tw.a) * e; if (k >= 1) { mode = 'idle'; ang = tw.b; lift(idxAt(ang)); } }
      else if (!usedL && !drag && !reduce) ang += 6 * dt;
      apply();
      if (!raf) { if (vis && (mode !== 'idle' || drag || (!usedL && !reduce))) raf = S.raf(loop); else last = 0; }
    }
    const kick = () => { if (!raf) raf = S.raf(loop); };
    function settleTo(b: number, d: number) { mode = 'tween'; tw = { a: ang, b, t0: performance.now(), d: reduce ? 0 : d }; kick(); }
    const touch = () => { usedL = true; setUsed(true); };
    function spin(v: number) { lower(); touch(); if (reduce) { settleTo(-Math.floor(Math.random() * N) * STEP, 0); return; } mode = 'free'; vel = v; kick(); }
    const randomSpin = () => spin(780 + Math.random() * 560);
    const goTo = (i: number) => { lower(); touch(); settleTo(nearest(-i * STEP, ang) + 720, 1800); };
    api.current = { randomSpin, goTo };

    S.on(wh, 'pointerdown', (e: PointerEvent) => {
      if (e.button > 0) return; const [cx, cy] = center();
      drag = { a: Math.atan2(e.clientY - cy, e.clientX - cx), t: performance.now(), v: 0, moved: 0, x: e.clientX, y: e.clientY };
      try { wh.setPointerCapture(e.pointerId); } catch { /* gone */ }
      wh.classList.add('drag'); lower(); mode = 'idle'; touch(); kick();
    });
    S.on(wh, 'pointermove', (e: PointerEvent) => {
      if (!drag) return; const [cx, cy] = center(), a = Math.atan2(e.clientY - cy, e.clientX - cx);
      let d = (a - drag.a) * 57.2958; if (d > 180) d -= 360; if (d < -180) d += 360;
      const now = performance.now(), dt = Math.max(8, now - drag.t);
      drag.a = a; drag.t = now; drag.v = drag.v * .4 + (d / dt * 1000) * .6; drag.moved = Math.max(drag.moved, Math.hypot(e.clientX - drag.x, e.clientY - drag.y));
      ang += d; apply();
    });
    const up = () => {
      if (!drag) return; const d = drag; drag = null; wh.classList.remove('drag');
      if (d.moved < 8) randomSpin(); else if (Math.abs(d.v) > 140) spin(cl(d.v, -1800, 1800)); else settleTo(nearest(-idxAt(ang) * STEP, ang), 420);
    };
    S.on(wh, 'pointerup', up); S.on(wh, 'pointercancel', up);
    S.on(wh, 'keydown', (e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); randomSpin(); } });
    S.io(es => { vis = es[0].isIntersecting; if (vis) kick(); }).observe(wh);
    apply(); kick();
    return () => { api.current = null; S.stop(); };
  }, [N, STEP, deals]);

  const again = () => { if (api.current) api.current.randomSpin(); if (innerWidth < 1100 && wheel.current) wheel.current.scrollIntoView({ behavior: smooth(), block: 'center' }); };
  return (
    <div className="wrap spin-grid">
      <div className="spin-copy">
        {copy}
        <p className="pills"><button type="button" className="pill pill-red spin-go" onClick={() => api.current && api.current.randomSpin()}>{spinIt} <span aria-hidden="true">↻</span></button><a className="pill pill-line" href="#deals">{seeAll}</a></p>
      </div>
      <div className="spin-wheel-wrap" data-nofade="">
        <div className={'spin-wheel' + (used ? ' used' : '')} id="spin-wheel" role="button" tabIndex={0} aria-label="The deal pizza. Press Enter to spin it, or drag it round." ref={wheel}>
          <div className="sw-rot" ref={rot}>
            <img className="sw-pie" src={pie} alt="" draggable={false} fetchPriority="high" />
            <svg className="sw-svg" viewBox="0 0 640 640" aria-hidden="true">
              <g className="sw-holes">{geo.map((g, i) => <path key={i} className={'sw-hole' + (sel === i ? ' on' : '')} d={g.hole} />)}</g>
              <g className="sw-lines">{geo.map((g, i) => <line key={i} className="sw-line" x1={C} y1={C} x2={g.ex} y2={g.ey} />)}</g>
            </svg>
            {geo.map((g, i) => {
              const a = rad(g.a);
              return <img key={i} className={'sw-slice' + (sel === i ? ' up' : '')} data-i={i} src={pie} alt="" draggable={false}
                style={{ clipPath: g.clip, transform: sel === i ? `translate(${(Math.cos(a) * 9).toFixed(2)}%, ${(Math.sin(a) * 9).toFixed(2)}%) scale(1.06)` : undefined }} />;
            })}
            <svg className="sw-svg" viewBox="0 0 640 640" aria-hidden="true">
              <g className="sw-labels">{geo.map((g, i) => <g key={i} className={'sw-tag' + (sel === i ? ' on' : '')} data-x={g.lx} data-y={g.ly} data-r={g.r} transform={tagAt(i, sel === i ? 1 : 0)}><rect x={-g.w / 2} y={-24} width={g.w} height={48} rx={24} /><text textAnchor="middle" y={9}>{labels[i]}</text></g>)}</g>
            </svg>
          </div>
          <span className="sw-pointer" aria-hidden="true"></span>
          <span className="sw-hint" aria-hidden="true">Drag me</span>
        </div>
      </div>
      <div className={'spin-side' + (sel >= 0 ? ' has-deal' : '')}>
        <p className="kicker spin-side-k">{sideKick}</p>
        <ol className="spin-list">{deals.map((d, i) => <li key={d.key}><button type="button" data-i={i} className={sel === i ? 'on' : undefined} onClick={() => api.current && api.current.goTo(i)}><span>{d.title}</span><b>{d.big} {d.small}</b></button></li>)}</ol>
        <div className="deals">
          {deals.map((d, i) => (
            <article className={`deal deal-${d.tone}`} id={`deal-${d.key}`} data-i={i} hidden={sel !== i} tabIndex={-1} aria-label={`Your deal: ${d.title}`} key={d.key}>
              <p className="kicker">Your slice · {i + 1} of {deals.length}</p>
              <p className="deal-big"><strong>{d.big}</strong><span>{d.small}</span></p>
              <Jump as="h2">{d.title}</Jump><p>{d.line}</p>
              {d.codes.length ? <div className="codes">{d.codes.map(([n, c]) => <CodeButton key={c} name={n} code={c} />)}</div> : null}
              <p className="deal-fine">Valid on website orders only. T&amp;C apply.</p>
              <p className="pills"><a className="pill pill-red" href={ORDER} rel="noopener">Order now <b></b></a><button type="button" className="pill pill-ink deal-again" onClick={again}>Spin again <span aria-hidden="true">↻</span></button></p>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ scratch to reveal
export function ScratchCard({ tone, id, children }: { tone: string; id: string; children: ReactNode }) {
  const card = useRef<HTMLElement>(null), cv = useRef<HTMLCanvasElement>(null), inner = useRef<HTMLDivElement>(null);
  const [state, setState] = useState({ started: false, done: false });
  useEffect(() => {
    const el = card.current, c = cv.current; if (!el || !c) return;
    const g = c.getContext('2d'); if (!g) return;
    const S = scope(), css = getComputedStyle(document.documentElement);
    const bebas = css.getPropertyValue('--font-bebas').trim() || '"Bebas Neue"', inter = css.getPropertyValue('--font-inter').trim() || 'Inter';
    let w = 0, h = 0, drawing = false, last: number[] | null = null, checks = 0, started = false, done = false, pressT: any;
    const paint = () => {
      const r = el.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2); w = r.width; h = r.height; c.width = w * dpr; c.height = h * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0);
      const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#FFE9BD'); gr.addColorStop(.5, '#F6D89A'); gr.addColorStop(1, '#FFE9BD'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(77,32,28,.08)'; for (let y = 0; y < h; y += 26) for (let x = (y / 26) % 2 * 13; x < w; x += 26) { g.beginPath(); g.arc(x, y, 3, 0, 6.283); g.fill(); }
      g.fillStyle = '#B00510'; g.font = `400 58px ${bebas}, Impact, sans-serif`; g.textAlign = 'center'; g.fillText('SCRATCH ME', w / 2, h / 2 - 6);
      g.font = `600 13px ${inter}, sans-serif`; g.fillStyle = '#4D201C'; g.fillText('A HANDMADE DEAL IS HIDING HERE', w / 2, h / 2 + 24);
    };
    const reveal = () => { done = true; setState(x => ({ ...x, done: true })); if (inner.current) inner.current.animate([{ transform: 'scale(.96)' }, { transform: 'scale(1.02)' }, { transform: 'none' }], { duration: 500 }); };
    const scratchAt = (x: number, y: number) => { g.globalCompositeOperation = 'destination-out'; g.lineWidth = 46; g.lineCap = 'round'; g.beginPath(); if (last) g.moveTo(last[0], last[1]); else g.moveTo(x, y); g.lineTo(x, y); g.stroke(); last = [x, y]; };
    const cleared = () => { const d = g.getImageData(0, 0, c.width, c.height).data; let t = 0, n = 0; for (let i = 3; i < d.length; i += 4 * 97) { n++; if (d[i] < 20) t++; } return t / n; };
    S.on(c, 'pointerdown', (e: PointerEvent) => {
      drawing = true; last = null; if (!started) { started = true; setState(x => ({ ...x, started: true })); }
      try { c.setPointerCapture(e.pointerId); } catch { /* gone */ }
      const r = c.getBoundingClientRect(); scratchAt(e.clientX - r.left, e.clientY - r.top);
      S.clear(pressT); pressT = S.later(() => { if (!done && cleared() < .05) reveal(); }, 650);
    });
    S.on(c, 'pointermove', (e: PointerEvent) => { S.clear(pressT); if (!drawing) return; const r = c.getBoundingClientRect(); scratchAt(e.clientX - r.left, e.clientY - r.top); if (++checks % 8 === 0 && cleared() > .45) { drawing = false; reveal(); } });
    const up = () => { S.clear(pressT); if (!drawing) return; drawing = false; if (cleared() > .45) reveal(); };
    S.on(c, 'pointerup', up); S.on(c, 'pointercancel', up);
    S.on(c, 'dblclick', reveal);
    if (reduced()) reveal();
    else {
      paint();
      if (document.fonts) document.fonts.ready.then(() => { if (S.alive && !started) paint(); });
      S.on(window, 'resize', () => { if (!started && !done) paint(); });
    }
    return () => S.stop();
  }, []);
  return (
    <article className={`offer offer-${tone} rv`} id={id} ref={card}>
      <div className="offer-in" ref={inner}>{children}</div>
      <canvas className={'scratch' + (state.started ? ' started' : '') + (state.done ? ' done' : '')} aria-hidden="true" ref={cv}></canvas><span className="scratch-hint" aria-hidden="true">Scratch to reveal</span>
    </article>
  );
}
