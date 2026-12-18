// Who can do what in the admin. The owner signs in with the main password (ADMIN_PASSWORD) and sees every store.
// Team members are kept privately in the content store (staff.<key>, never on the website), each with a role and stores:
//   office  = head office: every store, the menu, deals, stock, store settings and the team
//   manager = their own stores: stock, what is sold there and their own prices, the store's settings, their staff; the rest to look at
//   staff   = their own stores: sold out and how many are left, pausing orders; the rest to look at
// Every endpoint checks with these functions; the admin page only uses them to show or hide buttons.
import crypto from 'node:crypto';
import { query } from './sanity';

export type Role = 'owner' | 'office' | 'manager' | 'staff';
export type Who = { id: string; name: string; role: Role; stores: string[] | null };   // stores null = every store
export type Member = { _id: string; key: string; name: string; login: string; role: Role; stores?: string[]; hash?: string; pv?: number; off?: boolean };

export const OWNER: Who = { id: 'owner', name: 'Owner', role: 'owner', stores: null };
export const ROLES: [Role, string, string][] = [
  ['office', 'Head office', 'Every store: the menu, deals, stock, store settings and the team.'],
  ['manager', 'Store manager', 'Their stores: stock, what is sold there and their own prices, store settings and their staff. The menu and deals to look at.'],
  ['staff', 'Store staff', 'Their stores: sold out, how many are left, pausing orders. Everything else to look at.'],
];

export const whoOf = (p: Member): Who => ({ id: p.key, name: p.name, role: p.role, stores: p.role === 'office' ? null : p.stores || [] });
export const everyStore = (w: Who) => w.stores === null;
export const atStore = (w: Who, store: string) => w.stores === null || w.stores.includes(store);
export const canMenu = (w: Who) => w.role === 'owner' || w.role === 'office';                       // dishes, toppings, groups, deals, pages, settings
export const canRange = (w: Who, store: string) => atStore(w, store) && w.role !== 'staff';         // sold here or not, the store's own prices
export const STAFF_FIELDS = ['paused', 'pausedText', 'busy', 'busyMinutes'];                        // what staff may change on their store
export const canStoreField = (w: Who, store: string, field: string) =>
  atStore(w, store) && (field === 'hidden' ? canMenu(w) : w.role !== 'staff' || STAFF_FIELDS.includes(field));
// managing team accounts: the owner anyone, head office managers and staff, a manager the staff of their own stores
export const canTeam = (w: Who, role: Role, stores: string[]) =>
  w.role === 'owner' || (w.role === 'office' && role !== 'office') || (w.role === 'manager' && role === 'staff' && stores.length > 0 && stores.every((s) => atStore(w, s)));

// what the admin page is told about the person signed in (it draws its buttons from this)
export const meOf = (w: Who) => ({ ...w, menu: canMenu(w), team: w.role !== 'staff', roles: ROLES.filter(([r]) => canTeam(w, r, w.stores || ['x'])).map(([r]) => r) });

// ---------------------------------------------------------------- passwords: scrypt, each with its own salt
const N = 16384;
export function hashPassword(pw: string) {
  const salt = crypto.randomBytes(16);
  return `s1$${salt.toString('hex')}$${crypto.scryptSync(pw, salt, 32, { N }).toString('hex')}`;
}
export function checkPassword(pw: string, stored: string | undefined) {
  const [v, salt, h] = String(stored || '').split('$');
  const want = v === 's1' && salt && h ? Buffer.from(h, 'hex') : crypto.randomBytes(32);   // no account: the same work, never a match
  const got = crypto.scryptSync(String(pw), Buffer.from(salt || '00', 'hex'), 32, { N });
  return want.length === got.length && crypto.timingSafeEqual(want, got) && v === 's1';
}
export const passwordProblem = (pw: unknown) => (typeof pw !== 'string' || pw.length < 10 ? 'A password needs at least 10 characters.' : pw.length > 200 ? 'That password is too long.' : null);

// ---------------------------------------------------------------- reading the team (a short cache, so each click is not a lookup)
const cache = new Map<string, { at: number; p: Member | null }>();
export const forget = (key?: string) => (key ? cache.delete(key) : cache.clear());
export async function member(key: string): Promise<Member | null> {
  if (!/^[a-z0-9][a-z0-9-]{0,60}$/.test(key)) return null;
  const c = cache.get(key); if (c && Date.now() - c.at < 15e3) return c.p;
  const p = (await query('*[_id == $id][0]', { id: 'staff.' + key })) as Member | null;
  cache.set(key, { at: Date.now(), p }); return p;
}
export const byLogin = async (login: string): Promise<Member | null> => (await query('*[_type == "staff" && _id in path("staff.**") && login == $l][0]', { l: login })) || null;
export const team = async (): Promise<Member[]> => (await query('*[_type == "staff" && _id in path("staff.**")] | order(name asc)')) || [];
export const loginOf = (s: unknown) => String(s || '').trim().toLowerCase().replace(/\s+/g, '').slice(0, 80);
