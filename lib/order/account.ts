// Customer accounts: sign in or join with a mobile number and a one-time text code, the profile, saved addresses,
// the rewards history, message settings, signing out and deleting the account.
// Every call goes to the account service at NEXT_PUBLIC_ACCOUNT_API (the endpoints are in docs/account-api.md).
// Without it (the preview) a stand-in answers the same calls: it keeps the accounts in this browser and shows the code
// on screen instead of texting it. The signed-in profile is also kept in S.profile, so every screen can read it at once.
import { S, save, persist, subscribe, fmtPhone, digits } from './engine';

export type Addr = { id: string; label: string; line: string; apt?: string; notes?: string; isDefault?: boolean };
export type Prefs = { orderTexts: boolean; dealTexts: boolean; dealEmails: boolean };
export type PtsRow = { at: number; pts: number; why: string };
export type Profile = {
  id: string; first: string; last: string; name: string; phone: string; email: string; points: number; joined: number;
  prefs: Prefs; addresses: Addr[]; hist: PtsRow[];
};
// claimOrder: an order just placed as a guest from this number, whose points the new account keeps
export type NewProfile = { first: string; last: string; email: string; prefs: Prefs; claimOrder?: string | number };
export class AcctError extends Error { code: string; left?: number; constructor(code: string, message: string, left?: number) { super(message); this.code = code; this.left = left; } }

// as the stores' Toast rewards: 25 points just for signing up, then a point for every dollar
export const JOIN_PTS = 25;
export const CODE_LEN = 6, RESEND_S = 30;
const API = (process.env.NEXT_PUBLIC_ACCOUNT_API || '').replace(/\/+$/, '');
export const PREVIEW = !API;
const TOKEN = 'sp:token';
const browser = typeof window !== 'undefined';
const ls = { get: (k: string) => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k: string, v: string | null) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { /* private window */ } } };

export const usPhone = (v: string) => { const d = digits(v); return d.length === 10 || (d.length === 11 && d[0] === '1'); };
export const phone10 = (v: string) => digits(v).replace(/^1(?=\d{10}$)/, '');
export const okEmail = (v: string) => !v || /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim());
export const defaultPrefs = (): Prefs => ({ orderTexts: true, dealTexts: false, dealEmails: false });
export const addrText = (a: Addr) => a.line + (a.apt ? `, ${a.apt}` : '');
export const initials = (p: Profile) => ((p.first || p.name || '?')[0] + ((p.last || '')[0] || '')).toUpperCase();
const nameOf = (first: string, last: string) => [first.trim(), last.trim()].filter(Boolean).join(' ');
const wait = (ms: number) => new Promise(r => setTimeout(r, ms));
const rid = () => Math.random().toString(36).slice(2, 10);

// ------------------------------------------------------------------ the account service (live)
async function call(method: string, path: string, body?: any): Promise<any> {
  let r: Response;
  try {
    const tok = ls.get(TOKEN);
    r = await fetch(API + path, { method, headers: { 'content-type': 'application/json', ...(tok ? { authorization: 'Bearer ' + tok } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) });
  } catch (e) { throw new AcctError('offline', 'No connection. Check your signal and try again.'); }
  const j = await r.json().catch(() => ({}));
  if (r.status === 401 && ls.get(TOKEN)) { signedOut(); throw new AcctError('signed_out', 'You were signed out. Sign in again to continue.'); }
  if (!r.ok) { const e = j.error || {}; throw new AcctError(e.code || 'server', e.message || 'Something went wrong on our side. Try again.', e.attemptsLeft); }
  return j;
}

// ------------------------------------------------------------------ the stand-in (preview): the same answers, kept in this browser
const BOOK = 'sp:accounts', OTP = 'sp:otp';
const book = (): Record<string, Profile> => { try { return JSON.parse(ls.get(BOOK) || '{}'); } catch (e) { return {}; } };
const keepBook = (b: Record<string, Profile>) => ls.set(BOOK, JSON.stringify(b));
type Otp = { phone: string; code: string; at: number; tries: number; purpose: 'signin' | 'change' };
const otp = (): Otp | null => { try { return JSON.parse(ls.get(OTP) || 'null'); } catch (e) { return null; } };
const mock = {
  async start(phone: string, purpose: Otp['purpose']) {
    await wait(650); const p = phone10(phone), o = otp();
    if (purpose === 'change' && book()[p]) throw new AcctError('phone_taken', 'That number already has an account. Sign out and sign in with it instead.');
    if (o && o.phone === p && Date.now() - o.at < RESEND_S * 1000) return { resendIn: Math.ceil((RESEND_S * 1000 - (Date.now() - o.at)) / 1000), previewCode: o.code };
    const code = String(Math.floor(100000 + Math.random() * 900000));
    ls.set(OTP, JSON.stringify({ phone: p, code, at: Date.now(), tries: 0, purpose }));
    return { resendIn: RESEND_S, previewCode: code };
  },
  check(phone: string, code: string, purpose: Otp['purpose']) {
    const o = otp(), p = phone10(phone);
    if (!o || o.phone !== p || o.purpose !== purpose) throw new AcctError('code_expired', 'That code has expired. Send a new one.');
    if (Date.now() - o.at > 10 * 60e3) { ls.set(OTP, null); throw new AcctError('code_expired', 'That code has expired. Send a new one.'); }
    if (o.code !== code) {
      o.tries++; const left = 5 - o.tries;
      if (left <= 0) { ls.set(OTP, null); throw new AcctError('too_many_attempts', 'Too many tries. Send a new code.', 0); }
      ls.set(OTP, JSON.stringify(o)); throw new AcctError('code_wrong', `That code isn’t right. ${left} ${left === 1 ? 'try' : 'tries'} left.`, left);
    }
    ls.set(OTP, null);
  },
  async verify(phone: string, code: string) {
    await wait(700); mock.check(phone, code, 'signin');
    const p = phone10(phone), prof = book()[p] || null;
    return { token: 'preview-' + p, isNew: !prof, profile: prof };
  },
  async create(phone: string, d: NewProfile): Promise<Profile> {
    await wait(600); const p = phone10(phone), now = Date.now();
    const hist: PtsRow[] = [{ at: now, pts: JOIN_PTS, why: 'Joined Sanpeggio’s Rewards' }], o = orderPts(d.claimOrder); if (o) hist.unshift(o);
    const prof: Profile = { id: 'c_' + rid(), first: d.first.trim(), last: d.last.trim(), name: nameOf(d.first, d.last), phone: fmtPhone(p), email: d.email.trim(), points: hist.reduce((a, h) => a + h.pts, 0), joined: now, prefs: d.prefs, addresses: [], hist };
    const b = book(); b[p] = prof; keepBook(b); return prof;
  },
  async changePhone(phone: string, code: string): Promise<Profile> {
    await wait(700); mock.check(phone, code, 'change');
    const b = book(), old = phone10(S.profile.phone), p = phone10(phone), prof = { ...S.profile, phone: fmtPhone(p) };
    delete b[old]; b[p] = prof; keepBook(b); return prof;
  },
  async put(prof: Profile): Promise<Profile> { await wait(450); const b = book(); b[phone10(prof.phone)] = prof; keepBook(b); return prof; },
  async remove() { await wait(600); const b = book(); delete b[phone10(S.profile.phone)]; keepBook(b); },
};

// the points an order placed in this browser earns (once: the order is marked as claimed)
function orderPts(id?: string | number): PtsRow | null {
  if (id === undefined || id === null) return null;
  const o = (S.orders || []).find((x: any) => String(x.id) === String(id)); if (!o || o.claimed) return null;
  o.claimed = true; return { at: Date.now(), pts: Math.floor(o.totals.sub - o.totals.disc), why: `Order SP ${o.id}` };
}

// ------------------------------------------------------------------ what the screens call
// 1. text a code to this number (to sign in or join, or to move the account to a new number)
export async function sendCode(phone: string, purpose: 'signin' | 'change' = 'signin'): Promise<{ resendIn: number; previewCode?: string }> {
  if (!usPhone(phone)) throw new AcctError('invalid_phone', 'Enter a 10-digit US mobile number.');
  if (PREVIEW) return mock.start(phone, purpose);
  const r = await call('POST', purpose === 'change' ? '/me/phone/start' : '/auth/otp/start', { phone: '+1' + phone10(phone) });
  return { resendIn: r.resendIn || RESEND_S };
}
// 2. check the code: a known number is signed in at once; a new one goes on to "Join"
export async function checkCode(phone: string, code: string): Promise<{ isNew: boolean; profile: Profile | null }> {
  const r = PREVIEW ? await mock.verify(phone, code) : await call('POST', '/auth/otp/verify', { phone: '+1' + phone10(phone), code });
  ls.set(TOKEN, r.token);
  if (!r.isNew && r.profile) signedIn(r.profile);
  return { isNew: !!r.isNew, profile: r.profile || null };
}
// 3. a new customer's name, email and message choices (signed in with the token from step 2)
export async function join(phone: string, d: NewProfile): Promise<Profile> {
  const prof = PREVIEW ? await mock.create(phone, d) : (await call('POST', '/me', d)).profile;
  signedIn(prof); return prof;
}
// an account that already exists signs in from an order's confirmation: that order's points join the account
export async function claimOrder(id: string | number) {
  if (!S.profile) return 0;
  if (!PREVIEW) { try { const r = await call('POST', '/me/orders/claim', { orderId: 'SP' + id }); signedIn(r.profile); return r.points || 0; } catch (e) { return 0; } }
  const row = orderPts(id); if (!row) return 0;
  S.profile.points += row.pts; S.profile.hist = [row, ...(S.profile.hist || [])]; save(); return row.pts;
}
export async function changePhone(phone: string, code: string): Promise<Profile> {
  const prof = PREVIEW ? await mock.changePhone(phone, code) : (await call('POST', '/me/phone/verify', { phone: '+1' + phone10(phone), code })).profile;
  signedIn(prof); return prof;
}
// name, email and message settings
export async function updateMe(patch: Partial<Pick<Profile, 'first' | 'last' | 'email' | 'prefs'>>): Promise<Profile> {
  const next = { ...S.profile, ...patch }; next.name = nameOf(next.first, next.last);
  const prof = PREVIEW ? await mock.put(next) : (await call('PATCH', '/me', patch)).profile;
  signedIn(prof); return prof;
}
// a saved delivery address: new (no id) or changed; one address is the default
export async function saveAddr(a: Addr): Promise<Profile> {
  if (!PREVIEW) { const r = a.id ? await call('PATCH', '/me/addresses/' + encodeURIComponent(a.id), a) : await call('POST', '/me/addresses', a); signedIn(r.profile); return r.profile; }
  const list = [...(S.profile.addresses || [])], x = { ...a, id: a.id || 'a_' + rid() }, i = list.findIndex(y => y.id === x.id);
  if (i >= 0) list[i] = x; else list.push(x);
  if (x.isDefault || list.length === 1) list.forEach(y => { y.isDefault = y.id === x.id; });
  const prof = await mock.put({ ...S.profile, addresses: list }); signedIn(prof); return prof;
}
export async function deleteAddr(id: string): Promise<Profile> {
  if (!PREVIEW) { const r = await call('DELETE', '/me/addresses/' + encodeURIComponent(id)); signedIn(r.profile); return r.profile; }
  const list = (S.profile.addresses || []).filter((y: Addr) => y.id !== id); if (list.length && !list.some((y: Addr) => y.isDefault)) list[0].isDefault = true;
  const prof = await mock.put({ ...S.profile, addresses: list }); signedIn(prof); return prof;
}
export async function signOut() { if (!PREVIEW) { try { await call('POST', '/auth/logout'); } catch (e) { /* signed out here either way */ } } signedOut(); }
export async function deleteAccount() { if (PREVIEW) await mock.remove(); else await call('DELETE', '/me'); signedOut(); }
// the live app checks the profile (points, addresses) with the service when the page opens
export async function refreshMe() { if (PREVIEW || !ls.get(TOKEN)) return; try { const r = await call('GET', '/me'); signedIn(r.profile); } catch (e) { /* keep the copy we have */ } }

function signedIn(prof: Profile) { S.profile = fix(prof); save(); }
function signedOut() { mirror(); ls.set(TOKEN, null); S.profile = null; S.redeem = false; save(); }

// a points line in the history (an order placed or cancelled, a reward used); the service keeps its own in the live app
export function addPts(pts: number, why: string) {
  if (!S.profile || !pts) return;
  S.profile.hist = [{ at: Date.now(), pts, why }, ...(S.profile.hist || [])].slice(0, 60);
  mirror();
}

// a profile saved by the older sign-in (name, phone and points only) gets the new fields
function fix(p: any): Profile {
  if (!p) return p;
  const [f, ...l] = String(p.name || '').trim().split(/\s+/);
  return {
    id: p.id || 'c_' + phone10(p.phone || ''), first: p.first ?? (f || ''), last: p.last ?? l.join(' '), name: p.name || nameOf(p.first || '', p.last || ''),
    phone: fmtPhone(p.phone || ''), email: p.email || '', points: Number(p.points) || 0, joined: p.joined || Date.now(),
    prefs: { ...defaultPrefs(), ...(p.prefs || {}) }, addresses: Array.isArray(p.addresses) ? p.addresses : [],
    hist: Array.isArray(p.hist) ? p.hist : p.points ? [{ at: Date.now(), pts: Number(p.points) || 0, why: 'Points so far' }] : [],
  };
}
export function fixProfile() { if (S && S.profile && (!S.profile.id || !S.profile.prefs)) { S.profile = fix(S.profile); persist(); } }

// the preview's stand-in keeps the account's points in step with what this browser does (orders, rewards);
// orders save without a redraw, so addPts calls this as well as every redraw
let sig = '';
function mirror() {
  if (!browser || !PREVIEW || !S || !S.profile || !S.profile.id) return;
  const v = JSON.stringify(S.profile); if (v === sig) return; sig = v;
  const b = book(), k = phone10(S.profile.phone); if (b[k] && b[k].id === S.profile.id) { b[k] = S.profile; keepBook(b); }
}
if (browser) subscribe(mirror);
