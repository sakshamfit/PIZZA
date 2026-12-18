// What a deal takes off a bag, and why it does not work yet. Pure sums: the bag, the time and the store come in,
// the saving and the message go out. The engine's totals() picks the best deal, or the best set that may be combined.
import { normalDeal, mins, hoursTxt, daysTxt, modesTxt, and, offTxt, PIZZA_KEYS } from '@/lib/cms/deal';

type Doc = Record<string, any>;
export type Rule = Doc & { id: string; key: string; code: string; label: string; n: string; kind: string; auto: boolean; combine: boolean };
// the bag as the rules see it: at = the time the order is for (the time picked, or now)
export type Bag = { lines: any[]; unit: (l: any) => number; item: (id: string) => any; sub: number; mode: string; store: string | null; storeNames: (k: string[]) => string; at: number; first: boolean; fee: number; freeOver: number };
export type Result = { ok: boolean; disc: number; free: boolean; save: number; msg: string; hits: string[] };

const r2 = (n: number) => Math.round(n * 100) / 100;
const money = (n: number) => '$' + r2(n).toFixed(2);

// a deal from the CMS as a rule, or null when it is not a discount
export function makeRule(raw: Doc, o: { freeOver: number } = { freeOver: 40 }): Rule | null {
  const d = normalDeal(raw); if (d.kind !== 'code' || !d.rule) return null;
  const code = String(d.code || '').toUpperCase(), n = d.codeName || d.title, pos = (v: unknown) => (+(v as number) > 0 ? +(v as number) : 0);
  return {
    id: d.key, key: code || '#' + d.key, code, label: code || d.title, n, kind: d.rule, auto: d.auto, combine: d.combine, need: d.needs || '',
    stores: d.stores, modes: d.modes, days: d.days.map(Number), from: d.from || '', until: d.until || '',
    over: d.rule === 'delivery' ? (d.minimum != null ? +d.minimum : o.freeOver) : pos(d.minimum), max: pos(d.maximum), include: d.include, newOnly: !!d.newOnly || d.rule === 'free',
    buyN: d.buyCount || 1, getN: d.getCount || 1, buy: d.buyItems, get: d.getItems, which: d.which || 'cheapest', offKind: d.rule === 'bogo' ? d.getKind : d.rule, off: +d.percent || 0,
    scope: d.scope || 'order', items: d.items, cap: pos(d.maxItems), dish: d.dish || '', limited: pos(d.limitTotal) > 0 || pos(d.limitCustomer) > 0,
  } as Rule;
}

// ------------------------------------------------------------------ which items: a dish, a dish in one size ("wings@1"), a menu section ("cat:wings"), a pizza size ("_large"), any pizza ("_pizza")
const isPizza = (l: any) => l.kind === 'pizza' || l.kind === 'byo';
export function matches(l: any, key: string, item: (id: string) => any): boolean {
  if (l.free || l.kind === 'deal' || l.kind === 'fixed') return false;
  if (key === '_pizza') return isPizza(l);
  if (key[0] === '_') return isPizza(l) && l.cfg.size === PIZZA_KEYS.indexOf(key);
  if (key.startsWith('cat:')) { const it = item(l.id); return !!it && it.mc === key.slice(4); }
  const [id, size] = key.split('@'); if (l.id !== id) return false;
  return size == null || +size === (isPizza(l) ? l.cfg.size : (l.cfg.sel && l.cfg.sel.size) || 0);
}
const any = (l: any, keys: string[], item: (id: string) => any) => keys.some((k) => matches(l, k, item));

// the bag one piece at a time, in the order it was filled
type Piece = { id: string; l: any; p: number };
function pieces(bag: Bag, keys: string[] | null, used?: Set<string>, not = false): Piece[] {
  const out: Piece[] = [];
  bag.lines.forEach((l) => {
    if (l.free || (keys ? l.kind === 'deal' || l.kind === 'fixed' || any(l, keys, bag.item) === not : false)) return;
    const p = bag.unit(l); for (let i = 0; i < l.qty; i++) { const id = `${l.uid}#${i}`; if (!used || !used.has(id)) out.push({ id, l, p }); }
  });
  return out;
}
const cut = (kind: string, off: number, p: number) => r2(kind === 'free' ? p : kind === 'percent' ? p * Math.min(100, off) / 100 : kind === 'amount' ? Math.min(p, off) : Math.max(0, p - off));

// ------------------------------------------------------------------ when the deal may be used at all
const ct = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', hourCycle: 'h23', weekday: 'short', hour: '2-digit', minute: '2-digit' });
const WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
let memo = { m: -1, wd: 0, min: 0 };
export function central(t: number) {
  const m = Math.floor(t / 6e4); if (memo.m === m) return memo;
  const p = Object.fromEntries(ct.formatToParts(new Date(t)).map((x) => [x.type, x.value]));
  return memo = { m, wd: WD.indexOf(p.weekday), min: (+p.hour % 24) * 60 + +p.minute };
}
// '' when it is the right day and hour; otherwise what to say. A deal that runs past midnight belongs to the day it began.
export function timeProblem(r: { days?: number[]; from?: string; until?: string }, at: number): string {
  const c = central(at), a = mins(r.from), b = mins(r.until), days = r.days || [];
  const late = a != null && b != null && a > b && c.min <= b, wd = late ? (c.wd + 6) % 7 : c.wd;
  const dayOK = !days.length || days.includes(wd), hourOK = a == null || b == null || (a < b ? c.min >= a && c.min <= b : c.min >= a || c.min <= b);
  if (dayOK && hourOK) return '';
  const d = daysTxt(days), h = hoursTxt(r); return `works ${d ? (/s$/.test(d) ? 'on ' : '') + d : ''}${d && h ? ', ' : ''}${h ? 'from ' + h : ''} only`;
}
export const modeProblem = (modes: string[], mode: string) => (!modes || !modes.length || modes.includes(mode) ? '' : modesTxt(modes) === 'dine-in' ? 'is for dine-in at the store' : `is for ${modesTxt(modes)} orders`);

function gate(r: Rule, b: Bag): string {
  if (r.stores.length && !(b.store && r.stores.includes(b.store))) return `works at ${b.storeNames(r.stores)} only`;
  const m = modeProblem(r.modes.length ? r.modes : r.kind === 'delivery' ? ['delivery'] : [], b.mode); if (m) return m;
  if (r.newOnly && !b.first) return 'only works on your first website order';
  const t = timeProblem(r as any, b.at); if (t) return t;
  if (!r.combine && b.lines.some((l) => l.kind === 'deal')) return 'can’t be used with a meal deal';
  if (r.over > 0 && b.sub < r.over) return r.kind === 'delivery' ? `needs ${money(r.over - b.sub)} more for free delivery` : `needs ${money(r.over - b.sub)} more in your bag`;
  if (r.max > 0 && b.sub > r.max) return `works on orders up to ${money(r.max)}`;
  if (r.include.length && !b.lines.some((l) => any(l, r.include, b.item))) return `needs ${and(r.include.map((k: string) => itemName(k, b.item)), 'or')} in your bag`;
  return '';
}

// the name of a dish or group in a message ("12 pcs Boneless wings", "a large pizza")
export function itemName(k: string, item: (id: string) => any): string {
  if (k === '_pizza') return 'a pizza'; const s = PIZZA_KEYS.indexOf(k); if (s >= 0) return `a ${['small', 'medium', 'large', 'X-large'][s]} pizza`;
  if (k.startsWith('cat:')) { const c = item('cat:' + k.slice(4)); return c ? `something from ${c.n}` : 'something else'; }
  const [id, size] = k.split('@'), it = item(id); if (!it) return 'its dish';
  const g = size != null && it.groups && it.groups.find((x: any) => x.k === 'size'), z = g && g.ch[+size]; return z ? `${z.n} ${it.n}` : it.n;
}
const bare = (k: string, item: (id: string) => any) => itemName(k, item).replace(/^(a|something from) /, '');

// ------------------------------------------------------------------ buy some, get some cheaper
// the same items on both sides: the bag is split into sets (buy + get), and the get part of each set is cheaper.
// different items: each set takes its bought items first, then the items that get cheaper.
function bogo(r: Rule, b: Bag, used?: Set<string>): { hits: Piece[]; missing: number } {
  const sort = (a: Piece[]) => (r.which === 'first' ? [...a] : [...a].sort((x, y) => (r.which === 'priciest' ? y.p - x.p : x.p - y.p)));
  const B = pieces(b, r.buy, used), hits: Piece[] = [], room = () => (r.cap ? r.cap - hits.length : Infinity);
  if (!r.get.length) {
    const L = r.which === 'first' ? B : [...B].sort((x, y) => y.p - x.p), Z = r.buyN + r.getN;
    for (let i = 0; i < L.length && room() > 0; i += Z) { const set = L.slice(i, i + Z), n = Math.min(set.length - r.buyN, r.getN, room()); if (n > 0) hits.push(...sort(set).slice(0, n)); }
    const rest = L.length % Z; return { hits, missing: hits.length ? 0 : Math.max(1, r.buyN + 1 - rest) };
  }
  let G = sort(pieces(b, r.get, used)); const inG = new Set(G.map((x) => x.id)); let left = [...B].sort((x, y) => +inG.has(x.id) - +inG.has(y.id) || y.p - x.p);
  while (G.length && room() > 0) {
    // the cheaper ones come out of the get side; the bought ones are whatever is left on the buy side
    let take = G.slice(0, Math.min(r.getN, room())), buy: Piece[] = [];
    for (; take.length; take = take.slice(0, -1)) { const t = new Set(take.map((x) => x.id)); buy = left.filter((x) => !t.has(x.id)).slice(0, r.buyN); if (buy.length === r.buyN) break; }
    if (!take.length || buy.length < r.buyN) break;
    const gone = new Set([...take, ...buy].map((x) => x.id)); hits.push(...take); G = G.filter((x) => !gone.has(x.id)); left = left.filter((x) => !gone.has(x.id));
  }
  return { hits, missing: hits.length ? 0 : 1 };
}
export function needTxt(r: Rule, b: Bag, missing = 1): string {
  if (r.need) return r.need;
  const list = (k: string[]) => and(k.map((x) => bare(x, b.item)), 'or');
  if (!r.get.length) return `${missing} more: ${list(r.buy)}`;
  const n = pieces(b, r.buy).length; return n < r.buyN ? `${r.buyN - n} more: ${list(r.buy)}` : `1 from ${list(r.get)}`;
}

// ------------------------------------------------------------------ one deal on the bag (used = pieces another deal already took; left = what is still to pay)
export function evaluate(r: Rule, b: Bag, used?: Set<string>, left = b.sub): Result {
  const no = (msg: string): Result => ({ ok: false, disc: 0, free: false, save: 0, msg, hits: [] });
  const yes = (disc: number, hits: Piece[] = [], free = false): Result => ({ ok: true, disc: r2(Math.min(left, disc)), free, save: r2(Math.min(left, disc) + (free ? b.fee : 0)), msg: r.n, hits: hits.map((x) => x.id) });
  const g = gate(r, b); if (g) return no(g);
  if (r.kind === 'bogo') {
    const { hits, missing } = bogo(r, b, used), disc = hits.reduce((a, x) => a + cut(r.offKind, r.off, x.p), 0);
    return disc > 0 ? yes(disc, hits) : no(hits.length ? 'has nothing to take off' : `needs ${needTxt(r, b, missing)}`);
  }
  if (r.kind === 'free') {
    const p = pieces(b, [r.dish], used)[0], it = b.item(r.dish);
    return p ? yes(p.p, [p]) : no(`needs ${it ? it.n.toLowerCase() : 'its dish'} in your bag`);
  }
  if (r.kind === 'percent' || r.kind === 'amount') {
    if (r.scope === 'order') { const d = r2(r.kind === 'percent' ? left * Math.min(100, r.off) / 100 : r.off); return d > 0 && left > 0 ? yes(d) : no('has nothing to take off'); }
    let P = pieces(b, r.items, used, r.scope === 'except').sort((x, y) => y.p - x.p); if (r.cap) P = P.slice(0, r.cap);
    const d = P.reduce((a, x) => a + cut(r.kind, r.off, x.p), 0);
    return d > 0 ? yes(d, P) : no(r.scope === 'items' ? `needs ${and(r.items.map((k: string) => itemName(k, b.item)), 'or')} in your bag` : 'has nothing in your bag to take off');
  }
  if (r.kind === 'delivery') return b.fee > 0 ? yes(0, [], true) : no('isn’t needed: delivery is already free');
  return no('isn’t ready yet');
}

// deals that may be used together: what is for single items first, then what is for the whole order, then delivery.
// A piece that one deal made cheaper is not made cheaper again by the next.
const phase = (r: Rule) => (r.kind === 'delivery' ? 3 : (r.kind === 'percent' || r.kind === 'amount') && r.scope === 'order' ? (r.kind === 'percent' ? 1 : 2) : 0);
// Which item deal goes first can change the total, so every order is tried and the one that saves the most is used.
type Pick = { rule: Rule; save: number };
const orders = <T,>(l: T[]): T[][] => (l.length < 2 ? [l] : l.length > 4 ? l.map((x) => [x, ...l.filter((y) => y !== x)]) : l.flatMap((x) => orders(l.filter((y) => y !== x)).map((r) => [x, ...r])));
export function together<T extends Pick>(list: T[], b: Bag): (T & Result)[] {
  const items = list.filter((x) => !phase(x.rule)).sort((p, q) => q.save - p.save), rest = list.filter((x) => phase(x.rule)).sort((p, q) => phase(p.rule) - phase(q.rule) || q.save - p.save);
  let best: (T & Result)[] = [], most = -1;
  for (const o of orders(items)) {
    const used = new Set<string>(), out: (T & Result)[] = []; let left = b.sub;
    for (const x of [...o, ...rest]) {
      const r = evaluate(x.rule, b, used, left); if (!r.ok || !(r.save > 0)) continue;
      r.hits.forEach((h) => used.add(h)); left = r2(left - r.disc); out.push({ ...x, ...r });
    }
    const sum = out.reduce((a, x) => a + x.save, 0); if (sum > most + .004) { most = sum; best = out; }
  }
  return best;
}

// one piece away from a "buy some, get some" deal: which line to add to, and what that saves
export function nearly(r: Rule, b: Bag): { uid: string; gain: number } | null {
  if (r.kind !== 'bogo' || r.get.length || gate(r, b)) return null;
  const P = pieces(b, r.buy), Z = r.buyN + r.getN, rest = P.length % Z; if (rest < r.buyN || (r.cap && Math.floor(P.length / Z) * r.getN >= r.cap)) return null;
  const last = P[P.length - 1]; return { uid: last.l.uid, gain: cut(r.offKind, r.off, Math.min(...P.map((x) => x.p))) };
}
export const ruleOff = (r: Rule) => offTxt(r.offKind, r.off);
