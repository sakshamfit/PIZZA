// The store and time sheet's rules (the old SS object): find the phone's location, check a delivery address,
// and confirm the choice (the bag is checked again when the store changes).
import {
  S, D, R, ITEM, STORE, persist, nearest, asapOK, nextSlot, track, liveOrders, whenTxt, soldLines, miles, prepOf, RECHECK, setRecheck, outLine,
} from '../engine';
import { ui, closeSheet, toast, emitUI } from '../ui';
import { openBag } from '../bag-actions';

export type StoreSt = {
  first: boolean; mode: string; store: string | null; addr: string; when: number | null; q: string; day: number; later: boolean;
  then: (() => void) | null; msg: string; err: string; errPick: boolean; errRetry?: boolean; focusWhen?: boolean; closed?: boolean; busy?: boolean; checking?: string; miles?: number;
  real?: boolean; lmap?: any; addrId?: string; addrNote?: string;   // a saved address picked here; its driver note fills the drop-off note
};
// the store sheet that is open, if any
export const openSS = (): StoreSt | null => ui.sheet && ui.sheet.kind === 'store' ? ui.sheet.props.st : null;
export const storePrep = (SS: StoreSt, st: any) => prepOf(st) + (SS.mode === 'delivery' ? R.deliveryExtra : 0);

export function locate(cb?: () => void) {
  if (!navigator.geolocation) { toast({ t: 'Location isn’t available', s: 'Search by city or ZIP instead.' }); return; }
  const SS0 = openSS(); if (SS0) { SS0.busy = true; emitUI(); }
  navigator.geolocation.getCurrentPosition(p => {
    S.loc = { lat: +p.coords.latitude.toFixed(3), lon: +p.coords.longitude.toFixed(3) }; S.locFrom = 'gps'; persist();
    const SS = openSS(); if (SS) { SS.busy = false; SS.store = nearest(); } emitUI(); cb && cb();
  }, () => { const SS = openSS(); if (SS) { SS.busy = false; emitUI(); } toast({ t: 'Location is off', s: 'Search by city, ZIP or store name instead.' }); }, { timeout: 9000, maximumAge: 6e5 });
}

// a delivery address is looked up first: there has to be such an address, inside the delivery distance of a kitchen;
// the nearest kitchen that delivers is the one that cooks it
// addresses already found on this phone are not looked up again
const GEO = 'sp:geo', geoKey = (q: string) => q.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const geoGet = (q: string) => { try { return (JSON.parse(localStorage.getItem(GEO) || '{}') || {})[geoKey(q)] || null; } catch (e) { return null; } };
const geoPut = (q: string, r: any) => { try { const m = JSON.parse(localStorage.getItem(GEO) || '{}') || {}; m[geoKey(q)] = { address: r.address, lat: r.lat, lon: r.lon, t: Date.now() }; const ks = Object.keys(m).sort((a, b) => m[b].t - m[a].t); ks.slice(25).forEach(k => delete m[k]); localStorage.setItem(GEO, JSON.stringify(m)); } catch (e) { /* only a head start */ } };
export async function checkAddr(SS: StoreSt) {
  const q = SS.addr.trim(); SS.checking = q; SS.err = ''; SS.errRetry = false; emitUI();
  let r: any = geoGet(q); if (r) r = { ok: true, ...r };
  if (!r) {   // the address finder gets 5 seconds at most
    const ac = new AbortController(), tm = setTimeout(() => ac.abort(), 5000);
    try { r = await (await fetch('/api/geo?q=' + encodeURIComponent(q), { signal: ac.signal })).json(); } catch (e) { r = { ok: false, down: true }; } finally { clearTimeout(tm); }
    if (r && r.ok) geoPut(q, r);
  }
  if (SS.checking === q) SS.checking = '';
  if (SS.closed || SS.mode !== 'delivery' || SS.addr.trim() !== q) { emitUI(); return; }
  if (r.down) { SS.err = 'We couldn’t check that address just now. Please try again.'; SS.errRetry = true; SS.errPick = true; emitUI(); return; }
  if (!r.ok) { SS.err = 'We could not find that address. Add the house number, the street and the city.'; SS.errPick = false; emitUI(); return; }
  const max = R.deliveryMiles || 5, near = D.stores.filter((x: any) => x.delivery !== false && !x.paused && x.lat).map((x: any) => ({ x, d: miles(r, x) })).sort((a: any, b: any) => a.d - b.d)[0];
  if (!near || near.d > max) { SS.err = near ? `${r.address} is ${near.d.toFixed(1)} miles from our nearest kitchen (${near.x.n}). We deliver up to ${max} miles.` : 'None of our kitchens delivers there.'; SS.errPick = true; emitUI(); return; }
  SS.addr = r.address; SS.store = near.x.id; SS.miles = near.d; S.loc = { lat: +r.lat.toFixed(3), lon: +r.lon.toFixed(3) }; confirmStore(SS, true);
}

export function confirmStore(SS: StoreSt, checked?: boolean) {
  if (!SS || SS.closed || !SS.store || !STORE[SS.store]) return;
  if (SS.mode === 'delivery' && checked !== true) { checkAddr(SS); return; }
  const first = !S.store, was = S.store, view = ui.route.name;
  S.mode = SS.mode; S.store = SS.store; S.addr = SS.addr.trim(); S.addrId = SS.mode === 'delivery' ? SS.addrId || '' : ''; if (S.addrId && SS.addrNote && !(S.note || '').trim()) S.note = SS.addrNote; S.when = SS.when; S.storeAt = Date.now();
  if (!S.when && !asapOK()) S.when = nextSlot() || null;
  track('store_confirmed', { first, how: S.locFrom || 'list', switched: !!(was && was !== S.store) });
  const then = SS.then; if (was && was !== S.store && S.cart.length) setRecheck({ from: was, fromN: STORE[was] ? STORE[was].n : '', to: S.store }); persist(); closeSheet(); emitUI();
  const lv = liveOrders()[0]; toast({ t: `${lv ? 'Next order: ' : ''}${S.mode === 'delivery' ? 'delivery from' : 'pickup at'} ${STORE[S.store].n}${S.mode === 'delivery' && SS.miles != null ? `, ${SS.miles.toFixed(1)} mi away` : ''}`.replace(/^./, c => c.toUpperCase()), s: lv ? `Order SP ${lv.id} stays at ${STORE[lv.store].n}.` : S.mode === 'delivery' ? `To ${S.addr}` : whenTxt(false), ms: lv ? 3600 : 3200 });
  if (RECHECK && RECHECK.to === S.store && RECHECK.from === was) { const sold = soldLines(); setTimeout(() => toast({ t: `Your bag is checked for ${STORE[S.store].n}`, s: sold.length ? (sold.length > 1 ? `${sold.map((l: any) => ITEM[l.id].n).join(', ')} can’t be ordered there today.` : `${ITEM[sold[0].id].n} ${outLine(ITEM[sold[0].id])}.`) : `All ${S.cart.reduce((a: number, l: any) => a + l.qty, 0)} items are available, same prices.`, acts: view === 'bag' ? [] : [['View bag', openBag]], ms: 5200 }), 450); }
  if (view === 'menu' && first) scrollTo({ top: 0 });
  if (then) setTimeout(then, 350);
}
