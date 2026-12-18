// The CMS content read into what the brand pages show: the same tables, in the same order and with the same wording as
// site/api/_lib/pages.py use(), so the pages say exactly what they said before.
import { normalDeal, offTxt } from '@/lib/cms/deal';
import type { Content } from '@/lib/cms/store';
import { ORDER, APP } from './links';

export const money = (v: number) => '$' + v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const fmtG = (v: number) => String(Number(Number(v).toPrecision(6)));   // Python's format(v, 'g')

export const NAV_ALL: [string, string][] = [[APP.menu, 'Menu'], [APP.deals, 'Deals'], ['/catering', 'Catering'], ['/our-story', 'Our story'], ['/franchise', 'Franchise']];
export const MORE_ALL: [string, string][] = [[APP.build, 'Build Your Own'], ['/locations', 'Locations'], ['/gift-cards', 'Gift cards'], ['/menu', 'Full menu'], ['/offers', 'Spin for a deal'], ['/inside', 'Inside the kitchen'], ['/contact-us', 'Contact us'], ['/join-team', 'Join team'], ['/loyalty', 'Loyalty']];

export type Loc = { key: string; name: string; address: string; city: string; phone: string; order: string; catering: string; map: string; lat: number; lon: number };
export type Size = { inches: string; name: string; price: number; top: number; cheese: number };
export type Crust = { key: string; name: string; note: string };
export type Pie = { n: string; d: string; x: string; img: string };
export type List = { key: string; title: string; line: string; rows: [string, string][]; note: string };
export type WheelItem = { ring: string; kick: string; title: string; desc: string; price: string; img: string; href: string; cta: string };
export type Tier = { key: string; name: string; people: string; from: number; price: string; img: string; value: number };
export type Block = { key: string; name: string; title: string; img: string; note: string; rows: [string, string, string][] };
export type Deal = { key: string; label: string; title: string; line: string; codes: [string, string][]; big: string; small: string; tone: string };
export type Ad = { img: string; caption: string; cta: string };

const PIES: Record<string, string> = { fajita: 'menu/fajita', bbq: 'menu/bbq', buffalo: 'menu/buffalo', white: 'menu/white', alfredo: 'menu/alfredo', pesto: 'menu/pesto', superduper: 'menu/superduper',
  hawaiian: 'favs/hawaiian', meatballs: 'favs/meatballs', 'mr-meaty': 'favs/mr-meaty', supreme: 'favs/supreme', tikka: 'favs/tikka', veggie: 'favs/veggie' };
const PAGE_ID: Record<string, string> = { beverages: 'drinks' };
const SCENE: Record<string, [string, string, string]> = {
  pastas: ['menu/pasta', 'cream', 'A bowl of spaghetti with meatballs and garlic bread'], calzones: ['menu/calzone', 'red', 'A golden calzone cut open, with marinara dip'],
  salads: ['menu/salad', 'green', 'A Greek salad with feta, olives and pepperoncini'], subs: ['menu/sub', 'paper', 'An Italian sub cut in half'],
  wings: ['menu/wings', 'red', 'Buffalo wings with celery and ranch'], breads: ['menu/breads', 'cream', 'Cheese bread strips with marinara'],
  desserts: ['menu/desserts', 'green', 'A giant chocolate chip cookie'], drinks: ['menu/drinks', 'red', 'An ice-cold fountain drink'] };
export const DEFAULT_MAIL = { hr: 'hr@sanpeggiopizza.com', fr: 'franchising@sanpeggiopizza.com', ig: 'https://www.instagram.com/sanpeggiospizza' };

const srcOf = (x: any, dflt: string, w = 1100) => (x && x.photo && x.photo.url ? `${x.photo.url}?w=${w}&fit=max&auto=format` : dflt);
export const builtin = (path: string) => `assets/img/${path}.webp` + (path.startsWith('favs') ? '?v=9' : '');
export const ad = (k: string, size: string) => (k.startsWith('http') ? `${k}?w=${size ? 360 : 720}&fit=max&auto=format` : `assets/img/ads/${k}${size}.webp`);
const order = <T extends { order?: number | null }>(l: T[]) => [...l].sort((a, b) => (a.order || 999) - (b.order || 999));

export function priceTxt(d: any): string {
  const sz = (d.sizes || []).filter((x: any) => x.name);
  if (!sz.length) {
    const ps: number[] = [];
    for (const g of d.choices || []) for (const o of g.options || []) for (const p of (o.prices || []).slice(0, 1)) ps.push(+p);
    return ps.length ? money(Math.min(...ps)) : '';
  }
  if (sz.length === 1) return money(+sz[0].price);
  if (sz.map((x: any) => x.name).join('|') === 'Small|Large') return `S ${money(+sz[0].price)} · L ${money(+sz[1].price)}`;
  return sz.map((x: any) => `${x.name} ${money(+x.price)}`).join(' · ');
}

// 'S $6.49 · L $8.49' -> Small and Large; 'from $7.99' -> one price
export function priceVariants(p: string): [string, string, number][] {
  const parts = [...p.matchAll(/(?:(S|L)\s)?\$(\d+\.\d\d)/g)].map(m => [m[1] || '', m[2]] as [string, string]);
  if (parts.length > 1 && parts.every(([s]) => s)) return parts.map(([s, v]) => [s === 'S' ? 'Small' : 'Large', `$${v}`, parseFloat(v)]);
  return [['', p, parseFloat(parts[0][1])]];
}

export function dealLive(d: any, today: string, wd: number) {
  return !d.hidden && (!d.starts || d.starts <= today) && (!d.ends || d.ends >= today) && (d.kind === 'dine' || !(d.days || []).length || d.days.map((x: any) => parseInt(x, 10)).includes(wd));
}

// Birmingham's date and weekday (0 = Sunday)
export function nowCentral(t = Date.now()): [string, number] {
  const f = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Chicago', year: 'numeric', month: '2-digit', day: '2-digit' });
  const day = f.format(new Date(t));
  return [day, new Date(day + 'T12:00:00Z').getUTCDay()];
}

export function model(c: Content, today = '', wd = -1) {
  const SET = c.settings || {};
  const CATER_ORDER: string = SET.cateringLink || 'https://www.toasttab.com/catering/locations/53fc432e-1349-42b7-9bac-434a33791d4b';
  const HIDDEN = new Set(Object.entries(c.pages || {}).filter(([, p]) => p && p.hidden).map(([k]) => k));
  const off = (href: string) => HIDDEN.has(href.replace(/^\//, '').split(/[/?#]/)[0] === 'order' ? 'index' : href.replace(/^\//, '').split(/[?#]/)[0]);
  const nav = NAV_ALL.filter(x => !off(x[0])), more = MORE_ALL.filter(x => !off(x[0]));

  const locs: Loc[] = order(c.stores).filter((s: any) => !s.hidden).map((s: any) => ({
    key: s.key, name: s.name, address: s.address, city: s.city, phone: s.phone, order: APP.store(s.key), catering: s.catering || CATER_ORDER,
    map: s.map || 'https://maps.google.com/?q=' + s.address.replace(/ /g, '+') + '+' + s.city.replace(/ /g, '+'), lat: parseFloat(s.lat), lon: parseFloat(s.lon),
  }));

  const b = c.builder;
  const sizes: Size[] = b.sizes.map((x: any) => ({ inches: x.inches, name: x.name, price: +x.price, top: +x.topping, cheese: +x.extraCheese }));
  const cr = b.crusts.filter((x: any, i: number) => !i || !x.hidden);
  const crusts: Crust[] = cr.map((x: any) => ({ key: x.key, name: /crust/i.test(x.name) ? x.name : x.name + ' crust', note: [x.note || '', x.add ? `+$${fmtG(+(x.add || 0))}` : ''].filter(Boolean).join(', ') }));
  // what each crust adds to the price, and the sizes it comes in (the builder's rules)
  const crustRules: { k: string; add: number; only?: number[] }[] = cr.map((x: any) => ({ k: x.key, add: isFinite(+x.add) ? +x.add : 0, ...(x.only && x.only.length ? { only: x.only.map(Number) } : {}) }));
  const tops: string[] = order(c.toppings).filter((t: any) => !t.hidden && t.inBuilder !== false).map((t: any) => t.name);

  const cats = order(c.categories).filter((x: any) => !x.hidden);
  const SC: Record<string, any> = Object.fromEntries(cats.map((x: any) => [PAGE_ID[x.key] || x.key, x]));
  const ds = order(c.dishes).filter((d: any) => !d.hidden);
  const by = (k: string) => ds.filter((d: any) => d.section === k);
  const D: Record<string, any> = Object.fromEntries(ds.map((d: any) => [d.key, d]));
  const pz = ds.filter((d: any) => d.kind === 'pizza' && d.prices && d.prices.length);
  const common = (l: number[]) => { if (!l.length) return 0; const u = [...new Set(l)].sort((x, y) => x - y); let best = u[0]; for (const v of u) if (l.filter(x => x === v).length > l.filter(x => x === best).length) best = v; return best; };
  const house = [0, 1, 2, 3].map(i => common(pz.map((d: any) => +d.prices[i])));
  const ca = cr.find((x: any) => x.key === 'cauli');
  const cauli: [string, string, number][] = ca ? [[sizes[1].inches, 'Cauliflower', Math.round((house[1] + +(ca.add || 0)) * 100) / 100]] : [];
  const pieImg = (d: any) => srcOf(d, PIES[d.key] ? builtin(PIES[d.key]) : `assets/img/app/${d.image || 'cheese'}-l.webp`);
  const pie = (d: any): Pie => ({ n: d.name, d: (d.description || '').replace(/\.+$/, ''), x: +d.prices[2] > house[2] ? `+$${fmtG(+d.prices[2] - house[2])}` : '', img: pieImg(d) });
  const specialty = pz.filter((d: any) => d.group !== 'Gourmet Pizzas').map(pie);
  const gourmet = pz.filter((d: any) => d.group === 'Gourmet Pizzas').map(pie);
  const fav: string = (cats.find((x: any) => x.key === 'favorites') || {}).name || 'Neighborhood Favorites';

  const lists: List[] = [];
  for (const x of cats) {
    if (['build', 'homestyle', 'favorites'].includes(x.key)) continue;
    const rows: [string, string][] = [];
    for (const d of by(x.key)) {
      const sz = (d.sizes || []).filter((s: any) => s.name);
      if (sz.length > 1 && sz.map((s: any) => s.name).join('|') !== 'Small|Large') rows.push(...sz.map((s: any) => [`${d.name}, ${s.name}`, money(+s.price)] as [string, string]));
      else if (!sz.length) { for (const g of (d.choices || []).slice(0, 1)) for (const o of g.options) if (o.prices && o.prices.length) rows.push([o.name, money(+o.prices[0])]); }
      else rows.push([d.name, priceTxt(d)]);
    }
    for (const r of x.extras || []) if (/[$][0-9]+[.][0-9][0-9]/.test(r.price || '')) rows.push([r.name, r.price]);
    if (rows.length) lists.push({ key: PAGE_ID[x.key] || x.key, title: x.name, line: x.line || '', rows: rows.filter(r => r[1]), note: x.note || '' });
  }
  const total = 3 + lists.filter(l => l.key !== 'extras').length;

  // the words that run along the foot of a section: flavours for wings and drinks, names for pastas and desserts
  const bands: Record<string, string> = {};
  for (const key of ['wings', 'beverages', 'pastas', 'desserts']) {
    const l = by(key);
    let fl: any = null;
    if (key === 'wings' || key === 'beverages') for (const d of l) { fl = (d.choices || []).find((g: any) => g.key === 'flav'); if (fl) break; }
    const names: string[] = fl ? fl.options.map((o: any) => o.name) : l.map((d: any) => d.name);
    if (names.length > 2) bands[PAGE_ID[key] || key] = names.join(' ● ') + ' ●';
  }

  const sceneOf = (k: string, title: string, num: number): [string, string, string] => {
    const cat = SC[k] || {};
    const [base, tone, alt] = SCENE[k] || ['menu/breads', ['cream', 'red', 'green', 'paper'][num % 4], title];
    return [srcOf(cat, builtin(base)), tone, alt];
  };
  const ring = (x: any) => x.name.split(' ')[0].slice(0, 10);
  const wheel: WheelItem[] = [{ ring: 'Build', kick: 'Build Your Own', title: 'Build Your Own Pizza', desc: `Your size, your crust and up to ${tops.length} toppings on hand-tossed New York-style dough.`, price: `from ${money(sizes[0].price)}`, img: 'assets/img/cheese-pie.webp', href: '/build', cta: 'Open the builder' }];
  for (const [g, lab, key] of [['Specialty Pizzas', 'Specialty', 'superduper'], ['Gourmet Pizzas', 'Gourmet', 'bbq']]) {
    const d = D[key] || pz.find((x: any) => x.group === g);
    if (d) wheel.push({ ring: lab, kick: g, title: d.name, desc: d.description || '', price: `${money(+d.prices[2])} · ${sizes[2].inches} ${sizes[2].name}`, img: srcOf(d, PIES[d.key] ? builtin(PIES[d.key]) : `assets/img/app/${d.image}-l.webp`), href: '#m-pies', cta: 'See every pizza' });
  }
  const FEAT: Record<string, string> = { pastas: 'spaghetti', calzones: 'cal-supreme', salads: 'greek', subs: 'sub-italian', wings: 'wings', breads: 'cheesebread', desserts: 'cookie', beverages: 'fountain' };
  for (const x of cats) {
    const pid = PAGE_ID[x.key] || x.key;
    if (['build', 'homestyle', 'favorites', 'extras'].includes(x.key) || !lists.some(l => l.key === pid)) continue;
    const d = D[x.feature || FEAT[x.key]] || by(x.key)[0];
    if (d) wheel.push({ ring: ring(x), kick: x.name, title: d.name, desc: d.description || x.line || '', price: priceTxt(d), img: sceneOf(pid, x.name, 0)[0], href: `#m-${pid}`, cta: `See the ${x.name.toLowerCase()}` });
  }

  const k = c.catering;
  const tiers: Tier[] = k.tiers.map((t: any) => ({ key: t.key, name: t.name, people: t.people, from: parseInt(t.from || 0, 10), price: money(+t.price), img: builtin(t.image || 'favs/supreme'), value: +t.price }));
  const blocks: Block[] = k.blocks.map((x: any) => ({ key: x.key || x.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'), name: x.name, title: x.title || x.name, img: srcOf(x, builtin(x.image || 'menu/breads')), note: x.note || '', rows: (x.rows || []).map((r: any) => [r.name, r.detail || '', r.price]) }));
  const adds: [string, string][] = (k.adds || []).map((a: any) => [a.name, a.price]);
  const pizzaNote: string = k.pizzaNote || '';

  // the deal wheel: each meal deal, all "second one cheaper" codes together, then the other codes
  // (a deal that only works with codes given out one by one is not shown)
  const live = order(c.deals).map(normalDeal).filter((d: any) => !today || dealLive(d, today, wd)).filter((d: any) => !d.hidden && (d.kind !== 'code' || d.code || d.auto));
  const imgOf = (d: any) => srcOf(d, '', 0).split('?')[0] || d.ad || '';
  const tones = ['red', 'cream', 'green', 'ink', 'red', 'cream', 'green', 'ink', 'red', 'cream'];
  const n2 = (v: any) => (+v === Math.trunc(+v) ? `$${fmtG(+v)}` : money(+v));
  // the "second one cheaper" codes share a slice; every other "buy some, get some" deal has its own
  const simple = (d: any) => d.kind === 'code' && d.rule === 'bogo' && d.code && d.buyCount === 1 && d.getCount === 1 && !d.getItems.length && d.getKind === 'percent';
  const bogo = live.filter(simple);
  const dishOf = (d: any): string => String(d.dish || (d.buyItems || [])[0] || '').split('@')[0];
  const cname = (d: any) => dishOf(d)[0] === '_' || ['pizza', 'byo'].includes((D[dishOf(d)] || {}).kind) ? 'Pizza' : ((SC[dishOf(d).replace('cat:', '')] || SC[(D[dishOf(d)] || {}).section || ''] || {}).name || 'Code');
  const deals: Deal[] = [];
  for (const d of live) {
    const tone = tones[deals.length % tones.length], tag: string = d.tag || '';
    if (d.kind === 'bundle' && d.price) {
      const [big, small] = tag.startsWith('$') ? [...tag.split(/ (.*)/s).slice(0, 2), ''].slice(0, 2) : [n2(d.price), d.title.toLowerCase()];
      deals.push({ key: d.key, label: (tag || d.title).toUpperCase().slice(0, 14), title: tag.startsWith('$') ? d.title : `${d.title} for ${n2(d.price)}`, line: d.line || '', codes: [], big, small, tone });
    } else if (simple(d)) {
      if (d === bogo[0]) {
        const pc = `${fmtG(+(d.percent || 50))}%`;
        const std = [...new Set(bogo.map((x: any) => x.code))].sort().join('|') === 'BOGOPASTA|BOGOPIZZA|BOGOWINGS';
        const sorted = [...bogo].sort((x: any, y: any) => (cname(x) === 'Pizza' ? 0 : 1) - (cname(y) === 'Pizza' ? 0 : 1));
        deals.push({ key: 'bogo', label: `${pc} OFF`, title: pc === '50%' ? 'Double the cravings, half the price' : `The second one ${pc} off`,
          line: std ? `Buy a 14” large cheese pizza, 12 pc traditional wings or an Alfredo pasta, and get the 2nd at ${pc} off.` : bogo.map((x: any) => x.line || '').join(' '),
          codes: sorted.map((x: any) => [cname(x), x.code]), big: pc, small: 'off the 2nd', tone });
      }
    } else if (d.kind === 'code') {
      const r = d.rule, pct = fmtG(+(d.percent || 0)), part = d.scope === 'order' ? 'off your order' : 'off chosen items', off = offTxt(d.getKind, +d.percent || 0);
      const L: Record<string, [string, string, string]> = { delivery: ['FREE DELIVERY', '$0', 'delivery'], free: [d.dish === 'breadsticks' ? 'FREE STICKS' : 'FREE DISH', 'Free', ((D[d.dish] || {}).name || 'dish').toLowerCase()],
        percent: [`${pct}% OFF`, `${pct}%`, part], amount: [`$${pct} OFF`, `$${pct}`, part],
        bogo: [`BUY ${d.buyCount} GET ${d.getCount}`, off === 'free' ? 'Free' : off.replace(' off', '').replace('for ', ''), off.endsWith(' off') ? `off when you buy ${d.buyCount}` : `when you buy ${d.buyCount}`] };
      const [label, big, small] = L[r] || ['DEAL', 'Deal', ''];
      deals.push({ key: d.key, label, title: d.title, line: d.line || '', codes: !d.code ? [] : [[r === 'delivery' ? 'Delivery' : r === 'free' && d.dish !== 'breadsticks' ? cname(d) : r === 'free' ? 'Breadsticks' : 'Code', d.code]], big, small, tone });
    }
  }
  const tagLine = (d: any) => { const t: string = d.tag || ''; return t.toLowerCase().startsWith('save') ? `${t} on ${d.title.toLowerCase()}` : t ? `${d.title}, ${t}` : d.title; };
  const ads: Ad[] = live.filter(imgOf).map((d: any) => ({ img: imgOf(d), caption: d.kind === 'code' ? (d.code ? `Code: ${d.code}` : tagLine(d)) : d.kind === 'dine' ? 'Dine-in offer at select locations' : tagLine(d), cta: d.kind === 'code' && d.code ? 'Use the code' : d.kind === 'dine' ? 'Find a store' : 'Order the deal' }));

  // the owner's contact details and footer words
  const mail = (k2: 'hrEmail' | 'franchiseEmail' | 'instagram', dflt: string) => { const v = String(SET[k2] || '').trim(); return v || dflt; };
  const ig = mail('instagram', DEFAULT_MAIL.ig);
  const contact = {
    hr: mail('hrEmail', DEFAULT_MAIL.hr), fr: mail('franchiseEmail', DEFAULT_MAIL.fr), ig,
    igName: ig === DEFAULT_MAIL.ig ? '@sanpeggiospizza' : '@' + ig.replace(/\/+$/, '').split('/').pop(),
    footerLine: (SET.footerLine as string) || 'Delivery, takeout and catering, made to order.',
    copyright: (SET.copyright as string) || "© 2026 by Sanpeggio's Pizza. Concept redesign for review; photography from sanpeggiopizza.com.",
  };

  return { settings: SET, cateringLink: CATER_ORDER, hidden: HIDDEN, nav, more, locs, sizes, crusts, crustRules, tops, house, cauli, specialty, gourmet, fav, lists, total, bands,
    wheel, sceneOf, tiers, blocks, adds, pizzaNote, deals, ads, contact, order: ORDER };
}
export type Site = ReturnType<typeof model>;
