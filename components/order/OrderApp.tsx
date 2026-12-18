'use client';
// The ordering app. The server draws the first screen with the CMS content (so the menu shows at once); in the browser
// it then reads the saved bag, store and orders, and runs every screen without loading a new page.
import { useEffect, useRef, useState } from 'react';
import {
  initEngine, loadState, initSource, S, D, STORE, DEAL, addLine, persist, track, SRC, linkDeal, keepCode, ITEM, bagDay, totals, P, fromPath, subscribe, lsrc, img,
} from '@/lib/order/engine';
import { bagSugg } from './bag/BagBody';
import { ui, useApp, routeOf, setRoute, setRouteHook, onPopForSheet, go, toast, emitUI, reduce, sheetOpen, toastAge, hideToast, type Route } from '@/lib/order/ui';
import { afterSplash, crew } from '@/lib/order/fx';
import { startCrew } from '@/lib/order/crew';
import { openStore, openDeal, dealCfg, dealNeeds, locateIfAllowed } from '@/lib/order/dish-actions';
import { openBag } from '@/lib/order/bag-actions';
import { fixProfile, refreshMe } from '@/lib/order/account';
import { warmMap } from './sheets/StoreSheet';
import Sprite from './Sprite';
import { Header, Tabs, Rail, Pane, Toast } from './Frame';
import SheetHost from './SheetHost';
import NetBar from './NetBar';
import { VIEW } from './views';

let started = false;
// the photos at the top of the bag, kept on this phone so a later visit straight to the bag or checkout can start
// fetching them before the app's code has arrived (the early script in app/(order)/layout.tsx)
let lastPics = '';
function keepBagPics() {
  try {
    const u = [...S.cart.slice(0, 3).map(lsrc), ...bagSugg().map(id => ITEM[id] && img(ITEM[id].img))].filter(Boolean);
    const v = JSON.stringify(u); if (v !== lastPics) { lastPics = v; localStorage.setItem('sp:pics', v); }
  } catch (e) { /* only a head start */ }
}

export default function OrderApp({ cms, path }: { cms: any; path: string }) {
  // the menu and the first screen, the same on the server and in the browser's first drawing
  useState(() => { initEngine(cms); if (!ui.mounted) ui.route = routeOf(path); return 0; });
  useApp();
  const viewRef = useRef<HTMLElement>(null);
  const [, setTick] = useState(0);

  useEffect(() => {
    if (started) return; started = true;
    initSource(); loadState(); fixProfile(); refreshMe();
    const qs = new URLSearchParams(location.search);
    // an old style link (#menu, #bag, #order/1042) becomes the screen's address
    const h = location.hash.slice(1);
    if (h && /^(menu|deals|bag|checkout|order|orders|more|build|search|account)\b/.test(h)) history.replaceState(null, '', P(h) + location.search);
    // M1: a link can set the store, pickup or delivery and a deal: /order?store=chelsea&type=delivery&deal=family-night
    if (qs.get('store') && STORE[qs.get('store')!] && !STORE[qs.get('store')!].off) { S.store = qs.get('store'); S.storeAt = Date.now(); }
    const ty = qs.get('type') || qs.get('mode'); if (ty && S.store) S.mode = /deliver/.test(ty) && STORE[S.store].delivery !== false ? 'delivery' : 'pickup';
    const ld = linkDeal(qs.get('deal'));
    if (qs.get('deal') && !ld && D.deals[0]) setTimeout(() => toast({ t: 'That deal has ended', s: `This week: ${D.deals[0].title}`, acts: [['See deals', () => go('deals')]], ms: 7000 }), 1400);
    if (ld && S.store) { if (ld.dine) setTimeout(() => openDeal(ld.id), 1200); else if (ld.promo) { if (ld.code) keepCode(ld.code); } else if (!S.cart.some((l: any) => l.kind === 'deal' && l.id === ld.id)) { if (dealNeeds(ld, dealCfg(ld.id))) setTimeout(() => openDeal(ld.id), 1200); else addLine({ kind: 'deal', id: ld.id, cfg: dealCfg(ld.id), qty: 1 }); } }
    if (qs.get('store') || ty || qs.get('deal')) { persist(); const keep = [...qs].filter(([k]) => /^utm_|^gclid$|^fbclid$/.test(k)); history.replaceState(null, '', location.pathname + (keep.length ? '?' + new URLSearchParams(keep) : '')); }
    keepBagPics(); subscribe(keepBagPics);   // for the life of the page
    ui.mounted = true; ui.route = routeOf(location.pathname); emitUI();
    (window as any).SP_READY = 1; document.dispatchEvent(new Event('sp:app-ready'));   // the opening splash can leave now
    try { if (!sessionStorage.getItem('sp:ss')) { sessionStorage.setItem('sp:ss', '1'); track('session_start', { landing: SRC.landing || location.pathname, returning: S.orders.length > 0, signed_in: !!S.profile }); } } catch (e) { /* */ }
    // a phone that already allows location finds the nearest store at once
    if (!S.store) locateIfAllowed();
    // a first visit opens the store sheet straight away, so its map is fetched first, ahead of the menu photos
    if (!S.store) warmMap().catch(() => {});
    // B3: a first visit chooses its store before anything else; C8: a bag from an earlier day says so once per visit
    if (!S.store) afterSplash(() => { if (!S.store && !sheetOpen() && ui.route.name === 'menu') openStore({ first: true }); }, 120);
    else if (bagDay()) afterSplash(() => {
      if (!bagDay() || sheetOpen() || !['menu', 'deals'].includes(ui.route.name)) return;
      try { if (sessionStorage.getItem('sp:bag-old')) return; sessionStorage.setItem('sp:bag-old', '1'); } catch (e) { /* */ }
      const t = totals(); toast({ t: `Your bag from ${bagDay()} is still here`, s: `${t.count} item${t.count > 1 ? 's' : ''} · checked against today’s menu and prices`, acts: [['View bag', openBag]], ms: 6500 });
    }, 900);
    // the chefs, once the page is quiet and the food photos on screen are in (their drawings must not slow those down on a weak connection)
    const go2 = () => { try { startCrew(); } catch (e) { /* only decoration */ } try { warmMap().catch(() => {}); } catch (e) { /* the map loads when the sheet opens */ } };
    const idle = () => { const ric = (window as any).requestIdleCallback; if (ric) ric(go2, { timeout: 2000 }); else setTimeout(go2, 900); };
    const onScreen = (i: HTMLImageElement) => { const r = i.getBoundingClientRect(); return r.width > 0 && r.bottom > 0 && r.top < innerHeight; };
    const photosIn = () => requestAnimationFrame(() => {
      const wait = [...document.images].filter(i => !i.complete && onScreen(i)).map(i => new Promise(r => { i.addEventListener('load', r, { once: true }); i.addEventListener('error', r, { once: true }); }));
      Promise.race([Promise.all(wait), new Promise(r => setTimeout(r, 4000))]).then(idle);
    });
    if (document.readyState === 'complete') photosIn(); else addEventListener('load', photosIn, { once: true });
  }, []);

  // the browser's Back and Forward, links to the app's own screens, another tab changing the bag
  useEffect(() => {
    const pop = () => { if (onPopForSheet()) return; setRoute(routeOf(location.pathname)); };
    const click = (e: MouseEvent) => {
      const a = (e.target as Element).closest('a[href^="/order"]') as HTMLAnchorElement | null;
      if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target === '_blank') return;
      const u = new URL(a.href, location.href); if (u.origin !== location.origin) return;
      const [n, x] = fromPath(u.pathname);
      if (n === 'menu' && x && ui.route.name === 'menu') { e.preventDefault(); const s = document.getElementById('c-' + x); s && s.scrollIntoView({ behavior: reduce() ? 'auto' : 'smooth' }); history.replaceState(null, '', u.pathname); return; }
      e.preventDefault(); if (location.pathname !== u.pathname) history.pushState(null, '', u.pathname); setRoute(routeOf(u.pathname));
    };
    const storage = (e: StorageEvent) => { if (e.key === 'sp-app') { loadState(); fixProfile(); } };
    addEventListener('popstate', pop); document.addEventListener('click', click); addEventListener('storage', storage);
    // a new screen: scroll to the top (or keep the place), put focus on it for screen readers, hush the chefs
    setRouteHook((r: Route, keep: boolean) => {
      crew('hush'); if (toastAge() > 900) hideToast();
      const y = scrollY; setTick(t => t + 1);
      requestAnimationFrame(() => { if (keep) scrollTo({ top: y }); else if (!(r.name === 'menu' && r.arg)) scrollTo({ top: 0 }); if (ui.prev !== r.name) viewRef.current?.focus({ preventScroll: true }); });
    });
    return () => { removeEventListener('popstate', pop); document.removeEventListener('click', click); removeEventListener('storage', storage); };
  }, []);

  // blocks marked .fx fade in as they scroll into view (after every drawing, new blocks join)
  const fxIO = useRef<IntersectionObserver | null>(null);
  useEffect(() => {
    if (!fxIO.current && 'IntersectionObserver' in window) fxIO.current = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); fxIO.current!.unobserve(e.target); } }), { rootMargin: '0px 0px -6% 0px' });
    document.querySelectorAll('.fx:not(.in)').forEach(el => fxIO.current ? fxIO.current.observe(el) : el.classList.add('in'));
  });
  // classes the CSS reads: which screen, whether a store is chosen
  useEffect(() => { document.body.dataset.view = ui.route.name; document.documentElement.classList.toggle('has-store', !!(ui.mounted && S.store)); });

  const View = VIEW[ui.route.name] || VIEW.menu;
  return <>
    <Sprite />
    <a className="skip" href="#view">Skip to the menu</a>
    <Header />
    <div className="shell">
      <Rail />
      <main id="view" tabIndex={-1} ref={viewRef}>
        <View key={ui.route.name + '/' + (ui.route.name === 'menu' ? '' : ui.route.arg || '')} arg={ui.route.arg} />
      </main>
      <Pane />
    </div>
    <Tabs />
    <SheetHost />
    <Toast />
    <NetBar />
  </>;
}
export { ITEM, DEAL };
