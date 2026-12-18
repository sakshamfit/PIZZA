// POST {op, ...}: the codes and limits only the server may know.
//   code     {code, phone?}         a typed code that is not public -> {ok, deal, code} or {ok: false, msg}
//   check    {uses, phone?}         can these deals still be used -> {ok, refused: [{deal, code, msg}]}
//   claim    {uses, phone}          the same, and counted: asked once, when the order is placed -> {ok, id, refused}
//   release  {id}                   an order cancelled in its first seconds gives its uses back
// uses = [{deal, code}]. The answers never say which codes exist or how often a deal was used.
import { everyMethod, send, jsonBody, fail, clientIp, sameOrigin } from '@/lib/admin/http';
import { checkUses, claim, release, findCode, type Use } from '@/lib/admin/promo';

export const dynamic = 'force-dynamic';

const KEY = /^[a-z0-9][a-z0-9-]{0,60}$/, CODE = /^[A-Z0-9]{0,24}$/, ID = /^[0-9a-f-]{36}$/;
const counted = new Map<string, number[]>();   // address -> orders counted: stops someone using up a deal on purpose
const wrong = new Map<string, number[]>();   // address -> codes that did not exist (per server instance): stops guessing

export const { GET, HEAD, POST, PUT, PATCH, DELETE, OPTIONS } = everyMethod(async (req) => {
  if (req.method !== 'POST') fail(405, 'Not allowed.');
  sameOrigin(req);
  const b = await jsonBody(req), phone = String(b.phone || '').slice(0, 30);

  if (b.op === 'code') {
    const code = String(b.code || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); if (!code || !CODE.test(code)) fail(400, 'Bad request.');
    const ip = clientIp(req), now = Date.now(), mine = (wrong.get(ip) || []).filter((t) => now - t < 10 * 60e3);
    if (mine.length >= 20) return send(429, { ok: false, msg: 'Too many tries. Please wait a few minutes.', wait: true });
    const hit = await findCode(code);
    if (!hit) { mine.push(now); wrong.set(ip, mine); if (wrong.size > 5000) wrong.clear(); return send(200, { ok: false, unknown: true, msg: 'isn’t a code we know' }); }
    const no = await checkUses([{ deal: hit.deal, code }], phone);
    return send(200, no.length ? { ok: false, code, msg: no[0].msg } : { ok: true, deal: hit.deal, code });
  }
  if (b.op === 'check' || b.op === 'claim') {
    const l = Array.isArray(b.uses) ? b.uses.slice(0, 8) : [], uses: Use[] = l.map((x: any) => ({ deal: String(x && x.deal), code: String((x && x.code) || '') }));
    if (!uses.length || uses.some((u) => !KEY.test(u.deal) || !CODE.test(u.code))) fail(400, 'Bad request.');
    if (b.op === 'check') { const refused = await checkUses(uses, phone); return send(200, { ok: !refused.length, refused }); }
    const ip = clientIp(req), now = Date.now(), mine = (counted.get(ip) || []).filter((t) => now - t < 10 * 60e3);
    if (mine.length >= 60) return send(429, { ok: false, msg: 'Too many tries. Please wait a few minutes.', wait: true });
    mine.push(now); if (counted.size > 5000) counted.clear(); counted.set(ip, mine);
    const r = await claim(uses, phone); return send(200, { ok: !r.refused.length, ...r });
  }
  if (b.op === 'release') { if (!ID.test(String(b.id || ''))) fail(400, 'Bad request.'); await release(b.id); return send(200, { ok: true }); }
  return fail(400, 'Bad request.');
});
