// POST {op, ...}: an order placed on the live site takes from the stores' counts of what is left today.
//   take     {store, lines: [{ref, n}]}   -> {ok, id} or {ok: false, short: [{ref, left}]} (fewer left than ordered: nothing taken)
//   release  {id}                         an order cancelled in its first minutes gives them back
import { everyMethod, send, jsonBody, fail, clientIp, sameOrigin } from '@/lib/admin/http';
import { takeStock, giveBack } from '@/lib/admin/stockops';

export const dynamic = 'force-dynamic';

const KEY = /^[a-z0-9][a-z0-9-]{0,60}$/, REF = /^(dish|top):[a-z0-9][a-z0-9-]{0,60}$|^opt:[a-z0-9][a-z0-9-]{0,60}:[a-z0-9]{3,24}$/i, ID = /^[0-9a-f-]{36}$/;
const asked = new Map<string, number[]>();   // address -> orders: stops someone taking a store's count down on purpose

export const { GET, HEAD, POST, PUT, PATCH, DELETE, OPTIONS } = everyMethod(async (req) => {
  if (req.method !== 'POST') fail(405, 'Not allowed.');
  sameOrigin(req);
  const b = await jsonBody(req);
  const ip = clientIp(req), now = Date.now(), mine = (asked.get(ip) || []).filter((t) => now - t < 10 * 60e3);
  if (mine.length >= 40) return send(429, { ok: false, msg: 'Too many tries. Please wait a few minutes.', wait: true });
  mine.push(now); if (asked.size > 5000) asked.clear(); asked.set(ip, mine);
  if (b.op === 'take') {
    const store = String(b.store || ''), l = Array.isArray(b.lines) ? b.lines.slice(0, 40) : [];
    const lines = l.map((x: any) => ({ ref: String(x && x.ref), n: Number(x && x.n) }));
    if (!KEY.test(store) || !lines.length || lines.some((x: any) => !REF.test(x.ref) || !Number.isInteger(x.n) || x.n < 1 || x.n > 99)) fail(400, 'Bad request.');
    const m = new Map<string, number>(); lines.forEach((x: any) => m.set(x.ref, (m.get(x.ref) || 0) + x.n));
    return send(200, await takeStock(store, [...m].map(([ref, n]) => ({ ref, n }))));
  }
  if (b.op === 'release') { if (!ID.test(String(b.id || ''))) fail(400, 'Bad request.'); await giveBack(String(b.id)); return send(200, { ok: true }); }
  return fail(400, 'Bad request.');
});
