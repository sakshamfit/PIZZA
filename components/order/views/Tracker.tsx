'use client';
// The pizza tracker: the client's layout (status, ready time, 5 steps, pickup and order cards) with a live scene where
// the logo chefs act out each step, things to poke, and emoji cheers for the kitchen. In its first seconds an order can
// still be cancelled; a preview build can skip to the next step. The old vOrder / scene / mountChefs / tick / cheer / poke.
import { Fragment, useEffect, useRef, useState, type CSSProperties, type MouseEvent, type ReactNode } from 'react';
import {
  S, R, STORE, LIVE, money, unit, lineTitle, lineImg, fmtT, fmtDay, digits, persist, save, clone, uid, wall, weekday, pic,
  orderClock, stagesOf, stageAt, TITLES_P, TITLES_D, SAYS, SAYS_D, CHEERS,
} from '@/lib/order/engine';
import { ui, go, toast, emitUI, reduce } from '@/lib/order/ui';
import { confetti } from '@/lib/order/fx';
import { reorder } from '@/lib/order/actions';
import { openAccount, cancelOrder } from '@/lib/order/bag-actions';
import { replay } from '@/lib/order/dish/util';
import { I, LineRows, dealRows } from '../bits';

// which chef stands in each step's scene (a delivery has its own last two)
const SC: { who: Record<number, string[]>; whoD: Record<number, string[]> } = { who: { 0: ['M'], 1: ['M'], 2: ['L'], 3: ['R'], 4: ['M'] }, whoD: { 3: ['M'], 4: ['M'] } };
const POKES: Record<string, string> = { ticket: 'Yep, that’s your order!', dough: 'Wheee! Higher!', oven: 'Careful, it’s 600 degrees!', box: 'No peeking!', rider: 'Vroom vroom!', door: 'Knock knock!' };
const celebrated: Record<string, number> = {};

export default function Tracker({ arg }: { arg?: string }) {
  const [, setTick] = useState(0), [cheers, setCheers] = useState(0);
  const scene = useRef<HTMLDivElement>(null), stage = useRef(-1), seen = useRef('');
  const o = ui.mounted ? S.orders.find((x: any) => String(x.id) === String(arg)) : null, st = o && STORE[o.store];
  // the tracker updates by itself every second
  useEffect(() => { const id = setInterval(() => setTick(t => t + 1), 1000); return () => clearInterval(id); }, []);
  const c = o && st ? orderClock(o) : null, k = c ? stageAt(o, c.p) : 0, done = !!c && c.p >= 1, del = !!o && o.mode === 'delivery';
  useEffect(() => {
    if (!ui.mounted) return;
    if (!o || !st) { go('orders'); return; }
    // a new step: its scene, its chefs; the header follows the order (ready, ready since)
    if (stage.current !== k) { stage.current = k; mountChefs(k); }
    const s = k + '|' + done; if (seen.current !== s) { const first = !seen.current; seen.current = s; if (!first) emitUI(); }
    if (done && !celebrated[o.id]) { celebrated[o.id] = 1; confetti(); }
  });
  function mountChefs(k: number) {
    const sc = scene.current; if (!sc) return;
    sc.querySelectorAll('.chef-scene').forEach(x => x.remove());
    const C = (window as any).Crew; if (!C || !C.make) { setTimeout(() => { if (stage.current === k) mountChefs(k); }, 700); return; }
    const who = (del && SC.whoD[k]) || SC.who[k], says = (del && SAYS_D[k]) || SAYS[k];
    who.forEach((ch, i) => {
      const el = C.make(ch, innerWidth < 640 ? .19 : .21); el.dataset.slot = who.length > 1 ? i : (k === 2 ? 'l' : k === 3 && !del ? 'r' : 'm');
      el.style.bottom = `calc(22% - ${(parseFloat(el.style.height) * .18).toFixed(1)}px)`; sc.insertBefore(el, sc.querySelector('.tk-counter'));
      if (i === Math.floor(who.length / 2)) setTimeout(() => { el.say(says![0], 2800); el.act('hop'); }, 350);
    });
  }
  if (!o || !st || !c) return null;

  const stages = stagesOf(o), { p, left, start } = c, mins = Math.max(1, Math.ceil(left / 6e4)), sched = o.scheduled && p === 0;
  const dirs = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(st.n + ' Sanpeggio’s Pizza ' + st.a + ' ' + st.c)}`;
  const t = o.totals, hl = (o.hold || 0) - Date.now();
  const subs = [`The kitchen at ${st.n} has your ticket and is getting started.`, 'Fresh dough, hand-tossed just for you, with your toppings going on now.', `Baking in our oven. About ${mins} minute${mins > 1 ? 's' : ''} to go.`,
    del ? `Hot bag, on the scooter to ${o.addr}.` : 'Boxed and kept hot for you at the counter.', del ? 'Enjoy every slice, and tell us how it was.' : `Head to ${st.n} and give the name “${o.name}”.`];

  const poke = (e: MouseEvent<HTMLElement>) => { const el = e.currentTarget; replay(el, 'poked'); const ch = scene.current && scene.current.querySelector('.chef-scene') as any; if (ch) ch.say(POKES[el.dataset.p || ''] || 'Hee hee!', 1800); };
  const cheer = (em: string, btn: HTMLElement) => {
    const fx = document.getElementById('t-fx'), sc = scene.current; if (!fx || !sc) return;
    setCheers(n => n + 1);
    for (let i = 0; i < (reduce() ? 1 : 3); i++) {
      const s = document.createElement('span'); s.className = 'tk-float'; s.textContent = em;
      s.style.left = (30 + Math.random() * 40) + '%'; s.style.setProperty('--dx', (Math.random() * 80 - 40) + 'px'); s.style.animationDelay = i * 120 + 'ms';
      fx.append(s); setTimeout(() => s.remove(), 2200);
    }
    const chefs = [...sc.querySelectorAll('.chef-scene')] as any[], ch = chefs[Math.floor(Math.random() * chefs.length)];
    if (ch) { ch.say(CHEERS[em as keyof typeof CHEERS] || 'Thank you!', 2200); ch.act(em === '🔥' ? 'spin' : 'hop'); }
    replay(btn, 'pop');
  };
  const skip = () => { o.hold = 0; const c2 = orderClock(o), steps = stagesOf(o); const next = steps.find((s: any) => s[1] > c2.p + .001); const target = next ? c2.start + (next[1] as number) * (o.ready - c2.start) : o.ready; o.skip = (o.skip || 0) + Math.max(0, target - c2.now) + 500; persist(); emitUI(); };
  const savefav = () => { if (S.favs.some((f: any) => f.from === o.id)) return; const day = weekday(o.placed); S.favs.unshift({ id: uid(), from: o.id, name: `${day} ${wall(o.placed).h >= 16 ? 'night' : 'lunch'}`, lines: clone(o.lines).filter((l: any) => !l.free) }); save(); toast({ t: 'Saved to favorites', s: 'Reorder it in one tap from Orders or the menu.' }); };

  // the scene for each step: props built from the menu photos and simple shapes, plus one or more logo chefs
  const pz = pic(lineImg(o.lines.find((l: any) => l.kind === 'pizza' || l.kind === 'byo' || l.kind === 'deal') || o.lines[0]) || 'superduper');
  const last = k === 4, road = del && k === 3, lid = <div className="tk-lid"><img src="/assets/img/app/logo.webp" alt="" /></div>;
  let props: ReactNode = null;
  if (k === 0) props = <div className="tk-ticket" data-act="poke" data-p="ticket" onClick={poke}><i /><i /><i /><span><I n="check" /></span></div>;
  if (k === 1) props = <><img className="tk-dough" data-act="poke" data-p="dough" src="/assets/img/app/pie.webp" alt="Dough being tossed" onClick={poke} /><img className="tk-board" src={pz} alt="" /></>;
  if (k === 2) props = <><div className="tk-oven" data-act="poke" data-p="oven" onClick={poke}><div className="tk-mouth"><div className="tk-fire" /><img src={pz} alt="Your pizza in the oven" /></div></div><span className="tk-mins" id="t-mins">{mins} min</span></>;
  if (k === 3 && !del) props = <div className="tk-box" data-act="poke" data-p="box" onClick={poke}><img src={pz} alt="" />{lid}</div>;
  if (road) props = <><div className="tk-road"><i /></div><img className="tk-rider" data-act="poke" data-p="rider" src="/assets/img/app/rider.webp" alt="Your order on the scooter" onClick={poke} /></>;
  if (last) props = del ? <><div className="tk-door" data-act="poke" data-p="door" onClick={poke}><i /></div><div className="tk-box closed">{lid}</div></> : <div className="tk-box closed ready" data-act="poke" data-p="box" onClick={poke}>{lid}<span className="tk-steam"><i /><i /><i /></span></div>;

  return (
    <div className="vw tk">
      <div className="tk-hold" id="t-hold" hidden={!(hl > 0)}><span className="tk-hold-n" id="t-hold-n">{hl > 0 ? Math.ceil(hl / 1000) : 10}</span><span className="grow"><b>Sending it to the kitchen…</b><small>Changed your mind? You can still cancel.</small></span><button className="pill-btn" type="button" data-act="cancel-order" data-id={o.id} onClick={() => cancelOrder(o.id)}>Cancel order</button></div>
      <p className="tk-meta">Order SP {o.id} · {del ? 'Delivery' : 'Pickup'} · {st.n}</p>
      <section className="card tk-top">
        <div className="tk-copy">
          <p className="tk-kick">Pizza tracker</p>
          <h1 className="disp" id="t-h">{sched ? 'Scheduled' : (del ? TITLES_D : TITLES_P)[k]}</h1>
          <p className="tk-sub" id="t-s">{sched ? `${del ? 'Arrives' : 'Ready'} ${fmtDay(o.ready)} at ${fmtT(o.ready)}. We start it ${st.prep + (del ? R.deliveryExtra : 0)} minutes before.` : subs[k]}</p>
          <div className="tk-ready"><span className="tk-badge"><small id="t-bl">{done ? (del ? 'Delivered at' : 'Ready since') : (del ? 'Arrives about' : 'Ready about')}</small><b id="t-time">{fmtT(o.ready)}</b></span><p id="t-note">{o.phone ? `We will text you when it is ${del ? 'on its way' : 'ready'}.` : 'This page updates by itself.'}</p></div>
        </div>
        <div className="tk-scene" id="t-scene" aria-live="polite" data-stage={k} data-cheers={cheers || undefined} ref={scene}><div className={'tk-props s' + k + (del ? ' del' : '')} id="t-props" data-stage={k}><Fragment key={k}>{props}</Fragment></div><div className="tk-counter" /><div className="tk-fx" id="t-fx" aria-hidden="true" /></div>
      </section>
      <section className="card tk-steps" aria-label="Order progress"><ol id="t-track">{stages.map((s: any, i: number) => {
        const a = s[1], b = (stages[i + 1] || [0, 1])[1] as number, f = (done || i < k ? 100 : i === k ? Math.min(100, Math.max(6, (p - a) / Math.max(.001, b - a) * 100)) : 0) + '%';
        return <li key={i} className={done || i < k ? 'd' : i === k ? 'a' : ''}><span className="tk-seg"><i style={{ '--w': f, '--h': f } as CSSProperties} /></span><span className="tk-dot">{done || i < k ? <I n="check" /> : String(i + 1)}</span><b>{s[0]}</b><small>{i === k && !done ? 'Happening now' : fmtT(Math.round(start + a * (o.ready - start)))}</small></li>;
      })}</ol></section>
      <section className="card tk-react"><p className="tk-rk">Cheer the kitchen</p><div className="tk-emojis" role="group" aria-label="Send the chefs a cheer">{Object.keys(CHEERS).map(e => <button key={e} type="button" data-act="cheer" data-e={e} aria-label={`Send ${e}`} onClick={ev => cheer(e, ev.currentTarget)}>{e}</button>)}</div><span className="tk-count" id="t-count" aria-live="polite">{cheers ? `${cheers} cheer${cheers > 1 ? 's' : ''} sent` : ''}</span></section>
      <div className="tk-cards">
        <section className="card tk-card">{del
          ? <><h2 className="disp">Delivering to</h2><p className="tk-strong">{o.addr}</p><p className="tk-dim">From Sanpeggio’s {st.n} · hot bag, contact-free drop-off</p><div className="tk-btns"><a className="pill-btn red" href={`tel:+1${digits(st.ph)}`}>Call the store</a></div></>
          : <><h2 className="disp">Pick up at</h2><p className="tk-strong">Sanpeggio’s {st.n}</p><p className="tk-dim">{st.a}, {st.c.split(',')[0]}</p><p className="tk-dim">Give the name “{o.name}”{o.pay === 'Pay at pickup' ? ' and pay at the counter' : ''}.</p><div className="tk-btns"><a className="pill-btn red" href={dirs} target="_blank" rel="noopener">Get directions</a><a className="pill-btn line" href={`tel:+1${digits(st.ph)}`}>Call the store</a></div></>}</section>
        <section className="card tk-card"><h2 className="disp">Your order</h2>
          {o.lines.map((l: any, i: number) => <div key={l.uid || i} className="tk-line"><div><b>{l.qty} × {lineTitle(l)}</b><small><LineRows l={l} /></small></div><span>{l.free ? 'Free' : money(unit(l) * l.qty)}</span></div>)}
          <div className="tk-sum">{dealRows(t, o.code).map(x => <p key={x.label}><span>{x.label}</span><span>−{money(x.disc)}</span></p>)}{del ? <p><span>Delivery</span><span>{t.fee ? money(t.fee) : 'Free'}</span></p> : null}{t.tip ? <p><span>Tip</span><span>{money(t.tip)}</span></p> : null}<p><span>Estimated tax</span><span>{money(t.tax)}</span></p><p className="tk-total"><span>Total paid</span><span>{money(t.total)}</span></p></div>
          <button className="tk-again" type="button" data-act="reorder" data-id={o.id} onClick={() => reorder(o.id)}>Order this again</button></section>
      </div>
      <div className="tk-more">
        <button className="btn line" type="button" data-act="savefav" data-id={o.id} onClick={savefav}><I n="heart" />{S.favs.some((f: any) => f.from === o.id) ? 'Saved to favorites' : 'Save as a favorite'}</button>
        {S.profile ? null : <button className="btn cream" type="button" data-act="account" onClick={openAccount}><I n="star" />Save my details &amp; earn points</button>}
        {LIVE ? null : <button className="skipper" type="button" data-act="skip" data-id={o.id} onClick={skip}>Preview: skip to the next step</button>}
      </div>
    </div>
  );
}
