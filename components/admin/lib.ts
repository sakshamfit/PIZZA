// The admin page's helpers in the browser: talking to /api/admin/* (the content store's key never reaches the browser),
// pictures, prices and the small lookups every screen uses.

export type Doc = Record<string, any>;
export type Me = { id: string; name: string; role: 'owner' | 'office' | 'manager' | 'staff'; stores: string[] | null; menu: boolean; team: boolean; roles: string[] };
export type Person = { key: string; name: string; login: string; role: string; stores: string[]; off: boolean; self: boolean };
export type Data = { content: Record<string, any>; types: Record<string, any>; pages: Record<string, { name: string; title: string; description: string; fields: PageField[] }>; images: Record<string, unknown>; uses?: Record<string, { total: number; codes: Record<string, number> }>; me: Me; people: Person[]; roles: [string, string, string][] };
export type PageField = { k: string; type: 'text' | 'image'; v: string; part: string; tag: string; alt: string };
export type Pic = { asset: string; url?: string; opaque?: boolean; width?: number; height?: number };

// ---------------------------------------------------------------- server
type ApiError = Error & { status?: number };
let signedOut: (msg: string) => void = () => {};
// what to do when the server says the session is over (the app shows the sign-in card)
export function onSignedOut(fn: (msg: string) => void) { signedOut = fn; }

export async function api(path: string, opts: { method?: string; headers?: Record<string, string>; body?: BodyInit } = {}): Promise<any> {
  let r: Response;
  try { r = await fetch('/api/admin/' + path, { method: opts.method || 'GET', headers: { 'x-admin': '1', ...(opts.headers || {}) }, body: opts.body, credentials: 'same-origin', cache: 'no-store' }); } catch (e) { throw new Error('No connection. Check the internet and try again.'); }
  const j = await r.json().catch(() => ({}));
  if (r.status === 401 && path !== 'login') { signedOut(path === 'data' ? '' : 'Please sign in again.'); const e: ApiError = new Error(''); e.status = 401; throw e; }
  if (!r.ok) { const e: ApiError = new Error(j.error || 'Something went wrong. Try again.'); e.status = r.status; throw e; }
  return j;
}
export const post = (path: string, body?: unknown) => api(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body || {}) });
export const save = (body: unknown) => post('save', body);

// ---------------------------------------------------------------- pictures: shrunk here first; clear backgrounds are kept
async function shrink(file: File): Promise<Blob> {
  const url = URL.createObjectURL(file);
  try {
    const im = new Image(); im.src = url; await im.decode();
    const k = Math.min(1, 2000 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas'); c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k);
    const x = c.getContext('2d')!; x.drawImage(im, 0, 0, c.width, c.height);
    const toB = (t: string, ql?: number) => new Promise<Blob | null>((r) => c.toBlob(r, t, ql));
    for (const [t, ql] of [['image/webp', 0.9], ['image/webp', 0.8], ['image/png'], ['image/jpeg', 0.88], ['image/jpeg', 0.75]] as [string, number?][]) { const b = await toB(t, ql); if (b && b.type === t && b.size < 4e6) return b; }
    throw new Error('This picture is too big.');
  } catch (e) { const m = (e as Error).message; throw new Error(m && /big/.test(m) ? m : 'This picture cannot be opened. Try a JPG or PNG.'); } finally { URL.revokeObjectURL(url); }
}
export async function upload(file: File, name: string): Promise<Pic> { const b = await shrink(file); return api('photo?name=' + encodeURIComponent(name || 'photo'), { method: 'POST', headers: { 'content-type': b.type }, body: b }); }

// ---------------------------------------------------------------- small things
export const money = (n: unknown) => '$' + (Math.round(Number(n) * 100) / 100).toFixed(2);
export const clone = <T,>(o: T): T => JSON.parse(JSON.stringify(o ?? null));
export const eq = (a: unknown, b: unknown) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
export const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Chicago', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
export const toNum = (s: unknown) => { const t = String(s).replace(/[$,\s]/g, ''); return t === '' ? null : Number(t); };

export const SECTIONS: [string, string][] = [['today', 'Today'], ['stock', 'Stock'], ['menu', 'Menu'], ['deals', 'Deals'], ['stores', 'Stores'], ['builder', 'Pizza builder'], ['catering', 'Catering'], ['pages', 'Pages'], ['inbox', 'Inbox'], ['team', 'Team'], ['settings', 'Settings']];
export const TABS: [string, string][] = [['today', 'Today'], ['stock', 'Stock'], ['menu', 'Menu'], ['deals', 'Deals'], ['more', 'More']];
// the screens each person sees: a store's team sees its own stores only (the menu and deals are the owner's and head office's)
const STORE_ONLY = ['today', 'stock', 'stores', 'team', 'more'];
export const sectionsFor = (me: Me) => SECTIONS.filter(([k]) => me.menu || (STORE_ONLY.includes(k) && (k !== 'team' || me.team)));
export const tabsFor = (me: Me): [string, string][] => (me.menu ? TABS : [['today', 'Today'], ['stock', 'Stock'], ['stores', me.stores && me.stores.length === 1 ? 'Store' : 'Stores'], ...(me.team ? [['team', 'Team'] as [string, string]] : [])]);
export const ROLE_NAME: Record<string, string> = { owner: 'Owner', office: 'Head office', manager: 'Store manager', staff: 'Store staff' };

// ---------------------------------------------------------------- lists and names, read from the data the server sent
export const LISTS: Record<string, string> = { dish: 'dishes', category: 'categories', topping: 'toppings', deal: 'deals', store: 'stores', group: 'groups' };
export const all = (D: Data, t: string): Doc[] => D.content[LISTS[t]] || [];
export const get = (D: Data, t: string, k?: string | null): Doc | undefined => (D.types[t].single ? D.content[t] : all(D, t).find((x) => x.key === k));
const by = (a: Doc, b: Doc) => (a.order ?? 999) - (b.order ?? 999);
export const sorted = (D: Data, t: string) => [...all(D, t)].sort(by);

// the pictures built into the site, used until an owner uploads their own
export const BUILT: Record<string, (d: Doc) => string> = {
  dish: (d) => `/assets/img/app/${d.image || 'cheese'}.webp`, category: (d) => `/assets/img/app/${d.image || 'cheese'}.webp`, topping: (d) => `/assets/img/app/top/${d.image || d.key}.webp`,
  deal: (d) => (d.ad ? `/assets/img/ads/${d.ad}-s.webp` : ''), block: (d) => (d.image ? `/assets/img/${d.image}.webp` : ''),
};
export const thumb = (url: string, w = 240) => (url ? (url.startsWith('http') ? `${url}?w=${w}&fit=max&auto=format` : url) : '');
export const pic = (t: string, d: Doc): string => (d && d.photo && d.photo.url ? thumb(d.photo.url) : ((t !== 'topping' || d.image) && (t === 'dish' && !d.image ? '' : BUILT[t] ? BUILT[t](d) : '')) || '');

// ---------------------------------------------------------------- each store's stock (lib/cms/stock.ts): one row per dish, topping or shared answer
export const refOf = (t: string, d: Doc) => (t === 'topping' ? 'top:' : 'dish:') + d.key;
export const rowAt = (D: Data, store: string, ref: string): Doc | undefined => { const s = (D.content.stock || []).find((x: Doc) => x.store === store); return s ? (s.rows || []).find((r: Doc) => r.ref === ref) : undefined; };
export const liveStores = (D: Data) => sorted(D, 'store').filter((x) => !x.hidden);
// sold out at a store: marked so (until a day, or until switched back), none left today, or an older "sold out today" mark
export function outAt(D: Data, t: string, d: Doc, store: string) {
  const r = rowAt(D, store, refOf(t, d)), day = today();
  return (d.soldOut || []).some((x: Doc) => x.day >= day && (x.store === store || x.store === 'all')) || !!(r && ((r.out && (!r.until || r.until >= day)) || (r.left != null && r.day === day && r.left <= 0)));
}
export const isOut = (D: Data, d: Doc, s: string, t = 'dish') => (s === 'all' ? liveStores(D).length > 0 && liveStores(D).every((x) => outAt(D, t, d, x.key)) : outAt(D, t, d, s));
export const outStores = (D: Data, d: Doc, t = 'dish') => liveStores(D).filter((x) => outAt(D, t, d, x.key));
export const outCount = (D: Data, d: Doc, t = 'dish') => outStores(D, d, t).length;
export const soldHere = (D: Data, d: Doc, store: string, t = 'dish') => { const r = rowAt(D, store, refOf(t, d)); return r && r.sell === 'off' ? false : r && r.sell === 'on' ? true : t === 'topping' || !(d.stores || []).length || d.stores.includes(store); };
export const shortDay = (s: string) => new Date(s + 'T12:00:00Z').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' });
export const priceOf = (d: Doc) => (d.kind === 'pizza' ? `from ${money(Math.min(...(d.prices || [0])))}` : d.kind === 'byo' ? 'by size' : (d.sizes || []).length ? (d.sizes.length > 1 ? 'from ' : '') + money(Math.min(...d.sizes.map((x: Doc) => x.price || 0))) : ((d.choices || [])[0] || { options: [] }).options.length ? money(((d.choices[0].options[0] || {}).prices || [0])[0] || 0) : '');

// the choices a select or a picker offers
type Opt = [string | number, string, string?, string?];   // value, name, its group in the list, its name in a sentence
const OPT: Record<string, (D: Data) => Opt[]> = {
  category: (D) => sorted(D, 'category').map((c) => [c.key, c.name]),
  dish: (D) => sorted(D, 'category').flatMap((c) => sorted(D, 'dish').filter((d) => d.section === c.key).map((d) => [d.key, d.name] as Opt)),
  topping: (D) => sorted(D, 'topping').map((t) => [t.key, t.name]),
  sauce: (D) => D.content.builder.sauces.map((s: Doc) => [s.name, s.name]),
  // whole sections, pizzas by size, and every dish (with each of its sizes)
  dishOrGroup: (D) => {
    const C = sorted(D, 'category').filter((c) => c.key !== 'build'), G = 'Whole menu sections', Z = 'Pizzas by size', SZ = ['small', 'medium', 'large', 'X-large'];
    return [...C.map((c) => ['cat:' + c.key, `Everything in ${c.name}`, G, `anything in ${c.name}`] as Opt), ['_pizza', 'Any pizza', Z, 'any pizza'], ...['_small', '_medium', '_large', '_xlarge'].map((k, i) => [k, `Any ${SZ[i]} pizza`, Z, `any ${SZ[i]} pizza`] as Opt),
      ...sorted(D, 'category').flatMap((c) => sorted(D, 'dish').filter((d) => d.section === c.key).flatMap((d) => { const z = d.kind === 'simple' ? d.sizes || [] : []; return [[d.key, z.length > 1 ? `${d.name}, any size` : d.name, c.name, d.name] as Opt, ...(z.length > 1 ? z.map((s: Doc, i: number) => [`${d.key}@${i}`, `${d.name}, ${s.name}`, c.name, `${s.name} ${d.name}`] as Opt) : [])]; }))];
  },
  day: () => [[1, 'Monday'], [2, 'Tuesday'], [3, 'Wednesday'], [4, 'Thursday'], [5, 'Friday'], [6, 'Saturday'], [0, 'Sunday']],
  pizzaSizeIndex: (D) => D.content.builder.sizes.map((s: Doc, i: number) => [i, `${s.inches} ${s.name}`]),
  store: (D) => sorted(D, 'store').map((s) => [s.key, s.name]),
  dishSizeIndex: () => [0, 1, 2, 3, 4, 5].map((i) => [i, `Size ${i + 1}`]),
  group: (D) => sorted(D, 'group').map((g) => [g.key, g.name]),
  // the deal lists: the built-in ones under their own names, then the owner's own (hidden ones left out)
  dealPick: (D) => ((D.content.dealSetup || {}).picks || []).filter((p: Doc) => !p.hidden).map((p: Doc) => [/^(spec|top1|top2|side|bread|soda|flav|own)$/.test(p.key) ? p.key : 'p.' + p.key, p.name]),
  dealType: (D) => ((D.content.dealSetup || {}).types || []).filter((p: Doc) => !p.hidden).map((p: Doc) => [p.key === p.as || ['bundle', 'code', 'dine'].includes(p.key) ? p.key : `${p.as}~${p.key}`, p.name]),
};
// the answers of one shared group (for "Leave out of this dish")
export const groupOpts = (D: Data, g: string): Opt[] => (((D.content.groups || []).find((x: Doc) => x.key === g) || {}).options || []).map((o: Doc) => [o.key, o.name]);
export const options = (D: Data, f: Doc): Opt[] => (Array.isArray(f.from) ? f.from : OPT[f.from](D)).filter((x: Opt) => !(f.not || []).includes(x[0]));
export const dayName = (D: Data, day: number) => (OPT.day(D).find((x) => x[0] === day) || [])[1];

// the labels of a row of prices: one per pizza size, or one per size of this dish
export const labels = (D: Data, f: Doc, root: Doc): string[] => (f.labels === 'pizzaSizes' ? D.content.builder.sizes.map((s: Doc) => `${s.inches} ${s.name}`) : f.labels === 'dishSizes' ? ((root.sizes || []).length > 1 ? root.sizes.map((s: Doc) => s.name || 'Size') : ['']) : ['']);

// ---------------------------------------------------------------- the editor's values
// pictures go back as their id only; empty rows are dropped; the store's own bookkeeping (and the editor's row ids) stay out
export function pack(v: any): any {
  if (Array.isArray(v)) return v.map(pack);
  if (v && typeof v === 'object') { if ('asset' in v && ('url' in v || Object.keys(v).length === 1)) return { asset: v.asset }; return Object.fromEntries(Object.entries(v).filter(([k]) => k[0] !== '_').map(([k, x]) => [k, pack(x)])); }
  return v;
}
let rid = 0;
export const rowId = () => 'r' + ++rid;
// an empty line for a list
export function blank(of: Doc): Doc { return { _ck: rowId(), ...Object.fromEntries(Object.entries(of).map(([k, f]: [string, any]) => [k, f.type === 'list' || f.type === 'many' || f.type === 'nums' ? [] : f.type === 'bool' ? false : f.type === 'select' && Array.isArray(f.from) ? f.from[0][0] : f.type === 'num' ? null : ''])) }; }
// every line of every list gets its own id while it is edited, so its boxes stay with it when lines move
export function tagRows(v: any, f: Doc): any {
  if (!f || f.type !== 'list' || !Array.isArray(v)) return v;
  return v.map((r) => { const o: Doc = { ...r, _ck: r._ck || rowId() }; for (const k of Object.keys(f.of)) if (f.of[k].type === 'list') o[k] = tagRows(o[k], f.of[k]); return o; });
}
// a copy of o with the value at path changed
export function setIn(o: any, path: string[], v: any): any {
  if (!path.length) return v;
  const [h, ...rest] = path, c: any = Array.isArray(o) ? [...o] : { ...(o || {}) };
  c[h] = setIn(c[h], rest, v);
  return c;
}
export function getIn(o: any, path: string[]): any { return path.reduce((x, k) => (x == null ? x : x[k]), o); }
// the field definition a path points at, like "choices.0.options"
export function spec(D: Data, type: string, path: string): Doc { const a = path.split('.'); let f = D.types[type].fields[a.shift()!]; while (a.length) { const x = a.shift()!; if (/^\d+$/.test(x)) continue; f = f.of[x]; } return f; }
