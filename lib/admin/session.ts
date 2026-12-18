// Signing in to the admin page (/admin): a signed session cookie, and the check every admin endpoint starts with.
// Needs SANITY_WRITE_TOKEN, SESSION_SECRET and ADMIN_PASSWORD in the project's environment variables.
import crypto from 'node:crypto';
import { fail, sameOrigin } from './http';
import { OWNER, member, whoOf, type Who } from './people';

const COOKIE = 'sp_admin';
const LIFE = 30;   // days signed in

export function setupError(): string | null {
  const miss = ['SANITY_WRITE_TOKEN', 'SESSION_SECRET', 'ADMIN_PASSWORD'].filter((k) => !process.env[k]);
  if (miss.length) return 'The admin page is not set up yet (missing ' + miss.join(', ') + ').';
  if (String(process.env.SESSION_SECRET).length < 32) return 'SESSION_SECRET is too short.';
  return null;
}

// signed session cookie: base64url(payload).hmac. The password is part of the signature, so changing it signs everyone out.
const mac = (p: string) => crypto.createHmac('sha256', process.env.SESSION_SECRET + '|' + crypto.createHash('sha256').update(String(process.env.ADMIN_PASSWORD)).digest('hex')).update(p).digest('base64url');
function sign(payload: object) { const p = Buffer.from(JSON.stringify(payload)).toString('base64url'); return p + '.' + mac(p); }
function verify(tok: string | undefined) {
  if (!tok || tok.indexOf('.') < 0) return null;
  const [p, s] = tok.split('.'), a = Buffer.from(String(s)), b = Buffer.from(mac(p));
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try { const v = JSON.parse(Buffer.from(p, 'base64url').toString('utf8')); return v.exp > Date.now() ? v : null; } catch (e) { return null; }
}
function cookies(req: Request) {
  const out: Record<string, string> = {};
  String(req.headers.get('cookie') || '').split(';').forEach((c) => { const i = c.indexOf('='); if (i > 0) try { out[c.slice(0, i).trim()] = decodeURIComponent(c.slice(i + 1).trim()); } catch (e) { /* not ours */ } });
  return out;
}
// ADMIN_LOCAL=1 on this Mac only: the local server is plain http, where a Secure cookie would not be kept
function sessionCookie(value: string, maxAge: number) {
  const secure = process.env.ADMIN_LOCAL ? '' : '; Secure';
  return `${COOKIE}=${value}; HttpOnly${secure}; SameSite=Strict; Path=/; Max-Age=${maxAge}`;
}
// u = who: 'owner' (the main password) or a team member's key; pv = their password's version (a new password signs them out)
export const newSession = (u = 'owner', pv = 0) => sessionCookie(sign({ exp: Date.now() + LIFE * 864e5, v: 2, u, pv }), LIFE * 86400);
export const endSession = () => sessionCookie('', 0);

// method + set-up + signed-in check; writes also need our header and the same origin (blocks other sites posting).
// Gives back who is signed in: the owner, or a team member with their role and stores (lib/admin/people.ts).
export async function guard(req: Request, method: string, { auth = true } = {}): Promise<Who> {
  if (req.method !== method) fail(405, 'Not allowed.');
  const se = setupError(); if (se) fail(503, se);
  if (method !== 'GET') {
    if (req.headers.get('x-admin') !== '1') fail(403, 'Not allowed.');
    sameOrigin(req);
  }
  if (!auth) return OWNER;
  const v = verify(cookies(req)[COOKIE]);
  if (!v) fail(401, 'Please sign in again.');
  if (!v.u || v.u === 'owner') return OWNER;   // a session from before team accounts is the owner's
  const p = await member(v.u);
  if (!p || p.off || (p.pv || 0) !== (v.pv || 0)) fail(401, 'Please sign in again.');
  return whoOf(p!);
}

// the same password check in constant time, whatever is typed
export const samePassword = (a: string, b: string) => { const h = (s: string) => crypto.createHash('sha256').update(String(s)).digest(); return crypto.timingSafeEqual(h(a), h(b)); };
