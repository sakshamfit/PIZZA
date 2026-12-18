'use client';
// Small pieces shared by the screens: the icon, notices, the ready-time card, the bill, dish and deal cards, points, favourites.
// The markup and class names are the ones the app's CSS (styles/app.css) is written for.
import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import {
  S, D, R, ITEM, STORE, LIVE, P, money, dealStop, pic, readyAt, asapOK, liveOrders, fmtT, fmtDay, opensLbl, busyNow, prep, verb, shutTxt,
  out, needs, quickLine, quickQty, sig, favOf, fromPrice, metaTxt, rwGift, unit, lineImg, shortName, lsrc, dietOf, wall, here, onlyTxt, lineRows, QTY_MAX, keepCode, typedCodes, save, insteadOf, track, leftAt,
} from '@/lib/order/engine';
import { hoursTxt } from '@/lib/cms/deal';
import { ui, emitUI, toast } from '@/lib/order/ui';
import { quickAdd, quickDec, heart, reorder, setDiet, addFav } from '@/lib/order/actions';
import { openItem, openBuilder, openDeal, addDeal, adSrc, hasAd, dealAct } from '@/lib/order/dish-actions';
import { offerTag, dishOffers } from '@/lib/order/offers';
import { openStore } from '@/lib/order/dish-actions';

export const I = ({ n, c = '' }: { n: string; c?: string }) => <svg className={'i' + (c ? ' ' + c : '')} aria-hidden="true"><use href={'#i-' + n} /></svg>;
export const img = (k: string) => pic(k);

// small memory in the browser (catering dot), safe in a private window
export const mem = (k: string, v?: string) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { /* private window */ } return null; };
export const today = () => { const w = wall(Date.now()); return `${w.y}-${w.mo}-${w.d}`; };

// ------------------------------------------------------------------ notices at the top of the menu: paused, closed, busy, the owner's message
export function Notice() {
  const m = shutTxt(), n = D.set.noticeOn && D.set.notice;
  return <>
    {m ? <p className="notice shut"><I n="clock" /><span>{m}</span></p> : <StateNote />}
    {n ? (D.set.noticeLink ? <a className="notice" href={D.set.noticeLink}><I n="tag" /><span>{n}</span><I n="right" /></a> : <p className="notice"><I n="tag" /><span>{n}</span></p>) : null}
  </>;
}
// E1 closed (opens at…, order for later), E2 busy (the longer time, schedule ahead)
export function StateNote() {
  const st = STORE[S.store]; if (!st) return null;
  if (!asapOK()) {
    const r = readyAt(), d = fmtDay(r);
    return <button className="notice closed" type="button" onClick={() => openStore({ focusWhen: true })} data-act="store"><I n="clock" /><span><b>{st.n} opens at {opensLbl()}.</b> Order now for later: {verb()} at {fmtT(r)}{d === 'Today' ? '' : d === 'Tomorrow' ? ' tomorrow' : ' ' + d}.</span><u>Time</u></button>;
  }
  if (busyNow()) return <button className="notice busy" type="button" onClick={() => openStore({ focusWhen: true })} data-act="store"><I n="clock" /><span><b>Busy right now.</b> {S.mode === 'delivery' ? 'Arrives' : 'Ready'} in about {prep()} minutes at {st.n}.</span><u>Schedule</u></button>;
  return null;
}

// ------------------------------------------------------------------ the ready-time card at the top of the bag and checkout
export function PromiseCard() {
  const st = STORE[S.store];
  if (!st) return <button className="promise" type="button" data-act="store" onClick={() => openStore()} style={{ background: 'var(--ink)' }}><span className="clk"><I n="store" /></span><span className="grow"><b>Choose pickup or delivery</b><small>So prices and ready times match your store</small></span><span className="ch">CHOOSE</span></button>;
  const r = readyAt(), sch = (S.when && S.when > Date.now()) || !asapOK(), nx = liveOrders().length, t = fmtT(r);
  const lead = !asapOK() && !(S.when && S.when > Date.now()) ? `Opens ${opensLbl()} · ` : busyNow() && !(S.when && S.when > Date.now()) ? 'Busy right now · ' : '';
  return <button className="promise" type="button" data-act="store" onClick={() => openStore()}><span className="clk">{t.replace(/ ?[AP]M/, '')}<small>{t.slice(-2)}</small></span><span className="grow"><b>{S.mode === 'delivery' ? (nx ? 'Next order arrives' : 'Arrives') : nx ? 'Next order ready' : 'Ready for pickup'} {sch ? fmtDay(r).toLowerCase() === 'today' ? 'at ' + t : fmtDay(r) + ' ' + t : 'about ' + t}</b><small>{lead}{S.mode === 'delivery' ? `To ${S.addr} · from ${st.n}` : `${st.n} · ${st.a}`} · we’ll text you</small></span><span className="ch">CHANGE</span></button>;
}

// ------------------------------------------------------------------ C4: every line of the bill, the same on every screen
// each deal's own line on the bill (orders placed before deals could be combined have one)
export const dealRows = (t: any, code?: string): { label: string; disc: number }[] => Array.isArray(t.deals) ? t.deals.filter((x: any) => x.disc > 0) : t.disc ? [{ label: code || t.code || 'Deal', disc: t.disc }] : [];
export function SumRows({ t, tipLater }: { t: any; tipLater?: boolean }) {
  return <>
    <div className="sum"><span>Subtotal</span><span className="money">{money(t.sub)}</span></div>
    {dealRows(t).map(x => <div className="sum g" key={x.label}><span>{x.label}</span><span className="money">−{money(x.disc)}</span></div>)}
    {t.rw ? <div className="sum g"><span>Rewards</span><span className="money">−{money(t.rw)}</span></div> : null}
    {S.mode === 'delivery' ? <div className={'sum' + (t.feeSaved ? ' g' : '')}><span>Delivery fee</span><span className="money">{t.fee ? money(t.fee) : t.feeSaved ? <><s>{money(t.feeSaved)}</s>Free</> : 'Free'}</span></div> : null}
    {t.tip ? <div className="sum"><span>Tip</span><span className="money">{money(t.tip)}</span></div> : tipLater ? <div className="sum"><span>Tip</span><span>Choose at checkout</span></div> : null}
    {t.svc ? <div className="sum"><span>Merchant service fee</span><span className="money">{money(t.svc)}</span></div> : null}
    <div className="sum"><span>Estimated tax</span><span className="money">{money(t.tax)}</span></div>
    <div className="sum t"><span>Total</span><span className="money">{money(t.total)}</span></div>
  </>;
}
// a progress bar that grows from 0 to its value when it appears
export function Bar({ w }: { w: number }) {
  const [on, setOn] = useState(false); useEffect(() => { const t = setTimeout(() => setOn(true), 60); return () => clearTimeout(t); }, []);
  return <div className="bar-p"><i style={{ width: on ? Math.min(100, w) + '%' : undefined }} /></div>;
}

// ------------------------------------------------------------------ dish cards
// the add button of a card: + (44 px), or once the dish is in the bag, a stepper: − 2 +
export function AddCtl({ it }: { it: any }) {
  const [done, setDone] = useState(false);
  useEffect(() => { let t: any; const f = (e: Event) => { if ((e as CustomEvent).detail === it.id) { setDone(true); clearTimeout(t); t = setTimeout(() => setDone(false), 1400); } }; document.addEventListener('sp:added', f); return () => { document.removeEventListener('sp:added', f); clearTimeout(t); }; }, [it.id]);
  const what = it.kind === 'simple' ? it.n : 'a large ' + it.n;
  if (out(it)) return null;
  const n = ui.mounted ? quickQty(it) : 0;
  if (!n) return <button className={'plus' + (done ? ' done' : '')} type="button" data-act="quick" data-id={it.id} aria-label={`Add ${what} to your bag`} onClick={e => quickAdd(it.id, e.currentTarget)}><I n={done ? 'check' : 'plus'} /></button>;
  return <span className="qstep" role="group" aria-label={`${it.n} in your bag`}><button type="button" data-act="q-dec" data-id={it.id} aria-label={`One less ${it.n}`} onClick={() => quickDec(it.id)}><I n={n > 1 ? 'minus' : 'trash'} /></button><b aria-live="polite">{n}</b><button type="button" className={n >= QTY_MAX ? 'at-max' : undefined} data-act="quick" data-id={it.id} aria-label={n >= QTY_MAX ? `${it.n}: ${QTY_MAX} is the most online` : `One more ${it.n}`} aria-disabled={n >= QTY_MAX || undefined} onClick={e => quickAdd(it.id, e.currentTarget)}><I n="plus" /></button></span>;
}
// R7: the heart on a card (the large, as it comes)
export function HeartBtn({ it }: { it: any }) {
  if (it.id === 'byo' || needs(it).length) return null;
  const on = ui.mounted && !!favOf(sig(quickLine(it)));
  return <button className={'heart' + (on ? ' on' : '')} type="button" data-act="heart" data-id={it.id} aria-pressed={on} aria-label={`${on ? 'Remove ' + it.n + ' from' : 'Save ' + it.n + ' to'} favorites`} onClick={() => heart(it.id)}><I n="heart" /></button>;
}
export function ItemCard({ it, i, hidden }: { it: any; i: number; hidden?: boolean }) {
  if (it.id === 'byo') return (
    <article className="item wide fx" data-id="byo"><button className="item-hit" type="button" data-act="build" aria-label="Build your own pizza" onClick={() => openBuilder()} /><div className="grow"><p className="k">Half-and-half welcome</p><h3>Build Your Own Pizza</h3><p className="meta">Your size, crust, sauce, cheese and 20 toppings.</p><div className="pr"><span className="price">from {money(D.byo.base[0])}</span><button className="btn cream sm" type="button" data-act="build" aria-label="Start building your pizza" onClick={() => openBuilder()}>Start <I n="right" /></button></div></div><div className="ph"><img src={img('byo')} alt="A pizza with pepperoni and sausage on one half, mushrooms, peppers and olives on the other" loading="lazy" decoding="async" width={360} height={360} /></div></article>
  );
  const so = out(it), inBag = ui.mounted && S.cart.some((l: any) => l.id === it.id), lf = ui.mounted ? leftAt(it) : null, few = lf != null && lf <= 10 ? lf : null;
  return (
    <article className={'item fx' + (it.small ? ' small' : '') + (so ? ' sold' : '') + (inBag ? ' added' : '')} style={{ '--d': `${(i % 3) * 60}ms` } as CSSProperties} data-id={it.id} hidden={hidden}>
      <button className="item-hit" type="button" data-act="item" data-id={it.id} aria-label={`${it.n}: see sizes and options`} onClick={() => openItem(it.id)} />
      {so ? <span className="badge so">{here(it) ? 'Sold out today' : 'Not at this store'}</span> : few != null ? <span className="badge few" aria-label={`Only ${few} left today`}>{few} left</span> : it.tag ? <span className="badge">{it.tag}</span> : null}
      <HeartBtn it={it} />
      <div className={'ph' + (it.flat ? ' flat' : '')}>{it.img ? <img src={img(it.img)} alt={it.n} loading="lazy" decoding="async" width={360} height={360} /> : <span className="mark" aria-hidden="true">{it.mark}</span>}{ui.mounted && !so && offerTag(it, S.store || null) ? <OfferTag /> : null}</div>
      <h3>{it.n}</h3>{it.only && !(ui.mounted && S.store) ? <p className="meta only">{onlyTxt(it)}</p> : null}<p className="meta tops">{it.d || metaTxt(it)}</p>
      <div className="pr"><span className="price">{fromPrice(it)}</span><AddCtl it={it} /></div>
      {so && ui.mounted ? <TryInstead it={it} /> : null}
    </article>
  );
}
// a sold-out dish keeps its place on the menu and points to the closest match (its card opens both suggestions)
function TryInstead({ it }: { it: any }) {
  const { close } = insteadOf(it); if (!close) return null;
  return <button className="try-alt" type="button" data-act="item" data-id={close.id} aria-label={`${it.n} is sold out. Try ${close.n} instead`} onClick={() => { track('sold_out_look', { item_id: it.id, instead: close.id }); openItem(close.id); }}><span>Try</span><b>{close.n}</b><I n="right" /></button>;
}

// ------------------------------------------------------------------ deal cards (the ad artwork with its button)
export function AdCard({ d, i }: { d: any; i: number }) {
  // the card gives a little punch when its button is tapped (the animation restarts on every tap)
  const punch = (el: Element | null) => { if (!el) return; el.classList.remove('punch'); void (el as HTMLElement).offsetWidth; el.classList.add('punch'); };
  return (
    <article className="adcard fx" style={{ '--d': `${(i % 4) * 60}ms` } as CSSProperties} data-id={d.id}>
      <button className="ad-hit" type="button" data-act="deal-open" data-id={d.id} aria-label={`${d.title}: see the offer`} onClick={() => openDeal(d.id)} />
      {hasAd(d) ? <img src={adSrc(d)} alt={`${d.title}. ${d.line}`} width={360} height={450} {...(i < 2 ? {} : { loading: 'lazy' as const, fetchPriority: 'low' as const })} decoding="async" /> : <AdDrawn d={d} />}
      <div className="ad-foot"><span className="ad-tag">{ui.mounted && !d.dine && hoursTxt(d) && dealStop({ ...d, modes: [] }) ? hoursTxt(d) : d.tag}</span><button className="chip add" type="button" data-act="deal" data-id={d.id} onClick={e => { const c = e.currentTarget.closest('.adcard'); punch(c); addDeal(d.id, c?.querySelector('img')); }}>{dealAct(d)}</button></div>
    </article>
  );
}

// the card of a deal saved without a picture: its own words on the brand red
export const AdDrawn = ({ d }: { d: any }) => <div className="ad-drawn" role="img" aria-label={`${d.title}. ${d.line || ''}`}><span className="otag"><I n="tag" />Offer</span><b>{d.title}</b>{d.line ? <small>{d.line}</small> : null}</div>;
// the red OFFER tag on a dish's picture (as on the stores' Toast site)
export const OfferTag = () => <span className="otag"><I n="tag" />Offer</span>;
// a dish that is an offer of its own (a combo made as a dish), next to the deal cards at the top of the menu
export function OfferCard({ it, i }: { it: any; i: number }) {
  return (
    <article className="adcard dish fx" style={{ '--d': `${(i % 4) * 60}ms` } as CSSProperties} data-id={it.id}>
      <button className="ad-hit" type="button" data-act="item" data-id={it.id} aria-label={`${it.n}: see the offer`} onClick={() => openItem(it.id)} />
      <span className="ad-ph">{it.img ? <img src={img(it.img)} alt={it.n} width={360} height={360} loading="lazy" decoding="async" /> : <span className="mark" aria-hidden="true">{it.mark}</span>}<OfferTag /></span>
      <b className="ad-n">{it.n}</b>
      <div className="ad-foot"><span className="ad-tag">{fromPrice(it)}</span><button className="chip add" type="button" data-act="item" data-id={it.id} onClick={() => openItem(it.id)}>Choose</button></div>
    </article>
  );
}
// in a dish's sheet: the offers running on it, a code to keep for the bag or a deal the bag applies by itself
export function OfferRows({ it }: { it: any }) {
  const ds = dishOffers(it, S.store || null); if (!ds.length) return null;
  const have = typedCodes();
  return <div className="offers-on" role="group" aria-label="Offers on this dish">{ds.map((d: any) => <div className="offer-row" key={d.id}>
    <span className="otag"><I n="tag" />Offer</span>
    <span className="grow"><b>{d.title}</b>{d.line ? <small>{d.line}</small> : null}</span>
    {d.code ? (have.includes(d.code) ? <span className="chip on" data-code={d.code}><I n="check" />{d.code} saved</span>
      : <button className="chip" type="button" data-act="offer-code" data-code={d.code} onClick={() => { keepCode(d.code); save(); emitUI(); toast({ img: d.img, t: `${d.code} is saved on your bag`, s: 'It comes off as soon as your bag has what the offer needs.', ms: 3200, top: true }); }}>Use {d.code}</button>)
      : <small className="by-itself">Comes off in your bag by itself</small>}
  </div>)}</div>;
}

// ------------------------------------------------------------------ catering card in the menu
export const SPREAD = () => D.cater.photo ? `${D.cater.photo}?w=1100&fit=max&auto=format` : '/assets/img/app/spread.webp';
export const CtTiers = () => <ul className="ct-t">{D.catering.map((t: any) => <li key={t.n}><b>{t.n}</b><small>{t.r}</small><strong>{t.p}</strong></li>)}</ul>;
export const CtPic = ({ lazy }: { lazy?: boolean }) => <span className="ct-pic"><img src={SPREAD()} alt="" width={1100} height={683} {...(lazy ? { loading: 'lazy' as const, fetchPriority: 'low' as const } : {})} decoding="async" /></span>;
export const seenCatering = () => { mem('sp:cater-dot', today()); mem('sp:cater-note', today()); mem('sp:cater-day', today()); document.dispatchEvent(new Event('sp:cater-seen')); };
export function CatCard() {
  return <div className="ctw"><a className="ctc" href="/catering" data-ct onClick={seenCatering} aria-label="Catering: feed 5 to 50 and more. See the catering menu"><CtPic lazy /><span className="ctc-b"><span className="k">{D.cater.kicker}</span><h2 className="disp">Catering</h2><span className="ctc-s">{D.cater.line}</span><CtTiers /><span className="ctc-n">{D.cater.note}</span><span className="btn">See the catering menu</span></span></a></div>;
}

// ------------------------------------------------------------------ points, the usual order, favourites, the diet filter
export function PtsStrip() {
  const p = S.profile.points;
  return <a className="pts-strip" href={P('orders')}><img className="rw-ic" src="/assets/img/app/rewards-coin.webp" alt="" width={34} height={34} /><span className="grow"><b>{p} points</b> · {p >= R.reward ? `${rwGift().replace(/^./, (x: string) => x.toUpperCase())} is ready to use` : `${R.reward - p} more for ${rwGift()}`}</span><I n="right" /></a>;
}
export function PtsBar() {
  if (!S.profile) return null;
  const p = S.profile.points, k = Math.min(1, p / R.reward);
  return <div className="pts"><img className="rw-ic" src="/assets/img/app/rewards-coin.webp" alt="" width={40} height={40} /><div className="grow"><b>{p} / {R.reward} points</b><Bar w={k * 100} /></div><small>{p >= R.reward ? `${rwGift().replace(/^./, (x: string) => x.toUpperCase())}, ready in your bag` : `${R.reward - p} more = ${rwGift()}`}</small></div>;
}
// R1: a returning customer's last order, one tap back into the bag and on to checkout
export function ReorderCard() {
  const o = S.orders.find((x: any) => x.lines && x.lines.some((l: any) => l.kind !== 'fixed')); if (!o || !S.store) return null;
  const lines = o.lines.filter((l: any) => !l.free && l.kind !== 'fixed'), first = lines[0];
  const sz = first.kind === 'pizza' || first.kind === 'byo' ? (D.sizes[first.cfg.size] || {}).n || '' : '', nm = shortName(first), what = (sz && !nm.startsWith(sz) ? sz + ' ' : '') + nm + (lines.length > 1 ? ` + ${lines.length - 1} more` : '');
  const sub = lines.reduce((a: number, l: any) => a + unit(l) * l.qty, 0), st = STORE[S.store];
  return <section className="reorder fx" aria-label="Your usual"><img src={img(lineImg(first) || 'cheese')} alt="" width={72} height={72} /><div className="grow"><p className="k">Your usual</p><b>{what}</b><small>{S.mode === 'delivery' ? 'Delivery' : 'Pickup at ' + st.n} · {money(sub)} before tax</small></div><button className="btn sm" type="button" data-act="reorder" data-id={o.id} data-go="checkout" onClick={() => reorder(o.id, 'checkout')}>Reorder</button></section>;
}
export function FavCard({ f }: { f: any }) {
  const tot = f.lines.reduce((a: number, l: any) => a + unit(l) * l.qty, 0);
  return <div className="card fav"><img src={lsrc(f.lines[0])} alt="" /><b>{f.name}</b><small>{f.desc || f.lines.map(shortName).join(', ')}</small><div className="row"><span className="price">{money(tot)}</span><button className="plus" type="button" data-act="fav" data-id={f.id} aria-label={`Add ${f.name} to your bag`} onClick={e => addFav(f.id, e.currentTarget)}><I n="plus" /></button></div></div>;
}
export function FavRow() {
  if (!S.favs.length) return null;
  return <><div className="sec-h" style={{ paddingTop: 18 }}><h2 style={{ fontSize: 24 }}>Your favorites</h2><small>One tap</small></div><div className="favs">{S.favs.map((f: any) => <FavCard key={f.id} f={f} />)}</div></>;
}
export function DietRow({ count }: { count: number | null }) {
  return <div className="diet" role="group" aria-label="Show only"><span className="k">Show only</span>
    {[['meatfree', 'Meat free'], ['spicy', 'Spicy'], ['gf', 'Gluten-free crust']].map(([k, n]) => <button key={k} type="button" className="chip" aria-pressed={ui.diet === k} data-act="diet" data-k={k} onClick={() => setDiet(k)}>{n}</button>)}
    {count != null ? <span className="diet-n" role="status">{count} dish{count === 1 ? '' : 'es'}</span> : null}
  </div>;
}
export const dietOn = (it: any) => !ui.diet || (it && dietOf(it)[ui.diet]);
export type Kids = { children?: ReactNode };
export { LIVE, ITEM };

// a line's details, one row each: size and crust, then the Whole / Left / Right toppings, then what was left off and the note
export function LineRows({ l }: { l: any }) {
  return <>{lineRows(l).map((r, i) => { const m = /^(Whole|Left|Right): /.exec(r); return <span className="ds-r" key={i}>{m ? <><span className="ds-k">{m[1]}:</span> {r.slice(m[0].length)}</> : r}</span>; })}</>;
}
