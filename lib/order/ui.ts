// What is on screen: the current screen (route), the open sheet, the toast, and small screen-only flags.
// The screens re-draw when this or the state in engine.ts changes (useApp()).
import { useSyncExternalStore } from 'react';
import { subscribe as subEngine, getVersion as engineVersion, P, fromPath } from './engine';

export type Route = { name: string; arg?: string };
export type SheetOpts = { full?: boolean; cls?: string; label?: string; focus?: string; onClose?: () => void };
export type Sheet = { kind: string; props: any; opts: SheetOpts; key: number } | null;
export type ToastAct = [string, () => void];
export type Toast = { t: string; s?: string; img?: string | null; acts?: ToastAct[]; ms?: number; top?: boolean; key: number } | null;

export const VIEWS = ['menu', 'deals', 'bag', 'checkout', 'order', 'confirmed', 'orders', 'more', 'build', 'search', 'account'];
export const ui: { route: Route; prev: string; sheet: Sheet; toast: Toast; toastOn: boolean; mounted: boolean; diet: string; bagSheet: boolean } =
  { route: { name: 'menu' }, prev: '', sheet: null, toast: null, toastOn: false, mounted: false, diet: '', bagSheet: false };

let version = 0; const subs = new Set<() => void>();
export const subscribeUI = (fn: () => void) => { subs.add(fn); return () => { subs.delete(fn); }; };
export const emitUI = () => { version++; subs.forEach(f => f()); };
const both = (fn: () => void) => { const a = subEngine(fn), b = subscribeUI(fn); return () => { a(); b(); }; };
let combined = 0, lastE = -1, lastU = -1;
const snap = () => { const e = engineVersion(); if (e !== lastE || version !== lastU) { lastE = e; lastU = version; combined++; } return combined; };
// every screen component calls this to re-draw when anything changes
export function useApp() { return useSyncExternalStore(both, snap, () => 0); }

export const browser = typeof window !== 'undefined';
export const reduce = () => browser && matchMedia('(prefers-reduced-motion: reduce)').matches;
export const isWide = () => browser && matchMedia('(min-width: 1024px)').matches;

// ------------------------------------------------------------------ screens and addresses (/order, /order/bag, /order/track/1042 …)
export function routeOf(path: string): Route { const [name, arg] = fromPath(path); return { name: VIEWS.includes(name) ? name : 'menu', arg }; }
type GoHook = (r: Route, keepScroll: boolean) => void;
let onRoute: GoHook | null = null;
export const setRouteHook = (f: GoHook) => { onRoute = f; };
export function setRoute(r: Route, keepScroll = false) { ui.prev = ui.route.name; ui.route = r; if (ui.sheet) closeSheet('nav'); emitUI(); if (onRoute) onRoute(r, keepScroll); }
export function go(h: string) { const u = P(h); if (location.pathname !== u || location.hash) history.pushState(null, '', u); setRoute(routeOf(u)); }
// draw the current screen again (after a change that the screen does not follow by itself)
export const redraw = () => emitUI();

// ------------------------------------------------------------------ sheet (the panel that slides up)
let sheetKey = 0; let histOn = false, skipPop = false;
export function openSheet(kind: string, props: any = {}, opts: SheetOpts = {}) {
  if (ui.sheet && ui.sheet.opts.onClose) { const f = ui.sheet.opts.onClose; ui.sheet.opts.onClose = undefined; f(); }
  hideToast();
  if (opts.full && !histOn) { try { history.pushState({ sheet: 1 }, ''); histOn = true; } catch (e) { /* the sheet works without it */ } }
  ui.sheet = { kind, props, opts, key: ++sheetKey }; emitUI();
}
export function closeSheet(how?: 'pop' | 'nav') {
  if (!ui.sheet) return;
  if (histOn) { histOn = false; if (how === 'nav') { try { history.replaceState(null, ''); } catch (e) { /* */ } } else if (how !== 'pop') { skipPop = true; history.back(); } }
  const done = ui.sheet.opts.onClose; ui.sheet = null; emitUI(); if (done) done();
}
// the browser's Back closes a full-screen sheet first
export function onPopForSheet(): boolean { if (skipPop) { skipPop = false; return true; } if (histOn) { histOn = false; closeSheet('pop'); return true; } return false; }
export const sheetOpen = () => !!ui.sheet;

// ------------------------------------------------------------------ toast
let toastT: any = 0, toastAt = 0, toastKey = 0;
export function toast(o: Omit<NonNullable<Toast>, 'key'>) {
  clearTimeout(toastT); toastAt = Date.now();
  ui.toast = { ...o, top: !!o.top || ['bag', 'checkout'].includes(ui.route.name), key: ++toastKey }; ui.toastOn = true; emitUI();
  toastT = setTimeout(hideToast, o.ms || 4200);
}
export function hideToast() { if (!ui.toastOn) return; ui.toastOn = false; emitUI(); }
export const toastAge = () => Date.now() - toastAt;
