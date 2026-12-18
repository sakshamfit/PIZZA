// Adding and changing team accounts. Kept privately (staff.<key>): the website never reads them, and the admin page
// never gets a password back. A new password, a new role or switching someone off signs them out at once.
import { fail } from './http';
import { query, mutate } from './sanity';
import { canTeam, forget, hashPassword, loginOf, member, passwordProblem, ROLES, type Role, type Who } from './people';

type Body = { act?: string; key?: string; name?: unknown; login?: unknown; role?: unknown; stores?: unknown; password?: unknown };
const slug = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'person';

export async function changePerson(who: Who, b: Body) {
  const stores: string[] = await query('*[_type == "store" && archived != true && !(_id in path("drafts.**"))].key');
  const cur = b.act === 'add' ? null : await member(String(b.key || ''));
  if (b.act !== 'add' && !cur) fail(404, 'That person was not found. Refresh the page.');
  if (cur && cur.key === who.id && b.act !== 'set') fail(400, 'You cannot switch off or remove yourself.');
  if (cur && !canTeam(who, cur.role, cur.stores || [])) fail(403, 'You cannot change this person.');

  if (b.act === 'off' || b.act === 'on') {
    await mutate([{ patch: { id: cur!._id, set: { off: b.act === 'off', pv: (cur!.pv || 0) + 1 } } }]); forget(cur!.key);
    return { ok: true };
  }
  if (b.act === 'remove') { await mutate([{ delete: { id: cur!._id } }]); forget(cur!.key); return { ok: true }; }
  if (b.act !== 'add' && b.act !== 'set') fail(400, 'Bad request.');

  const name = String(b.name ?? (cur ? cur.name : '')).replace(/\s+/g, ' ').trim().slice(0, 60);
  const login = b.login != null ? loginOf(b.login) : cur ? cur.login : '';
  const role = (b.role != null ? String(b.role) : cur ? cur.role : '') as Role;
  const st = b.stores != null ? (Array.isArray(b.stores) ? [...new Set(b.stores.map(String))] : fail(400, 'Bad request.')) : cur ? cur.stores || [] : [];
  if (!name) fail(400, 'Write their name.');
  if (login.length < 3 || login === 'owner' || !/^[a-z0-9@._+-]+$/.test(login)) fail(400, 'The sign-in name needs 3 or more letters or numbers (an email works too).');
  if (!ROLES.some(([r]) => r === role)) fail(400, 'Choose what they can do.');
  if (st.some((s: string) => !stores.includes(s))) fail(400, 'Unknown store.');
  const at = role === 'office' ? [] : st;
  if (role !== 'office' && !at.length) fail(400, 'Choose their store.');
  if (cur && cur.key === who.id && (role !== cur.role || at.join() !== (cur.stores || []).join())) fail(400, 'Someone else has to change your own role or stores.');
  if (!canTeam(who, role, at) && !(cur && cur.key === who.id)) fail(403, 'You cannot give someone that role or those stores.');
  const taken = await query('*[_type == "staff" && _id in path("staff.**") && login == $l && key != $k][0]._id', { l: login, k: cur ? cur.key : '' });
  if (taken) fail(400, 'Someone already signs in with that name.');

  const set: Record<string, unknown> = { name, login, role, stores: at };
  if (b.password != null && b.password !== '') { const pp = passwordProblem(b.password); if (pp) fail(400, pp); set.hash = hashPassword(String(b.password)); }
  if (cur) {
    if (set.hash || role !== cur.role || at.join() !== (cur.stores || []).join()) set.pv = (cur.pv || 0) + 1;   // signed out everywhere
    await mutate([{ patch: { id: cur._id, set } }]); forget(cur.key);
    return { ok: true, key: cur.key };
  }
  if (!set.hash) fail(400, 'Give them a password (10 characters or more). Tell it to them yourself.');
  const keys = new Set(await query('*[_type == "staff" && _id in path("staff.**")].key')), base = slug(name); let k = base, n = 2;
  while (keys.has(k)) k = `${base.slice(0, 36)}-${n++}`;
  await mutate([{ create: { _id: 'staff.' + k, _type: 'staff', key: k, ...set, pv: 1, off: false, made: new Date().toISOString(), by: who.id } }]);
  return { ok: true, key: k };
}
