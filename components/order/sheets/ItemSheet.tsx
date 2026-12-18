'use client';
// A pizza: the size rings around the pizza drawn from its choices (the same drawing as the builder: crust, sauce, cheese and
// toppings), tap a ring to change size; sizes, crusts (cauliflower is 12 inch only),
// the toppings row that opens the builder, the combo row, quantity and Add. The old openItem / renderItem / itemCommit.
import type { CSSProperties } from 'react';
import { S, D, money, unit, clone, addLine, save, lineDesc, out, outTxt, sizeLabel, topImg, pic, crustKey, QTY_MAX , leftAt} from '@/lib/order/engine';
import { emitUI, toast, closeSheet } from '@/lib/order/ui';
import { crew, fly } from '@/lib/order/fx';
import { needStore, markAdded } from '@/lib/order/actions';
import { openBag } from '@/lib/order/bag-actions';
import { openBuilder, openZoom } from '@/lib/order/dish-actions';
import { comboSum, comboWaits, addCombo, comboName } from '@/lib/order/dish/combo';
import { I, OfferRows } from '../bits';
import { Head, ComboRow, Qty, ReqNote, PrefChips } from '../dish/parts';
import { PizzaArt } from '../dish/PizzaArt';
import { artOf } from '@/lib/order/dish/build';

const COLS = ['one', 'one', 'two', 'three', 'four'];

const RING = [.36, .63, .86, 1];

export default function ItemSheet({ st: IS }: { st: any }) {
  if (!IS) return null;
  const { it, cfg } = IS, sz = cfg.size, l = { kind: it.kind, id: it.id, cfg };
  const tops = Object.keys(cfg.tops), so = out(it);
  const paint = () => { IS.n++; emitUI(); };
  // a change in the combo row redraws the sheet too (as every change did in the old sheet)
  const csig = IS.cb ? JSON.stringify([IS.cb.sel, IS.cb.pick, IS.cb.ask]) : '';
  if (IS.csig !== undefined && IS.csig !== csig) IS.n++;
  IS.csig = csig;
  // the sizes and crusts this pizza is made in (Nashville Hot: large and X-large; no cauliflower crust for some specialties)
  const sizes = D.sizes.map((s: any, i: number) => ({ s, i })).filter((x: any) => D.sizeOK(it, x.i)), crusts = D.crusts.filter((c: any) => D.crustOK(c, it, null));
  const setSize = (i: number) => { if (!D.sizeOK(it, i)) return; cfg.size = i; const cr = D.crusts.find((c: any) => c.k === cfg.crust); if (!D.crustOK(cr, it, cfg.size)) cfg.crust = 'ny'; paint(); };
  const setCrust = (k: string) => {
    const cr = D.crusts.find((c: any) => c.k === k);
    if (cr && cr.only && !cr.only.includes(cfg.size)) { const fit = cr.only.filter((x: number) => D.sizeOK(it, x)); if (!fit.length) return; cfg.size = fit.reduce((b: number, x: number) => Math.abs(x - cfg.size) < Math.abs(b - cfg.size) ? x : b, fit[0]); toast({ t: `Switched to ${D.sizes[cfg.size].in} ${D.sizes[cfg.size].n}`, s: `${cr.n} comes in ${cr.note.split(',')[0]} only`, ms: 2600, top: true }); }
    cfg.crust = k; paint();
  };
  const ring = (i: number) => <button key={i} type="button" disabled={!D.sizeOK(it, i)} className={'rg' + (i === sz ? ' on' : i < sz ? ' in' : '')} style={{ width: RING[i] * 100 + '%', height: RING[i] * 100 + '%' }} data-act="is-size" data-i={i} aria-label={sizeLabel(i)} onClick={() => setSize(i)}><span>{D.sizes[i].in}{i === sz ? ' ' + D.sizes[i].n.toUpperCase() : ''}</span></button>;
  // the pizza grows and shrinks inside its rings, staying centred (scaled, so the move is smooth on a phone)
  const pz: CSSProperties = { width: '92%', scale: String(RING[sz]) };
  return <>
    <Head t={it.n} k={it.sec.replace('Pizzas', 'Pizza')} />
    <div className="sh-pic" id="is-pic">
      <div className="rings" style={{ '--rk': Math.max(RING[sz], .63) } as CSSProperties}>{[3, 2, 1, 0].map(ring)}<PizzaArt B={IS.art || (IS.art = artOf(IS.cfg))} className="fit" style={pz} /></div>
      <button className="zoom-btn" type="button" data-act="zoom" data-k={crustKey(it.img, IS.cfg.crust)} data-n={it.n} onClick={() => openZoom(crustKey(it.img, IS.cfg.crust), it.n)}><I n="search" />Zoom</button>
    </div>
    <div className="sh-body" id="is">
      <p className="it-d">{it.d}</p>
      <OfferRows it={it} />
      <div className="grp"><p className="k">Size</p><div className={'picks ' + COLS[sizes.length]} role="radiogroup" aria-label="Size" id="is-sizes">{sizes.map(({ s, i }: any) => <button key={i} type="button" className="pk" role="radio" aria-checked={i === sz} data-act="is-size" data-i={i} onClick={() => setSize(i)}><b>{s.in}</b><span>{s.n}</span><small>{money(unit({ ...l, cfg: { ...cfg, size: i, crust: 'ny' } }))}</small></button>)}</div></div>
      <div className="grp"><p className="k">Crust</p><div className={'picks ' + COLS[crusts.length]} role="radiogroup" aria-label="Crust" id="is-crust">{crusts.map((c: any) => { const okc = !c.only || c.only.includes(sz); return <button key={c.k} type="button" className="pk" role="radio" aria-checked={cfg.crust === c.k} data-act="is-crust" data-k={c.k} {...(okc ? {} : { 'data-off': '1' })} onClick={() => setCrust(c.k)}><span>{c.n}</span><small>{!okc ? c.note.split(',')[0].replace(/”/g, ' inch').replace(/ & /, ' and ') + ' only. Tap to switch size.' : D.crustAdd(c, it) ? '+' + money(D.crustAdd(c, it)) : 'Included'}</small></button>; })}</div></div>
      <button className="tops-row" type="button" data-act="is-edit" onClick={() => openBuilder({ id: it.id, cfg: IS.cfg, editUid: IS.editUid, qty: IS.qty, step: 4, sel: IS.cb ? [...IS.cb.sel] : [] })}><span className="stack-imgs">{tops.length ? tops.slice(0, 4).map(k => <img key={k} src={topImg(k)} alt="" />) : <img src={topImg('pepperoni')} alt="" />}</span><span className="grow"><b style={{ font: '700 14px/1.15 var(--sans)', display: 'block' }}>{tops.length ? `${tops.length} topping${tops.length > 1 ? 's' : ''} on it` : it.id === 'cheese' ? 'Cheese pizza' : 'No extra toppings'}</b><small style={{ display: 'block', font: '500 12px/1.3 var(--sans)', color: 'var(--mute)' }}>Remove, add or go half-and-half</small></span><span className="link">Edit</span></button>
      <PrefChips it={it} cfg={cfg} paint={paint} />
      <ReqNote cfg={cfg} />
    </div>
    <div className="sh-dock" id="cb-row"><ComboRow cb={IS.cb} /></div>
    <div className="sh-foot" id="is-foot"><Qty n={IS.qty} act="is-qty" set={d => { IS.qty = Math.max(1, Math.min(QTY_MAX, leftAt(it) ?? QTY_MAX, IS.qty + d)); paint(); }} /><button className="btn" type="button" data-act="is-add" disabled={so} onClick={() => itemCommit(IS)}>{so ? outTxt(it) : `${IS.editUid ? 'Update' : 'Add to bag'} · ${money(unit(l) * IS.qty + comboSum(IS.cb))}`}</button></div>
  </>;
}

function itemCommit(IS: any) {
  if (!IS.editUid && comboWaits(IS.cb)) return;
  const { it, cfg, qty, editUid, cb } = IS; const l = { kind: it.kind, id: it.id, cfg: clone(cfg), qty };
  const from = document.querySelector('#sheet .rings .bases img') || document.querySelector('#sheet .it-ph img');
  needStore(() => {
    if (out(it)) { toast({ img: it.img, t: it.n, s: outTxt(it) }); return; }
    let extra: string[] = [];
    if (editUid) { const i = S.cart.findIndex((x: any) => x.uid === editUid); if (i >= 0) S.cart[i] = { ...l, uid: editUid }; save(); toast({ img: it.img, t: 'Updated', s: lineDesc(l) }); }
    else { addLine(l); extra = addCombo(cb); fly(from); toast({ img: it.img, t: `Added: ${comboName((qty > 1 ? qty + ' × ' : '') + it.n, extra)}`, s: extra.length ? 'Great combo! ' + lineDesc(l) : lineDesc(l), acts: [['View bag', openBag]] }); }
    closeSheet(); markAdded(it.id);
    if (!editUid) setTimeout(() => extra.length ? crew('react', 'Great combo! It’s all in your bag.') : crew('added', it.id, it.n), 420);
  });
}
