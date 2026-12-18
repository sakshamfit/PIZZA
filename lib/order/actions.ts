// What the menu's buttons do: add with one tap, take one off, favourites, the diet filter, reorder, and the store check
// that every add goes through. Dish sheets live in dish-actions.ts, the bag and checkout in bag-actions.ts.
import {
  S, D, ITEM, STORE, save, clone, addLine, sig, needs, out, outTxt, outLine, shutTxt, soldLines, simpleCfg, pizzaCfg, lineDesc, quickLine,
  pairsOf, combosFor, stoppedDeals, dealStop, DEAL, sideName, pick, sideLine, favOf, lineTitle, lineImg, uid, shortName, liveOrders, orderWhere, digits, QTY_MAX,
} from './engine';
import { ui, emitUI, toast, go, closeSheet } from './ui';
import { fly, bump, crew } from './fx';
import { openItem, openBuilder, openStore } from './dish-actions';
import { openBag, maxToast } from './bag-actions';

// a dish that was just added shows a tick for a moment on its card
export function markAdded(id: string) { document.dispatchEvent(new CustomEvent('sp:added', { detail: id })); }

// every add goes through this: a first visit chooses its store first, so prices, deals and ready times are right
export function needStore(fn: () => void, msg?: string) { if (S.store) return fn(); openStore({ then: fn, msg: msg || 'Pick your store first, so prices, deals and ready times are right for it.' }); }

// checkout is only possible when the store takes orders and nothing in the bag is sold out
export function blocked(): boolean {
  const m = shutTxt(); if (m) { toast({ t: 'Online orders are paused', s: m, ms: 6000 }); return true; }
  // K7: a bag kept from before the limit (or edited by hand) is checked again before it goes to the store
  const big = S.cart.find((x: any) => !x.free && x.qty > QTY_MAX); if (big) { maxToast(big); if (ui.route.name !== 'bag') go('bag'); return true; }
  const g = soldLines(); if (g.length) { toast({ t: `${ITEM[g[0].id].n} ${outLine(ITEM[g[0].id])}`, s: 'Please take it out of your bag, or pick another store.', ms: 6000 }); if (ui.route.name !== 'bag') go('bag'); return true; }
  const d = stoppedDeals()[0]; if (d) { toast({ t: lineTitle(d), s: `It ${dealStop(DEAL[d.id])}.`, acts: [['Change time', () => openStore({ focusWhen: true })]], ms: 7000, top: ui.bagSheet }); if (ui.route.name !== 'bag') go('bag'); return true; }
  return false;
}

// + on a card: a large pizza or the dish as it comes, straight into the bag
export function quickAdd(id: string, from?: Element | null) {
  const it = ITEM[id]; if (it.id === 'byo') return openBuilder(); if (needs(it).length) return openItem(it.id);
  const card = from && (from as Element).closest('.item, .addon, .res, .fav'), im = card && card.querySelector('img');
  needStore(() => {
    if (out(it)) { toast({ img: it.img, t: it.n, s: outTxt(it) }); return; }
    const l = it.kind === 'simple' ? { kind: 'simple', id: it.id, cfg: simpleCfg(it), qty: 1 } : { kind: it.kind, id: it.id, cfg: pizzaCfg(it), qty: 1 };
    const has = S.cart.find((x: any) => !x.free && sig(x) === sig(l)); if (has && has.qty >= QTY_MAX) { maxToast(has); return; }
    const before = clone(S.cart); addLine(l); fly(im); markAdded(it.id); bump();
    const added = S.cart.find((x: any) => sig(x) === sig(l));
    toast({ img: it.img, t: `Added: ${it.kind === 'simple' ? it.n : 'Large ' + it.n}`, s: lineDesc(l), acts: [['Customize', () => openItem(it.id, added && added.uid)], ['Undo', () => { S.cart = before; save(); }]] });
    const side = !!(from && (from as Element).closest('#bag-b, #pane, .cmb, #bag-sh')) || S.cart.some((x: any) => x.id !== it.id && pairsOf(x.id).includes(it.id));
    const next = side ? null : combosFor([it.id])[0];
    setTimeout(() => side ? crew('react', pick(['Great combo!', 'Now that’s a combo!', 'Perfect together!'])) : next ? crew('react', `In the bag! Add ${sideName(next)}? Great combo!`, { onTap: () => addSide(next), ms: 4500 }) : crew('choose', it.id, it.n), 380);
  });
}
// − on a card's stepper
export function quickDec(id: string) {
  const it = ITEM[id], k = sig(quickLine(it)), l = [...S.cart].reverse().find((x: any) => !x.free && sig(x) === k); if (!l) return;
  const before = clone(S.cart); if (l.qty > 1) l.qty--; else S.cart = S.cart.filter((x: any) => x !== l); save(); bump();
  if (!S.cart.some((x: any) => sig(x) === k)) toast({ img: it.img, t: `Removed: ${it.n}`, acts: [['Undo', () => { S.cart = before; save(); }]], ms: 5000 });
}
// an add-on the chef or a combo row suggested
export function addSide(id: string) {
  const it = ITEM[id]; if (!it) return; if (needs(it).length) return openItem(id);
  needStore(() => {
    const before = clone(S.cart); addLine(sideLine(id)); markAdded(id);
    toast({ img: it.img, t: `Added: ${it.n}`, s: 'Great combo!', acts: [['Undo', () => { S.cart = before; save(); }]] });
    setTimeout(() => crew('react', pick(['Great combo!', 'Now that’s a combo!', 'Perfect together!']), { ms: 2000 }), 380);
  });
}

// R7: favourites: a heart on each dish (the large, as it comes) and on anything in the bag (a custom pizza too)
export function toggleFav(l: any, name?: string) {
  const k = sig(l), had = favOf(k), before = clone(S.favs);
  if (had) S.favs = S.favs.filter((f: any) => f !== had);
  else S.favs.unshift({ id: uid(), sig: k, item: l.id, name: name || lineTitle(l), desc: lineDesc(l), lines: [{ ...clone(l), uid: undefined, qty: 1 }] });
  save();
  toast({ img: lineImg(l), t: had ? 'Removed from favorites' : 'Saved to favorites', s: had ? '' : 'It’s at the top of the menu and in Orders.', acts: [['Undo', () => { S.favs = before; save(); }]], top: ui.bagSheet });
}
export const heart = (id: string) => { const it = ITEM[id]; if (it) toggleFav(quickLine(it), it.kind === 'simple' ? it.n : 'Large ' + it.n); };
// a favourite's + : all its lines into the bag
export function addFav(id: string, from?: Element | null) {
  const f = S.favs.find((x: any) => x.id === id); if (!f) return;
  needStore(() => { f.lines.forEach((l: any) => addLine({ ...clone(l), uid: undefined })); fly(from && (from as Element).closest('.fav')?.querySelector('img')); toast({ t: `Added: ${f.name}`, s: f.lines.map(shortName).join(', '), acts: [['View bag', openBag]] }); });
}
// R4: a past order back in the bag; "checkout" goes straight on to paying, "bag" opens the bag to change it
export function reorder(id: string, dest = 'bag') {
  const o = S.orders.find((x: any) => String(x.id) === String(id)); if (!o) return;
  needStore(() => {
    o.lines.filter((l: any) => !l.free).forEach((l: any) => addLine({ ...clone(l), uid: undefined }));
    toast({ t: dest === 'bag' ? 'Added to your bag: change anything' : 'Added to your bag', s: o.lines.map(shortName).join(', '), top: dest === 'checkout' });
    if (dest === 'bag') openBag(); else { try { sessionStorage.setItem('sp:up', '1'); } catch (e) { /* */ } go(dest); }   // R1: a reorder goes straight to paying, no combo offer in between
  });
}

// M10: the diet filter narrows the menu in place
export function setDiet(k: string) { ui.diet = ui.diet === k ? '' : k; emitUI(); }

// the store bar: on an order's own screens it is that order's (locked); everywhere else it opens the store sheet
export function storeBar(o: any, fromHeader: boolean, focusWhen = false) {
  const live = liveOrders()[0];
  if (o && fromHeader) {
    const st = STORE[o.store], held = (o.hold || 0) > Date.now();
    toast({ t: o.mode === 'delivery' ? 'Your delivery is set' : `Pickup is set at ${st.n}`, s: held ? 'To change it, cancel the order above.' : 'To change it, call the store.', acts: held ? [] : [['Call', () => { location.href = 'tel:+1' + digits(st.ph); }]], ms: 4200 });
    return;
  }
  openStore({ focusWhen, msg: live ? `Order SP ${live.id} stays as it is: ${orderWhere(live)}. What you choose here is for your next order.` : '' });
}
export { closeSheet, D };
