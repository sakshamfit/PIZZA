// GET /api/geo?q=<street address> -> { ok, address, lat, lon } for a delivery address, or { ok: false } when there is no such
// address. Uses the US Census address finder (free, no key). The address is only looked up, never stored.
// { ok: false, down: true } means the finder did not answer, so the app can still take the order.
const FINDER = 'https://geocoding.geo.census.gov/geocoder/locations/onelineaddress?benchmark=Public_AR_Current&format=json&address=';
const tidy = (a: string) => a.toLowerCase().replace(/\b[a-z]/g, (c) => c.toUpperCase()).replace(/, ([A-Za-z]{2}), (\d{5})$/, (m, st, zip) => `, ${st.toUpperCase()} ${zip}`);
// a found address is kept (here for 30 days, at the edge for a day), so the same address answers at once next time
const send = (o: any) => Response.json(o, { headers: { 'cache-control': o.ok ? 'public, s-maxage=86400, stale-while-revalidate=604800' : 'no-store' } });


export async function GET(req: Request) {
  let q = String(new URL(req.url).searchParams.get('q') || '').replace(/\s+/g, ' ').trim().slice(0, 160);
  if (q.length < 6 || !/\d/.test(q) || !/[a-z]{3}/i.test(q)) return send({ ok: false });   // a street address has a number and a street name
  if (!/\b(AL|Alabama)\b|\b\d{5}\b/i.test(q)) q += ', AL';                                    // every store is in Alabama
  try {
    const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 4000);   // the app gives up after 5 s, so the finder gets 4
    const r = await fetch(FINDER + encodeURIComponent(q), { signal: ctl.signal, headers: { accept: 'application/json' }, next: { revalidate: 2592000 } });
    clearTimeout(timer);
    if (!r.ok) return send({ ok: false, down: true });
    const m = ((await r.json()).result || {}).addressMatches || [];
    if (!m.length) return send({ ok: false });
    const best = m[0];
    return send({ ok: true, address: tidy(best.matchedAddress), lat: +best.coordinates.y.toFixed(5), lon: +best.coordinates.x.toFixed(5) });
  } catch {
    return send({ ok: false, down: true });
  }
}
