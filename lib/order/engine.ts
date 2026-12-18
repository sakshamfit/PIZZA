// The ordering app's rules: prices, deals, totals, names, times, stores, search and the saved state.
// No screen code here: the React screens read from it and call it. One menu (D) and one state (S) per browser.
import { createMenu, ZIPS } from './menu-data';
import { evaluate, together, nearly, ruleOff, timeProblem, modeProblem, matches, type Rule, type Bag, type Result } from './deal-rules';

export let D: any = null, S: any = null, R: any = null, ITEM: any = null, TOP: any = null, STORE: any = null, DEAL: any = null, LIVE = false;
export { ZIPS };
const browser = typeof window !== 'undefined';

// ------------------------------------------------------------------ changes: the screens re-draw when the state or the menu changes
let version = 0; const subs = new Set<() => void>();
export const subscribe = (fn: () => void) => { subs.add(fn); return () => { subs.delete(fn); }; };
export const getVersion = () => version;
// the menu's prices follow the store the customer picked (each store can have its own prices)
const syncStore = () => { if (D && S && D.at !== (S.store || null)) D.atStore(S.store || null); };
export const emit = () => { syncStore(); version++; subs.forEach(f => f()); };

// set up with the CMS content (the server and the browser start from the same content, so the first drawing matches)
export function initEngine(cms: any) {
  D = createMenu(cms); R = D.rules; ITEM = D.ITEM; TOP = D.TOP; STORE = D.STORE; DEAL = D.DEAL; LIVE = !!(D.set && D.set.live);
  D.where = () => (S && S.store) || null;
  if (browser) (window as any).SP = D;   // the menu, open to the page as before (outside tools and the test scripts read it)
  if (!S) S = fresh();
}
// a fresh copy of the CMS arrived (the visit started from a saved copy): swap it in
export function applyContent(cms: any) { D.apply(cms); D.at = undefined; STORE = D.STORE; TOP = D.TOP; LIVE = !!(D.set && D.set.live); emit(); }

export const r2 = n => Math.round(n * 100) / 100;
export const money = n => '$' + r2(n).toFixed(2);
export const img = k => D.pic(k), imgL = k => D.pic(k, '-l'), topImg = k => D.TOP[k] && D.TOP[k].img ? D.pic(D.TOP[k].img) : `/assets/img/app/top/${k}.webp`;
export const clone = o => JSON.parse(JSON.stringify(o));
export const uid = () => Math.random().toString(36).slice(2, 9);
export const imgXL = k => D.pic(k, '-xl');
export const pic = (k: string, size = '') => D.pic(k, size);
export const P = h => { h = String(h || 'menu').replace(/^#/, ''); if (h === 'menu' || h === '') return '/order'; return '/order/' + h.replace(/^order\//, 'track/'); };
export const fromPath = (path = location.pathname) => { const p = path.replace(/\/+$/, ''); if (!p.startsWith('/order')) return ['menu']; const q = p.slice(6).split('/').filter(Boolean); if (!q.length) return ['menu']; if (q[0] === 'track') return ['order', q[1]]; return q; };

// ------------------------------------------------------------------ state
export const KEY = 'sp-app';
export const fresh = (): any => ({ v: 1, mode: 'pickup', store: null, addr: '', when: null, cart: [], orders: [], favs: [], profile: null, guest: {}, code: '', codes: [], promo: {}, loc: null, seq: 1041, redeem: false });
// a bag saved by an older version (or edited by hand) must never break a screen: repair what can be repaired, drop the rest
export const okLine = l => { try {
  if (!l || typeof l !== 'object' || !(l.qty > 0)) return false;
  if (!l.uid) l.uid = uid();
  if (l.kind === 'fixed') return !!l.n && isFinite(l.unit);
  if (l.kind === 'deal') return !!DEAL[l.id] && !DEAL[l.id].off;
  const it = ITEM[l.id]; if (!it || it.off) return false;
  Object.keys((l.cfg && l.cfg.tops) || {}).forEach(k => { if (!TOP[k]) delete l.cfg.tops[k]; });
  if (l.kind === 'simple') { if (!l.cfg || !l.cfg.sel || typeof l.cfg.sel !== 'object') l.cfg = D.simpleCfg(it); return isFinite(D.unit(l)); }
  const c = l.cfg; if (!c || !D.sizes[c.size] || !D.sizeOK(it, c.size) || !D.crusts.some(x => x.k === c.crust && D.crustOK(x, it, c.size))) return false;
  if (!c.tops || typeof c.tops !== 'object') c.tops = {};
  return isFinite(D.unit(l));
} catch (e) { return false; } };
export let dropN = 0;   // dishes taken out of a saved bag because they left the menu
export let RECHECK: any = null, bagOld = 0, cartSig = '[]';
export const setRecheck = (v: any) => { RECHECK = v; };
export const load = () => { try { S = Object.assign(fresh(), JSON.parse(localStorage.getItem(KEY) || '{}')); if (!Array.isArray(S.cart)) S.cart = []; { const n0 = S.cart.length; S.cart = S.cart.filter(okLine); dropN = n0 - S.cart.length; } if (!Array.isArray(S.orders)) S.orders = []; if (!Array.isArray(S.favs)) S.favs = []; if (!Array.isArray(S.codes)) S.codes = []; if (!S.promo || typeof S.promo !== 'object') S.promo = {}; } catch (e) { S = fresh(); } };
// an old order or favourite may hold a dish that was removed from the menu since: it stays in the list, by name only
export const known = l => l.kind === 'fixed' || (l.kind === 'deal' ? !!DEAL[l.id] : !!ITEM[l.id] && (l.kind === 'simple' || (l.cfg && D.sizes[l.cfg.size] && D.crusts.some(x => x.k === l.cfg.crust) && Object.keys(l.cfg.tops || {}).every(k => TOP[k]))));
export const keepKnown = o => { o.lines = (o.lines || []).map(l => known(l) ? l : { kind: 'fixed', id: 'gone', n: 'No longer on the menu', unit: 0, img: '/assets/img/app/cheese.webp', qty: l.qty || 1, uid: l.uid || uid() }); };
// read this browser's saved state (only in the browser, after the first drawing), with the same repairs as before
export function loadState() {
  load();
  S.orders.forEach(keepKnown); (S.favs || []).forEach(keepKnown); if (S.store && (!STORE[S.store] || STORE[S.store].off)) S.store = null; if (S.store && S.mode === 'delivery' && STORE[S.store].delivery === false) S.mode = 'pickup';
  cartSig = JSON.stringify(S.cart);
  if (S.when && S.when < Date.now()) S.when = null;
  if (S.store && !S.storeAt) S.storeAt = Date.now();
  if (S.store && Date.now() - S.storeAt > 90 * 864e5) { S.store = null; S.addr = ''; S.storeAt = 0; }
  if (S.cart.length && !S.bagAt) S.bagAt = Date.now();
  if (S.cart.length && Date.now() - S.bagAt > 7 * 864e5) { S.cart = []; clearCodes(); S.bagAt = 0; cartSig = '[]'; persist(); }
  bagOld = S.cart.length ? S.bagAt : 0;
  emit();
}
export const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* private mode: the app still works for this visit */ } };
// every change to the state goes through save(): it is kept in the browser and the screens re-draw
export const save = () => { const c = JSON.stringify(S.cart); if (c !== cartSig) { cartSig = c; S.bagAt = S.cart.length ? Date.now() : 0; bagOld = 0; dropN = 0; if (!S.cart.length) RECHECK = null; } persist(); emit(); };

// ------------------------------------------------------------------ prices
export const pizzaCfg = (it: any, size?: number) => D.pizzaCfg(it, size), simpleCfg = (it: any) => D.simpleCfg(it), choiceP = (c: any, i: number) => D.choiceP(c, i), unit = (l: any) => D.unit(l);
export const rwGift = () => R.rewardOff > 0 ? `${money(R.rewardOff)} off your order` : `a free ${ITEM[R.rewardItem] ? ITEM[R.rewardItem].n.toLowerCase() : 'cheese bread'}`;
export const lev = (a, b) => { const d = Array.from({ length: a.length + 1 }, (_, i) => [i]); for (let j = 1; j <= b.length; j++) d[0][j] = j; for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[a.length][b.length]; };
export const nearCode = v => { let best: any = null, bd = 99; for (const k of Object.keys(D.codes)) { const x = lev(v, k); if (x < bd) { bd = x; best = k; } } return best && bd <= Math.max(2, Math.floor(best.length / 4)) ? best : null; };
// ------------------------------------------------------------------ deals: every deal that may be used is tried, and the best one (or the best set that may be combined) is used (C1, C3)
// codes the customer typed: S.code is the last one, S.codes the ones before it that can be used with it
export const typedCodes = (): string[] => [...new Set<string>([S.code, ...(S.codes || [])].filter(Boolean))];
export const clearCodes = () => { S.code = ''; S.codes = []; S.promo = {}; };
// a code as a rule: one everybody can see, or one given to a customer (the server said which deal it belongs to)
export const ruleOf = (k: string): Rule | null => D.codes[k] || (S.promo && S.promo[k] && D.promos[S.promo[k].deal]) || null;
// deals the server said are used up, for this visit: key -> what to say
export const SPENT: Record<string, string> = {};
// the time an order would be for: the one picked, now, or the first slot after opening when the store is closed
let slotMemo = { k: '', t: 0 };
export function orderAt(): number {
  const now = Date.now(); if (S.when && S.when > now) return S.when; if (!S.store || asapOK()) return now;
  const k = S.store + Math.floor(now / 6e4); if (slotMemo.k !== k) slotMemo = { k, t: nextSlot() || now }; return slotMemo.t;
}
// a typed code goes on the order; the ones typed before it stay when they can all be used together
export function keepCode(v: string) {
  const r = ruleOf(v), was = typedCodes().filter(k => k !== v); S.codes = r && r.combine ? was.filter(k => { const x = ruleOf(k); return x && x.combine; }) : []; S.code = v;
}
export function dropCode(v: string) { const l = typedCodes().filter(k => k !== v); S.code = l[0] || ''; S.codes = l.slice(1); save(); }
const catOf = (id: string) => id.startsWith('cat:') ? (D.CATS && D.CATS[id.slice(4)]) || D.cats.find((c: any) => c.k === id.slice(4)) || null : ITEM[id];
export const theBag = (): Bag => ({ lines: S.cart, unit, item: catOf, sub: r2(S.cart.reduce((a, l) => a + unit(l) * l.qty, 0)), mode: S.mode, store: S.store || null, storeNames, at: orderAt(), first: !S.orders.length, fee: R.fee, freeOver: R.freeOver });
type Try = Result & { k: string; rule: Rule; typed: boolean };
export function tryCode(k: string, b: Bag = theBag()): Try {
  const rule = ruleOf(k) || (k[0] === '#' ? D.promos[k.slice(1)] : null), typed = typedCodes().includes(k), no = (msg: string) => ({ k, rule, typed, ok: false, disc: 0, free: false, save: 0, msg, hits: [] });
  if (!rule) return no('isn’t a code we know') as Try;
  if (SPENT[k]) return no(SPENT[k]) as Try;
  return { k, rule, typed, ...evaluate(rule, b) };
}
// why a meal deal in the bag (or on its card) cannot be ordered for this time or this kind of order, or ''
export const dealStop = (d: any): string => !d || d.dine ? '' : modeProblem(d.modes, S.mode) || timeProblem(d, orderAt());
export const stoppedDeals = () => S.cart.filter(l => l.kind === 'deal' && dealStop(DEAL[l.id]));
export const lineFits = (l: any, keys: string[]) => keys.some(k => matches(l, k, catOf));
export const dealLabel = (x: Try) => x.k[0] === '#' ? x.rule.label : x.k;
export function totals() {
  const b = theBag(), sub = b.sub, count = S.cart.reduce((a, l) => a + l.qty, 0);
  const typed = typedCodes().map(k => tryCode(k, b)), seen = new Set(typed.filter(x => x.rule).map(x => x.rule.id));
  const tries = S.cart.length ? [...typed, ...Object.values<Rule>(D.promos).filter(r => r.auto && !seen.has(r.id)).map(r => tryCode(r.key, b))] : [];
  const good = tries.filter(x => x.ok && x.save > 0).sort((x, y) => y.save - x.save || (+y.typed) - (+x.typed));
  const mix = together(good.filter(x => x.rule.combine), b), sum = (a: Try[]) => r2(a.reduce((n, x) => n + x.save, 0));
  const use: Try[] = good[0] && good[0].save > sum(mix) + .004 ? [good[0]] : mix, has = (x: Try) => use.some(u => u.rule.id === x.rule.id);
  const deals = use.map(x => ({ k: x.k, id: x.rule.id, label: dealLabel(x), n: x.rule.n, disc: x.disc, free: x.free, save: x.save, auto: !x.typed, limited: x.rule.limited || !!(S.promo && S.promo[x.k]) }));
  const last = S.code ? typed.find(x => x.k === S.code) || tryCode(S.code, b) : null, lost = typed.find(x => x.ok && !has(x)) || good.find(x => !has(x)) || null;
  const disc = r2(Math.min(sub, use.reduce((a, x) => a + x.disc, 0))), free = use.some(x => x.free);
  const rw = S.redeem && R.rewardOff > 0 && S.profile && S.profile.points >= R.reward ? Math.min(r2(sub - disc), R.rewardOff) : 0;
  const base = r2(sub - disc - rw);
  const fee = S.mode === 'delivery' && S.cart.length && !free ? R.fee : 0;
  const tip = S.cart.length && S.tip ? r2(S.tip.amt != null ? Math.max(0, +S.tip.amt || 0) : base * (+S.tip.p || 0) / 100) : 0;
  const tax = r2(base * R.tax), svc = S.cart.length ? r2(base * (R.service || 0)) : 0;
  return { sub, disc, deals, code: deals.map(x => x.label).join(' + '), dn: deals.map(x => x.n).join(' + '), ok: !!use.length, save: sum(use), auto: !!use.length && !use.some(x => x.typed), typed: last, bad: typed.filter(x => !x.ok),
    runner: use.length && lost && lost.save > 0 ? { k: dealLabel(lost), save: lost.save } : null,
    msg: last && !last.ok ? last.msg : '', fee, feeSaved: free && S.mode === 'delivery' ? R.fee : 0, tax, svc, rw, tip, total: r2(base + fee + svc + tax + tip), count };
}
// C2: the next step that would save more than the deal already on: one more of a "buy some, get some" deal, or enough for free delivery
export type Hint = { key: string; uid?: string; text?: string; more?: number; over?: number; sub?: number };
export function dealHints(t: any): Hint[] {
  const b = theBag(), out: Hint[] = [], rules = Object.values<Rule>(D.promos).filter(r => (r.auto || typedCodes().some(k => (ruleOf(k) || {} as any).id === r.id)) && !SPENT[r.key]);
  const mixes = t.deals.every((d: any) => (D.promos[d.id] || {}).combine), better = (r: Rule, gain: number) => r.combine && mixes ? gain > 0 : gain > t.save;
  for (const r of rules) {
    if (t.deals.some((d: any) => d.id === r.id)) continue;
    if (r.kind === 'delivery' && r.over > b.sub && b.fee > 0 && S.mode === 'delivery' && better(r, b.fee) && evaluate(r, { ...b, sub: r.over }).ok) out.unshift({ key: r.id, more: r2(r.over - b.sub), over: r.over, sub: b.sub });
  }
  for (const r of rules) {
    const n = nearly(r, b); if (!n || !better(r, n.gain) || (t.deals.some((d: any) => d.id === r.id) && !r.combine && n.gain <= 0)) continue;
    if (t.deals.some((d: any) => d.id === r.id)) continue;
    const l = S.cart.find(x => x.uid === n.uid), off = ruleOff(r);
    out.push({ key: r.id, uid: n.uid, text: r.need && r.buyN === 1 && r.getN === 1 ? `Add ${r.need} and get it ${off}` : `Add one more ${lineTitle(l)} and one is ${off}` });
  }
  return out.slice(0, 2);
}
// T1: one event layer, read by whichever analytics tool is added (Google Tag Manager, GA4, Meta and others read window.dataLayer)
// C4: every line of the bill, the same on every screen: subtotal, deal, rewards, delivery fee, tip, tax, total
// T2: where this visit came from (an ad, a post, a search), kept for the visit and stored with the order
export let SRC: any = { utm_source: '(direct)' };
export function initSource() {
SRC = (() => { try { const q = new URLSearchParams(location.search), k: any = {}; ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'gclid', 'fbclid'].forEach(x => { if (q.get(x)) k[x] = String(q.get(x)).slice(0, 100); });
  if (Object.keys(k).length) { k.landing = location.pathname; sessionStorage.setItem('sp:src', JSON.stringify(k)); return k; }
  const was = JSON.parse(sessionStorage.getItem('sp:src') || 'null'); if (was) return was;
  const r = document.referrer && new URL(document.referrer); const k2: any = { utm_source: r && r.host !== location.host ? r.host : '(direct)', landing: location.pathname }; sessionStorage.setItem('sp:src', JSON.stringify(k2)); return k2; } catch (e) { return { utm_source: '(unknown)' }; } })();
}
// T1: one event layer, read by whichever analytics tool is added (Google Tag Manager, GA4, Meta and others read window.dataLayer)
export function track(event: string, x: any = {}) {
  if (!browser) return;
  try { const t = totals(); const w = window as any; (w.dataLayer = w.dataLayer || []).push({ event, store: S.store || null, mode: S.mode, device: innerWidth < 640 ? 'phone' : innerWidth < 1024 ? 'tablet' : 'desktop', source: SRC.utm_source || '(direct)', campaign: SRC.utm_campaign || null, bag_value: t.total, bag_items: t.count, ...x }); } catch (e) { /* tracking never stops an order */ }
}
// ------------------------------------------------------------------ sold out today, store closed for orders
export const storeNames = (ks: string[]) => { const n = ks.map(k => STORE[k] ? STORE[k].n : '').filter(Boolean); return n.length > 1 ? n.slice(0, -1).join(', ') + ' and ' + n[n.length - 1] : n[0] || 'some stores'; };
export const here = x => D.here(x, S.store || null);
export const out = x => D.soldOut(x, S.store || null) || !here(x);
// why it cannot be ordered: sold out today, or made at other stores only
export const outTxt = (x?: any) => x && !here(x) ? `Only at ${storeNames(x.only)}` : S.store && STORE[S.store] ? `Sold out today at ${STORE[S.store].n}` : 'Sold out today';
export const outLine = (x: any) => !here(x) ? `isn’t made at ${STORE[S.store] ? STORE[S.store].n : 'this store'}, only at ${storeNames(x.only)}` : `is sold out today${STORE[S.store] ? ' at ' + STORE[S.store].n : ''}`;
export const leftAt = (x: any) => (S.store ? D.left(x, S.store) : null);   // how many are left today at the customer's store (null: no count kept)
export const onlyTxt = (x: any) => x && x.only && x.only.length ? `Only at ${storeNames(x.only)}` : '';
export const shutTxt = () => { if (!D.set.ordering) return D.set.pausedText || 'We are not taking online orders right now.'; const st = S.store && STORE[S.store]; return st && st.paused ? st.pausedText || `${st.n} is not taking online orders right now. Call ${st.ph}.` : ''; };
export const soldLines = () => S.cart.filter(l => l.kind !== 'fixed' && l.kind !== 'deal' && out(ITEM[l.id]));
// ------------------------------------------------------------------ names and descriptions
export const sizeLabel = i => `${D.sizes[i].in} ${D.sizes[i].n}`;
// a dish whose photo follows a choice (each wing flavour has its own photo once it is in D.flavImg)
export const flavKey = (id, cfg) => { const m = D.flavImg && D.flavImg[id], it = ITEM[id]; if (!m || !it || !it.groups || !cfg || !cfg.sel) return null; const g = it.groups.find(x => x.k === 'flav'); const f = g && g.ch[cfg.sel.flav || 0]; return (f && m[f.n]) || null; };
export const SAUCE_KEY = { 'Homemade red': 'red', Alfredo: 'alfredo', BBQ: 'bbq', Pesto: 'pesto', 'Mild Buffalo': 'buffalo', 'Tikka masala': 'tikka', 'Nashville hot': 'buffalo' };
export const builtKey = l => l.id === 'byo' && l.cfg && SAUCE_KEY[l.cfg.sauce] ? `base/${SAUCE_KEY[l.cfg.sauce]}-${(l.cfg.cheese || 'Regular').toLowerCase()}` : '';
export const lineImg = l => l.kind === 'fixed' ? null : l.kind === 'deal' ? (DEAL[l.id] || {}).img : (l.kind === 'simple' && flavKey(l.id, l.cfg)) || builtKey(l) || ITEM[l.id].img;
// pizza photos come in three crusts, the thin & crispy and cauliflower ones made from the New York one
// (work-28nov/crusts.py: <key>--thin, <key>--cauli, in every size); a photo uploaded in the CMS has the one crust
export const CRUST_PICS = new Set(['alfredo', 'bbq', 'buffalo', 'byo', 'cheese', 'fajita', 'hawaiian', 'meatballs', 'mr-meaty', 'nashville', 'pepperoni', 'pesto', 'superduper', 'supreme', 'tikka', 'veggie', 'white']);
export const crustKey = (k: string, crust?: string) => (crust === 'thin' || crust === 'cauli') && CRUST_PICS.has(k) ? `${k}--${crust}` : k;
export const lsrc = l => l.kind === 'fixed' ? l.img : img(crustKey(lineImg(l) || 'cheese', l.cfg && l.cfg.crust));
export const lineMark = l => l.kind === 'simple' && !ITEM[l.id].img ? ITEM[l.id].mark : '';
export function lineTitle(l) {
  if (l.kind === 'fixed') return l.n;
  if (l.kind === 'deal') return DEAL[l.id].title;
  if (l.free) return ITEM[l.id].n + ' (reward)';
  return ITEM[l.id].n;
}
export const topTxt = (k, v) => TOP[k].n + (v.x > 1 ? ' ×2' : '');
// toppings by where they go, as the kitchen reads them: Whole, then Left, then Right; a side with nothing on it is left out
const SIDES: [string, string][] = [['whole', 'Whole'], ['left', 'Left'], ['right', 'Right']];
export function topGroups(tops: Record<string, any>, keep: (k: string, v: any) => boolean = () => true) {
  return SIDES.map(([w, n]) => { const t = Object.entries<any>(tops || {}).filter(([k, v]) => TOP[k] && (v.w || 'whole') === w && keep(k, v)).map(([k, v]) => topTxt(k, v)); return t.length ? `${n}: ${t.join(', ')}` : ''; }).filter(Boolean);
}
const cap1 = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
// a line in the bag, the order check and the ticket, one row each: size and crust, then each side's toppings, then what was left off and the note
export function lineRows(l): string[] {
  if (l.kind === 'fixed' || l.kind === 'deal' || l.kind === 'simple') { const d = lineText(l); return d ? [d] : []; }
  const it = ITEM[l.id], c = l.cfg, head = [sizeLabel(c.size), D.crusts.find(x => x.k === c.crust).n];
  if (c.sauce !== (it.sauce || 'Homemade red')) head.push(c.sauce + ' sauce');
  if (c.cheese !== 'Regular') head.push(c.cheese === 'None' ? 'No cheese' : c.cheese + ' cheese');
  const rows = [head.join(' · ')];
  if (it.kind === 'pizza') {
    // a specialty pizza lists only what changed: a topping added, doubled or moved to one side, and the ones taken off
    const pre = new Set(it.tops);
    rows.push(...topGroups(c.tops, (k, v) => !pre.has(k) || v.x > 1 || v.w !== 'whole'));
    const off = it.tops.filter(k => !c.tops[k]).map(k => 'no ' + TOP[k].n.toLowerCase());
    if (off.length) rows.push(cap1(off.join(', ')));
    const pr = (c.no || []).filter((n: string) => (it.prefs || []).includes(n));
    if (pr.length) rows.push(pr.join(' · '));
  } else {
    const g = topGroups(c.tops); rows.push(...(g.length ? g : ['Cheese']));
  }
  if (c.note) rows.push(`Note: “${c.note}”`);
  return rows;
}
export const lineDesc = l => lineRows(l).join(' · ');
function lineText(l) {
  if (l.kind === 'fixed') return l.d || '';
  if (l.kind === 'deal') return dealDesc(l);
  const it = ITEM[l.id];
  if (l.kind === 'simple') {
    const sel = l.cfg.sel, out: any[] = [];
    const si = sel.size || 0;
    it.groups.forEach(g => { const v = sel[g.k]; if (g.one) { const c = g.ch[v || 0]; if (c && c.n !== 'Regular' && g.ch.length > 1 && D.choiceOK(c, si)) out.push(c.n); } else (v || []).forEach(i => { const c = g.ch[i]; if (c && D.choiceOK(c, si)) out.push(c.p ? '+ ' + c.n : c.n); }); });
    if (l.cfg.note) out.push(`Note: “${l.cfg.note}”`);
    return out.join(' · ');
  }
  return '';
}
// a deal ordered before the breadsticks question existed always came with breadsticks (an old bag, or Order again)
export const breadAns = (v: any) => v == null ? 'yes' : v || '';
export function dealDesc(l) {
  const d = DEAL[l.id], v = l.cfg.p || [];
  if (!d || !d.parts) return '';
  const c = l.cfg || {}, xs = c.x || {}, sz = D.dealSize(d);
  // extra toppings by place: "pepperoni, onions on the left half"
  const xTxt = (a: string[]) => [['whole', ''], ['left', ' on the left half'], ['right', ' on the right half']].map(([w, t]) => { const n = a.filter(e => D.xPart(e)[1] === w).map(e => { const k = D.xPart(e)[0]; return TOP[k] ? TOP[k].n : k; }); return n.length ? n.join(', ') + t : ''; }).filter(Boolean).join('; ');
  // on that pizza: thin crust, extra cheese, extra toppings
  const extra = i => { const o: string[] = []; const cr = c.c && c.c[i] && D.crusts.find(x => x.k === c.c[i]); if (cr && cr.k !== 'ny') o.push(cr.n.toLowerCase()); if (c.xc && c.xc[i]) o.push('extra cheese'); if ((xs[i] || []).length) o.push(xTxt(xs[i])); return o.length ? ' + ' + o.join(', ') : ''; };
  const side = (v: any) => { v = v || {}; if (v.k === 'none') return 'No side'; const sd = D.SIDES.find(x => x.k === v.k); if (!sd) return 'Side not chosen'; return sd.n + (sd.wings ? `, ${v.f || 'flavour not chosen'}` : '') + (+v.dip > 0 ? ` + ${+v.dip > 1 ? v.dip + ' × ' : ''}${sd.dip.toLowerCase()}` : ''); };
  const own = (p: any, v: any) => { v = v || {}; if (v.c === -1) return `${p.n}: no, thanks`; const ch = (p.ch || [])[v.c]; return ch ? `${p.n}: ${ch.n}${ch.then ? ', ' + (v.f || 'flavour not chosen') : ''}` : `${p.n}: not chosen`; };
  return d.parts.map((p, i) => p.kind === 'spec' ? `${p.n}: ${ITEM[v[i]] ? ITEM[v[i]].n : 'not chosen'}${extra(i)}` : p.kind === 'soda' ? (v[i] === 'none' ? 'No soda' : v[i] ? `2-litre ${v[i]}` : '2-litre soda not chosen') : p.kind === 'flav' ? `${p.n}: ${v[i] || 'flavour not chosen'}` : p.kind === 'side' ? side(v[i])
    : p.kind === 'bread' ? (breadAns(v[i]) === 'yes' ? 'Breadsticks' : breadAns(v[i]) === 'no' ? 'No breadsticks' : 'Breadsticks not chosen') : p.kind === 'own' ? own(p, v[i])
    : `${sz === 2 ? p.n.replace('Large p', 'P') : p.n}: ${(v[i] || ['']).filter(Boolean).join(' & ') || 'Cheese'}${extra(i)}`).join(' · ') + (c.note ? ` · Note: “${c.note}”` : '');
}
export const sig = l => l.kind + '|' + l.id + '|' + JSON.stringify(l.cfg || {}) + (l.free ? '|f' : '') + (l.kind === 'fixed' ? l.n + l.unit : '');
// K7: at most 20 of one dish on a line, the same as the item window; for more, the store takes the order by phone
export const QTY_MAX = 20;
let onCap: (l: any) => void = () => {};
export const setOnCap = (f: (l: any) => void) => { onCap = f; };
export function addLine(l: any) {
  const k = sig(l), ex = S.cart.find((x: any) => sig(x) === k && !x.free), n = l.qty || 1;
  if (ex && !l.free) { const want = ex.qty + n; ex.qty = Math.max(ex.qty, Math.min(QTY_MAX, want)); if (want > ex.qty) onCap(ex); }
  else { S.cart.push({ ...l, qty: l.free ? n : Math.min(QTY_MAX, n), uid: uid() }); if (!l.free && n > QTY_MAX) onCap(S.cart[S.cart.length - 1]); }
  track('item_added', { item_id: l.id, item_kind: l.kind, qty: l.qty || 1, price: l.kind === 'fixed' ? l.unit : unit(l) });
  save(); return ex || S.cart[S.cart.length - 1];
}
// ------------------------------------------------------------------ combos: the add-ons that go with what was chosen
export const pairsOf = id => { const P = D.pairs, it = ITEM[id]; if (P[id] && P[id].length) return P[id]; if (!it) return P._deal; if (it.cat === 'pizza' || it.cat === 'build') return P._pizza; return P['_' + ({ pastas: 'pasta', calzones: 'calzone', subs: 'sub', desserts: 'dessert', beverages: 'drink' })[D.mcat(it)]] || P._pizza; };
export const combosFor = (ids, n = 3) => { const out: any[] = []; for (const id of ids) for (const a of pairsOf(id)) if (ITEM[a] && !ITEM[a].off && !D.soldOut(ITEM[a], S.store) && here(ITEM[a]) && !out.includes(a) && !ids.includes(a) && !S.cart.some(l => l.id === a)) out.push(a); return out.slice(0, n); };
export const sideName = id => D.side[id] || ITEM[id].n.toLowerCase();
export const sideShort = id => sideName(id).replace(/^(a|an|the) /, '').replace(/^./, c => c.toUpperCase());
// add-ons with a choice to make (wings flavour, salad dressing, dip): the customer picks it, nothing is picked for them
export const needs = it => it && it.kind === 'simple' && it.groups ? it.groups.filter(g => g.one && g.k !== 'size' && g.ch.length > 1) : [];
export const sideLine = (id: string, pick: any = null) => ({ kind: 'simple', id, cfg: { sel: { ...simpleCfg(ITEM[id]).sel, ...((pick && pick[id]) || {}) } }, qty: 1 });
export const sidePrice = (id: string, pick: any = null) => unit(sideLine(id, pick));
export const pick = a => a[Math.floor(Math.random() * a.length)];
export const UPK = 'sp:up';
export const upSeen = v => { try { if (v === 0) sessionStorage.removeItem(UPK); else if (v) sessionStorage.setItem(UPK, '1'); return !!sessionStorage.getItem(UPK); } catch (e) { return false; } };
export function fromPrice(it) {
  if (it.kind === 'pizza') return money(it.prices[pizzaCfg(it).size]);
  if (it.kind === 'byo') return it.id === 'byo' ? 'from ' + money(D.byo.base[0]) : money(unit({ kind: 'byo', id: it.id, cfg: pizzaCfg(it) }));
  const g = it.groups[0], ps = g.ch.map(c => choiceP(c, 0)).filter(Boolean);
  return (ps.length > 1 ? 'from ' : '') + money(Math.min(...ps));
}
export function metaTxt(it) {
  if (it.kind === 'pizza' || it.kind === 'byo') return it.id === 'byo' ? 'Any size' : sizeLabel(pizzaCfg(it).size);
  const sz = it.groups.find(g => g.k === 'size');
  if (sz && sz.ch.length > 1) return sz.ch.map(c => c.n).join(' or ');
  const fl = it.groups.find(g => g.k === 'flav'); if (fl) return `${fl.ch.length} choices`;
  return it.d.length < 34 ? it.d : it.sec;
}

// ------------------------------------------------------------------ time and place
export const prepOf = st => st.busy && st.busyMin > st.prep ? st.busyMin : st.prep;   // E2: "Busy right now" in the CMS = the longer time
export const busyNow = () => { const st = STORE[S.store]; return !!st && st.busy && st.busyMin > st.prep; };
export const prep = () => (STORE[S.store] ? prepOf(STORE[S.store]) : 18) + (S.mode === 'delivery' ? R.deliveryExtra : 0);
// store clock: every time is Birmingham time (Central), whatever the viewer's own time zone is
export const TZ = 'America/Chicago';
export const tzFmt = new Intl.DateTimeFormat('en-US', { timeZone: TZ, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', weekday: 'long' });
export const wall = t => { const p = Object.fromEntries(tzFmt.formatToParts(new Date(t)).map(x => [x.type, x.value])); return { y: +p.year, mo: +p.month - 1, d: +p.day, h: +p.hour % 24, mi: +p.minute, wd: p.weekday }; };
export const tzOff = t => { const w = wall(t); return Date.UTC(w.y, w.mo, w.d, w.h, w.mi) - Math.floor(t / 6e4) * 6e4; };
export const at = (y, mo, d, h, mi) => { const g = Date.UTC(y, mo, d, h, mi); return g - tzOff(g - tzOff(g)); };
// a store's hours are its online ordering hours (as on its Toast ordering site): orders are taken from open until close
export const openAt = t => { const w = wall(t), h = w.h + w.mi / 60, H = D.hours(S.store, t); return !!H && h >= H.open && h <= H.close; };
export const asapOK = () => openAt(Date.now());
export function slotsFor(day) {
  const t0 = Date.now() + day * 864e5, w = wall(t0), H = D.hours(S.store, t0); if (!H) return [];
  // ready times on the quarter hour: from the first one an order placed at opening can make, to the last one an order placed at closing can
  const clock = v => at(w.y, w.mo, w.d, Math.floor(v), Math.round(v % 1 * 60)), p = prep() * 6e4, first = clock(H.open) + p, end = clock(H.close) + p;
  const start = Math.ceil(first / 9e5) * 9e5, min = Date.now() + (prep() + 10) * 6e4, out: any[] = [];
  for (let t = start; t <= end; t += 15 * 6e4) if (t >= min) out.push(t);
  return out;
}
// closed right now and no time picked: the earliest real slot after opening, never "7:01 AM" before the store opens
export const readyAt = () => S.when && S.when > Date.now() ? new Date(S.when) : asapOK() ? new Date(Date.now() + prep() * 6e4) : new Date(nextSlot() || Date.now() + prep() * 6e4);
export const nextSlot = () => { for (let d = 0; d < 7; d++) { const l = slotsFor(d); if (l.length) return l[0]; } return 0; };
export const fmtT = d => new Date(d).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: TZ });
export const weekday = d => wall(+new Date(d)).wd;
export function fmtDay(d) {
  const a = wall(Date.now()), b = wall(+new Date(d)), n = Math.round((Date.UTC(b.y, b.mo, b.d) - Date.UTC(a.y, a.mo, a.d)) / 864e5);
  return n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : new Date(d).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: TZ });
}
export const opensTxt = () => { const n = nextSlot(); return n ? `${fmtDay(n)} ${fmtT(n)}` : ''; };
// E1: the store's opening time (not the first ready time): "Opens at 11:00 AM", "Opens tomorrow 11:00 AM"
export const opensAt = () => { for (let d = 0; d < 8; d++) { const t0 = Date.now() + d * 864e5, w = wall(t0), H = D.hours(S.store, t0); if (!H) continue; const o = at(w.y, w.mo, w.d, Math.floor(H.open), Math.round(H.open % 1 * 60)); if (o > Date.now()) return o; } return 0; };
export const opensLbl = () => { const o = opensAt(); if (!o) return ''; const d = fmtDay(o); return fmtT(o) + (d === 'Today' ? '' : d === 'Tomorrow' ? ' tomorrow' : ' ' + d); };
export const verb = () => S.mode === 'delivery' ? 'arrives' : 'ready';
export function whenTxt(short) {
  if (S.when && S.when > Date.now()) return `${fmtDay(S.when)} · ${fmtT(S.when)}`;
  if (!asapOK()) return short ? `Opens ${opensLbl()} · order for later` : `Closed now · opens ${opensLbl()}`;
  return short ? `${verb() === 'ready' ? 'Ready' : 'Arrives'} about ${fmtT(readyAt())}` : `ASAP · ${verb()} about ${fmtT(readyAt())}`;
}
export const miles = (a, b) => { const R0 = 3958.8, t = x => x * Math.PI / 180, dl = t(b.lat - a.lat), dn = t(b.lon - a.lon); const h = Math.sin(dl / 2) ** 2 + Math.cos(t(a.lat)) * Math.cos(t(b.lat)) * Math.sin(dn / 2) ** 2; return 2 * R0 * Math.asin(Math.sqrt(h)); };
export const dist = (st: any): any => S.loc ? miles(S.loc, st) : null;
export const sortedStores = () => S.loc ? [...D.stores].sort((a, b) => dist(a) - dist(b)) : D.stores;
export const nearest = () => S.loc ? sortedStores()[0].id : null;

export const liveOrders = () => S.orders.filter(o => STORE[o.store] && orderClock(o).p < 1);
export const orderWhere = o => o.mode === 'delivery' ? `Delivery to ${o.addr}` : `Pickup at Sanpeggio’s ${STORE[o.store].n}`;
export const favOf = k => S.favs.find(f => f.sig === k);
export const quickLine = it => it.kind === 'simple' ? { kind: 'simple', id: it.id, cfg: simpleCfg(it), qty: 1 } : { kind: it.kind, id: it.id, cfg: pizzaCfg(it), qty: 1 };
export const quickQty = it => { if (it.id === 'byo' || needs(it).length) return 0; const k = sig(quickLine(it)); return S.cart.filter(l => !l.free && sig(l) === k).reduce((a, l) => a + l.qty, 0); };
export const MEAT = /pepperoni|\bham\b|bacon|sausage|\bbeef\b|chicken|meatball|salami|steak|turkey|capicola|anchov|\bwings?\b|meaty|meats/;
export const SPICY = /\bhot\b|spicy|jalape|buffalo|habanero|tikka|nashville|cajun|chil(i|li)|banana pepper/i;
export const dietOf = it => { const txt = (it.n + ' ' + it.d + ' ' + (it.tops || []).join(' ') + ' ' + (it.groups || []).flatMap(g => g.ch.map(c => c.n)).join(' ')).toLowerCase(); return { meatfree: !MEAT.test(txt), spicy: SPICY.test(txt) || !!(it.tag && /spicy|hot/i.test(it.tag)), gf: it.kind === 'pizza' || it.kind === 'byo' }; };
export const shortName = l => l.kind === 'deal' ? DEAL[l.id].title : (l.kind === 'pizza' || l.kind === 'byo') ? `${D.sizes[l.cfg.size].n} ${ITEM[l.id].id === 'byo' ? 'build-your-own' : ITEM[l.id].n}` : lineTitle(l);
export const bagDay = () => { if (!bagOld) return ''; const a = wall(Date.now()), b = wall(bagOld), n = Math.round((Date.UTC(a.y, a.mo, a.d) - Date.UTC(b.y, b.mo, b.d)) / 864e5); return n < 1 ? '' : n === 1 ? 'yesterday' : new Date(bagOld).toLocaleDateString('en-US', { weekday: 'long', timeZone: TZ }); };
export const subFor = it => { const p0 = unit(quickLine(it)); return D.items.filter(x => x.id !== it.id && x.id !== 'byo' && !x.off && !out(x) && !needs(x).length && (x.sec === it.sec || D.mcat(x) === D.mcat(it))).sort((a, b) => (a.sec === it.sec ? 0 : 1) - (b.sec === it.sec ? 0 : 1) || Math.abs(unit(quickLine(a)) - p0) - Math.abs(unit(quickLine(b)) - p0))[0] || null; };
// what to suggest while a dish is sold out (or not made at this store): the closest match and a fan favorite, never the same dish.
// Closest: the dish the store chose for it in the admin; else the same part of the menu, most toppings in common, meat or meat-free
// alike, the same small heading, nearest in price. Fan favorite: one the store marked as a fan favorite in that part of the menu;
// else, for pizzas, the first of the Neighborhood Favorites ("our most popular pies"); else the first dish of that part of the menu.
const meaty = (x: any) => (x.tops || []).some((k: string) => { const t = D.tops.find((y: any) => y.k === k); return MEAT.test((t ? t.n : k).toLowerCase()); });
export function insteadOf(it: any): { close: any; fan: any } {
  const ok = (x: any) => x && x.id !== it.id && x.id !== 'byo' && !x.off && !out(x), cat = D.mcat(it), pizza = it.kind === 'pizza';
  const same = D.items.filter((x: any) => ok(x) && (D.mcat(x) === cat || (pizza && x.kind === 'pizza')));
  const p0 = unit(quickLine(it)), mine = new Set(it.tops || []), m0 = meaty(it);
  const score = (x: any) => (x.tops || []).filter((k: string) => mine.has(k)).length * 2 + (pizza && meaty(x) === m0 ? 2 : 0) + (x.sec === it.sec ? 1 : 0) + (D.mcat(x) === cat ? 1 : 0);
  const chosen = it.alt && ok(ITEM[it.alt]) ? ITEM[it.alt] : null;
  const close = chosen || [...same].sort((a, b) => score(b) - score(a) || Math.abs(unit(quickLine(a)) - p0) - Math.abs(unit(quickLine(b)) - p0))[0] || null;
  const left = same.filter((x: any) => !close || x.id !== close.id);
  const fan = left.find((x: any) => x.fan && D.mcat(x) === cat) || left.find((x: any) => x.fan) || (pizza ? left.find((x: any) => D.mcat(x) === 'favorites') : null) || left.find((x: any) => D.mcat(x) === cat) || left[0] || null;
  return { close, fan };
}
export const swapCfg = (l, it) => { const q = quickLine(it); if ((l.kind === 'pizza' || l.kind === 'byo') && (it.kind === 'pizza' || it.kind === 'byo') && l.cfg && D.sizes[l.cfg.size]) return { ...q.cfg, size: l.cfg.size }; return q.cfg; };
export const comboOff = () => { try { return !!sessionStorage.getItem('sp:no-combo'); } catch (e) { return false; } };
export const digits = s => String(s || '').replace(/\D/g, '');
export const fmtPhone = s => { const d = digits(s).replace(/^1(?=\d{10}$)/, ''); return d.length === 10 ? `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}` : s; };
export const luhn = n => { let s = 0, alt = false; for (let i = n.length - 1; i >= 0; i--) { let d = +n[i]; if (alt) { d *= 2; if (d > 9) d -= 9; } s += d; alt = !alt; } return s % 10 === 0; };
export const CO: any = { pay: 'card' };
// K1: only the wallet this device has: Apple Pay on iPhone, iPad and Safari on a Mac; Google Pay on Android and Chrome
// Apple Pay on Apple devices; everyone else pays by card (as on the stores' Toast ordering site: no Google Pay, no pay at pickup)
export const wallets = (): string[] => { if (!browser) return []; try { return 'ApplePaySession' in window || /iPhone|iPad|iPod/.test(navigator.userAgent) ? ['Apple Pay'] : []; } catch (e) { return []; } };
export const payAtOK = (_t?: any) => false;   // every order is paid online
export const cardOn = () => CO.pay === 'card' || !payAtOK();
// a US number that can exist: the area code and the next three digits start with 2-9 and are not service codes
// such as 911 or 411 (N11); area codes held back by the numbering plan (N9X, 37X, 96X, 555) are not in use
export function phoneProblem(v: string) {
  let d = digits(v); if (d.length === 11 && d[0] === '1') d = d.slice(1);
  if (d.length !== 10) return 'Enter a 10-digit US mobile number.';
  const a = d.slice(0, 3), x = d.slice(3, 6);
  if (/^[01]/.test(a) || /^.11$/.test(a) || /^.9/.test(a) || /^(37|96)/.test(a) || a === '555') return 'That area code doesn’t exist. Check the first 3 digits.';
  if (/^[01]/.test(x) || /^.11$/.test(x)) return 'That number can’t exist. Check the 3 digits after the area code.';
  return '';
}
// (205) 555-0142, written as it is typed
export const phoneTyping = (v: string) => { let d = digits(v); if (d.length === 11 && d[0] === '1') d = d.slice(1); d = d.slice(0, 10); return d.length < 4 ? d : d.length < 7 ? `(${d.slice(0, 3)}) ${d.slice(3)}` : `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}`; };
// K6: a typed tip is charged exactly as typed, any amount: plain numbers (5, 5.5, 5.50, 1,000); anything else is pointed out, never guessed
const tipText = (v: string) => v.trim().replace(/^\$\s*/, '');
export function tipProblem(v: string) { const s = tipText(v); if (!s) return ''; if (!/^((\d+|\d{1,3}(,\d{3})+)(\.\d{1,2})?|\.\d{1,2})$/.test(s)) return 'Use numbers only, like 5 or 5.50.'; return ''; }
export const tipAmount = (v: string) => tipProblem(v) ? 0 : r2(+tipText(v).replace(/,/g, '') || 0);
export const CHECK = {
  name: v => v.length < 2 ? 'Add a name so the store knows whose order it is.' : '',
  phone: v => phoneProblem(v),
  tipamt: v => tipProblem(v),
  card: v => { const c = digits(v); return c.length < 13 || !luhn(c) ? 'That card number doesn’t look right. Check the digits.' : ''; },
  exp: v => { const m = v.match(/^(\d{2})\/(\d{2})$/), now = new Date(); return !m || +m[1] < 1 || +m[1] > 12 || new Date(2000 + +m[2], +m[1]) <= now ? 'Use MM/YY, and a date in the future.' : ''; },
  cvc: v => /^\d{3,4}$/.test(v) ? '' : 'The 3 or 4 digits on the back of the card.',
};
export const FIELD = { name: 'f-name', phone: 'f-phone', card: 'f-card', exp: 'f-exp', cvc: 'f-cvc' };
export const HOLD = 10000;   // after that, a few seconds to cancel before the ticket reaches the kitchen
export const DECLINE = { '4000000000000002': 'Your card was declined.', '4000000000009995': 'Your bank says there isn’t enough on this card.', '4000000000000069': 'This card has expired.' };
export const STAGES_P = [['Order received', 0], ['Making', .2], ['Baking', .45], ['Boxing', .85], ['Ready for pickup', 1]];
export const STAGES_D = [['Order received', 0], ['Making', .2], ['Baking', .4], ['On its way', .6], ['Delivered', 1]];
export const TITLES_P = ['We got your order', 'Making your pizza', 'In the oven', 'Boxing it up', 'Ready for pickup'];
export const TITLES_D = ['We got your order', 'Making your pizza', 'In the oven', 'On its way', 'Delivered'];
export const SAYS = [['Got your ticket!', 'Reading it now…'], ['Tossing your dough!', 'Toppings going on!'], ['Into the oven!', 'Smells amazing in here.'], ['Boxing it up!', 'Nice and hot.'], ['It’s ready!', 'Come and get it!']];
export const SAYS_D = [null, null, null, ['On its way!', 'Hot bag, fast scooter.'], ['Delivered!', 'Enjoy every slice!']];
export const CHEERS = { '🍕': 'Pizza power!', '😋': 'Yum, right?', '🔥': 'It’s hot in here!', '❤️': 'We love you too!', '👏': 'Thank you!' };
export function orderClock(o) {
  const st = STORE[o.store], prepMs = ((st ? st.prep : 18) + (o.mode === 'delivery' ? R.deliveryExtra : 0)) * 6e4;
  const start = Math.max(o.placed, o.ready - prepMs), now = Date.now() + (o.skip || 0);
  return { p: Math.max(0, Math.min(1, (now - start) / Math.max(1, o.ready - start))), left: Math.max(0, o.ready - now), start, now };
}
export const stagesOf = o => o.mode === 'delivery' ? STAGES_D : STAGES_P;
export const stageAt = (o, p) => { let k = 0; stagesOf(o).forEach((s, i) => { if (p >= s[1]) k = i; }); return k; };
export const norm = t => t.toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
export const stem = w => w.length > 3 ? w.replace(/(ies)$/, 'y').replace(/(es|s)$/, '') : w;
export const near = (a, b) => { if (Math.abs(a.length - b.length) > 1 || a.length < 5) return false; let i = 0, j = 0, d = 0; while (i < a.length && j < b.length) { if (a[i] === b[j]) { i++; j++; continue; } if (++d > 1) return false; if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; } } return d + (a.length - i) + (b.length - j) <= 1; };
export const SYN = { coke: 'coca-cola', cola: 'coca-cola', soda: 'soda coca-cola', pop: 'soda', 'soft drink': 'soda', drink: 'soda drink tea', drinks: 'soda drink tea', water: 'dasani', lemonade: 'lemonade', gf: 'gluten', celiac: 'gluten', glutenfree: 'gluten', vegetarian: 'veggie', vegan: 'veggie', meatless: 'veggie', veg: 'veggie', spicy: 'hot jalapeno buffalo habanero', pasta: 'pastas spaghetti fettuccine lasagna ziti', dessert: 'desserts cookie tiramisu cake', sub: 'subs', sandwich: 'subs', salad: 'salads' };
export let SIDX: any = null;
export function searchIndex() {
  if (SIDX && SIDX.n === D.items.length) return SIDX.L;
  const L = D.items.filter(i => !i.off).map(i => {
    const choices = (i.groups || []).flatMap(g => g.ch.map(c => c.n)).join(' '), tops = (i.tops || []).map(k => (D.TOP && D.TOP[k] ? D.TOP[k].n : k)).join(' ');
    const pizza = i.kind === 'pizza' || i.kind === 'byo', all = norm(i.n + ' ' + i.d + ' ' + tops + ' ' + choices);
    return { i, name: norm(i.n), sec: norm(i.sec + ' ' + (D.mcat(i) || '')), more: norm(choices + ' ' + tops + (i.id === 'byo' ? ' gluten free cauliflower crust' : pizza ? ' cauliflower crust gluten free 12' : '')), desc: norm(i.d), meat: MEAT.test(all) };
  });
  SIDX = { n: D.items.length, L }; return L;
}
export function findItems(v) {
  const raw = norm(v); if (!raw) return [];
  const veg = /\bveg|vegetarian|vegan|meatless/.test(raw), words = raw.split(' ').flatMap(w => (SYN[w] ? [w, ...SYN[w].split(' ')] : [w])).map(stem);
  const has = (txt, w) => { const ws = txt.split(' ').map(stem); return ws.some(x => x.startsWith(w) || near(x, w)) || (w.length > 3 && txt.includes(w)); };
  const out: any[] = [];
  for (const r of searchIndex()) {
    if (veg && r.meat) continue;
    let sc = 0;
    for (const w of words) { if (has(r.name, w)) sc += 100; else if (has(r.sec, w)) sc += 40; else if (has(r.more, w)) sc += 25; else if (has(r.desc, w)) sc += 8; }
    if (r.name.startsWith(raw)) sc += 50;
    if (sc > 0) out.push([sc, r.i]);
  }
  out.sort((a, b) => b[0] - a[0]);
  const top = out.length ? out[0][0] : 0;
  return out.filter(([sc]) => sc >= (veg ? 8 : Math.min(25, top / 4))).map(x => x[1]).filter(here).slice(0, 30);
}
export const slug = x => String(x || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export const linkDeal = q => { q = slug(q); if (!q) return null; return D.deals.find(d => d.id === q || slug(d.title) === q || slug(d.code) === q) || null; };
