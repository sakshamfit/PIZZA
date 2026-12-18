// Checking what comes in from the admin page, field by field against the schema (lib/cms/schema.js), then the whole document,
// so no edit can break the menu.
import { types as TYPES_JS, DEAL_TYPES, DEAL_PICKS } from '@/lib/cms/schema';
import PAGES_JSON from '@/lib/cms/page-fields.json';
import { fail } from './http';
import { query, key } from './sanity';
import { dealProblem, PIZZA_KEYS } from '@/lib/cms/deal';

export type PageField = { k: string; type: 'text' | 'image'; v: string; part: string; tag: string; alt: string };
export type PageDef = { name: string; title: string; description: string; fields: PageField[] };

export const types = TYPES_JS as Record<string, any>;
export const PAGES = PAGES_JSON as unknown as Record<string, PageDef>;

export const clean = (v: unknown, max: number, lines?: boolean) => String(v).replace(lines ? /[\u0000-\u0009\u000b-\u001f\u007f]/g : /[\u0000-\u001f\u007f]/g, ' ').replace(lines ? /[ \t]+/g : /\s+/g, ' ').trim().slice(0, max);
export const ASSET = /^image-[a-f0-9]{20,}-\d+x\d+-(png|jpg|jpeg|webp|avif|gif)$/;

type Ctx = { lists: Record<string, Set<any>> };

function value(f: any, v: any, name: string, ctx: Ctx): any {
  const bad = (m: string) => fail(400, `${f.label || name}: ${m}`);
  switch (f.type) {
    case 'text': { if (v == null) v = ''; if (typeof v !== 'string') bad('write some text.'); let s = clean(v, f.max, !!f.rows); if (f.upper) s = s.toUpperCase().replace(/[^A-Z0-9]/g, ''); if (f.required && !s) bad('please fill this in.'); return s; }
    case 'long': { if (v == null) v = ''; if (typeof v !== 'string') bad('write some text.'); const s = clean(v, f.max, true); if (f.required && !s) bad('please fill this in.'); return s; }
    case 'bool': return v === true;
    case 'num': {
      if (v === '' || v == null) { if (f.required) bad('please fill this in.'); return null; }
      const n = Number(v); if (!isFinite(n) || n < f.min || n > f.max) bad(`must be a number from ${f.min} to ${f.max}.`);
      return f.int ? Math.round(n) : Math.round(n * 10 ** (f.dp ?? 2)) / 10 ** (f.dp ?? 2);
    }
    case 'nums': {
      if (v == null) return []; if (!Array.isArray(v) || v.length > 8) bad('bad prices.');
      // blanks: an empty box means "the usual price" (kept as -1); a row of only empty boxes is no prices at all
      const out = v.map((x: any) => { if (f.blanks && (x === '' || x == null || x === -1)) return -1; const n = Number(x); if (x === '' || x == null || !isFinite(n) || n < 0 || n > 999.99) bad('every price must be a number.'); return Math.round(n * 100) / 100; });
      return f.blanks && out.every((x: number) => x < 0) ? [] : out;
    }
    case 'date': { if (!v) return null; if (!/^20\d\d-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(v)) bad('pick a date.'); return v; }
    case 'time': { if (f.optional && !v) return null; if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(v || '')) bad('times look like 11:00 or 22:30.'); return v; }
    case 'select': {
      if (v === '' || v == null) { if (f.required) bad('please choose one.'); return Array.isArray(f.from) && typeof (f.from[0] || [])[0] === 'number' ? fail(400, 'Bad choice.') : ''; }
      const okList: any = Array.isArray(f.from) ? f.from.map((x: any) => x[0]) : ctx.lists[f.from];
      if (!okList || !(okList.has ? okList.has(v) : okList.includes(v)) || (f.not || []).includes(v)) bad('please choose one from the list.');
      return v;
    }
    case 'many': { if (v == null) return []; if (!Array.isArray(v) || v.length > (f.max || 60)) bad('too many.'); const ok = Array.isArray(f.from) ? new Set(f.from.map((x: any) => x[0])) : ctx.lists[f.from]; const out = [...new Set(v.map((x: any) => (['day', 'pizzaSizeIndex', 'dishSizeIndex'].includes(f.from) ? Number(x) : x)))]; if (out.some((x) => !ok || !ok.has(x))) bad('please choose from the list.'); return out; }
    case 'image': { if (v == null) return null; const a = v.asset; if (!ASSET.test(a || '')) bad('please upload the picture again.'); return { _type: 'image', asset: { _type: 'reference', _ref: a } }; }
    case 'list': {
      if (v == null) return []; if (!Array.isArray(v) || v.length > f.max) bad('too many lines.');
      return v.map((row: any) => {
        if (!row || typeof row !== 'object') bad('bad line.');
        const o: Record<string, any> = { _key: /^[a-z0-9]{6,20}$/i.test(row._key || '') ? row._key : key(), _type: 'row' };
        for (const k of Object.keys(f.of)) { const x = value(f.of[k], row[k], k, ctx); if (x !== null) o[k] = x; }
        for (const k of ['key', 'image']) if (typeof row[k] === 'string' && row[k]) o[k] = clean(row[k], 60);   // the built-in picture and the line's own id stay with it
        if (f.keyed && !/^[a-z0-9-]{3,24}$/.test(o.key || '')) o.key = key();   // a line others point at (a shared answer's stock, a deal's pick) keeps one id for good
        return o;
      });
    }
    default: return fail(400, 'Unknown field.');
  }
}

// { field: value } -> { set, unset }, only fields the schema knows
export function check(type: string, set: Record<string, any> | undefined, ctx: Ctx) {
  const T = types[type]; if (!T) fail(400, 'Unknown kind.');
  const out: Record<string, any> = {}, un: string[] = [];
  for (const k of Object.keys(set || {})) {
    const f = T.fields[k]; if (!f) fail(400, 'Unknown field: ' + k);
    const v = value(f, (set as any)[k], k, ctx);
    if (v === null) un.push(k); else out[k] = v;
  }
  return { set: out, unset: un };
}

// what the choices in a form may be: the dishes, sections, toppings, stores and sauces there are now
export async function context(): Promise<Ctx> {
  const r = await query(`{"group": *[_type == "group" && !(_id in path("drafts.**")) && archived != true].key, "groupOptions": *[_type == "group" && !(_id in path("drafts.**")) && archived != true].options[].key, "setup": *[_id == "dealSetup"][0]{"t": types[as != null].key, "p": picks[!(key in $built)].key}, "dish": *[_type == "dish" && !(_id in path("drafts.**")) && archived != true].key, "category": *[_type == "category" && !(_id in path("drafts.**")) && archived != true].key, "topping": *[_type == "topping" && !(_id in path("drafts.**")) && archived != true].key, "store": *[_type == "store" && !(_id in path("drafts.**")) && archived != true].key, "sauce": *[_id == "builder"][0].sauces[].name, "sized": *[_type == "dish" && !(_id in path("drafts.**")) && archived != true && count(sizes) > 1]{key, "n": count(sizes)}}`, { built: DEAL_PICKS.map((x: any) => x[0]) });
  const setup = (r as any).setup || {}; delete (r as any).setup;
  const L: Record<string, Set<any>> = Object.fromEntries(Object.entries(r).map(([k, v]) => [k, new Set((v as any[]) || [])]));
  L.dishOrGroup = new Set([...L.dish, '_pizza', ...PIZZA_KEYS, ...[...L.category].map((k) => 'cat:' + k), ...[...L.sized].flatMap((x: any) => Array.from({ length: x.n }, (_, i) => `${x.key}@${i}`))]); delete L.sized; L.day = new Set([0, 1, 2, 3, 4, 5, 6]); L.pizzaSizeIndex = new Set([0, 1, 2, 3]); L.dishSizeIndex = new Set([0, 1, 2, 3, 4, 5]); L.pizzaSizes = new Set();
  L.dealTypeKey = new Set(['', ...(setup.t || []).filter((k: string) => !['bundle', 'code', 'dine'].includes(k))]);
  L.dealPick = new Set([...DEAL_PICKS.map((x: any) => x[0]), ...(setup.p || []).map((k: string) => 'p.' + k)]);
  return { lists: L };
}

// what must be true of a whole document, so no edit can break the menu
export function whole(type: string, d: any, codes = 0) {
  if (type === 'dish') {
    if (d.kind === 'pizza' && (!Array.isArray(d.prices) || d.prices.length !== 4 || d.prices.some((p: any) => !(p > 0)))) fail(400, 'Give the pizza a price for each of the four sizes.');
    if (d.kind === 'simple') {
      const sz = (d.sizes || []).filter((x: any) => x.name), ch = d.choices || [];
      if (sz.some((x: any) => !(x.price > 0)) && sz.length) fail(400, 'Every size needs a price.');
      if (!sz.length && !(ch[0] && ch[0].pick === 'one' && (ch[0].options || []).length && ch[0].options.every((o: any) => (o.prices || [])[0] > 0))) fail(400, 'Add at least one size with a price.');
      ch.forEach((g: any) => {
        if (g.group) return;   // a shared group brings its own answers
        if (!g.title) fail(400, 'Every choice needs a question, for example Flavour.');
        if (!(g.options || []).length) fail(400, `Add answers to “${g.title}”, or remove it.`);
      });
    }
  }
  if (type === 'deal') { const m = dealProblem(d, codes); if (m) fail(400, m); }
  if (type === 'dish' && !['pizza', 'simple', 'byo'].includes(d.kind)) fail(400, 'Choose the item type.');
  if (type === 'dealSetup') {
    const t = (d.types || []).map((x: any) => x.key), p = (d.picks || []).map((x: any) => x.key);
    if (DEAL_TYPES.some((x: any) => !t.includes(x[0])) || DEAL_PICKS.some((x: any) => !p.includes(x[0]))) fail(400, 'The built-in types and picks can be renamed or hidden, not removed. Refresh the page to get them back.');
    (d.types || []).forEach((x: any) => { if (DEAL_TYPES.some((y: any) => y[0] === x.key)) x.as = x.key; else if (!x.as) fail(400, `Choose what “${x.name}” works like.`); });
    (d.picks || []).forEach((x: any) => { if (!DEAL_PICKS.some((y: any) => y[0] === x.key) && !(x.choices || []).length) fail(400, `Give the pick “${x.name}” at least one choice.`); });
  }
  if (type === 'group' && !(d.options || []).length) fail(400, 'Add at least one answer.');
  if (type === 'builder') { if ((d.sizes || []).length !== 4 || d.sizes.some((x: any) => !(x.price > 0))) fail(400, 'All four pizza sizes need a price.'); if (!(d.sauces || []).some((x: any) => !x.hidden)) fail(400, 'Keep at least one sauce.'); }
  if (type === 'catering' && ((d.tiers || []).length !== 3 || d.tiers.some((x: any) => !(x.price > 0)))) fail(400, 'All three group sizes need a price.');
  if (type === 'store') { if (!(Math.abs(d.lat) > 0) || !(Math.abs(d.lon) > 0)) fail(400, 'The store needs its place on the map (latitude and longitude).'); (d.hours || []).forEach((h: any) => { if (!h.closed && h.open === h.close) fail(400, 'Opening and closing time cannot be the same.'); }); }
}
