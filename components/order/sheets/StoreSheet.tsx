'use client';
// Where & when: pickup or delivery, the delivery address, a store search (city, ZIP or name), the map, the stores with
// their ready times (Nearest, Busy, closed), and the time: ASAP, the next slots today, or a later day.
// The old openStore / renderStore / mountMap / syncMap; confirmStore, checkAddr and locate are in lib/order/dish/store.ts.
import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { S, D, STORE, LIVE, ZIPS, persist, nearest, sortedStores, dist, asapOK, slotsFor, nextSlot, fmtDay, fmtT } from '@/lib/order/engine';
import { emitUI, reduce } from '@/lib/order/ui';
import { type StoreSt, storePrep, confirmStore, locate, checkAddr } from '@/lib/order/dish/store';
import { esc, loadCSS, loadScript } from '@/lib/order/dish/util';
import { I } from '../bits';
import { addrText, type Addr } from '@/lib/order/account';
import { Head } from '../dish/parts';

// the store map: real Birmingham streets (Leaflet + OpenStreetMap tiles, warmed to the brand), loaded only when this sheet opens.
// Red pins are the seven stores; tap one to choose it; choosing from the list flies the map there. A production site would use a keyed map service.
// Leaflet 1.9.4 is served from this site (public/assets/leaflet) and fetched while the app starts (warmMap), so the map is
// there the moment the sheet opens; a picture of the same streets (storemap.webp) shows under it until the live tiles arrive
const LEAF = '/assets/leaflet/';
let leafReady: Promise<unknown> | null = null;
export const warmMap = () => {
  if (leafReady) return leafReady;
  // the street picture under the map loads alongside, without holding the map up
  const i = new Image(); i.setAttribute('fetchpriority', 'high'); i.src = '/assets/img/app/storemap.webp';
  return (leafReady = Promise.all([loadCSS(LEAF + 'leaflet.min.css', true), Lf() ? null : loadScript(LEAF + 'leaflet.min.js', true)]).catch(e => { leafReady = null; throw e; }));
};
let mapBusy = false;
const Lf = () => (window as any).L;
const hit = (st: any, q: string) => !q || (st.n + ' ' + st.a + ' ' + st.c).toLowerCase().includes(q);
const pinIcon = (st: any, sel: boolean) => Lf().divIcon({ className: 'lpin' + (sel ? ' sel' : ''), html: `<i></i>${sel ? `<b>${esc(st.n)}</b>` : ''}`, iconSize: [36, 44], iconAnchor: [18, 42] });
async function mountMap(SS: StoreSt) {
  if (SS.real || mapBusy) return; mapBusy = true;
  try { await warmMap(); } catch (e) { mapBusy = false; return; }   // offline: the drawn map stays
  mapBusy = false;
  if (SS.closed || !Lf()) return;
  SS.real = true; emitUI();
}
function makeMap(SS: StoreSt, el: HTMLElement) {
  const L = Lf();
  // on a touch screen one finger scrolls the sheet, not the map (pinch, the zoom buttons and tapping a pin still work)
  const touch = matchMedia('(pointer: coarse)').matches;
  const map = L.map(el, { zoomControl: true, scrollWheelZoom: false, dragging: !touch, attributionControl: true, zoomSnap: .5 });
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, className: 'osm-warm', attribution: '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>' }).addTo(map);
  map.attributionControl.setPrefix('<a href="https://leafletjs.com" target="_blank" rel="noopener">Leaflet</a>');
  map.on('click', () => map.scrollWheelZoom.enable());
  const markers: Record<string, any> = {};
  D.stores.forEach((st: any) => {
    const m = L.marker([st.lat, st.lon], { icon: pinIcon(st, st.id === SS.store), title: st.n, riseOnHover: true, keyboard: true }).addTo(map);
    m.on('click', () => { if (SS.closed) return; SS.store = st.id; emitUI(); requestAnimationFrame(() => { const r = document.querySelector(`#ss .store[data-id="${st.id}"]`); r && r.scrollIntoView({ block: 'nearest', behavior: reduce() ? 'auto' : 'smooth' }); }); });
    markers[st.id] = m;
  });
  SS.lmap = { el, map, markers, me: null, sel: null, q: undefined };
  syncMap(SS, true);
}
function syncMap(SS: StoreSt, first?: boolean) {
  const LM = SS.lmap; if (!LM) return;
  const L = Lf(), { map, markers } = LM, q = SS.q.trim().toLowerCase();
  D.stores.forEach((st: any) => { const m = markers[st.id]; m.setIcon(pinIcon(st, st.id === SS.store)); m.setOpacity(hit(st, q) ? 1 : .35); m.setZIndexOffset(st.id === SS.store ? 1000 : 0); });
  if (S.loc) { if (!LM.me) LM.me = L.marker([S.loc.lat, S.loc.lon], { icon: L.divIcon({ className: 'lme', html: '<i></i>', iconSize: [18, 18], iconAnchor: [9, 9] }), interactive: false, keyboard: false }).addTo(map); else LM.me.setLatLng([S.loc.lat, S.loc.lon]); }
  const sel = SS.store ? STORE[SS.store] : null, hits = D.stores.filter((st: any) => hit(st, q));
  if (first || LM.q !== q) frameMap(SS, (hits.length ? hits : D.stores), sel && hit(sel, q) ? sel : (hits[0] || null), !first);
  else if (sel && LM.sel !== SS.store) map.panInside([sel.lat, sel.lon], { paddingTopLeft: [24, PIN_UP], paddingBottomRight: [24, 8], animate: !reduce() });
  LM.sel = SS.store; LM.q = q;
}
// Below zoom 10.5 the seven pins sit on top of each other (Pelham, Highway 150 and Valleydale are a few miles apart), so a map
// too short to show them all at that zoom shows the chosen store and its neighbours instead; the − button still zooms out.
const MIN_Z = 10.5, PIN_UP = 76;   // PIN_UP: a chosen pin and its name stand this tall above the point
function frameMap(SS: StoreSt, list: any[], focus: any, animate: boolean) {
  const LM = SS.lmap!, L = Lf(), { map } = LM, h = LM.el.clientHeight, short = h < 200;
  const pts = list.map((st: any) => [st.lat, st.lon]); if (S.loc && !SS.q.trim()) pts.push([S.loc.lat, S.loc.lon]);
  const tl = [52, short ? PIN_UP - 30 : 48], br = [36, short ? 8 : 16], box = L.latLngBounds(pts);
  if (map.getBoundsZoom(box, false, L.point(tl[0] + br[0], tl[1] + br[1])) >= MIN_Z) { map.fitBounds(box, { paddingTopLeft: tl, paddingBottomRight: br, maxZoom: 13, animate }); return; }
  // centred on the chosen store (else the shopper, else the middle of the stores), low enough that its pin and name show above it
  const at = focus ? L.latLng(focus.lat, focus.lon) : S.loc ? L.latLng(S.loc.lat, S.loc.lon) : box.getCenter();
  map.setView(map.unproject(map.project(at, MIN_Z).subtract([0, Math.min(h / 2 - 8, 37)]), MIN_Z), MIN_Z, { animate });
}

export default function StoreSheet({ st }: { st: StoreSt }) { return st ? <Store SS={st} /> : null; }
function Store({ SS }: { SS: StoreSt }) {
  const qRef = useRef<HTMLInputElement>(null), mapEl = useRef<HTMLDivElement>(null);
  // S1: the street map opens with the sheet (its code is already loaded: warmMap in OrderApp)
  useEffect(() => {
    let t: any = 0;
    if (SS.focusWhen) t = setTimeout(() => { const w = document.getElementById('ss-when'); w && w.scrollIntoView({ block: 'center' }); }, 80);
    mountMap(SS);
    return () => { clearTimeout(t); if (SS.lmap) { try { SS.lmap.map.remove(); } catch (e) { /* */ } SS.lmap = null; } };
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!SS.real || !mapEl.current) return; if (!SS.lmap) makeMap(SS, mapEl.current); else { SS.lmap.map.invalidateSize(); syncMap(SS); } });

  const q = SS.q.trim().toLowerCase();
  const list = sortedStores().filter((s: any) => SS.mode !== 'delivery' || s.delivery !== false).filter((s: any) => hit(s, q));
  const la = D.stores.map((s: any) => s.lat), lo = D.stores.map((s: any) => s.lon), mx = [Math.min(...lo), Math.max(...lo)], my = [Math.min(...la), Math.max(...la)];
  const P = (lat: number, lon: number) => [8 + (lon - mx[0]) / (mx[1] - mx[0]) * 84, 30 + (my[1] - lat) / (my[1] - my[0]) * 62];
  // the store's own ready times: worked out as if that store and that mode were chosen already
  const as = <T,>(id: string | null, fn: () => T): T => { const sv = S.mode, ss = S.store; S.mode = SS.mode; S.store = id; try { return fn(); } finally { S.mode = sv; S.store = ss; } };
  const sOK = as(SS.store, () => ({ ok: asapOK(), sl: [0, 1, 2, 3, 4, 5, 6].map(slotsFor) }));
  const stat = (s: any) => { const x = as(s.id, () => ({ ok: asapOK(), first: nextSlot() })); return s.paused ? ['shut', 'Not taking online orders right now'] : x.ok ? ['ok', `${SS.mode === 'delivery' ? 'Delivery' : 'Pickup'} in ${storePrep(SS, s)}–${storePrep(SS, s) + 5} min`] : ['shut', `Closed now · opens ${x.first ? (fmtDay(x.first) === 'Today' ? '' : fmtDay(x.first) === 'Tomorrow' ? 'tomorrow ' : fmtDay(x.first) + ' ') + fmtT(x.first) : 'soon'}`]; };
  // closed right now: pick the first time the store can have it ready, so "Order ahead" works in one tap
  if (!sOK.ok && !SS.when && !SS.later) { if (sOK.sl[0][0]) SS.when = sOK.sl[0][0]; else { const d = sOK.sl.findIndex(l => l.length); if (d > 0) { SS.later = true; SS.day = d; SS.when = sOK.sl[d][0]; } } }
  // a later time: show the day it falls on (the sheet can open on a time chosen earlier, such as tomorrow 11:00 at night,
  // and the chosen store can change under it); a time this store cannot do moves to its first time that day, or its next open day
  if (SS.later) {
    const on = SS.when ? sOK.sl.findIndex(l => l.includes(SS.when)) : -1;
    if (on >= 0) SS.day = on;
    else {
      if (!(sOK.sl[SS.day] || []).length) { const d = sOK.sl.findIndex(l => l.length); SS.day = d >= 0 ? d : 0; }
      const ds = sOK.sl[SS.day] || []; SS.when = (sOK.ok ? ds[Math.min(ds.length - 1, 24)] : ds[0]) || null;
    }
  }
  const today = sOK.sl[0].slice(0, 5), daySlots = sOK.sl[SS.day] || [];
  const pins = D.stores.map((s: any, i: number) => { const [x, y] = P(s.lat, s.lon); return <button key={s.id} type="button" className={'mpin' + (s.id === SS.store ? ' sel' : '')} style={{ left: x + '%', top: y + '%', '--d': i * 50 + 'ms' } as CSSProperties} data-act="ss-store" data-id={s.id} aria-label={s.n} onClick={() => pick(s.id)}><i />{s.id === SS.store ? <b>{s.n}</b> : null}</button>; });
  let me: ReactNode = null; if (S.loc) { const [x, y] = P(S.loc.lat, S.loc.lon); if (x > -5 && x < 105 && y > -5 && y < 105) me = <span className="me" style={{ left: Math.min(96, Math.max(4, x)) + '%', top: Math.min(94, Math.max(6, y)) + '%' }} />; }
  const st = SS.store ? STORE[SS.store] : null, needAddr = SS.mode === 'delivery' && !SS.addr.trim(), checking = !!SS.checking;

  const set = (f: () => void) => { f(); emitUI(); };
  const pick = (id: string) => set(() => { SS.store = id; });
  // a signed-in customer's saved addresses: one tap fills the address (the default one is there already)
  const saved: Addr[] = (S.profile && S.profile.addresses) || [], pickAddr = (a: Addr) => set(() => { SS.addr = addrText(a); SS.addrId = a.id; SS.addrNote = a.notes || ''; SS.err = ''; SS.checking = ''; });
  const mode = (m: string) => {
    const def = saved.find(a => a.isDefault);
    set(() => { SS.mode = m; SS.err = ''; SS.errRetry = false; if (m === 'delivery') { SS.q = ''; if (!SS.addr.trim() && def) { SS.addr = addrText(def); SS.addrId = def.id; SS.addrNote = def.notes || ''; } } });
    if (m === 'delivery' && !SS.addr.trim()) setTimeout(() => { const a = document.getElementById('ss-addr'); a && a.focus(); }, 50);
  };
  const onQ = (v: string) => {
    SS.q = v; const z = v.trim();
    if (/^\d{5}$/.test(z)) { const c = (ZIPS as any)[z]; if (c) { S.loc = { lat: c[0], lon: c[1] }; S.locFrom = 'zip'; S.locZip = z; persist(); SS.q = ''; SS.store = nearest(); emitUI(); qRef.current?.blur(); return; } }
    emitUI();
  };
  const mapBox = (SS.real ? <div key="real" ref={mapEl} className="smap real" aria-label="Map of the seven Sanpeggio’s stores" />
        : <div key="drawn" className="smap" id="smap-slot" aria-hidden="false"><svg viewBox="0 0 360 180" preserveAspectRatio="none" aria-hidden="true"><path d="M-10 40 C 80 70, 150 60, 200 110 S 300 150, 370 130" stroke="#fff" strokeWidth="9" fill="none" /><path d="M40 -10 C 70 60, 120 120, 110 200" stroke="#fff" strokeWidth="7" fill="none" /><path d="M230 -10 C 220 60, 260 120, 250 200" stroke="#fff" strokeWidth="7" fill="none" /><path d="M-10 150 C 90 130, 180 170, 370 60" stroke="#fff" strokeWidth="5" fill="none" opacity=".8" /></svg>{pins}{me}</div>);
  return <>
    <Head t={SS.first ? 'Choose your store' : 'Where & when?'} k={SS.first ? 'Welcome to Sanpeggio’s' : ''} />
    <div className="sh-body" id="ss">
      {SS.msg ? <p className="note" style={{ marginBottom: 12 }}><I n="store" /><span>{SS.msg}</span></p> : null}
      {SS.first && !S.loc ? <><button className="btn line near-btn" type="button" data-act="locate" onClick={() => locate()}><I n="loc" />Find the nearest store</button><p className="lede near-or">or type your ZIP code below. Prices, deals and ready times are set by each store.</p></>
        : SS.first && S.loc ? <p className="lede near-or">{S.locFrom === 'zip' ? `Nearest to ${S.locZip}` : 'Nearest to you'} is at the top. Prices, deals and ready times are set by each store.</p> : null}
      <div className="seg" role="radiogroup" aria-label="Pickup or delivery" style={{ '--at': SS.mode === 'delivery' ? 1 : 0 } as CSSProperties}><button type="button" role="radio" aria-checked={SS.mode === 'pickup'} data-act="ss-mode" data-mode="pickup" onClick={() => mode('pickup')}><I n="box" />Pickup</button><button type="button" role="radio" aria-checked={SS.mode === 'delivery'} data-act="ss-mode" data-mode="delivery" onClick={() => mode('delivery')}><I n="moto" />Delivery</button></div>
      {SS.mode === 'delivery' ? <><label className="field" style={{ marginTop: 12 }}><span>Deliver to</span><input id="ss-addr" autoComplete="street-address" placeholder="House number, street, city" value={SS.addr} onChange={e => set(() => { SS.addr = e.target.value; SS.addrId = ''; SS.addrNote = ''; SS.err = ''; SS.checking = ''; })} /></label>{saved.length ? <div className="chips ss-saved" role="group" aria-label="Your saved addresses">{saved.map(a => <button key={a.id} type="button" className="chip" aria-pressed={SS.addrId === a.id} data-act="ss-saved" onClick={() => pickAddr(a)}><I n="pin" />{a.label}</button>)}</div> : null}{SS.err ? <p className="addr-err" role="alert">{SS.err}{SS.errRetry ? <> <button type="button" className="link" data-act="ss-retry" onClick={() => checkAddr(SS)}>Try again</button></> : null}{SS.errPick ? <> <button type="button" className="link" data-act="ss-mode" data-mode="pickup" onClick={() => mode('pickup')}>Pick up instead</button></> : null}</p> : null}</> : null}
      {SS.mode === 'delivery' ? null : <div className="search-row"><input id="ss-q" ref={qRef} type="search" placeholder="City, ZIP or store" aria-label="Find a store by city, ZIP or name" value={SS.q} onChange={e => onQ(e.target.value)} />{SS.first && !S.loc ? null : <button className={'locate' + (SS.busy ? ' busy' : '')} type="button" data-act="locate" aria-label="Use my location" onClick={() => locate()}><I n="loc" /></button>}</div>}
      {/* the map stays in view while the stores scroll under it (phones), and moves to the store chosen */}
      <div className="smap-pin">{mapBox}</div>
      <p className="k ss-from" style={{ margin: '16px 0 8px' }}>{SS.mode === 'delivery' ? 'Delivering from' : 'Pick up from'}</p>
      <div className="stores" role="radiogroup" aria-label="Stores">{list.length ? list.map((s: any) => { const d = dist(s), [sc, stx] = stat(s); return <button key={s.id} type="button" className="store" role="radio" aria-checked={s.id === SS.store} data-act="ss-store" data-id={s.id} onClick={() => pick(s.id)}><span className="radio" /><span className="grow"><b>{s.n}{S.loc && s.id === nearest() ? <> <em className="near-tag">Nearest</em></> : null}{s.busy && s.busyMin > s.prep ? <> <em className="near-tag busy-tag">Busy</em></> : null}</b><small>{s.a}, {s.c.split(',')[0]}</small><small className={sc}>{stx}</small></span>{d != null ? <span className="mi">{d.toFixed(1)} mi</span> : null}</button>; })
        : <p className="note">No store matches that. Try a city such as Hoover, Pelham or Birmingham.</p>}</div>
      <p className="k" id="ss-when" style={{ margin: '18px 0 8px' }}>When</p>
      <div className="slots" role="radiogroup" aria-label="Time">
        <button type="button" className="chip" role="radio" aria-checked={!SS.later && !SS.when && sOK.ok} data-act="ss-when" data-t="asap" disabled={!sOK.ok} onClick={() => set(() => { SS.later = false; SS.when = null; })}>ASAP{sOK.ok ? '' : ' · closed'}</button>
        {today.map(t => <button key={t} type="button" className="chip" role="radio" aria-checked={SS.when === t && !SS.later} data-act="ss-when" data-t={t} onClick={() => set(() => { SS.later = false; SS.when = t; })}>{fmtT(t)}</button>)}
        <button type="button" className="chip" role="radio" aria-checked={SS.later} data-act="ss-later" onClick={() => set(() => { SS.later = true; SS.when = null; SS.day = Math.max(0, sOK.sl.findIndex(l => l.length)); })}>Later…</button>
      </div>
      {SS.later ? <><div className="two" style={{ marginTop: 10 }}><label className="field"><span>Day</span><select id="ss-day" value={SS.day} onChange={e => set(() => { SS.day = +e.target.value; const l = sOK.sl[SS.day] || []; SS.when = (sOK.ok ? l[Math.min(l.length - 1, 24)] : l[0]) || null; })}>{sOK.sl.map((l, i) => l.length ? <option key={i} value={i}>{fmtDay(Date.now() + i * 864e5)}</option> : null)}</select></label><label className="field"><span>Time</span><select id="ss-time" value={SS.when ?? ''} onChange={e => set(() => { SS.when = +e.target.value; })}>{daySlots.map(t => <option key={t} value={t}>{fmtT(t)}</option>)}</select></label></div><p className="lede" style={{ padding: '8px 0 0', margin: 0 }}>Order up to 7 days ahead.</p></> : null}
      <p className="lede" style={{ padding: '12px 0 0', margin: 0 }}>Times are Birmingham time. Ordering hours and pickup times are each store’s own, as on its Toast ordering site.</p>
    </div>
    <div className="sh-foot"><button className="btn" type="button" data-act="ss-ok" id="ss-ok" disabled={checking || !st || st.paused || needAddr || (!sOK.ok && !SS.when)} onClick={() => confirmStore(SS)}>
      {checking ? 'Checking the address…' : !st ? 'Choose a store' : needAddr ? 'Add your delivery address' : !sOK.ok && SS.when ? <>Order ahead from {st.n} <I n="right" /></> : <>{SS.mode === 'delivery' ? 'Deliver from' : 'Order from'} {st.n} <I n="right" /></>}
    </button></div>
  </>;
}
