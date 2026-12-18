'use client';
// Franchise: pins drop onto the map and take turns showing their store; the empty pin leads to the form; four pizza boxes
// open on the reasons; the city you type drops a pin on the little map.
import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react';
import { scope, reduced } from '@/lib/site/scope';
import Form, { type Field } from './Form';
import type { Loc } from '@/lib/site/model';

const W = 790, H = 740;
const P = (lat: number, lon: number) => [40 + (lon + 86.92) / .38 * 720, 70 + (33.68 - lat) / .40 * 640];
const ROADS: [string, [number, number][]][] = [['I-65', [[33.72, -86.83], [33.52, -86.81], [33.40, -86.80], [33.24, -86.79]]], ['I-20/59', [[33.46, -86.95], [33.51, -86.80], [33.56, -86.71], [33.62, -86.60], [33.70, -86.52]]],
  ['US-280', [[33.51, -86.79], [33.46, -86.74], [33.43, -86.68], [33.37, -86.62], [33.28, -86.56]]], ['I-459', [[33.34, -86.95], [33.38, -86.82], [33.42, -86.72], [33.48, -86.66], [33.58, -86.62], [33.66, -86.62]]]];
const F_PINS: Record<string, string> = { valleydale: 'veggie', trussville: 'supreme', chelsea: 'meatballs', 'five-points': 'mr-meaty', 'hwy-150': 'hawaiian', 'hwy-280': 'tikka', pelham: 'supreme' };
const LEFT = new Set(['trussville', 'chelsea', 'hwy-280']);
const smooth = (): ScrollBehavior => (reduced() ? 'auto' : 'smooth');
const marketInput = () => document.querySelector<HTMLInputElement>('#fr-form input[name="market"]');

export function FMap({ locs, mini, city = '' }: { locs: Loc[]; mini?: boolean; city?: string }) {
  const ref = useRef<HTMLDivElement>(null), ghost = useRef<HTMLButtonElement>(null);
  const [on, setOn] = useState(-1);
  const [seen, setSeen] = useState(false);
  const held = useRef(false), shown = useRef('');

  // pins drop when seen, then a slow tour shows one store at a time until someone points at a pin
  useEffect(() => {
    const map = ref.current; if (!map) return;
    const S = scope(); let k = -1, tour: any;
    const step = () => { if (held.current) return; k = (k + 1) % locs.length; setOn(k); };
    S.io(es => {
      const vis = es[0].isIntersecting; if (vis) setSeen(true);
      S.clear(tour); if (vis && !reduced() && !mini) { tour = S.every(step, 2400); S.later(step, 1500); }
    }, { threshold: .35 }).observe(map);
    return () => S.stop();
  }, [locs.length, mini]);

  // the city typed in the form becomes this pin
  useEffect(() => {
    const g = ghost.current; if (!g || !mini || city === shown.current) return;
    shown.current = city;
    if (city && !reduced()) { g.classList.remove('drop'); void g.offsetWidth; g.classList.add('drop'); }
  }, [city, mini]);

  const hold = (i: number) => { held.current = true; setOn(i); };
  const ghostClick = () => {
    if (mini) { const inp = marketInput(); if (inp) inp.focus(); return; }
    const f = document.getElementById('register'), inp = marketInput();
    if (f) f.scrollIntoView({ behavior: smooth(), block: 'start' });
    if (inp) setTimeout(() => inp.focus({ preventScroll: true }), reduced() ? 0 : 700);
  };
  const [gx, gy] = [150 / W * 100, 262 / H * 100];
  return (
    <div className={'fmap' + (mini ? ' fmap-mini' : '') + (seen ? ' in' : '')} data-nofade="" ref={ref}>
      <svg viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
        {ROADS.map(([n, pts]) => {
          const pp = pts.map(p => P(...p).map(v => v.toFixed(1)).join(',')).join(' '), [x, y] = P(...pts[1]);
          return <Fragment key={n}><polyline points={pp} className="rd-b" /><polyline points={pp} className="rd" /><text x={(x + 14).toFixed(0)} y={(y + 4).toFixed(0)} className="rd-t">{n}</text></Fragment>;
        })}
      </svg>
      {locs.map((l, i) => { const [x, y] = P(l.lat, l.lon); return (
        <button type="button" className={'fpin' + (LEFT.has(l.key) ? ' fl' : '') + (on === i ? ' on' : '')} key={l.key} style={{ left: `${(x / W * 100).toFixed(2)}%`, top: `${(y / H * 100).toFixed(2)}%`, '--d': `${i * 110}ms` } as React.CSSProperties}
          aria-label={`${l.name}: ${l.address}, ${l.city}`} onPointerEnter={() => hold(i)} onPointerLeave={() => { held.current = false; }} onFocus={() => hold(i)} onBlur={() => { held.current = false; }} onClick={() => hold(i)}>
          <i><img src={`/assets/img/favs/${F_PINS[l.key] || 'supreme'}.webp?v=9`} alt="" /></i><span><b>{l.name}</b><small>{l.city}</small></span>
        </button>
      ); })}
      <button type="button" className={'fpin ghost' + (mini && city ? ' mine' : '')} id={mini ? 'ghost-mini' : 'ghost-pin'} ref={ghost} style={{ left: `${gx.toFixed(2)}%`, top: `${gy.toFixed(2)}%`, '--d': '900ms' } as React.CSSProperties}
        aria-label={mini && city ? `Your pin: ${city}` : 'Your city? Register an interest'} onClick={ghostClick}>
        <i>?</i><span><b>{mini && city ? city + '?' : 'Your city?'}</b></span>
      </button>
      <p className="fmap-note">Birmingham area · positions approximate</p>
    </div>
  );
}

// four pizza boxes: tap one and its lid opens on the reason
export function WhyBoxes({ items, first }: { items: { title: string; line: string; box: ReactNode; label: ReactNode }[]; first: ReactNode }) {
  const [open, setOpen] = useState(-1);
  const box = useRef<HTMLUListElement>(null);
  useEffect(() => {
    const el = box.current; if (!el) return;
    const S = scope();
    S.io((es, ob) => { if (es[0].isIntersecting) { ob.disconnect(); S.later(() => setOpen(0), reduced() ? 0 : 500); } }, { threshold: .45 }).observe(el);
    return () => S.stop();
  }, []);
  const shown = open < 0 ? 0 : open;
  return (
    <>
      <ul className="fboxes" ref={box}>
        {items.map((it, i) => (
          <li className={open === i ? 'on' : undefined} key={i}>
            <button type="button" className="fbox" aria-expanded={open === i} aria-controls="fwhy-text" data-i={i} onClick={() => setOpen(i)}>
              <span className="fb-in"><b>0{i + 1}</b><span>{it.box}</span></span><span className="fb-lid"><img src="/assets/img/logo.png" alt="" loading="lazy" /></span>
            </button>
            <p className="fb-label">{it.label}</p>
          </li>
        ))}
      </ul>
      <div className="fwhy-text" id="fwhy-text" aria-live="polite">
        {items.map((it, i) => <p data-i={i} hidden={shown !== i} key={i}>{i === 0 ? first : <><b>0{i + 1} · {it.title}.</b> {it.line}</>}</p>)}
      </div>
    </>
  );
}

// the register block: the little map whose pin follows the city typed in the form
export function Register({ side, locs, fields, dest, title, sub, button }: { side: ReactNode; locs: Loc[]; fields: Field[]; dest: string; title: ReactNode; sub: ReactNode; button: ReactNode }) {
  const [city, setCity] = useState('');
  const t = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(t.current), []);
  const drop = (v: string) => setCity(v.trim().replace(/\s+/g, ' ').slice(0, 28));
  return (
    <div className="wrap form-grid">
      <div className="form-side rv">{side}<FMap locs={locs} mini city={city} /></div>
      <Form id="fr-form" form="franchise" dest={dest} fields={fields} title={title} sub={sub} button={button}
        onField={(k, v, now) => { if (k !== 'market') return; clearTimeout(t.current); if (now) drop(v); else t.current = setTimeout(() => drop(v), 650); }}
        onReset={() => { clearTimeout(t.current); setCity(''); }} />
    </div>
  );
}
