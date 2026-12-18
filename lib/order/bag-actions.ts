// The bag, checkout and account: what opens them and what their buttons do. Same behaviour as openBag, openAccount, review,
// place, declined, failed, calendar and the bag, checkout and account actions of the old site/js/app.js.
import {
  S, D, R, ITEM, STORE, LIVE, KEY, save, persist, clone, fresh, totals, lineTitle, lineDesc, lineImg, money, r2, readyAt, fmtT,
  nearCode, simpleCfg, addLine, quickLine, swapCfg, setRecheck, track, upSeen, digits, fmtPhone, CHECK, FIELD, DECLINE, HOLD, CO,
  wallets, payAtOK, cardOn, asapOK, nextSlot, SRC, rwGift, miles, subscribe, tipProblem, tipAmount, QTY_MAX, setOnCap,
  typedCodes, clearCodes, keepCode, ruleOf,
} from './engine';
import { ui, openSheet, closeSheet, go, isWide, emitUI, toast, reduce, subscribeUI } from './ui';
import { bump } from './fx';
import { needStore, blocked, toggleFav } from './actions';
import { openItem, openDeal } from './dish-actions';
import { JOIN_PTS, addPts, signOut } from './account';
import { askPromo, askStock, countedDeals, spend, forgetSpent, findCode, type Refusal } from './promo';

const smooth = (): ScrollBehavior => reduce() ? 'auto' : 'smooth';
// as the stores' Toast rewards: 25 points just for signing up, then a point for every dollar (kept with the accounts)
export { JOIN_PTS } from './account';
const later = (fn: () => void) => requestAnimationFrame(() => requestAnimationFrame(fn));   // once the screen shows the change

// ------------------------------------------------------------------ opening the bag, the account, checkout
// C5: on phones the bag opens over the menu with Checkout pinned at the bottom (bag, then checkout: two taps)
export function openBag() {
  if (isWide() || ['bag', 'checkout', 'order'].includes(ui.route.name)) { go('bag'); return; }
  openSheet('bag', {}, { cls: 'bagsh', label: 'Your bag', onClose: () => { ui.bagSheet = false; emitUI(); } });
  ui.bagSheet = true; emitUI();
}
// signed in: the account screen; otherwise sign in or join (a mobile number and a texted code). The props can fill in the
// number and name (an order just placed) and add that order's points when a new account is made from it.
export function openAccount(props?: { phone?: string; name?: string; fromOrder?: string | number } | Event | { nativeEvent: Event }) {
  if (S.profile) { go('account'); return; }
  const fill = props && !('target' in props) && !('nativeEvent' in props) ? props : {};   // used as a click handler too
  openSheet('account', { mode: 'signin', ...fill }, { label: 'Sign in or join', focus: '#acct-phone' });
}
export const afterSignIn = () => redrawCheckout();
export function checkout() { if (!S.store) return needStore(() => go('checkout')); if (!blocked()) { savedNote(); go('checkout'); } }
// delivering to a saved address: its note for the driver fills the drop-off note (the customer can still change it)
function savedNote() {
  const a = S.mode === 'delivery' && S.addrId && S.profile && (S.profile.addresses || []).find((x: any) => x.id === S.addrId);
  if (a && a.notes && !(S.note || '').trim()) { S.note = a.notes; persist(); }
}

// ------------------------------------------------------------------ the bag's buttons (every change can be undone from the toast)
const line = (id: string) => S.cart.find((x: any) => x.uid === id);
// K7: 20 of one dish is the most online (as in the item window); past that, a call to the store
export const MAX_MSG = `Max ${QTY_MAX} per item. Call the store for larger orders.`;
export function maxToast(l: any) {
  const st = S.store && STORE[S.store];
  toast({ img: lineImg(l), t: `Max ${QTY_MAX} per item`, s: 'Call the store for larger orders.', acts: st ? [[`Call ${st.n}`, () => { location.href = `tel:+1${digits(st.ph)}`; }]] : [], ms: 6000, top: ui.bagSheet });
}
setOnCap(l => setTimeout(() => maxToast(l), 0));   // more of a dish than fits on its line: said after the "Added" note, so it is the one left showing
export function qty(id: string, d: number) {
  const l = line(id); if (!l) return;
  if (d > 0 && l.qty + d > QTY_MAX) { maxToast(l); return; }
  const before = clone(S.cart); l.qty += d; const gone = l.qty < 1;
  if (gone) S.cart = S.cart.filter((x: any) => x !== l); save();
  if (gone) toast({ t: `Removed: ${lineTitle(l)}`, acts: [['Undo', () => { S.cart = before; save(); }]], ms: 5000, top: ui.bagSheet });
}
export function remove(id: string) {
  const before = clone(S.cart), l = line(id); S.cart = S.cart.filter((x: any) => x.uid !== id); save();
  toast({ t: l ? `Removed: ${lineTitle(l)}` : 'Removed', acts: [['Undo', () => { S.cart = before; save(); }]], ms: 5000, top: ui.bagSheet });
}
export function edit(id: string) {
  const l = line(id); if (!l) return;
  if (l.kind === 'deal') openDeal(l.id, l.uid); else if (l.kind === 'fixed') toast({ t: l.n, s: 'Added from another page; remove it and add it again here to change it.' }); else openItem(l.id, l.uid);
}
// C2: "Add another" on the half-price hint
export function bogoMore(id: string) {
  const l = line(id); if (!l) return; if (l.qty >= QTY_MAX) { maxToast(l); return; } const before = clone(S.cart); l.qty += 1; save(); bump(); const t = totals();
  toast({ img: lineImg(l), t: `Added another ${lineTitle(l)}`, s: t.ok ? `${t.code} applied, you save ${money(t.save)}` : lineDesc(l), acts: [['Undo', () => { S.cart = before; save(); }]], top: ui.bagSheet });
}
// C7: the combo suggestions can be waved away for the visit
export function comboNo() { try { sessionStorage.setItem('sp:no-combo', '1'); } catch (e) { /* private window */ } emitUI(); }
// E3: a sold-out dish swapped for the closest one in one tap
export function swap(id: string, itemId: string) {
  const i = S.cart.findIndex((x: any) => x.uid === id), it = ITEM[itemId]; if (i < 0 || !it) return;
  const before = clone(S.cart), old = S.cart[i]; S.cart[i] = { ...quickLine(it), cfg: swapCfg(old, it), qty: old.qty, uid: old.uid }; save();
  toast({ img: it.img, t: `Swapped for ${it.n}`, s: `${ITEM[old.id].n} is back on tomorrow’s menu, we hope.`, acts: [['Undo', () => { S.cart = before; save(); }]], top: ui.bagSheet });
}
// R7: the heart on a line in the bag (a custom pizza too)
export function favLine(id: string) { const l = line(id); if (l) toggleFav({ ...clone(l), qty: 1, uid: undefined }); }
// R5: points for the reward (money off, or the free dish in the bag)
export function redeem() { if (R.rewardOff > 0) { S.redeem = true; save(); } else addLine({ kind: 'simple', id: R.rewardItem, cfg: simpleCfg(ITEM[R.rewardItem]), qty: 1, free: true }); }
export function redeemTog() { S.redeem = !S.redeem; persist(); emitUI(); }
// C1, C3: a typed code: one everybody can see, or one the server knows; a near miss offers the code it was probably meant to be
export function applyCode(raw: string) {
  const v = String(raw || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 24), top = ui.bagSheet;
  if (!v) { clearCodes(); save(); return; }
  if (ruleOf(v)) return useCode(v);
  if (ASKED === v) return; ASKED = v;
  void findCode(v).then(r => {
    ASKED = '';
    if (r && r.ok && ruleOf(v)) return useCode(v);
    if (r && r.ok) { toast({ t: `${v} can’t be used today`, s: 'Its deal isn’t running right now.', top }); return; }
    if (r && !r.unknown) { toast({ t: `${v} can’t be used`, s: /^Too/.test(r.msg || '') ? r.msg! : `It ${r.msg}.`, ms: 6000, top }); return; }
    const m = nearCode(v);
    toast(m ? { t: `${v} isn’t a code. Did you mean ${m}?`, s: D.codes[m].n, acts: [[`Use ${m}`, () => useCode(m)]], ms: 7000, top }
      : !r ? { t: 'We could not check that code', s: 'Please check your connection and try again.', top }
        : { t: 'That code isn’t valid', s: Object.keys(D.codes).length ? `This week: ${Object.keys(D.codes).join(', ')}.` : 'Check it and type it again.', top });
  });
}
let ASKED = '';
function useCode(v: string) {
  const top = ui.bagSheet; keepCode(v); save(); const t = totals(), r = ruleOf(v), on = t.deals.find((x: any) => x.id === (r && r.id)), bad = t.bad.find((x: any) => x.k === v);
  toast(on ? { t: `${v} applied`, s: t.deals.length > 1 ? `You save ${money(t.save)} with ${t.deals.length} deals` : `You save ${money(t.save)}`, top } : bad ? { t: `${v} is saved on your bag`, s: `It ${bad.msg}.`, top }
    : t.ok ? { t: `${t.code} saves you more`, s: `We kept ${t.code}. The two can’t be used together.`, top } : { t: `${v} is saved on your bag`, s: 'Add something to your bag to use it.', top });
}
// E5, E7: the order goes to another store; the bag is checked against it
export function switchStore(id: string) {
  if (!STORE[id]) return; const was = S.store; S.store = id; S.storeAt = Date.now(); setRecheck({ from: was, fromN: STORE[was].n, to: id });
  redrawCheckout(); save();
  toast({ t: `Your order now goes to ${STORE[id].n}`, s: `Ready about ${fmtT(readyAt())}. Check it and place it again.`, top: true });
}

// ------------------------------------------------------------------ checkout: what the form shows besides what is typed in it
type Fld = { bad?: boolean; ok?: boolean; err?: string; inv?: boolean };
export type AlertAct = { cls: string; label: string; href?: string; act?: string; data?: Record<string, string>; run?: () => void };
export const CK: {
  alert: null | { icon: string; title: string; body: string; acts: AlertAct[]; hidden: boolean; key: number };   // declined, failed, offline
  fld: Record<string, Fld>;                                                                                     // fields marked wrong or right
  busy: null | { wallet: string | null; st: string };                                                           // K5: the order is being sent
} = { alert: null, fld: {}, busy: null };
let alertKey = 0;
// a fresh checkout screen: no alert and no marked fields (the old screen was drawn again from scratch)
export function resetCheckout() { CK.alert = null; CK.fld = {}; }
// the checkout drawn again by a change (pay by card or at pickup, another store, signed in): as fresh as the old screen was
function redrawCheckout() { if (ui.route.name !== 'checkout') return; resetCheckout(); if (S.cart.length) track('checkout_started'); }
const coForm = () => document.getElementById('co') as HTMLFormElement | null;
const el = (f: HTMLFormElement, n: string) => (f.elements as any)[n] as HTMLInputElement | undefined;

// K3: a field says what is wrong as soon as you leave it
export function markField(n: string, msg: string) {
  const id = (FIELD as any)[n]; if (!id || !document.getElementById(id)) return;
  CK.fld[id] = { ...CK.fld[id], bad: !!msg, ok: !msg, err: msg, inv: !!msg }; emitUI();
}
// typing in a field takes its error away
export function fieldTyped(id: string) { if (id === 'f-phone') forgetSpent(); const x = CK.fld[id]; if (x && (x.bad || x.err)) { x.bad = false; x.err = ''; emitUI(); } }
export function cardTyped() { if (CK.alert && !CK.alert.hidden) { CK.alert.hidden = true; emitUI(); } }
// K6: tips 15 / 20 / 22 % or another amount
export function setTip(p: string) {
  if (p === 'none') S.tip = null; else if (p === 'other') S.tip = { amt: S.tip && S.tip.amt != null ? S.tip.amt : 0 }; else S.tip = S.tip && S.tip.p === +p ? null : { p: +p };
  persist(); emitUI();
  if (p === 'other') later(() => { const i = document.querySelector('#co input[name="tipamt"]') as HTMLInputElement | null; i && i.focus(); });
}
export function tipTyped(v: string) { const m = tipProblem(v); S.tip = { amt: tipAmount(v), ...(m ? { err: m } : {}) }; persist(); emitUI(); }
export function noteTyped(v: string) { S.note = v.slice(0, 140); persist(); }
export function setDrop(d: string) { S.drop = d; persist(); emitUI(); }
// curbside pickup (as on the stores' Toast site): the car, so the order can be brought out to it
export function setCurb(on: boolean) { S.curb = on; persist(); emitUI(); if (on) later(() => { const i = document.querySelector('#co input[name="car"]') as HTMLInputElement | null; i && !i.value && i.focus(); }); }
export function carTyped(v: string) { S.car = v.replace(/\s+/g, ' ').slice(0, 60); persist(); }
export function coPay(p: string) { CO.pay = p; resetCheckout(); track('checkout_started'); emitUI(); }

export function validate(wallet: string | null) {
  const f = coForm(); if (!f) return null;
  const v = (n: string) => { const e = el(f, n); return e ? String(e.value).trim() : ''; }, bad: string[] = [];
  Object.values(CK.fld).forEach(x => { x.bad = false; x.err = ''; });
  const err = (id: string, m: string) => { if (!document.getElementById(id)) return; CK.fld[id] = { ...CK.fld[id], bad: true, err: m }; bad.push(id); };
  if (!wallet) {
    ['name', 'phone'].forEach(n => { const m = (CHECK as any)[n](v(n)); if (m) err((FIELD as any)[n], m); });
    if (S.mode === 'delivery' && !S.addr) err('f-addr', 'Add the address for delivery.');
    if (S.mode !== 'delivery' && S.curb && !(S.car || '').trim()) err('f-car', 'Tell us your car so we can find you.');
    if (S.tip && S.tip.err) err('f-tip', S.tip.err);
    if (cardOn()) ['card', 'exp', 'cvc'].forEach(n => { const m = (CHECK as any)[n](v(n)); if (m) err((FIELD as any)[n], m); });
  }
  emitUI();
  if (bad.length) {
    const fl = document.getElementById(bad[0]); if (fl) { fl.scrollIntoView({ block: 'center', behavior: smooth() }); const i = fl.querySelector('input, button') as HTMLElement | null; i && i.focus({ preventScroll: true }); }
    return null;
  }
  return { name: v('name') || (S.profile && S.profile.name) || 'Guest', phone: fmtPhone(v('phone') || (S.profile && S.profile.phone) || ''), addr: S.addr };
}

// "Is this your order?": the order once more, exactly as the store will get it, before anything is sent or charged
let REV: any = null;
export function review(wallet: string | null) {
  if (!S.store) return needStore(() => go('checkout'));
  if (blocked()) return;
  const who = validate(wallet); if (!who) return;
  const f = coForm(), c = f && el(f, 'card'), card = c ? digits(c.value).slice(-4) : '';
  const pay = wallet || (!cardOn() ? 'Pay at the counter' : card ? 'Card ending ' + card : 'Card');
  const open = () => { REV = { wallet, who }; openSheet('review', { wallet, who, pay }, { label: 'Check your order', onClose: () => {} }); };
  // a deal with a limit is checked for this customer first, so the total they are shown is the one they pay
  const uses = countedDeals(); if (!uses.length) return open();
  if (ASKING) return; ASKING = true;
  void askPromo('check', { uses, phone: who.phone }).then(r => { ASKING = false; if (ui.route.name !== 'checkout') return; if (r && r.ok === false && r.refused) dealsGone(r.refused); else open(); });
}
let ASKING = false;
// a deal that cannot be used any more (its limit is reached): nothing is sent, and the new total is said first
function dealsGone(refused: Refusal[]) {
  const said = spend(refused), t = totals(); track('deal_refused', { deals: refused.map(r => r.deal) });
  coAlert('tag', said, `Nothing was sent or charged. Without it your total is ${money(t.total)}.`, [{ cls: 'btn sm', label: `Go on · ${money(t.total)}`, act: 'place', run: () => review(null) }]);
}
export function confirmOrder() { const r = REV; REV = null; if (!r) return; place(r.wallet, r.who); }
// R1: the wallet's own sheet shows the store and total, so it pays in one tap
export function payWallet(w: string) { if (!S.store) return needStore(() => go('checkout')); if (blocked()) return; const who = validate(w); if (who) place(w, who); }

let PLACING = false;
export function place(wallet: string | null, who?: any) {
  if (PLACING) return;
  if (!S.store) return needStore(() => go('checkout'));
  if (blocked()) return;
  who = who || validate(wallet); if (!who) return;
  if (S.mode === 'delivery' && who.addr) S.addr = who.addr;
  // E6: no connection: nothing is sent, the order stays, and it says so
  if (!navigator.onLine) {
    track('order_failed', { reason: 'offline' }); closeSheet(); document.dispatchEvent(new Event('sp:net'));
    coAlert('x', 'No connection, so nothing was sent or charged.', 'Your order and details are still here. Try again when you have a signal.', [{ cls: 'btn sm', label: 'Try again', act: 'place', run: () => review(null) }]);
    return;
  }
  if (!S.when && !asapOK()) S.when = nextSlot() || null;   // E1: closed now = the first slot after opening
  PLACING = true; track('payment_attempted', { method: wallet || (cardOn() ? 'card' : 'pay_at_pickup') });
  const st = STORE[S.store], f = coForm(), c = !wallet && cardOn() && f ? el(f, 'card') : null, card = c ? digits(c.value) : '';
  // K5: one tap only: the buttons lock and say where the order is going
  CK.busy = { wallet, st: st.n }; emitUI();
  setTimeout(async () => {
    // K4: a declined card keeps the order and the details, and says what to do next
    if (!LIVE && (DECLINE as any)[card]) { PLACING = false; closeSheet(); declined((DECLINE as any)[card]); return; }
    // E5: the store system did not take the order (preview: card 4000 0000 0000 0119 shows it)
    if (!LIVE && card === '4000000000000119') { PLACING = false; closeSheet(); failed(); return; }
    // a deal with a limit is counted now, once, so the last one cannot be used twice
    const uses = countedDeals(); let claim = '';
    if (uses.length) {
      const r = await askPromo('claim', { uses, phone: who.phone });
      if (!r || r.ok !== true) {
        PLACING = false; closeSheet();
        if (r && r.refused) dealsGone(r.refused);
        else coAlert('tag', 'We could not check your deal, so nothing was sent or charged.', 'Your order and details are still here. Please try again.', [{ cls: 'btn sm', label: 'Try again', act: 'place', run: () => review(null) }]);
        return;
      }
      claim = r.id || '';
    }
    // dishes the store counts today are taken from its count now, so the last one is never sold twice
    let took = '';
    const counted = LIVE ? S.cart.filter((l: any) => l.kind !== 'fixed' && l.kind !== 'deal' && ITEM[l.id] && D.left(ITEM[l.id], S.store) != null).map((l: any) => ({ ref: 'dish:' + l.id, n: l.qty || 1 })) : [];
    if (counted.length) {
      const r = await askStock('take', { store: S.store, lines: counted });
      if (!r || r.ok !== true) {
        PLACING = false; closeSheet(); if (claim) void askPromo('release', { id: claim });
        const sh = (r && r.short) || [], names = sh.map((x: any) => { const it = ITEM[x.ref.slice(5)]; return it ? (x.left ? `${it.n} (only ${x.left} left)` : `${it.n} (sold out)`) : ''; }).filter(Boolean);
        coAlert('tag', names.length ? `${st.n} has run low: ${names.join(', ')}.` : 'We could not check what is left, so nothing was sent or charged.', names.length ? 'Change how many in your bag, or choose something else. Nothing was sent or charged.' : 'Your order and details are still here. Please try again.', [{ cls: 'btn sm', label: names.length ? 'Open the bag' : 'Try again', act: 'place', run: () => (names.length ? openBag() : review(null)) }]);
        return;
      }
      took = r.id || '';
    }
    const t = totals(), ready = readyAt().getTime(), id = ++S.seq;
    const o = { id, placed: Date.now(), hold: Date.now() + HOLD, code: t.code, typed: typedCodes(), promo: clone(S.promo || {}), ...(claim ? { claim } : {}), ...(took ? { took } : {}), when: S.when, ready, mode: S.mode, store: S.store, addr: S.addr, lines: clone(S.cart), totals: t, name: who.name, phone: who.phone, pay: wallet || (!cardOn() ? 'Pay at pickup' : 'Card'), src: SRC, note: S.note || '', drop: S.mode === 'delivery' ? (S.drop || 'hand') : '', curb: S.mode !== 'delivery' && S.curb ? (S.car || '').trim() || 'Curbside' : '', skip: 0, scheduled: !!(S.when && S.when > Date.now()) };
    track('order_confirmed', { order_id: 'SP' + id, value: t.total, code: t.code || null, tip: t.tip, items: t.count, scheduled: o.scheduled, pay: o.pay });
    S.orders.unshift(o); S.orders = S.orders.slice(0, 20);
    if (S.profile) { const e = Math.floor(t.sub - t.disc), used = S.cart.some((l: any) => l.free) || t.rw; S.profile.points += e; addPts(e, `Order SP ${id}`); if (used) { S.profile.points -= R.reward; addPts(-R.reward, `Reward used · ${rwGift()}`); } } S.redeem = false;
    S.guest = { name: who.name, phone: who.phone }; S.cart = []; upSeen(0); clearCodes(); S.tip = null; S.note = ''; S.when = null; persist(); PLACING = false; CK.busy = null; go('confirmed/' + id);
  }, wallet ? 1400 : 1100);
}
// the box above the form: what went wrong and what to do now
function coAlert(icon: string, title: string, body: string, acts: AlertAct[]) {
  CK.busy = null; CK.alert = { icon, title, body, acts, hidden: false, key: ++alertKey }; emitUI();
  later(() => { const b = document.getElementById('co-decline'); b && b.scrollIntoView({ block: 'center', behavior: smooth() }); });
}
function failed() {
  track('order_failed', { reason: 'store_did_not_accept' });
  const st = STORE[S.store], alt = D.stores.filter((x: any) => x.id !== S.store && !x.off && !x.paused && (S.mode !== 'delivery' || x.delivery !== false)).sort((a: any, b: any) => miles(st, a) - miles(st, b))[0];
  coAlert('store', 'We could not send your order. Nothing was charged.', `Call ${st.n} at ${st.ph} and we will take it now, or try again.${alt ? ` You can also send it to ${alt.n}, ${miles(st, alt).toFixed(1)} mi away.` : ''}`,
    [{ cls: 'btn sm', label: `Call ${st.n}`, href: `tel:+1${digits(st.ph)}` }, { cls: 'btn sm line', label: 'Try again', act: 'place', run: () => review(null) },
      ...(alt ? [{ cls: 'btn sm line', label: `Send to ${alt.n}`, act: 'switch-store', data: { id: alt.id }, run: () => switchStore(alt.id) }] : [])]);
}
function declined(msg: string) {
  track('payment_failed', { reason: msg });
  const W = wallets(), alt = ['another card', ...W, ...(payAtOK() ? ['Pay at pickup'] : [])], said = alt.length > 1 ? alt.slice(0, -1).join(', ') + ' or ' + alt[alt.length - 1] : alt[0];
  if (document.getElementById('f-card')) CK.fld['f-card'] = { ...CK.fld['f-card'], bad: true };
  coAlert('card', `${msg} Nothing was charged.`, `Check the card number, expiry and CVC, or try ${said}. Your name and phone are still here.`,
    [{ cls: 'btn sm', label: 'Try another card', act: 'card-again', run: cardAgain }, ...(payAtOK() ? [{ cls: 'btn sm line', label: 'Pay at pickup', act: 'co-pay', data: { p: 'store' }, run: () => coPay('store') }] : []),
      ...W.map(w => ({ cls: 'btn sm line', label: w, act: 'wallet', data: { w }, run: () => payWallet(w) }))]);
  setTimeout(() => { const i = document.querySelector('#f-card input') as HTMLInputElement | null; if (i) { i.focus({ preventScroll: true }); i.select(); } }, 350);
}
export function cardAgain() {
  const f = coForm(); if (!f) return;
  ['card', 'exp', 'cvc'].forEach(n => { const e = el(f, n); if (e) e.value = ''; });
  ['f-card', 'f-exp', 'f-cvc'].forEach(id => { const x = CK.fld[id]; if (x) { x.bad = false; x.err = ''; } });
  if (CK.alert) CK.alert.hidden = true; emitUI();
  const i = el(f, 'card'); if (i) { i.scrollIntoView({ block: 'center', behavior: smooth() }); i.focus({ preventScroll: true }); }
}

// ------------------------------------------------------------------ after ordering
// a few seconds to cancel, before the ticket reaches the kitchen (the old 'cancel-order' action)
export function cancelOrder(id: string | number) {
  const o = S.orders.find((x: any) => String(x.id) === String(id)); if (!o) return;
  if (!(o.hold > Date.now())) { toast({ t: 'It’s already in the kitchen', s: `Call ${STORE[o.store].n} to change it: ${STORE[o.store].ph}` }); return; }
  S.orders = S.orders.filter((x: any) => x !== o); S.cart = clone(o.lines); clearCodes(); const ks: string[] = o.typed || (D.codes[o.code] ? [o.code] : []); S.promo = clone(o.promo || {}); S.code = ks[0] || ''; S.codes = ks.slice(1); S.when = o.when || null;
  if (o.claim) void askPromo('release', { id: o.claim });
  if (o.took) void askStock('release', { id: o.took });
  if (S.profile) { const e = Math.floor(o.totals.sub - o.totals.disc), used = o.lines.some((l: any) => l.free) || o.totals.rw; S.profile.points -= e; addPts(-e, `Order SP ${o.id} cancelled`); if (used) { S.profile.points += R.reward; addPts(R.reward, 'Reward given back'); } }
  S.seq = Math.max(1041, S.seq - (S.seq === o.id ? 1 : 0)); save(); go('bag');
  toast({ t: 'Order cancelled', s: 'Nothing was sent or charged. Your bag is just as you left it.' });
}
// "Add to calendar": a small calendar file the phone opens in its calendar app
export function calendar(o: any) {
  if (!o) return; const st = STORE[o.store], del = o.mode === 'delivery';
  const d = (x: number) => new Date(x).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, ''), q = (x: any) => String(x).replace(/[\\;,]/g, m => '\\' + m).replace(/\n/g, '\\n');
  const txt = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Sanpeggios Pizza//Order//EN', 'BEGIN:VEVENT', `UID:sp-${o.id}-${o.placed}@sanpeggios`, `DTSTAMP:${d(Date.now())}`, `DTSTART:${d(o.ready)}`, `DTEND:${d(o.ready + 15 * 6e4)}`,
    `SUMMARY:${q(del ? `Sanpeggio’s delivery SP ${o.id}` : `Pick up Sanpeggio’s order SP ${o.id}`)}`, `LOCATION:${q(del ? o.addr : `Sanpeggio’s ${st.n}, ${st.a}, ${st.c}`)}`,
    `DESCRIPTION:${q(o.lines.map((l: any) => l.qty + ' × ' + lineTitle(l)).join('\n') + `\nCall the store: ${st.ph}`)}`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'text/calendar' })); a.download = `sanpeggios-order-${o.id}.ics`; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000); toast({ t: 'Calendar file ready', s: `${del ? 'Arrives' : 'Ready'} ${fmtT(o.ready)} · SP ${o.id}` });
}

// ------------------------------------------------------------------ account
// the confirmation's "Join": sign in with the order's number (a texted code) and keep this order's points
export function acctQuick(id: string | number) {
  const o = S.orders.find((x: any) => String(x.id) === String(id)); if (!o || S.profile) return;
  openAccount({ phone: o.phone, name: o.name, fromOrder: o.id });
}
export function signout() { void signOut().then(() => toast({ t: 'Signed out', s: 'Your bag and orders stay on this device. Sign in any time to earn points.' })); }
export function resetAll() {
  if (!confirm('Clear your bag, orders and favorites in this browser?')) return;
  try { localStorage.removeItem(KEY); } catch (e) { /* private window */ }
  Object.keys(S).forEach(k => { delete S[k]; }); Object.assign(S, fresh()); go('menu');
}

// T1: a deal that comes on (typed or found by itself) is tracked once, like the old refresh() did after every change
const deals = () => {
  let last: string | null = null;
  const f = () => { if (!ui.mounted || !S) { last = null; return; } const t = totals(); if (t.code !== last) { if (t.code && last !== null) track('deal_applied', { code: t.code, automatic: t.auto, saving: t.save }); last = t.code; } };
  const a = subscribe(f), b = subscribeUI(f); return () => { a(); b(); };
};
if (typeof window !== 'undefined') { const w = window as any; if (w.__spDeals) w.__spDeals(); w.__spDeals = deals(); }   // hot reload: one watcher only
