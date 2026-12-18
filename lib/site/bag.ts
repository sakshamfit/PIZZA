// The brand pages share the ordering app's bag: the same localStorage key ("sp-app") and the same lines, priced by the
// app's own engine (lib/order/engine.ts, loaded only once the bag has something in it), so the header pill and the phone
// tab bar show the same total as the app's bag button, bag and checkout; "add to bag" on the Menu page and the builder
// puts a line in, flies the picture to the bag and says so.
import { crew } from './crew';
import { reduced } from './scope';
import { APP } from './links';

const KEY = 'sp-app';
export type Line = { kind: string; id: string; n?: string; unit?: number; img?: string; cfg?: any; qty?: number; free?: boolean; uid?: string };
export type Totals = { count: number; sub: number; total: number };

let eng: Promise<any> | null = null;
// the ordering app's engine, with the owner's menu and prices from /api/content
const getEngine = () => eng || (eng = (async () => {
  const E = await import('@/lib/order/engine');
  let c = null;
  try { const r = await fetch('/api/content'); if (r.ok) c = await r.json(); } catch { /* the built-in menu */ }
  E.initEngine(c); return E;
})());
// the ordering app's menu (D)
export const getSP = async () => (await getEngine()).D;

export const load = (): { cart?: Line[]; store?: string } => { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch { return {}; } };
const save = (s: object) => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* private mode */ } };
export const money = (n: number) => '$' + (Math.round(n * 100) / 100).toFixed(2);

export async function totals(): Promise<Totals> {
  const c = load().cart || [];
  if (!c.length) return { count: 0, sub: 0, total: 0 };
  const E = await getEngine(); E.loadState(); const t = E.totals();
  return { count: t.count, sub: t.sub, total: t.total };
}
export const bagHref = (t: Totals) => (t.count ? APP.bag : APP.menu);

// who shows the total (header pill, tab bar) and the "added" note
const watchers = new Set<() => void>();
export function watch(fn: () => void) {
  watchers.add(fn);
  const st = (e: StorageEvent) => { if (e.key === KEY) fn(); };
  addEventListener('storage', st);
  return () => { watchers.delete(fn); removeEventListener('storage', st); };
}
type Note = { title: string; sub: string };
const noters = new Set<(n: Note) => void>();
export function onAdded(fn: (n: Note) => void) { noters.add(fn); return () => { noters.delete(fn); }; }

function fly(from: Element | null | undefined, src: string) {
  const bar = document.querySelector('.abar'), pill = document.querySelector('.bar-cta .pill-cream');
  const tgt = bar && getComputedStyle(bar).display !== 'none' ? bar.querySelector('.abar-bag') : pill;
  if (!from || !tgt || reduced()) return;
  const r = from.getBoundingClientRect(), t = tgt.getBoundingClientRect(), s = Math.min(Math.max(r.width, 60), 180);
  const im = new Image(); im.src = src; im.alt = ''; im.className = 'abar-fly';
  Object.assign(im.style, { width: s + 'px', height: s + 'px', left: r.left + r.width / 2 - s / 2 + 'px', top: r.top + r.height / 2 - s / 2 + 'px' });
  document.body.append(im);
  const dx = t.left + t.width / 2 - (r.left + r.width / 2), dy = t.top + t.height / 2 - (r.top + r.height / 2);
  im.animate([{ transform: 'none' }, { offset: .5, transform: `translate(${dx * .45}px, ${Math.min(dy * .35, 0) - 90}px) scale(.6) rotate(180deg)` }, { transform: `translate(${dx}px, ${dy}px) scale(.15) rotate(340deg)`, opacity: .6 }], { duration: 760, easing: 'cubic-bezier(.45,0,.55,1)' })
    .onfinish = () => { im.remove(); tgt.animate([{ transform: 'scale(1.12)' }, { transform: 'none' }], { duration: 380, easing: 'ease-out' }); };
}

export async function add(line: Line, from?: Element | null, label?: string) {
  const s = load(); s.cart = s.cart || [];
  const sig = (l: Line) => l.kind + '|' + l.id + '|' + JSON.stringify(l.cfg || {}) + (l.kind === 'fixed' ? l.n + String(l.unit) : '');
  const ex = s.cart.find(l => sig(l) === sig(line) && !l.free);
  if (ex) ex.qty = (ex.qty || 1) + 1; else s.cart.push({ ...line, qty: 1, uid: Math.random().toString(36).slice(2, 9) });
  save(s); watchers.forEach(f => f());
  let name = label || line.n;
  if (line.kind === 'fixed') fly(from, line.img || '');
  else { const D = await getSP(); fly(from, D.pic((D.ITEM[line.id] || {}).img || 'cheese')); name = name || (D.ITEM[line.id] || {}).n; }
  noters.forEach(f => f({ title: `Added: ${name}`, sub: s.store ? '' : 'Pick your store when you check out' }));
  setTimeout(() => { const c = crew(); if (c) c.added(line.id, name); }, 450);
}
