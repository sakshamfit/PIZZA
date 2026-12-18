'use client';
import type { CSSProperties } from 'react';
// A deal: the ad artwork, what it is, its parts to choose (any pizza on the menu, toppings, the soda, the wings flavour, the side,
// breadsticks or not, the deal's own lists), nothing chosen for the customer,
// the combo row and the Add deal button; a code deal adds its code, a dine-in deal only explains itself.
// The old openDeal / dealFoot; addDeal is in lib/order/dish-actions.ts.
import { D, ITEM, money, unit, here, out, dealStop, breadAns } from '@/lib/order/engine';
import { whenTxt, modesTxt } from '@/lib/cms/deal';
import { closeSheet, emitUI } from '@/lib/order/ui';
import { addDeal, adSrc, hasAd, SODAS, FLAVS, dealNeeds } from '@/lib/order/dish-actions';
import { comboSum } from '@/lib/order/dish/combo';
import { I } from '../bits';
import { Head, ComboRow, SharpImg, ReqNote } from '../dish/parts';

const TopOpts = () => <><option value="">Cheese</option>{D.tops.filter((t: any) => t.byo).map((t: any) => <option key={t.k} value={t.n}>{t.n}</option>)}</>;
const PLACE: Record<string, string> = { left: 'Left half', whole: 'Whole pizza', right: 'Right half' };
// "required" next to a choice still to make, and a tick once it is made (as on the stores' Toast site)
const Req = ({ ok }: { ok: boolean }) => ok ? <em className="req ok"><I n="check" />Chosen</em> : <em className="req">Required</em>;

// a deal's pizza can take extra toppings at the deal's pizza size, on the whole pizza or on one half at half the price
// (cfg.x: the pizza's place in the deal -> "topping", "topping|left", "topping|right"); the switch says where the next one goes
function XTops({ DS, i }: { DS: any; i: number }) {
  const sz = D.dealSize(DS.d), xs = DS.cfg.x = DS.cfg.x || {}, sel: string[] = xs[i] || [], open = !!(DS.xo && DS.xo[i]) || sel.length > 0;
  const at: string = (DS.xw && DS.xw[i]) || 'whole', where = (k: string) => { const e = sel.find(x => D.xPart(x)[0] === k); return e ? D.xPart(e)[1] : null; };
  const flip = (k: string) => { const was = where(k), a = sel.filter(x => D.xPart(x)[0] !== k); if (was !== at) a.push(at === 'whole' ? k : k + '|' + at); if (a.length) xs[i] = a; else delete xs[i]; emitUI(); };
  const cost = sel.reduce((n, x) => n + D.topP(sz, D.xPart(x)[1], D.xPart(x)[0]), 0), name = (k: string) => (D.TOP[k] || { n: k }).n;
  const sum = ['whole', 'left', 'right'].map(w => { const n = sel.filter(x => D.xPart(x)[1] === w).map(x => name(D.xPart(x)[0])); return n.length ? [w, n.join(', ')] : null; }).filter(Boolean) as string[][];
  return <div className="xtops">
    <button type="button" className="xt-open" aria-expanded={open} data-act="xt-open" data-i={i} onClick={() => { DS.xo = { ...(DS.xo || {}), [i]: !open || !!sel.length }; emitUI(); }}>
      <span>{sel.length ? `${sel.length} extra topping${sel.length > 1 ? 's' : ''}` : 'Add toppings'}</span><small>{sel.length ? '+' + money(cost) : `+${money(D.byo.top[sz])} each, ${money(D.topP(sz, 'left'))} on a half`}</small></button>
    {open ? <>
      <div className="seg xt-at" role="radiogroup" aria-label="Where the next extra topping goes" style={{ '--n': 3, '--at': ['left', 'whole', 'right'].indexOf(at) } as CSSProperties}>{['left', 'whole', 'right'].map(w => <button key={w} type="button" role="radio" aria-checked={at === w} data-act="xt-at" data-i={i} data-w={w} onClick={() => { DS.xw = { ...(DS.xw || {}), [i]: w }; emitUI(); }}><span className={'hf ' + w} aria-hidden="true" />{w === 'whole' ? 'Whole' : PLACE[w]}</button>)}</div>
      <div className="chips" role="group" aria-label={`Extra toppings on the ${at === 'whole' ? 'whole pizza' : PLACE[at].toLowerCase()}`}>{D.tops.filter((t: any) => t.byo && (D.topOK(t.k, sz) || where(t.k))).map((t: any) => { const w = where(t.k), there = !!w && w !== at, so = out(t) && !w; return <button key={t.k} type="button" disabled={so} className={'chip' + (there ? ' there' : '') + (so ? ' sold' : '')} aria-pressed={w === at} data-act="xt" data-i={i} data-k={t.k} data-w={w || ''} onClick={() => flip(t.k)}>{t.n}{so ? <small>Sold out</small> : there ? <small>{w === 'whole' ? 'Whole' : PLACE[w!].split(' ')[0]}</small> : null}</button>; })}</div>
      {sum.length ? <p className="xt-sum">{sum.map(([w, n]) => <span key={w}><b>{PLACE[w]}:</b> {n}</span>)}</p> : null}
    </> : null}
  </div>;
}

// a combo pizza's crust (thin crust on the large and X-large) and extra cheese, at the combo's pizza size
function PizzaOpts({ DS, i }: { DS: any; i: number }) {
  const sz = D.dealSize(DS.d), c = DS.cfg, crs = D.crusts.filter((x: any) => D.crustOK(x, null, sz) && x.k !== 'cauli'), cur = (c.c && c.c[i]) || 'ny', xc = !!(c.xc && c.xc[i]);
  const setCrust = (k: string) => { c.c = { ...(c.c || {}) }; if (k === 'ny') delete c.c[i]; else c.c[i] = k; emitUI(); };
  return <>
    {crs.length > 1 ? <div className="chips" role="radiogroup" aria-label="Crust" style={{ marginTop: 8 }}>{crs.map((x: any) => <button key={x.k} type="button" className="chip" role="radio" aria-checked={cur === x.k} data-act="ds-crust" data-i={i} data-k={x.k} onClick={() => setCrust(x.k)}>{x.n}{D.crustAdd(x, null) ? <small>+{money(D.crustAdd(x, null))}</small> : null}</button>)}</div> : null}
    <button type="button" className="opt" role="checkbox" aria-checked={xc} data-act="ds-xc" data-i={i} style={{ marginTop: 8 }} onClick={() => { c.xc = { ...(c.xc || {}) }; if (xc) delete c.xc[i]; else c.xc[i] = true; emitUI(); }}><span className="box"><I n="check" /></span>Extra cheese<em>+{money(D.byo.xcheese[sz])}</em></button>
  </>;
}
// a flavour to choose, nothing chosen at first: "Select flavour" / "Select soda"
function FlavPick({ list, v, label, act, i, set }: { list: string[]; v: string; label: string; act: string; i: number; set: (f: string) => void }) {
  return <label className="field pick"><span className="sr">{label}</span><select data-act={act} data-i={i} value={v || ''} aria-required="true" onChange={e => set(e.target.value)}><option value="" disabled>{label}</option>{list.map(f => <option key={f} value={f}>{f}</option>)}</select></label>;
}
// a combo's side: breadsticks come with it, wings cost more and need a flavour, or no side at all; an extra dip cup for either
function SidePick({ DS, i, n }: { DS: any; i: number; n: string }) {
  const p = DS.cfg.p, v = p[i] = { ...(p[i] || {}) }, sd = D.SIDES.find((x: any) => x.k === v.k) || null;
  const set = (o: any) => { p[i] = { ...v, ...o }; emitUI(); };
  return <div className="grp ds-side" data-part={i}><p className="k">{n} <Req ok={!!v.k && (!sd || !sd.wings || !!v.f)} /></p><div role="radiogroup" aria-label={n}>{D.SIDES.map((x: any) => <button key={x.k} type="button" className="opt one" role="radio" aria-checked={v.k === x.k} data-act="ds-side" data-i={i} data-k={x.k} onClick={() => set({ k: x.k, dip: 0, f: '' })}><span className="box"><I n="check" /></span>{x.n}<em>{x.add ? '+' + money(x.add) : 'Included'}</em></button>)}
    <button type="button" className="opt one" role="radio" aria-checked={v.k === 'none'} data-act="ds-side" data-i={i} data-k="none" onClick={() => set({ k: 'none', dip: 0, f: '' })}><span className="box"><I n="check" /></span>No side, thanks<em /></button></div>
    {sd && sd.wings ? <><p className="k" style={{ marginTop: 12 }}>Wing flavour <Req ok={!!v.f} /></p><FlavPick list={FLAVS()} v={v.f} label="Select flavour" act="ds-flav" i={i} set={f => set({ f })} /></> : null}
    {sd ? <button type="button" className="opt" role="checkbox" aria-checked={+v.dip > 0} data-act="ds-dip" data-i={i} style={{ marginTop: 10 }} onClick={() => set({ dip: +v.dip > 0 ? 0 : 1 })}><span className="box"><I n="check" /></span>{sd.wings ? 'Additional ranch dip' : sd.dip}<em>+{money(D.DIP)}</em></button> : null}
  </div>;
}
// breadsticks with the deal, or none
function BreadPick({ DS, i, n }: { DS: any; i: number; n: string }) {
  const p = DS.cfg.p, v = breadAns(p[i]);
  return <div className="grp" data-part={i}><p className="k">{n} <Req ok={!!v} /></p><div role="radiogroup" aria-label={n}>{[['yes', 'Breadsticks', 'Included'], ['no', 'No breadsticks, thanks', '']].map(([k, t, e]) => <button key={k} type="button" className="opt one" role="radio" aria-checked={v === k} data-act="ds-bread" data-i={i} data-k={k} onClick={() => { p[i] = k; emitUI(); }}><span className="box"><I n="check" /></span>{t}<em>{e}</em></button>)}</div></div>;
}
// a list of the deal's own, made in the admin (boneless or traditional wings, breadsticks only): one answer, maybe "no, thanks",
// and the flavour or soda an answer asks for
function OwnPick({ DS, i, x }: { DS: any; i: number; x: any }) {
  const p = DS.cfg.p, v = p[i] = { ...(p[i] || {}) }, ch = x.ch[v.c], one = x.ch.length === 1 && !x.opt;
  const set = (o: any) => { p[i] = { ...v, ...o }; emitUI(); };
  return <div className="grp" data-part={i}><p className="k">{x.n} {one ? <em className="req ok"><I n="check" />Included</em> : <Req ok={v.c != null && (!ch || !ch.then || !!v.f)} />}</p>
    <div role="radiogroup" aria-label={x.n}>{x.ch.map((c: any, j: number) => <button key={j} type="button" className="opt one" role="radio" aria-checked={v.c === j} disabled={one} data-act="ds-own" data-i={i} data-j={j} onClick={() => set({ c: j, f: '' })}><span className="box"><I n="check" /></span>{c.n}<em>{c.add ? '+' + money(c.add) : 'Included'}</em></button>)}
      {x.opt ? <button type="button" className="opt one" role="radio" aria-checked={v.c === -1} data-act="ds-own" data-i={i} data-j="-1" onClick={() => set({ c: -1, f: '' })}><span className="box"><I n="check" /></span>No, thanks<em /></button> : null}</div>
    {ch && ch.then ? <><p className="k" style={{ marginTop: 12 }}>{ch.then === 'soda' ? 'Soda' : 'Flavour'} <Req ok={!!v.f} /></p><FlavPick list={ch.then === 'soda' ? SODAS() : FLAVS()} v={v.f} label={ch.then === 'soda' ? 'Select soda' : 'Select flavour'} act="ds-own-f" i={i} set={f => set({ f })} /></> : null}
  </div>;
}

export default function DealSheet({ st: DS }: { st: any }) {
  if (!DS) return null;
  const { d, promo, editUid } = DS, p = DS.cfg.p, sz = D.dealSize(d), miss = d.parts && !promo && !d.promo ? dealNeeds(d, DS.cfg) : null;
  const set = (i: number, v: string, j?: number) => { if (j == null) p[i] = v; else { const a = p[i] = [...(p[i] || [])]; a[j] = v; } };
  // every large pizza on the menu at this store, house and homestyle, under its menu section
  const pizzas = D.items.filter((y: any) => (y.kind === 'pizza' || (y.kind === 'byo' && y.id !== 'byo')) && D.sizeOK(y, sz) && here(y));
  const secs = [...new Set(pizzas.map((y: any) => y.sec))] as string[];
  const field = (x: any, i: number) => {
    if (x.kind === 'spec') return <div key={i} className="grp" data-part={i}><label className="field pick"><span>{x.n} <Req ok={!!p[i] && pizzas.some((y: any) => y.id === p[i])} /></span><select data-dp={i} value={pizzas.some((y: any) => y.id === p[i]) ? p[i] : ''} aria-required="true" onChange={e => { set(i, e.target.value); emitUI(); }}><option value="" disabled>Select pizza</option>{secs.map(sc => <optgroup key={sc} label={sc}>{pizzas.filter((y: any) => y.sec === sc).map((y: any) => <option key={y.id} value={y.id}>{y.n}</option>)}</optgroup>)}</select></label><PizzaOpts DS={DS} i={i} /><XTops DS={DS} i={i} /></div>;
    if (x.kind === 'soda') return <div key={i} className="grp" data-part={i}><label className="field pick"><span>{x.n} <Req ok={!!p[i]} /></span><select data-dp={i} value={p[i] || ''} aria-required="true" onChange={e => { set(i, e.target.value); emitUI(); }}><option value="" disabled>Select soda</option>{SODAS().map((f: string) => <option key={f} value={f}>{f}</option>)}<option value="none">No soda, thanks</option></select></label></div>;
    if (x.kind === 'side') return <SidePick key={i} DS={DS} i={i} n={x.n} />;
    if (x.kind === 'bread') return <BreadPick key={i} DS={DS} i={i} n={x.n} />;
    if (x.kind === 'own') return <OwnPick key={i} DS={DS} i={i} x={x} />;
    if (x.kind === 'flav') return <div key={i} className="grp" data-part={i}><label className="field pick"><span>{x.n} <Req ok={!!p[i]} /></span><select data-dp={i} value={p[i] || ''} aria-required="true" onChange={e => { set(i, e.target.value); emitUI(); }}><option value="" disabled>Select flavour</option>{FLAVS().map((f: string) => <option key={f} value={f}>{f}</option>)}</select></label></div>;
    return <div key={i} className="grp" data-part={i}><p className="k">{x.n} · {x.kind === 'top2' ? 'up to two toppings' : 'one topping'}{sz !== 2 ? ` · ${D.sizes[sz].in} ${D.sizes[sz].n}` : ''}</p><div className="two">{[0, ...(x.kind === 'top2' ? [1] : [])].map(j => <label key={j} className="field"><span className="sr">Topping {j + 1}</span><select data-dp={i} data-j={j} defaultValue={(p[i] || [])[j] || ''} onChange={e => set(i, e.target.value, j)}><TopOpts /></select></label>)}</div><PizzaOpts DS={DS} i={i} /><XTops DS={DS} i={i} /></div>;
  };
  const notNow = promo ? <button className="btn line" type="button" data-act="close" onClick={() => closeSheet()}>Not now</button> : null;
  const foot = d.dine ? <><a className="btn line" href="/locations">Find a store</a><button className="btn" type="button" data-act="close" onClick={() => closeSheet()}>Got it</button></>
    : d.promo ? <>{notNow}<button className="btn" type="button" data-act="deal-add" onClick={() => addDeal(d.id)}>{d.code ? `Use code ${d.code}` : 'Use this deal'}</button></>
    : <>{notNow}<button className="btn" type="button" data-act="deal-add" id="ds-add" onClick={() => addDeal(d.id)}>{miss ? `Choose ${miss.t}` : `${editUid ? 'Update deal' : 'Add deal'} · ${money(unit({ kind: 'deal', id: d.id, cfg: DS.cfg }) + comboSum(DS.cb))}`}</button></>;
  const alt = `${d.title}. ${d.line}`, when = whenTxt(d), modes = d.dine ? '' : modesTxt(d.modes || []), stop = dealStop(d);
  return <>
    <Head t={d.title} k={promo ? 'Today’s offer' : d.dine ? 'Dine-in offer' : d.promo ? (d.code ? 'Online offer · code ' + d.code : 'Online offer · no code needed') : 'Online deal · ' + money(d.price) + (d.was ? ' (was ' + money(d.was) + ')' : '')} />
    {promo || !hasAd(d) ? null : <div className="sh-pic ad"><SharpImg className="ad-big" src={adSrc(d)} want={adSrc(d, true)} alt={alt} /></div>}
    <div className="sh-body">{promo && hasAd(d) ? <img className="ad-big" src={adSrc(d, true)} alt={alt} /> : null}<p className="it-d">{d.line}</p>
      {d.parts && !promo ? d.parts.map(field) : null}
      {d.parts && !promo ? <ReqNote cfg={DS.cfg} /> : null}
      {when || modes ? <p className="note" style={{ marginTop: 12 }} data-when><I n="clock" /><span>{when ? `${when}${d.from ? ', Central time' : ''}.` : ''}{modes ? `${when ? ' ' : ''}For ${modes} orders.` : ''}{stop ? <> <b>It {stop}.</b></> : null}</span></p> : null}
      {d.promo && d.adds ? <p className="note" style={{ marginTop: 12 }}><I n="tag" /><span>Adds {d.adds.map(([id, n]: [string, number]) => `${n > 1 ? n + ' × ' : ''}${ITEM[id].n}`).join(' and ')}{d.code ? ' and the code' : ''} to your bag. Change them in the bag any time.</span></p> : null}
      {d.dine ? <p className="note" style={{ marginTop: 12 }}><I n="store" /><span>Dine-in only, so it isn’t ordered online. Show this at the counter.</span></p> : null}
    </div>
    {promo ? null : <div className="sh-dock" id="cb-row"><ComboRow cb={DS.cb} /></div>}
    <div className="sh-foot">{foot}</div>
  </>;
}
