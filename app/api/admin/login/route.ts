// POST {login, password} -> signed session cookie for 30 days. An empty login (or "owner") is the owner with the main password;
// otherwise a team member's own login and password. Wrong tries are slowed down and capped per address.
import { everyMethod, send, jsonBody, fail, clientIp } from '@/lib/admin/http';
import { guard, newSession, samePassword } from '@/lib/admin/session';
import { byLogin, checkPassword, loginOf } from '@/lib/admin/people';

export const dynamic = 'force-dynamic';

const tries = new Map<string, { n: number; t: number }>();   // address -> { n, t } (per server instance; with the delay it makes guessing impractical)
const WINDOW = 15 * 60e3, MAX = 6;

export const { GET, HEAD, POST, PUT, PATCH, DELETE, OPTIONS } = everyMethod(async (req) => {
  await guard(req, 'POST', { auth: false });
  const ip = clientIp(req);
  const now = Date.now(), rec = tries.get(ip), live = !!rec && now - rec.t < WINDOW;
  if (live && rec!.n >= MAX) fail(429, 'Too many wrong tries. Wait 15 minutes and try again.');
  const { password, login } = await jsonBody(req), l = loginOf(login);
  let cookie = '';
  if (typeof password === 'string' && password.length <= 200) {
    if (!l || l === 'owner') { if (samePassword(password, String(process.env.ADMIN_PASSWORD))) cookie = newSession(); }
    else { const p = await byLogin(l); if (checkPassword(password, p ? p.hash : undefined) && p && !p.off) cookie = newSession(p.key, p.pv || 0); }
  }
  if (!cookie) {
    if (tries.size > 5000) tries.clear();
    tries.set(ip, { n: live ? rec!.n + 1 : 1, t: live ? rec!.t : now });
    await new Promise((r) => setTimeout(r, 900));
    fail(401, l && l !== 'owner' ? 'That name and password do not match.' : 'That password is not right.');
  }
  tries.delete(ip);
  return send(200, { ok: true }, { 'set-cookie': cookie });
});
