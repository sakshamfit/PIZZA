// Changing one store's stock (lib/cms/stock.ts): sold out and until when, how many are left today, sold here or not,
// and the store's own prices. Each store's changes stay in that store's own document, so no store can touch another.
import crypto from 'node:crypto';
import { fail } from './http';
import { query, mutate, patchDoc, key } from './sanity';
import { atStore, canRange, everyStore, type Who } from './people';
import type { StockRow } from '@/lib/cms/stock';

const DATE = /^20\d\d-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
export const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Chicago', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
const REF = /^(dish|top):[a-z0-9][a-z0-9-]{0,60}$|^opt:[a-z0-9][a-z0-9-]{0,60}:[a-z0-9]{3,24}$/i;

export type StockSet = { sell?: 'on' | 'off' | ''; out?: boolean; until?: string; left?: number | null; prices?: (number | null)[] };

// what a thing in the stock is: it has to exist, and its own prices are for its sizes
async function thing(ref: string): Promise<{ sizes: number; doc?: any }> {
  if (!REF.test(ref)) fail(400, 'Bad request.');
  const [t, k, o] = ref.split(':');
  if (t === 'dish') { const d = await query('*[_type == "dish" && key == $k && archived != true && !(_id in path("drafts.**"))][0]{_id, key, kind, sizes, soldOut}', { k }); if (!d) fail(404, 'That dish was not found. Refresh the page.'); return { sizes: d.kind === 'pizza' || d.kind === 'byo' ? 4 : Math.max(1, (d.sizes || []).length), doc: d }; }
  if (t === 'top') { const d = await query('*[_type == "topping" && key == $k && archived != true && !(_id in path("drafts.**"))][0]{_id, key, soldOut}', { k }); if (!d) fail(404, 'That topping was not found. Refresh the page.'); return { sizes: 0, doc: d }; }
  const g = await query('*[_type == "group" && key == $k && archived != true && !(_id in path("drafts.**"))][0]{"o": options[key == $o][0].key}', { k, o });
  if (!g || !g.o) fail(404, 'That answer was not found. Refresh the page.');
  return { sizes: 0 };
}

function merge(row: StockRow, set: StockSet, sizes: number): StockRow {
  const r: StockRow = { ...row };
  if ('sell' in set) { if (!set.sell) delete r.sell; else if (set.sell === 'on' || set.sell === 'off') r.sell = set.sell; else fail(400, 'Bad request.'); }
  if ('out' in set) { if (set.out === true) { r.out = true; r.until = today(); } else if (set.out === false) { delete r.out; delete r.until; if (r.left != null && r.left <= 0) { delete r.left; delete r.day; } } else fail(400, 'Bad request.'); }
  if ('until' in set) {
    if (!r.out) fail(400, 'Bad request.');
    if (!set.until) r.until = null; else { if (!DATE.test(set.until) || set.until < today()) fail(400, 'Pick a date from today on.'); r.until = set.until; }
  }
  if ('left' in set) {
    if (set.left == null || (set.left as any) === '') { delete r.left; delete r.day; }
    else { const n = Number(set.left); if (!Number.isInteger(n) || n < 0 || n > 9999) fail(400, 'How many are left: a whole number from 0 to 9999.'); r.left = n; r.day = today(); }
  }
  if ('prices' in set) {
    if (!sizes) fail(400, 'Only dishes have their own prices.');
    const p = set.prices || []; if (!Array.isArray(set.prices) || p.length > sizes) fail(400, 'Bad prices.');
    const out = p.map((x) => { if (x == null || (x as any) === '') return -1; const n = Number(x); if (!isFinite(n) || n <= 0 || n > 999.99) fail(400, 'A price must be a number above 0.'); return Math.round(n * 100) / 100; });
    if (out.some((x) => x >= 0)) r.prices = out; else delete r.prices;
  }
  return r;
}
const empty = (r: StockRow) => !r.sell && !r.out && r.left == null && !(r.prices && r.prices.some((x) => x >= 0));

export async function changeStock(who: Who, store: string, ref: string, set: StockSet) {
  if (!set || typeof set !== 'object') fail(400, 'Bad request.');
  const stores: string[] = await query('*[_type == "store" && archived != true && !(_id in path("drafts.**"))].key');
  const list = store === 'all' ? stores : [store];
  if (store === 'all' ? !everyStore(who) : !stores.includes(store) || !atStore(who, store)) fail(403, 'You can change your own store only.');
  // sold here or not, and the store's own prices, are the manager's; sold out and counts anyone at the store can change
  if (('prices' in set || 'sell' in set) && !list.every((s) => canRange(who, s))) fail(403, 'Only a manager can change what the store sells and its prices.');
  const { sizes, doc } = await thing(ref);
  const docs: any[] = await query('*[_type == "stock" && store in $s]{_id, _rev, store, rows}', { s: list });
  const m: any[] = [];
  for (const s of list) {
    const d = docs.find((x) => x.store === s), rows: StockRow[] = (d && d.rows) || [], i = rows.findIndex((x) => x.ref === ref);
    const next = merge(i >= 0 ? rows[i] : { ref }, set, sizes), keep = rows.filter((x) => x.ref !== ref).map((x) => ({ ...x }));
    if (!empty(next)) keep.push({ ...next, _key: (i >= 0 && (rows[i] as any)._key) || key(), _type: 'row' } as any);
    m.push(d ? { patch: { id: d._id, ifRevisionID: d._rev, set: { rows: keep } } } : { create: { _id: 'stock-' + s, _type: 'stock', store: s, rows: keep } });
  }
  try { await mutate(m); } catch (e) { fail(409, 'Someone changed this store at the same moment. Try again.'); }
  // the older "sold out today" marks on the dish itself go for these stores, so the two can never disagree
  if (doc && (doc.soldOut || []).some((x: any) => list.includes(x.store) || x.store === 'all')) {
    const day = today(), rest = (doc.soldOut || []).filter((x: any) => x.day >= day).flatMap((x: any) => (x.store === 'all' ? stores : [x.store])).filter((x: string) => !list.includes(x));
    await patchDoc(doc._id, { soldOut: [...new Set(rest)].map((st) => ({ _key: key(), _type: 'row', store: st, day })) });
  }
  return query('*[_type == "stock" && store in $s]{store, rows}', { s: list });
}

// ---------------------------------------------------------------- an order takes from the counts (and an order cancelled in its first seconds gives back)
// Only dishes with a count today are touched. Written with the document's revision, so two orders can never take the last one.
export type Take = { ref: string; n: number };
export async function takeStock(store: string, lines: Take[]): Promise<{ ok: boolean; id?: string; short?: { ref: string; left: number }[] }> {
  const day = today();
  for (let attempt = 0; attempt < 4; attempt++) {
    const d = await query('*[_id == $id][0]{_id, _rev, rows}', { id: 'stock-' + store });
    if (!d) return { ok: true };
    const rows: any[] = (d.rows || []).map((x: any) => ({ ...x })), took: Take[] = [], short: { ref: string; left: number }[] = [];
    for (const l of lines) {
      const r = rows.find((x) => x.ref === l.ref);
      if (!r || r.left == null || r.day !== day) continue;
      if (r.left < l.n) short.push({ ref: l.ref, left: Math.max(0, r.left) }); else { r.left -= l.n; took.push(l); }
    }
    if (short.length) return { ok: false, short };
    if (!took.length) return { ok: true };
    const id = crypto.randomUUID();
    try {
      await mutate([{ patch: { id: d._id, ifRevisionID: d._rev, set: { rows } } }, { create: { _id: 'stocktake.' + id, _type: 'stocktake', store, day, lines: took.map((t) => ({ ...t, _key: key() })), at: new Date().toISOString() } }]);
      return { ok: true, id };
    } catch (e) { /* someone else ordered at the same moment: read again */ }
  }
  return { ok: false };
}
export async function giveBack(id: string) {
  const t = await query('*[_id == $id][0]', { id: 'stocktake.' + id });
  if (!t || Date.now() - Date.parse(t.at) > 5 * 60e3) return;   // only an order cancelled in its first minutes
  for (let attempt = 0; attempt < 4; attempt++) {
    const d = await query('*[_id == $id][0]{_id, _rev, rows}', { id: 'stock-' + t.store });
    if (!d) break;
    const rows: any[] = (d.rows || []).map((x: any) => ({ ...x }));
    (t.lines || []).forEach((l: Take) => { const r = rows.find((x) => x.ref === l.ref); if (r && r.left != null && r.day === t.day) r.left += l.n; });
    try { await mutate([{ patch: { id: d._id, ifRevisionID: d._rev, set: { rows } } }, { delete: { id: t._id } }]); return; } catch (e) { /* read again */ }
  }
}
