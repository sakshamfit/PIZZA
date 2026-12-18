// One shape for every deal, whatever year it was made in: the ordering app, the website pages, the admin form and the
// server's checks all read a deal through normalDeal(), so an older deal and a new one follow the same rules.
// Also the words that describe a deal's rules ("Monday to Thursday, 11 AM to 2 PM").

type Doc = Record<string, any>;

// "Any large pizza" and friends: the place of each size in the pizza builder
export const PIZZA_KEYS = ['_small', '_medium', '_large', '_xlarge'];

export function normalDeal(d: Doc): Doc {
  const o: Doc = { ...d }, list = (k: string) => (Array.isArray(o[k]) ? o[k].filter((x: unknown) => x != null && x !== '') : []);
  for (const k of ['modes', 'days', 'stores', 'buyItems', 'getItems', 'items', 'include', 'codes']) o[k] = list(k);
  if (!o.modes.length && d.deliveryOnly) o.modes = ['delivery'];
  if (o.kind === 'dine') o.modes = ['dinein'];
  if (o.kind !== 'code') return o;
  if (o.rule === 'bogo') {
    if (!o.buyItems.length && o.dish) o.buyItems = [String(o.dish) + (o.dishSize && o.dish[0] !== '_' ? '@' + (o.dishSize - 1) : '')];
    o.buyCount = +o.buyCount > 0 ? +o.buyCount : 1; o.getCount = +o.getCount > 0 ? +o.getCount : 1;
    o.getKind = o.getKind || 'percent'; o.which = o.which || 'cheapest';
    if (o.getKind === 'percent' && o.percent == null) o.percent = 50;
  }
  if (o.rule === 'percent' || o.rule === 'amount') o.scope = o.scope || 'order';
  o.auto = d.auto !== false;         // deals made before this switch existed are found by the bag on its own
  o.combine = d.combine === true;    // alone on the order unless it is switched on
  return o;
}

// ------------------------------------------------------------------ words
const DAY = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const and = (a: string[], w = 'and') => (a.length > 1 ? `${a.slice(0, -1).join(', ')} ${w} ${a[a.length - 1]}` : a[0] || '');
export const mins = (v: unknown) => { const m = /^(\d{1,2}):(\d{2})$/.exec(String(v || '')); return m ? +m[1] * 60 + +m[2] : null; };
export const clock = (v: unknown) => { const m = mins(v); if (m == null) return ''; const h = Math.floor(m / 60) % 24, r = m % 60; return `${h % 12 || 12}${r ? ':' + String(r).padStart(2, '0') : ''} ${h < 12 ? 'AM' : 'PM'}`; };
export const hoursTxt = (d: Doc) => (mins(d.from) != null && mins(d.until) != null ? `${clock(d.from)} to ${clock(d.until)}` : '');
export function daysTxt(days: unknown[]) {
  const a = [...new Set((days || []).map(Number))].sort((x, y) => ((x + 6) % 7) - ((y + 6) % 7)); if (!a.length || a.length === 7) return '';
  if (a.length === 1) return DAY[a[0]] + 's';
  const run = a.length > 2 && a.every((x, i) => !i || (x + 6) % 7 === (a[i - 1] + 6) % 7 + 1);
  return run ? `${DAY[a[0]]} to ${DAY[a[a.length - 1]]}` : and(a.map((x) => DAY[x] + 's'));
}
export const whenTxt = (d: Doc) => [daysTxt(d.days), hoursTxt(d)].filter(Boolean).join(', ');
const MODE: Doc = { pickup: 'pickup', delivery: 'delivery', dinein: 'dine-in' };
export const modesTxt = (m: string[]) => (m && m.length && m.length < 3 ? and(['pickup', 'delivery', 'dinein'].filter((x) => m.includes(x)).map((x) => MODE[x]), 'or') : '');
const cash = (n: unknown) => '$' + (Number.isInteger(+(n as number)) ? String(+(n as number)) : (+(n as number) || 0).toFixed(2));
export const offTxt = (kind: string, v: number) => (kind === 'free' ? 'free' : kind === 'percent' ? (v >= 100 ? 'free' : `${v}% off`) : kind === 'amount' ? `${cash(v)} off` : `for ${cash(v)}`);

// what is wrong with a deal, in the owner's words, or '' (codes: how many extra codes it has)
export function dealProblem(raw: Doc, codes = 0): string {
  const d = normalDeal(raw);
  if (d.kind === 'bundle' && !(d.price > 0)) return 'Give the deal a price.';
  if (d.kind === 'bundle') for (const p of Array.isArray(d.parts) ? d.parts : []) if (p && p.kind === 'own' && !(p.choices || []).some((c: Doc) => c && String(c.name || '').trim())) return `Give the pick “${p.name || 'Your own list of choices'}” at least one choice.`;
  if (d.kind === 'code') {
    if (!d.rule) return 'Choose what the deal does.';
    if (!d.code && !d.auto && !codes) return 'Give the deal a code, for example PIZZA10, or switch on “Apply by itself”.';
    if (d.rule === 'bogo') {
      if (!d.buyItems.length) return 'Choose the items the customer has to buy.';
      if (d.getKind !== 'free' && d.getKind !== 'price' && !(d.percent > 0)) return 'Write how much comes off.';
      if (d.getKind === 'percent' && d.percent > 100) return 'A % off can be 100 at most.';
    }
    if (d.rule === 'free' && !d.dish) return 'Choose the free dish.';
    if (d.rule === 'percent' || d.rule === 'amount') {
      if (!(d.percent > 0)) return 'Write how much the deal takes off.';
      if (d.rule === 'percent' && d.percent > 100) return 'A % off can be 100 at most.';
      if (d.scope !== 'order' && !d.items.length) return d.scope === 'items' ? 'Choose the items the deal is for.' : 'Choose the items the deal is not for.';
    }
    if (d.minimum > 0 && d.maximum > 0 && d.maximum < d.minimum) return 'The most the order can be is lower than the least.';
  }
  const a = mins(d.from), b = mins(d.until);
  if ((a == null) !== (b == null)) return 'Give both hours: from and until.';
  if (a != null && a === b) return 'The hours start and end at the same time.';
  if (d.starts && d.ends && d.ends < d.starts) return 'The deal ends before it starts.';
  return '';
}

// the deal in plain words, for the admin: name(key) gives the name of a dish or group
// 2026-12-31 -> Dec 31, 2026
export const dayTxt = (d: string) => (/^\d{4}-\d\d-\d\d$/.test(d || '') ? new Date(`${d}T12:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' }) : '');

export function dealWords(raw: Doc, name: (k: string) => string, codes = 0): string {
  const d = normalDeal(raw), out: string[] = [], names = (a: string[], w = 'or') => and(a.map(name), w);
  if (d.kind === 'bundle') out.push(d.price > 0 ? `A meal deal for ${cash(d.price)}.` : 'A meal deal.');
  else if (d.kind === 'dine') out.push('Shown as an offer at the counter. It is not ordered online.');
  else if (d.rule === 'bogo') {
    const off = offTxt(d.getKind, +d.percent || 0), of = (n: number, k: string[], more = '') => `${n}${more}${k.length ? ` (${names(k)})` : ''}`;
    out.push(`Buy ${of(d.buyCount, d.buyItems)}, get ${d.getItems.length ? of(d.getCount, d.getItems) : `${d.getCount} more`} ${off}.`);
    out.push(`${({ cheapest: 'The cheapest', first: 'The first added', priciest: 'The most expensive' } as Doc)[d.which]} ${d.getCount > 1 ? 'ones get' : 'one gets'} the discount.`);
  } else if (d.rule === 'percent' || d.rule === 'amount') {
    const off = d.rule === 'percent' ? `${d.percent || 0}% off` : `${cash(d.percent || 0)} off`;
    out.push(d.scope === 'items' ? `${off}${d.rule === 'amount' ? ' each' : ''}: ${names(d.items, 'and') || 'no items chosen yet'}.` : d.scope === 'except' ? `${off}${d.rule === 'amount' ? ' each item' : ' everything'} except ${names(d.items, 'and') || '…'}.` : `${off} the whole order.`);
  } else if (d.rule === 'free') out.push(`Free ${d.dish ? name(d.dish) : 'dish'} on the first website order.`);
  else if (d.rule === 'delivery') out.push('Free delivery.');
  if (d.kind === 'code') {
    if (d.maxItems > 0 && (d.rule === 'bogo' || (d.scope && d.scope !== 'order'))) out.push(`At most ${d.maxItems} discounted item${d.maxItems > 1 ? 's' : ''} on one order.`);
    if (d.minimum > 0 || d.maximum > 0) out.push(`Orders ${d.minimum > 0 && d.maximum > 0 ? `from ${cash(d.minimum)} to ${cash(d.maximum)}` : d.minimum > 0 ? `from ${cash(d.minimum)}` : `up to ${cash(d.maximum)}`}.`);
    if (d.include.length) out.push(`The bag must have one of: ${names(d.include)}.`);
  }
  const w = whenTxt(d); if (w) out.push(w + (hoursTxt(d) ? ', Central time.' : '.'));
  const a = dayTxt(d.starts), z = dayTxt(d.ends); if (a || z) out.push(a && z ? `From ${a} to ${z}.` : a ? `From ${a}.` : `Until ${z}.`);
  const st = (d.stores || []).length; if (st) out.push(`Only at ${st} store${st > 1 ? 's' : ''}.`);
  if (d.kind !== 'dine') { const m = modesTxt(d.modes); if (m) out.push(`Only for ${m} orders.`); }
  if (d.kind === 'code' && d.rule) {
    out.push(d.auto ? 'Applies by itself.' : d.code && codes ? `Works with the code ${d.code} or ${codes > 1 ? `its ${codes} other codes` : 'its other code'}.` : d.code ? `Works with the code ${d.code}.` : codes ? 'Works with one of its codes.' : '');
    out.push(d.combine ? 'Can be used with other deals.' : 'Not with other deals.');
    if (d.newOnly) out.push('First website order only.');
    const lim = [d.limitCustomer > 0 ? `${d.limitCustomer} per customer` : '', d.limitTotal > 0 ? `${d.limitTotal} in total` : ''].filter(Boolean);
    if (lim.length) out.push(`Limit: ${lim.join(', ')}.`);
  }
  return out.filter(Boolean).join(' ');
}

// one extra code of a deal today: what it is and whether it can be used (used = how many times it was)
export function codeStatus(c: Doc, today: string, used = 0): 'Off' | 'Used' | 'Expired' | 'Starts later' | 'Active' {
  return c.off ? 'Off' : c.single && used > 0 ? 'Used' : c.ends && c.ends < today ? 'Expired' : c.starts && c.starts > today ? 'Starts later' : 'Active';
}
