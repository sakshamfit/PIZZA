'use client';
// Build your own pizza (or change a menu pizza's toppings): five steps (size, crust, sauce, cheese, toppings) beside a
// pizza that is drawn as you go: it grows with the size, the sauce and cheese photo changes, toppings drop on, whole or
// on one half, and twice for extra. The combo row sits under the toppings. The old vBuild / renderBuild / buildCommit.
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { S, D, ITEM, TOP, P, money, unit, clone, addLine, save, lineDesc, lineImg, out, topImg, combosFor, sideName } from '@/lib/order/engine';
import { ui, emitUI, toast, go, reduce } from '@/lib/order/ui';
import { crew, fly } from '@/lib/order/fx';
import { needStore, addSide } from '@/lib/order/actions';
import { openBag } from '@/lib/order/bag-actions';
import { openBuilder } from '@/lib/order/dish-actions';
import { type Build as B_, BLD, STEPS, PZ, freshBuild, dropTops, warmBases } from '@/lib/order/dish/build';
import { PizzaArt } from '../dish/PizzaArt';
import { comboSum, comboWaits, addCombo, comboName } from '@/lib/order/dish/combo';
import { railOn } from '@/lib/order/dish/util';
import { I } from '../bits';
import { ComboRow, ReqNote, PrefChips } from '../dish/parts';

// a house pizza's own sauce (tikka masala, Nashville hot) is not offered on other pizzas
const SIGNATURE = ['Tikka masala', 'Nashville hot'];

// each builder (a new one opens with openBuilder) is drawn afresh: the base at once, its toppings dropping on
const ids = new WeakMap<object, number>(); let idN = 0;
const idOf = (o: object) => { let n = ids.get(o); if (!n) { n = ++idN; ids.set(o, n); } return n; };

export default function Build() {
  const cur = useRef<B_ | null>(null), [ssr] = useState(freshBuild);
  // the builder that is open; after "Add to bag" it stays on screen until the menu is back
  if (BLD.B && BLD.B !== cur.current) cur.current = BLD.B;
  if (!cur.current && ui.mounted) cur.current = BLD.B = freshBuild();
  const B = cur.current || ssr;
  return <Builder key={idOf(B)} B={B} />;
}

function Builder({ B }: { B: B_ }) {
  const stepsEl = useRef<HTMLDivElement>(null);
  useState(() => { dropTops(B, new Set(Object.keys(B.cfg.tops))); return 0; });
  const it = ITEM[B.id], c = B.cfg, l = { kind: it.kind, id: it.id, cfg: c }, CB = B.cb;
  useEffect(() => {
    railOn(D.mcat(it)); warmBases(B);
    requestAnimationFrame(() => { const st = stepsEl.current, on = st && st.querySelector<HTMLElement>('.on'); if (st && on) st.scrollTo({ left: Math.max(0, on.offsetLeft - 16), behavior: reduce() ? 'auto' : 'smooth' }); });
  });
  const paint = () => emitUI();
  const act = {
    step: (i: number) => { B.step = i; paint(); },
    next: () => { B.step = Math.min(4, B.step + 1); paint(); requestAnimationFrame(() => { const p = document.getElementById('b-panel'); p && p.scrollIntoView({ block: 'nearest', behavior: reduce() ? 'auto' : 'smooth' }); }); },
    size: (i: number) => { if (!D.sizeOK(it, i)) return; c.size = i; const cr = D.crusts.find((x: any) => x.k === c.crust); if (!D.crustOK(cr, it, c.size)) { c.crust = 'ny'; toast({ t: `Crust changed to ${D.crusts[0].n}`, s: `${cr.n} comes in ${cr.note}.`, ms: 2600 }); }
      // toppings that are not made in this size come off (the menu pizza's own toppings stay)
      const pre = new Set<string>(it.kind === 'pizza' ? it.tops : []), gone = Object.keys(c.tops).filter(k => !pre.has(k) && !D.topOK(k, i));
      if (gone.length) { gone.forEach(k => { delete c.tops[k]; }); toast({ t: `${gone.map(k => (TOP[k] || { n: k }).n).join(', ')} taken off`, s: `Not made on a ${D.sizes[i].in} ${D.sizes[i].n.toLowerCase()}.`, ms: 2800 }); }
      paint(); },
    crust: (k: string) => { const cr = D.crusts.find((x: any) => x.k === k); if (cr && cr.only && !cr.only.includes(c.size)) { const fit = cr.only.filter((x: number) => D.sizeOK(it, x)); if (!fit.length) return; c.size = fit.reduce((b: number, x: number) => Math.abs(x - c.size) < Math.abs(b - c.size) ? x : b, fit[0]); toast({ t: `Switched to ${D.sizes[c.size].in} ${D.sizes[c.size].n}`, s: `${cr.n} comes in ${cr.note.split(',')[0]} only`, ms: 2600 }); } c.crust = k; paint(); },
    sauce: (v: string) => { c.sauce = v; paint(); },
    cheese: (v: string) => { c.cheese = v; paint(); },
    half: (w: string) => { B.place = (B.step === 4 && B.place === w && w !== 'whole') ? 'whole' : w; if (B.step !== 4) B.step = 4; paint(); },
    top: (k: string) => {
      const v = c.tops[k], add = new Set<string>();
      if (!v) { c.tops[k] = { w: B.place, x: 1 }; add.add(k); }
      else if (v.w !== B.place) { v.w = B.place; add.add(k); }
      else if (v.x === 1) { v.x = 2; add.add(k); }
      else delete c.tops[k];
      dropTops(B, add); paint();
      const w = window as any;
      if (add.size && Date.now() - (w.__crewTop || 0) > 1600) { w.__crewTop = Date.now(); const v2 = c.tops[k]; crew('react', v2.x > 1 ? `Extra ${TOP[k].n.toLowerCase()}! Bold.` : v2.w !== 'whole' ? `${TOP[k].n} on the ${v2.w} half. Fancy!` : `${TOP[k].n}! ${['Good call.', 'Yum!', 'Nice one!', 'Love it.'][Math.floor(Math.random() * 4)]}`); }
      requestAnimationFrame(() => { const t = document.querySelector<HTMLElement>(`.tile[data-k="${k}"]`); t && t.focus({ preventScroll: true }); });
    },
  };

  let panel: ReactNode = null;
  if (B.step === 0) panel = <><h2>Size</h2><p>Watch the pizza grow. Prices for a cheese pizza{it.kind === 'pizza' ? ' as the chef makes it' : ''}.</p><div className="sizes" role="radiogroup" aria-label="Size">{D.sizes.map((s: any, i: number) => !D.sizeOK(it, i) ? null : <button key={i} type="button" className="sz" role="radio" aria-checked={c.size === i} data-act="b-size" data-i={i} onClick={() => act.size(i)}><i style={{ width: 12 + i * 7, height: 12 + i * 7 }} /><b>{s.in}</b><small>{s.n}</small><em>{money(unit({ ...l, cfg: { ...c, size: i, crust: 'ny', cheese: 'Regular', tops: it.kind === 'pizza' ? Object.fromEntries(it.tops.map((k: string) => [k, { w: 'whole', x: 1 }])) : {} } }))}</em></button>)}</div></>;
  if (B.step === 1) panel = <><h2>Crust</h2><p>Hand-tossed New York-style dough, made in every store.</p>{D.crusts.filter((cr: any) => D.crustOK(cr, it, null)).map((cr: any) => { const okc = !cr.only || cr.only.includes(c.size); return <button key={cr.k} type="button" className="opt" role="radio" aria-checked={c.crust === cr.k} data-act="b-crust" data-k={cr.k} {...(okc ? {} : { 'data-off': '1' })} onClick={() => act.crust(cr.k)}><span className="box"><I n="check" /></span>{cr.n}{cr.note ? <> <small style={{ color: 'var(--mute)', fontWeight: 700 }}>({okc ? cr.note : cr.note.split(',')[0].replace(/”/g, ' inch').replace(/ & /, ' and ') + ' only. Tap to switch size.'})</small></> : null}<em>{D.crustAdd(cr, it) ? '+' + money(D.crustAdd(cr, it)) : 'Included'}</em></button>; })}</>;
  if (B.step === 2) panel = <><h2>Sauce</h2><p>Our homemade red, or something different. The cheese goes on next.</p><div className="chips" role="radiogroup" aria-label="Sauce">{D.sauces.filter((s: string) => !SIGNATURE.includes(s) || it.sauce === s).map((s: string) => <button key={s} type="button" className="chip" role="radio" aria-checked={c.sauce === s} data-act="b-sauce" data-v={s} onClick={() => act.sauce(s)}>{s}</button>)}</div></>;
  if (B.step === 3) panel = <><h2>Cheese</h2><p>A melty medley, as much as you like.</p><div className="chips" role="radiogroup" aria-label="Cheese">{D.cheeses.map((s: string) => <button key={s} type="button" className="chip" role="radio" aria-checked={c.cheese === s} data-act="b-cheese" data-v={s} onClick={() => act.cheese(s)}>{s}{s === 'Extra' ? <small>+{money(D.byo.xcheese[c.size])}</small> : null}</button>)}</div></>;
  if (B.step === 4) {
    const pre = new Set<string>(it.kind === 'pizza' ? it.tops : []);
    panel = <><h2>Toppings</h2><div className="seg" role="radiogroup" aria-label="Where the next topping goes" style={{ '--n': 3, '--at': ['left', 'whole', 'right'].indexOf(B.place), marginBottom: 8 } as CSSProperties}>{['left', 'whole', 'right'].map(w => <button key={w} type="button" role="radio" aria-checked={B.place === w} data-act="b-half" data-w={w} onClick={() => act.half(w)}>{w === 'whole' ? 'Whole' : w[0].toUpperCase() + w.slice(1) + ' half'}</button>)}</div>
      <p className="b-help"><span className="lg">Tap a side of the pizza, or choose above. </span>Tap a topping again for <b style={{ color: 'var(--ink)' }}>extra</b>, a third time to take it off<span className="lg">. {money(D.byo.top[c.size])} each on a {D.sizes[c.size].in}, {money(D.topP(c.size, 'left'))} on one half</span>.</p>
      <div className="tiles">{D.tops.filter((t: any) => pre.has(t.k) || c.tops[t.k] || (t.byo && D.topOK(t.k, c.size))).map((t: any) => { const v = c.tops[t.k], so = out(t) && !v; return <button key={t.k} type="button" className={'tile' + (v ? ' on' : '') + (pre.has(t.k) ? ' preset' : '') + (so ? ' sold' : '')} disabled={so} data-act="b-top" data-k={t.k} aria-pressed={!!v} aria-label={t.n + (v ? `, on the ${v.w === 'whole' ? 'whole pizza' : v.w + ' half'}${v.x > 1 ? ', extra' : ''}` : '')} onClick={() => act.top(t.k)}>{v ? <span className="where">{v.w.toUpperCase()}{v.x > 1 ? ' ×2' : ''}</span> : null}<img src={topImg(t.k)} alt="" loading="lazy" fetchPriority="low" decoding="async" />{t.n}<small>{pre.has(t.k) ? 'On this pizza' : (so ? 'Sold out' : '+' + money(D.topP(c.size, v ? v.w : B.place, t.k)))}</small></button>; })}</div><PrefChips it={it} cfg={c} paint={paint} /><ReqNote cfg={c} /></>;
  }
  const price = unit(l) * B.qty + comboSum(CB), last = B.step === 4, cs = comboSum(CB);
  const extra = lineDesc(l).split(' · ').slice(2).join(' · ') || (it.kind === 'pizza' ? it.n : 'Cheese pizza');
  return (
    <div className="vw bld" id="bld" data-step={B.step}>
      <div className="page-h bld-h"><a className="hbtn" href={P('menu')} aria-label="Back to the menu"><I n="left" /></a><h1 className="disp" style={{ fontSize: 30 }}>{it.id === 'byo' ? 'Build Your Own Pizza' : it.n}</h1></div>
      <div className="bld-top">
        <div className="steps" role="tablist" aria-label="Build steps" id="b-steps" ref={stepsEl}>{STEPS.map((s, i) => <button key={s} type="button" role="tab" aria-selected={i === B.step} className={i === B.step ? 'on' : i < B.step ? 'done' : ''} data-act="b-step" data-i={i} onClick={() => act.step(i)}>{i < B.step ? <I n="check" /> : null}{s}</button>)}</div>
        <PizzaArt B={B} id="bpz" place={B.step === 4 ? B.place : 'whole'} style={{ '--pz': PZ[c.size] + 'px' } as CSSProperties}>
          <span className="split" /><button type="button" className="half l" data-act="b-half" data-w="left" aria-label="Put toppings on the left half" onClick={() => act.half('left')} /><button type="button" className="half r" data-act="b-half" data-w="right" aria-label="Put toppings on the right half" onClick={() => act.half('right')} />
        </PizzaArt>
      </div>
      <div className="bld-panel" id="b-panel">{panel}{last && CB && CB.ids.length ? <div className="bf-combo b-inline" id="cb-row"><ComboRow cb={CB} /></div> : null}</div>
      <div className="bld-foot" id="b-foot"><div className="bf-row"><div className="bf-sum"><span className="price money">{money(price)}</span><small title={extra}>{D.sizes[c.size].in} · {cs ? `+ ${CB!.sel.length} add-on${CB!.sel.length > 1 ? 's' : ''}` : extra}</small></div>
        <div className="btns">{last ? null : <button className="btn line" type="button" data-act="b-add" aria-label={`Add to bag now, ${money(price)}`} onClick={() => buildCommit(B)}>Add</button>}<button className="btn" type="button" data-act={last ? 'b-add' : 'b-next'} aria-label={last ? undefined : `Next: ${STEPS[B.step + 1]}`} onClick={() => last ? buildCommit(B) : act.next()}>{last ? (B.editUid ? 'Update bag' : 'Add to bag') : <><span className="nx">Next: </span>{STEPS[B.step + 1]} <I n="right" /></>}</button></div></div></div>
    </div>
  );
}

function buildCommit(B: B_) {
  const it = ITEM[B.id], l = { kind: it.kind, id: it.id, cfg: clone(B.cfg), qty: B.qty };
  needStore(() => {
    if (B.editUid) { const i = S.cart.findIndex((x: any) => x.uid === B.editUid); if (i >= 0) S.cart[i] = { ...l, uid: B.editUid }; save(); toast({ img: it.img, t: 'Updated in your bag', s: lineDesc(l) }); if (BLD.B === B) BLD.B = null; go('bag'); return; }
    if (comboWaits(B.cb)) return; fly(document.querySelector('#bpz .base')); const ex = addCombo(B.cb); addLine(l);
    toast({ img: lineImg(l), t: `Added: ${comboName(it.id === 'byo' ? 'your pizza' : it.n, ex)}`, s: lineDesc(l), acts: innerWidth < 640 ? [['View bag', openBag]] : [['View bag', openBag], ['Build another', () => openBuilder()]], ms: 6500 });
    const next = ex.length ? null : combosFor([l.id])[0]; if (BLD.B === B) BLD.B = null;
    setTimeout(() => go('menu'), 650);
    // once the menu is back, the chef offers the add-on that goes with it (one tap puts it in the bag)
    setTimeout(() => { if (ui.route.name === 'menu' && !ui.sheet) ex.length ? crew('react', 'Great combo! It’s all in your bag.') : next ? crew('react', `In the bag! Add ${sideName(next)}? Great combo!`, { onTap: () => addSide(next), ms: 5200 }) : crew('added', 'byo', 'Your pizza'); }, 1350);
  });
}
