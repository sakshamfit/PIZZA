'use client';
// The small interactive pieces of the inner pages: the store map and cards, the gift card, the call-a-store chips and the
// loyalty coin game.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Jump } from '@/lib/site/markup';
import { scope, finePointer, reduced } from '@/lib/site/scope';
import type { Loc } from '@/lib/site/model';

// ------------------------------------------------------------------ locations: cards and map pins point at each other
export function Stores({ locs }: { locs: Loc[] }) {
  const [on, setOn] = useState('');
  const cards = useRef<HTMLUListElement>(null);
  const la = locs.map(l => l.lat), lo = locs.map(l => l.lon);
  const pos = (lat: number, lon: number) => [10 + (lon - Math.min(...lo)) / (Math.max(...lo) - Math.min(...lo)) * 80, 10 + (Math.max(...la) - lat) / (Math.max(...la) - Math.min(...la)) * 80];
  const pick = (k: string, scroll?: boolean) => {
    setOn(k);
    if (scroll && cards.current) { const l = cards.current.querySelector(`[data-loc="${k}"]`); if (l) l.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'center' }); }
  };
  // on touch screens the card in the middle of the screen is the one picked
  useEffect(() => {
    if (finePointer() || !cards.current) return;
    const S = scope(), ob = S.io(es => es.forEach(e => { if (e.isIntersecting) setOn((e.target as HTMLElement).dataset.loc || ''); }), { rootMargin: '-45% 0px -45% 0px' });
    cards.current.querySelectorAll('.loc').forEach(l => ob.observe(l));
    return () => S.stop();
  }, []);
  return (
    <div className="wrap locs-grid">
      <div className="map rv" id="map" aria-label="Where the seven stores are, roughly">
        <div className="map-in">
          {locs.map(l => { const [x, y] = pos(l.lat, l.lon); return (
            <button type="button" className={'pin' + (on === l.key ? ' on' : '')} data-loc={l.key} style={{ left: `${x.toFixed(1)}%`, top: `${y.toFixed(1)}%` }} aria-label={l.name} key={l.key} onClick={() => pick(l.key, true)}><span>{l.name}</span></button>
          ); })}
          <span className="map-note">Birmingham area · positions approximate</span>
        </div>
      </div>
      <ul className="locs" ref={cards}>
        {locs.map(l => (
          <li className={'loc rv' + (on === l.key ? ' on' : '')} data-loc={l.key} tabIndex={0} key={l.key} onPointerEnter={() => pick(l.key)} onFocus={() => pick(l.key)}>
            <Jump as="h3" data-jump="">{l.name}</Jump>
            <p><a href={l.map} rel="noopener">{l.address}<br />{l.city}</a></p>
            <p><a className="loc-tel" href={`tel:+1${l.phone.replace(/[^0-9]/g, '')}`}>{l.phone}</a></p>
            <p className="loc-act"><a className="pill pill-red" href={l.order}>Order now</a><a className="pill pill-ink" href={l.catering} rel="noopener">Catering</a><a className="pill pill-ink" href={l.map} rel="noopener">Get directions</a></p>
          </li>
        ))}
      </ul>
    </div>
  );
}

// ------------------------------------------------------------------ gift card: tilts and shines with the pointer, flips on tap
export function GiftCard({ children }: { children: ReactNode }) {
  const [flipped, setFlipped] = useState(false);
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const c = ref.current; if (!c || !finePointer() || reduced()) return;
    const S = scope();
    S.on(c, 'pointermove', (e: PointerEvent) => { const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height; c.style.setProperty('--ry', (x - .5) * 26 + 'deg'); c.style.setProperty('--rx', (.5 - y) * 20 + 'deg'); c.style.setProperty('--gx', x * 100 + '%'); c.style.setProperty('--gy', y * 100 + '%'); });
    S.on(c, 'pointerleave', () => { c.style.setProperty('--rx', '0deg'); c.style.setProperty('--ry', '0deg'); });
    return () => S.stop();
  }, []);
  return <button type="button" className={'gcard' + (flipped ? ' flipped' : '')} id="gcard" aria-label="Flip the gift card" ref={ref} onClick={() => setFlipped(f => !f)}>{children}</button>;
}

// ------------------------------------------------------------------ contact: pick a store to see its number
export function TelChips({ locs }: { locs: Loc[] }) {
  const [cur, setCur] = useState<Loc | null>(null);
  const big = useRef<HTMLAnchorElement>(null);
  useEffect(() => { if (cur && big.current) big.current.animate([{ transform: 'scale(.8)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 400, easing: 'ease-out' }); }, [cur]);
  return (
    <>
      <div className="chips tel-chips" id="tel-chips">
        {locs.map(l => <button type="button" className="chip" data-tel={l.phone} aria-pressed={cur === l} key={l.key} onClick={() => setCur(l)}>{l.name}</button>)}
      </div>
      <a className="tel-big" id="tel-big" href={cur ? `tel:+1${cur.phone.replace(/[^0-9]/g, '')}` : '/locations'} ref={big}>{cur ? cur.phone : 'Pick a store'}</a>
    </>
  );
}

// ------------------------------------------------------------------ loyalty: catch coins to reach 80 points
export function CoinGame({ prize }: { prize: string }) {
  const game = useRef<HTMLDivElement>(null), field = useRef<HTMLDivElement>(null);
  const [score, setScore] = useState(0);
  const [won, setWon] = useState(false);
  const api = useRef<{ again: () => void } | null>(null);
  useEffect(() => {
    const g = game.current, fld = field.current; if (!g || !fld) return;
    const S = scope();
    let pts = 0, live = false, coins: any[] = [], last = 0, spawnT = 0, raf = 0;
    S.then(() => { fld.textContent = ''; });
    function spawn() {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'coin'; b.textContent = '+10'; b.setAttribute('aria-label', 'Catch coin, 10 points');
      const W = fld!.clientWidth; const c = { el: b, x: 10 + Math.random() * (W - 84), y: -70, v: 90 + Math.random() * 90 + pts * 1.2, r: (Math.random() - .5) * 200, a: 0, got: false };
      b.addEventListener('pointerdown', e => { e.preventDefault(); catchIt(c); }); b.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') catchIt(c); });
      fld!.append(b); coins.push(c);
    }
    function catchIt(c: any) {
      if (c.got) return; c.got = true; c.el.classList.add('got'); S.later(() => c.el.remove(), 500);
      const plus = document.createElement('span'); plus.className = 'cg-plus'; plus.textContent = '+10'; plus.style.left = c.x + 14 + 'px'; plus.style.top = c.y + 'px'; fld!.append(plus); S.later(() => plus.remove(), 800);
      pts = Math.min(80, pts + 10); setScore(pts);
      if (pts >= 80) { live = false; coins.forEach(k => k.el.remove()); coins = []; setWon(true); }
    }
    function loop(now: number) {
      raf = 0; if (!live) return;
      const dt = last ? Math.min(.05, (now - last) / 1000) : .016; last = now; spawnT -= dt;
      if (spawnT <= 0 && coins.length < 7) { spawn(); spawnT = .55 + Math.random() * .4; }
      const H = fld!.clientHeight;
      coins = coins.filter(c => { if (c.got) return false; c.y += c.v * dt; c.a += c.r * dt; c.el.style.transform = `translate3d(${c.x}px, ${c.y}px, 0) rotate(${c.a}deg)`; if (c.y > H + 10) { c.el.remove(); return false; } return true; });
      raf = S.raf(loop);
    }
    const start = () => { if (live || pts >= 80) return; live = true; last = 0; if (!raf) raf = S.raf(loop); };
    S.io(es => { if (es[0].isIntersecting) start(); else live = false; }, { threshold: .4 }).observe(g);
    api.current = { again: () => { pts = 0; setScore(0); setWon(false); start(); } };
    return () => { api.current = null; S.stop(); };
  }, []);
  return (
    <div className="coin-game rv" id="coin-game" ref={game}>
      <div className="cg-top"><span>Catch the coins</span><strong><b id="cg-pts">{score}</b> / 80 points</strong></div>
      <div className="cg-bar"><i id="cg-bar" style={{ width: score / 80 * 100 + '%' }}></i></div>
      <div className="cg-field" id="cg-field" ref={field}></div>
      <div className="cg-win" id="cg-win" hidden={!won}><img src={prize} alt="" /><strong>80 points!</strong><p>That’s $5 off your next order.</p><button type="button" className="pill pill-cream" id="cg-again" onClick={() => api.current && api.current.again()}>Play again</button></div>
      <p className="cg-tip">Tap or click the falling coins</p>
    </div>
  );
}
