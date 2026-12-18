// Reads the content store (Sanity) and gives it one tidy shape. Used by the ordering app, the website pages, /api/content
// and the admin. Falls back to the copy built into the site (content.json), so a page is never blank.
import BUILT_IN_JSON from './content.json';
import { QUERY } from './query';

export const PROJECT = '2d40mtza';
export const API = 'v2025-02-19';
export const dataset = () => process.env.SANITY_DATASET || 'production';
export { QUERY };

export type Content = Record<string, any> & {
  settings: Record<string, any>; builder: Record<string, any>; catering: Record<string, any>;
  categories: any[]; dishes: any[]; toppings: any[]; deals: any[]; stores: any[]; stock: any[]; groups: any[]; dealSetup: any;
  pages: Record<string, { title: string; description: string; hidden: boolean; texts: Record<string, string>; images: Record<string, string> }>;
  version: string;
};
export const BUILT_IN = BUILT_IN_JSON as unknown as Content;

// takes the store's own bookkeeping (_id, _type, _key …) out, and empty pictures
function tidy(v: any): any {
  if (Array.isArray(v)) return v.map(tidy);
  if (v && typeof v === 'object') {
    const o: Record<string, any> = {};
    for (const k of Object.keys(v)) if (k[0] !== '_') o[k] = tidy(v[k]);
    if ('url' in o && 'asset' in o && 'opaque' in o && !o.url) return null;
    return o;
  }
  return v;
}

export function shape(r: any): Content {
  const c = tidy(r || {});
  const out: any = {};
  for (const k of ['settings', 'builder', 'catering']) out[k] = { ...BUILT_IN[k], ...(c[k] || {}) };
  for (const k of ['categories', 'dishes', 'toppings', 'deals', 'stores']) out[k] = c[k] && c[k].length ? c[k] : BUILT_IN[k];
  out.pages = {};
  // pages come from the store as a list; the built-in copy already has them by key
  if (c.pages && !Array.isArray(c.pages)) out.pages = c.pages;
  for (const p of Array.isArray(c.pages) ? c.pages : []) {
    if (!p.key) continue;
    out.pages[p.key] = {
      title: p.title || '', description: p.description || '', hidden: !!p.hidden,
      texts: Object.fromEntries((p.texts || []).filter((x: any) => x.k && x.v).map((x: any) => [x.k, x.v])),
      images: Object.fromEntries((p.images || []).filter((x: any) => x.k && x.url).map((x: any) => [x.k, x.url])),
    };
  }
  out.stock = Array.isArray(c.stock) ? c.stock : [];   // each store's own stock (lib/cms/stock.ts)
  out.groups = Array.isArray(c.groups) ? c.groups : [];   // shared option groups (toppings, dips, sauces …) that dishes use
  out.dealSetup = c.dealSetup || null;   // the owner's own deal types and deal picks
  out.version = c.version || '';
  return out as Content;
}

type LoadOpts = { token?: string; wait?: number; fresh?: boolean; revalidate?: number | false };

// straight from the store so an edit shows quickly; if that fails, Sanity's own cached copy
export async function load(o: LoadOpts = {}): Promise<Content> {
  try { return await ask('api', o); } catch (e) { if (o.fresh) throw e; return ask('apicdn', o); }
}
async function ask(host: string, { token = '', wait = 6000, revalidate = 10 }: LoadOpts = {}): Promise<Content> {
  const ac = new AbortController();
  const tm = setTimeout(() => ac.abort(), wait);
  try {
    const url = `https://${PROJECT}.${host}.sanity.io/${API}/data/query/${dataset()}?perspective=published&query=${encodeURIComponent(QUERY)}`;
    const init: RequestInit & { next?: { revalidate: number | false } } = { signal: ac.signal, headers: token ? { authorization: `Bearer ${token}` } : {} };
    // the admin (with its token) and the local dev server always read fresh; built pages keep a copy for `revalidate` seconds
    if (token || (process.env.CMS_FRESH && process.env.NODE_ENV === 'development')) init.cache = 'no-store'; else init.next = { revalidate };
    const r = await fetch(url, init);
    if (!r.ok) throw new Error('store ' + r.status);
    return shape((await r.json()).result);
  } finally { clearTimeout(tm); }
}

// the copy built into the site, used when the store cannot be reached (a fresh copy each time, so nothing changes it)
export const builtIn = (): Content => JSON.parse(JSON.stringify(BUILT_IN));

// for pages: the content, or the built-in copy when the store cannot be reached
export async function content(): Promise<Content> {
  try { return await load({ wait: 4000 }); } catch (e) { console.error('content', (e as Error).message); return builtIn(); }
}
