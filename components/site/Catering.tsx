'use client';
// Catering: the rider who rides in by himself, the catering menu tabs with the party-pizza tiers, and the plan form side
// (the pack is sized from the head count; the little rider rides off when the plan is sent).
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { startRide } from '@/lib/site/ride';
import { scope, finePointer, reduced } from '@/lib/site/scope';
import Form, { type Field } from './Form';

type Tier = { key: string; name: string; people: string; from: number; price: string; img: string; value: number };
type Block = { key: string; name: string; title: string; img: string; note: string; rows: [string, string, string][] };

const smooth = (): ScrollBehavior => (reduced() ? 'auto' : 'smooth');
export const Wheels = () => <>{['rear', 'front'].flatMap(w => [<img key={w} className={`wheel w-${w}`} src={`/assets/img/wheel-${w}.webp`} alt="" />, <img key={w + 'b'} className={`wheel w-${w} wblur`} src={`/assets/img/wheel-${w}-blur.webp`} alt="" />])}</>;

// ------------------------------------------------------------------ the ride
export function Ride({ copy, tiers, shout, adds, openMenu }: { copy: ReactNode; tiers: Tier[]; shout: ReactNode; adds: string; openMenu: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => (ref.current ? startRide(ref.current) : undefined), []);
  const rows = 'Catering '.repeat(6);
  const pack = (i: number) => {
    dispatchEvent(new CustomEvent('sp:pack', { detail: i }));
    const m = document.getElementById('cmenu'); if (m) m.scrollIntoView({ behavior: smooth(), block: 'start' });
  };
  return (
    <section className="ride" id="top" aria-label="Catering" ref={ref}>
      <div className="ride-stage" data-nofade="">
        <div className="ride-rows ink" aria-hidden="true"><div>{rows}</div><div className="o">{rows}</div><div>{rows}</div></div>
        <div className="ride-flood" aria-hidden="true"><div className="ride-rows cream"><div>{rows}</div><div className="o">{rows}</div><div>{rows}</div><div className="o">{rows}</div></div></div>
        {copy}
        <div className="ride-signs" aria-hidden="true">
          {tiers.map((t, i) => <div className={`sign s${i}`} key={t.key}><div className="sign-card"><b>{t.name}</b><span>{t.people} people</span><strong>{t.price}</strong></div><i></i></div>)}
        </div>
        <div className="road" aria-hidden="true"><i className="road-dash"></i></div>
        <div className="streaks" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
        <div className="rider" aria-hidden="true"><span className="puffs"></span><Wheels /><img className="rb rb-shut" src="/assets/img/rider-body.webp" alt="" width={1400} height={1208} /><img className="rb rb-open" src="/assets/img/rider-open-body.webp" alt="" width={1400} height={1208} /><span className="steam"><i></i><i></i><i></i></span></div>
        <div className="ride-packs">
          {tiers.map((t, i) => <button type="button" className={`pack p${i}`} data-tab="pizzas" key={t.key} onClick={() => pack(i)}><img src={'/' + t.img} alt="" loading="lazy" /><b>{t.name}</b><span>{t.people} people</span><strong>{t.price}</strong><em>per 14” pizza</em></button>)}
        </div>
        <div className="ride-feed"><p className="ride-shout">{shout}</p><p className="ride-adds">{adds}</p><a className="pill pill-cream" href="#cmenu">{openMenu} <b></b></a></div>
        <p className="ride-hint" aria-hidden="true">Scroll to ride <span>↓</span></p>
      </div>
    </section>
  );
}

// ------------------------------------------------------------------ the catering menu: tabs, tiers, cards
export function CateringMenu({ head, tiers, blocks, adds, note }: { head: ReactNode; tiers: Tier[]; blocks: Block[]; adds: [string, string][]; note: string }) {
  const tabs = [{ k: 'pizzas', t: 'Pizzas' }, ...blocks.map(b => ({ k: b.key, t: b.name }))];
  const [tab, setTab] = useState('pizzas');
  const [pressed, setPressed] = useState(0);
  const [gen, setGen] = useState<number[]>(() => tiers.map(() => 0));
  const strip = useRef<HTMLDivElement>(null), panels = useRef<HTMLDivElement>(null), tiersBox = useRef<HTMLDivElement>(null), changed = useRef(false);
  const fill = (i: number) => setGen(g => g.map((x, j) => (j === i ? x + 1 : x)));

  function select(k: string, focus?: boolean) {
    changed.current = true; setTab(k);
    if (focus) { const b = document.getElementById('cmt-' + k); if (b) b.focus(); }
  }
  // the panel that opens: its cards are dealt again, its picture spins in, its tab scrolls into the middle of the strip
  useEffect(() => {
    if (!changed.current) return;
    const pnl = document.getElementById('cmp-' + tab), t = document.getElementById('cmt-' + tab), s = strip.current; if (!pnl) return;
    pnl.querySelectorAll<HTMLElement>('.ccard').forEach(c => { c.style.animation = 'none'; void c.offsetWidth; c.style.animation = ''; });
    const im = pnl.querySelector('.cm-art img');
    if (im && !reduced()) im.animate([{ transform: 'rotate(-120deg) scale(.55)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 700, easing: 'cubic-bezier(.2,.8,.2,1)' });
    if (t && s && s.scrollWidth > s.clientWidth) s.scrollTo({ left: t.offsetLeft - s.clientWidth / 2 + t.offsetWidth / 2, behavior: smooth() });
  }, [tab]);
  // a party pack tapped up in the ride opens its tier here
  useEffect(() => {
    const on = (e: Event) => { const i = (e as CustomEvent<number>).detail; select('pizzas'); setPressed(i); fill(i); };
    addEventListener('sp:pack', on);
    return () => removeEventListener('sp:pack', on);
  }, []);
  // the pizzas pop into every tier, one tier after the other, the first time they are seen
  useEffect(() => {
    const first = tiersBox.current && tiersBox.current.querySelector('.tier'); if (!first) return;
    const S = scope();
    S.io((es, ob) => { if (es[0].isIntersecting) { ob.disconnect(); tiers.forEach((_, i) => S.later(() => fill(i), i * 300)); } }, { threshold: .3 }).observe(first);
    return () => S.stop();
  }, [tiers]);

  const key = (e: React.KeyboardEvent, i: number) => {
    const k = ({ ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 } as Record<string, number>)[e.key];
    if (k) { e.preventDefault(); select(tabs[(i + k + tabs.length) % tabs.length].k, true); }
    else if (e.key === 'Home') { e.preventDefault(); select(tabs[0].k, true); } else if (e.key === 'End') { e.preventDefault(); select(tabs[tabs.length - 1].k, true); }
  };
  return (
    <div className="wrap">
      {head}
      <div className="cm-tabs" role="tablist" aria-label="Catering menu" data-nofade="" ref={strip}>
        {tabs.map((x, i) => <button type="button" role="tab" id={`cmt-${x.k}`} aria-controls={`cmp-${x.k}`} aria-selected={tab === x.k} tabIndex={tab === x.k ? 0 : -1} key={x.k} onClick={() => select(x.k)} onKeyDown={e => key(e, i)}>{x.t}</button>)}
      </div>
      <div className="cm-panels" ref={panels}>
        <div className="cm-panel" role="tabpanel" id="cmp-pizzas" aria-labelledby="cmt-pizzas" hidden={tab !== 'pizzas'}>
          <div className="cm-art"><img src="/assets/img/menu/superduper.webp" alt="A loaded Super-Duper Supreme pizza" loading="lazy" /></div>
          <div className="cm-copy"><h3>14” pizzas, <em>per pizza.</em></h3><p>{note}</p>
            <div className="tiers" ref={tiersBox}>
              {tiers.map((t, i) => (
                <button type="button" className="tier" data-n={t.from} aria-pressed={pressed === i} key={t.key} onClick={() => { setPressed(i); fill(i); }} onPointerEnter={() => { if (finePointer()) fill(i); }}>
                  <span className="tier-name">{t.name}</span><span className="tier-range">{t.people} people</span><strong>{t.price}</strong><span className="tier-each">per 14” pizza</span>
                  <span className="tier-pies" aria-hidden="true">{gen[i] ? Array.from({ length: Math.min(t.from, 24) }, (_, j) => <img key={gen[i] + '-' + j} src="/assets/img/pizza-m.webp" alt="" style={{ '--dl': j * 35 + 'ms' } as React.CSSProperties} />) : null}</span>
                </button>
              ))}
            </div>
            <ul className="c-adds">{adds.map(([n, p]) => <li key={n}>{n} <b>{p}</b></li>)}</ul></div>
        </div>
        {blocks.map(b => (
          <div className="cm-panel" role="tabpanel" id={`cmp-${b.key}`} aria-labelledby={`cmt-${b.key}`} hidden={tab !== b.key} key={b.key}>
            <div className="cm-art"><img src={b.img.startsWith('http') ? b.img : '/' + b.img} alt="" loading="lazy" /></div>
            <div className="cm-copy"><h3>{b.title}</h3><p>{b.note}</p><ul className="ccards" data-nofade="">{b.rows.map(([n, s, p], i) => <li className="ccard" key={i} style={{ '--n': i } as React.CSSProperties}><span>{n}{s ? <small>{s}</small> : null}</span><b>{p}</b></li>)}</ul></div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ the plan: pack sizing from the head count, the little rider
type PlanProps = { top: ReactNode; pills: ReactNode; tiers: [string, number, number][]; fields: Field[]; title: ReactNode; sub: ReactNode; button: ReactNode };
export function Plan({ top, pills, tiers, fields, title, sub, button }: PlanProps) {
  const [people, setPeople] = useState('');
  const [mini, setMini] = useState('');
  const st = useRef<HTMLElement>(null);
  const T: [number, string, number][] = tiers.length ? tiers.map((x, i) => [tiers[i + 1] ? tiers[i + 1][1] - 1 : Infinity, x[0], x[2]]) : [[10, 'For the ‘Fam’', 11.99], [20, 'For the Gang', 10.99], [Infinity, 'For the Clan', 9.99]];
  const money = (v: number) => '$' + v.toFixed(2);
  const n = parseInt(people, 10);
  let b = 'How many people?', s = 'Type a number in the form and we’ll size it up.', total = '', on = false;
  if (n >= 1 && n < 5) { b = 'Catering starts at 5'; s = 'For smaller groups, order online any time.'; }
  else if (n >= 5) { const t = T.find(x => n <= x[0]) || T[T.length - 1], pies = Math.ceil(n * 3 / 8); b = `${t[1]} · ${pies} pizzas`; s = `14” pizzas at ${money(t[2])} each, about 3 slices a guest`; total = money(pies * t[2]); on = true; }
  useEffect(() => { if (total && st.current && !reduced()) st.current.animate([{ transform: 'scale(1.25)' }, { transform: 'none' }], { duration: 380, easing: 'ease-out' }); }, [total]);
  return (
    <div className="wrap form-grid">
      <div className="form-side rv">
        {top}
        <div className={'plan-pack' + (on ? ' on' : '')} id="plan-pack" aria-live="polite" data-tiers={JSON.stringify(tiers)}><img src="/assets/img/favs/supreme.webp?v=9" alt="" /><div><b>{b}</b><span>{s}</span></div><strong ref={st}>{total}</strong></div>
        {pills}
        <div className="mini-road" aria-hidden="true"><div className={'rider mini' + (mini ? ' ' + mini : '')}><Wheels /><img className="rb rb-shut" src="/assets/img/rider-body.webp" alt="" loading="lazy" /><span className="puffs"></span></div></div>
      </div>
      <Form id="plan-form" form="catering" dest="the catering team" fields={fields} title={title} sub={sub} button={button}
        onField={(k, v) => { if (k === 'people') setPeople(v); }} onReset={() => setPeople('')}
        onDone={d => setMini(m => (d ? 'go' : m === 'go' ? 'back' : m))} />
    </div>
  );
}
