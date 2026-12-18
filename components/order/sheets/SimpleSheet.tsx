'use client';
// A dish with choices (wings flavour, salad dressing, sub size, extras): the photo follows the flavour, a choice that has
// to be made says so, the combo row, quantity and Add. The old openSimple / renderSimple / simpleCommit.
import { useEffect, useRef } from 'react';
import { S, D, money, unit, clone, addLine, save, lineDesc, out, outTxt, choiceP, flavKey, pic, QTY_MAX , leftAt} from '@/lib/order/engine';
import { emitUI, toast, closeSheet, reduce } from '@/lib/order/ui';
import { crew, fly } from '@/lib/order/fx';
import { needStore, markAdded } from '@/lib/order/actions';
import { openBag } from '@/lib/order/bag-actions';
import { openZoom } from '@/lib/order/dish-actions';
import { comboSum, comboWaits, addCombo, comboName } from '@/lib/order/dish/combo';
import { sharpen, replay } from '@/lib/order/dish/util';
import { I, OfferRows } from '../bits';
import { Head, ComboRow, Qty, ReqNote } from '../dish/parts';

// a new size: answers that do not come in it are taken off (a pick-one question goes back to its first answer that does)
function fitSize(it: any, cfg: any) {
  const si = cfg.sel.size || 0;
  it.groups.forEach((g: any) => { if (g.k === 'size') return; const v = cfg.sel[g.k]; if (g.one) { if (!D.choiceOK(g.ch[v || 0], si)) cfg.sel[g.k] = Math.max(0, g.ch.findIndex((c: any) => D.choiceOK(c, si))); } else if (Array.isArray(v)) cfg.sel[g.k] = v.filter((i: number) => D.choiceOK(g.ch[i], si)); });
}

// an answer sold out at this store: a pick-one question moves to the first answer there is, a chosen extra comes off
function fitStock(it: any, cfg: any) {
  it.groups.forEach((g: any) => { const v = cfg.sel[g.k], ok = (c: any) => c && !(c.ref && out(c)); if (g.one) { if (!ok(g.ch[v || 0])) { const i = g.ch.findIndex(ok); if (i >= 0) cfg.sel[g.k] = i; } } else if (Array.isArray(v) && v.some((i: number) => !ok(g.ch[i]))) cfg.sel[g.k] = v.filter((i: number) => ok(g.ch[i])); });
}
export default function SimpleSheet({ st }: { st: any }) { return st ? <Simple SI={st} /> : null; }
function Simple({ SI }: { SI: any }) {
  const imgEl = useRef<HTMLImageElement>(null), ph = useRef<{ pic: string; want: string; src: string; key: number } | null>(null);
  const { it, cfg } = SI; fitStock(it, cfg); const si = cfg.sel.size || 0;
  const now = flavKey(it.id, cfg) || it.img, want = pic(now, '-l');
  // a new flavour: keep the photo on screen until the new one has loaded, then swap (never an empty plate)
  if (!ph.current) ph.current = { pic: now, want, src: pic(now), key: 0 };
  else if (ph.current.want !== want) { const el = imgEl.current, was = el && el.complete && el.naturalWidth ? el.getAttribute('src') : null; if (was) ph.current = { pic: now, want, src: was, key: ph.current.key + 1 }; }
  const P = ph.current;
  useEffect(() => { sharpen(imgEl.current); }, [P.key]);
  const l = { kind: 'simple', id: it.id, cfg }, so = out(it);
  const need = SI.need.size ? it.groups.find((g: any) => SI.need.has(g.k)) : null;
  return <>
    <Head t={it.n} k={it.sec} />
    <div className="sh-pic" id="si-pic">
      <div className="it-ph" key={P.key}>{it.img ? <img ref={imgEl} src={P.src} data-want={P.want} alt={it.n} /> : <span className="mark" aria-hidden="true">{it.mark}</span>}</div>
      {it.img ? <button className="zoom-btn" type="button" data-act="zoom" data-k={P.pic} data-n={it.n} onClick={() => openZoom(P.pic, it.n)}><I n="search" />Zoom</button> : null}
    </div>
    <div className="sh-body" id="si">
      <p className="it-d">{it.d}</p>
      <OfferRows it={it} />
      {it.groups.map((g0: any) => {
        const g = { ...g0, ch: g0.ch.map((c: any, i: number) => ({ ...c, i, so: c.ref ? out(c) : false })).filter((c: any) => D.choiceOK(c, si)) }; if (!g.ch.length) return null;
        if (g.one && g.ch.length < 2 && g0.ch.length < 2) return null;
        if (g.one) return <div key={g.k} className="grp" data-g={g.k}><p className="k">{g.n}{SI.need.has(g.k) ? <> <em className="req">choose one</em></> : null}</p><div className="chips" role="radiogroup" aria-label={g.n}>{g.ch.map(({ i, ...c }: any) => <button key={i} type="button" className="chip" disabled={c.so} role="radio" aria-checked={!SI.need.has(g.k) && (cfg.sel[g.k] || 0) === i} data-act="si-one" data-g={g.k} data-i={i} onClick={() => { cfg.sel[g.k] = i; SI.need.delete(g.k); if (g.k === 'size') fitSize(it, cfg); emitUI(); }}>{c.n}{c.so ? <small>Sold out</small> : c.p ? <small>{money(choiceP(c, si))}</small> : null}</button>)}</div></div>;
        // pick one or none (a pasta's meat): choosing one replaces the other, choosing it again takes it off
        if (g.max === 1) return <div key={g.k} className="grp" data-g={g.k}><p className="k">{g.n} <em>optional · choose one</em></p><div role="radiogroup" aria-label={g.n}>{g.ch.map(({ i, ...c }: any) => <button key={i} type="button" className="opt one" disabled={c.so && !(cfg.sel[g.k] || []).includes(i)} role="radio" aria-checked={(cfg.sel[g.k] || []).includes(i)} data-act="si-upto1" data-g={g.k} data-i={i} onClick={() => { cfg.sel[g.k] = (cfg.sel[g.k] || []).includes(i) ? [] : [i]; emitUI(); }}><span className="box"><I n="check" /></span>{c.n}<em>{c.so ? 'Sold out' : '+' + money(choiceP(c, si))}</em></button>)}</div></div>;
        const cap = g.max > 1 ? g.max : 0, full = cap && (cfg.sel[g.k] || []).length >= cap;
        return <div key={g.k} className="grp" data-g={g.k}><p className="k">{g.n} <em>{cap ? `optional · up to ${cap}` : 'optional'}</em></p>{g.ch.map(({ i, ...c }: any) => <button key={i} type="button" className="opt" disabled={(c.so || full) && !(cfg.sel[g.k] || []).includes(i)} role="checkbox" aria-checked={(cfg.sel[g.k] || []).includes(i)} data-act="si-multi" data-g={g.k} data-i={i} onClick={() => { const a = cfg.sel[g.k] = cfg.sel[g.k] || []; const at = a.indexOf(i); at >= 0 ? a.splice(at, 1) : a.push(i); a.sort((x: number, y: number) => x - y); emitUI(); }}><span className="box"><I n="check" /></span>{c.n}{c.so ? <em>Sold out</em> : choiceP(c, si) ? <em>+{money(choiceP(c, si))}</em> : null}</button>)}</div>;
      })}
      <ReqNote cfg={cfg} />
    </div>
    <div className="sh-dock" id="cb-row"><ComboRow cb={SI.cb} /></div>
    <div className="sh-foot" id="si-foot"><Qty n={SI.qty} act="si-qty" set={d => { SI.qty = Math.max(1, Math.min(QTY_MAX, leftAt(it) ?? QTY_MAX, SI.qty + d)); emitUI(); }} /><button className="btn" type="button" data-act="si-add" disabled={so} onClick={() => simpleCommit(SI)}>{so ? outTxt(it) : need ? `Choose a ${need.n.toLowerCase()}` : `${SI.editUid ? 'Update' : 'Add to bag'} · ${money(unit(l) * SI.qty + comboSum(SI.cb))}`}</button></div>
  </>;
}

function simpleCommit(SI: any) {
  if (SI.need && SI.need.size) {
    const k = [...SI.need][0] as string, g = SI.it.groups.find((x: any) => x.k === k), el = document.querySelector(`#si .grp[data-g="${k}"]`);
    if (el) { replay(el, 'ask'); el.scrollIntoView({ block: 'center', behavior: reduce() ? 'auto' : 'smooth' }); }
    toast({ img: SI.it.img, t: `Choose a ${g.n.toLowerCase()}`, s: SI.it.n, ms: 2400, top: true }); return;
  }
  if (!SI.editUid && comboWaits(SI.cb)) return;
  const { it, cfg, qty, editUid, cb } = SI, l = { kind: 'simple', id: it.id, cfg: clone(cfg), qty }, from = document.querySelector('#sheet .it-ph img');
  needStore(() => {
    if (out(it)) { toast({ img: it.img, t: it.n, s: outTxt(it) }); return; }
    let extra: string[] = [];
    if (editUid) { const i = S.cart.findIndex((x: any) => x.uid === editUid); if (i >= 0) S.cart[i] = { ...l, uid: editUid, free: S.cart[i].free }; save(); }
    else { addLine(l); extra = addCombo(cb); fly(from); toast({ img: flavKey(it.id, cfg) || it.img, t: `Added: ${comboName((qty > 1 ? qty + ' × ' : '') + it.n, extra)}`, s: extra.length ? 'Great combo! ' + lineDesc(l) : lineDesc(l), acts: [['View bag', openBag]] }); }
    closeSheet(); markAdded(it.id);
    if (!editUid) setTimeout(() => extra.length ? crew('react', 'Great combo! It’s all in your bag.') : crew('added', it.id, it.n), 420);
  });
}
