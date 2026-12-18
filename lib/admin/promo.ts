// Extra codes of a deal and how often a deal was used. Both are kept in the content store under private ids ("promo.…",
// "promouse.…", "promocount.…"), which its public API never returns, so nobody can read the codes or the counts.
//   promo.<deal>       { deal, codes: [{ code, note, starts, ends, single, off }] }
//   promocount.<deal>  { deal, used: ["claim|code|customer"] }   customer = the phone number, scrambled with the server's secret
//   promouse.<claim>   { deals, at }   one order's uses, so cancelling it can give them back
// The uses are kept in the counter itself and read by its id, never by a search: a search can be a moment behind, and then
// two orders could both take the last use. A claim only goes in if the counter is still the one that was read.
import crypto from 'node:crypto';
import { PROJECT, API, dataset } from '@/lib/cms/store';
import { sanity, query, mutate, key } from './sanity';
import { codeStatus } from '@/lib/cms/deal';

export type Code = { _key?: string; code: string; note?: string; starts?: string | null; ends?: string | null; single?: boolean; off?: boolean };
export type Use = { deal: string; code: string };
export type Refusal = Use & { msg: string };

export const todayCt = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Chicago', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
const who = (phone: unknown) => { const d = String(phone || '').replace(/\D/g, '').slice(-10); return d.length === 10 ? crypto.createHmac('sha256', 'promo|' + process.env.SESSION_SECRET).update(d).digest('base64url').slice(0, 24) : ''; };

// ------------------------------------------------------------------ the extra codes
export async function allCodes(): Promise<Record<string, Code[]>> {
  const l: any[] = await query('*[_type == "promo"]{deal, codes}');
  return Object.fromEntries(l.map((x) => [x.deal, x.codes || []]));
}
export const codesOf = async (deal: string): Promise<Code[]> => (await query('*[_id == $id][0].codes', { id: 'promo.' + deal })) || [];
export const saveCodes = (deal: string, codes: Code[]) => mutate([{ createOrReplace: { _id: 'promo.' + deal, _type: 'promo', deal, codes: codes.map((c) => ({ ...c, _key: c._key || key(), _type: 'row' })) } }]);
// a code may belong to one deal only: the first one that is already taken, or ''
export async function takenCode(codes: string[], deal: string): Promise<string> {
  if (!codes.length) return '';
  const r = await query('{"a": *[_type == "deal" && archived != true && key != $d && code in $c && !(_id in path("drafts.**"))].code, "b": *[_type == "promo" && deal != $d && count(codes[code in $c]) > 0 && count(*[_type == "deal" && key == ^.deal && archived != true]) > 0].codes[code in $c].code}', { c: codes, d: deal });
  return [...(r.a || []), ...(r.b || [])][0] || '';
}

// ------------------------------------------------------------------ how often deals and codes were used
const part = (x: string) => { const [claim, code, me] = x.split('|'); return { claim, code, me }; };
export async function usage(): Promise<Record<string, { total: number; codes: Record<string, number> }>> {
  const out: Record<string, { total: number; codes: Record<string, number> }> = {};
  for (const x of (await query('*[_type == "promoCount"]{deal, used}')) as { deal: string; used?: string[] }[]) {
    const u = (out[x.deal] = { total: 0, codes: {} as Record<string, number> });
    for (const y of x.used || []) { const { code } = part(y); u.total++; if (code) u.codes[code] = (u.codes[code] || 0) + 1; }
  }
  return out;
}

// documents by their ids, as they are at this moment
async function docs(ids: string[]): Promise<Record<string, any>> {
  const r = await sanity(`/data/doc/${dataset()}/${ids.map(encodeURIComponent).join(',')}`);
  return Object.fromEntries((r.documents || []).map((d: any) => [d._id, d]));
}
// writes it all or nothing; false = somebody else changed one of the counters first
async function put(mutations: unknown[]): Promise<boolean> {
  const r = await fetch(`https://${PROJECT}.api.sanity.io/${API}/data/mutate/${dataset()}?visibility=sync`, { method: 'POST', cache: 'no-store', headers: { authorization: `Bearer ${process.env.SANITY_WRITE_TOKEN}`, 'content-type': 'application/json' }, body: JSON.stringify({ mutations }) });
  if (r.ok) return true;
  if (r.status !== 409) { console.error('promo', r.status, (await r.text()).slice(0, 300)); throw new Error('promo'); }
  return false;
}
const TRIES = 14, rest = (go: number) => new Promise((f) => setTimeout(f, 40 + Math.random() * 120 * (go + 1)));

// why these deals cannot be used (empty = they can), and the counter each one was read with
async function look(uses: Use[], phone: unknown) {
  const me = who(phone), day = todayCt(), refused: Refusal[] = [], need: Use[] = [], seen: Record<string, { rev: string; used: string[] } | null> = {};
  const all = await docs([...new Set(uses.map((u) => u.deal))].flatMap((d) => ['deal-' + d, 'promo.' + d, 'promocount.' + d]));
  for (const u of uses) {
    const d = all['deal-' + u.deal], n = all['promocount.' + u.deal], own = ((all['promo.' + u.deal] || {}).codes || []).find((c: Code) => c.code === u.code) as Code | undefined, no = (msg: string) => refused.push({ ...u, msg });
    if (!d || d.archived || d.hidden || (d.starts && d.starts > day) || (d.ends && d.ends < day)) { no('has ended'); continue; }
    if (u.code && u.code !== d.code && !own) { no('isn’t a code we know'); continue; }
    if (own && u.code !== d.code) { const s = codeStatus(own, day); if (s !== 'Active') { no(s === 'Starts later' ? 'doesn’t work yet' : 'has ended'); continue; } }
    const single = !!(own && own.single && u.code !== d.code);
    if (!single && !(d.limitTotal > 0) && !(d.limitCustomer > 0)) continue;   // nothing to count
    const used: string[] = (n && n.used) || [], l = used.map(part), mine = me ? l.filter((x) => x.me === me).length : 0;
    if (single && l.some((x) => x.code === u.code)) { no('has already been used'); continue; }
    if (d.limitTotal > 0 && l.length >= d.limitTotal) { no('has been used up'); continue; }
    if (d.limitCustomer > 0 && mine >= d.limitCustomer) { no(d.limitCustomer === 1 ? 'was already used with this phone number' : `was already used ${d.limitCustomer} times with this phone number`); continue; }
    seen[u.deal] = n ? { rev: n._rev, used } : null; need.push(u);
  }
  return { refused, seen, need, me };
}
export const checkUses = async (uses: Use[], phone: unknown): Promise<Refusal[]> => (await look(uses, phone)).refused;

// counts the use of every limited deal on an order, all together or not at all
export async function claim(uses: Use[], phone: unknown): Promise<{ id: string; refused: Refusal[] }> {
  const id = crypto.randomUUID();
  for (let go = 0; go < TRIES; go++) {
    const { refused, seen, need, me } = await look(uses, phone); if (refused.length) return { id: '', refused };
    if (!need.length) return { id: '', refused: [] };
    const deals = [...new Set(need.map((x) => x.deal))], m: unknown[] = deals.map((d) => {
      const s = seen[d], used = [...(s ? s.used : []), ...need.filter((x) => x.deal === d).map((x) => `${id}|${x.code}|${me}`)];
      return s ? { patch: { id: 'promocount.' + d, ifRevisionID: s.rev, set: { used } } } : { create: { _id: 'promocount.' + d, _type: 'promoCount', deal: d, used } };
    });
    if (await put([...m, { create: { _id: 'promouse.' + id, _type: 'promoUse', deals, at: new Date().toISOString() } }])) return { id, refused: [] };
    await rest(go);   // someone else used it at that moment: look again
  }
  throw new Error('claim busy');
}
// an order cancelled in its first seconds gives its uses back
export async function release(id: string) {
  for (let go = 0; go < TRIES; go++) {
    const c = (await docs(['promouse.' + id]))['promouse.' + id]; if (!c || Date.now() - Date.parse(c.at) > 5 * 60e3) return;
    const n = await docs((c.deals as string[]).map((d) => 'promocount.' + d));
    if (await put([...Object.values(n).map((x) => ({ patch: { id: x._id, ifRevisionID: x._rev, set: { used: ((x.used || []) as string[]).filter((y) => part(y).claim !== id) } } })), { delete: { id: 'promouse.' + id } }])) return;
    await rest(go);
  }
}

// a code somebody typed that is not one of the public ones: which deal it belongs to
export async function findCode(code: string): Promise<{ deal: string; code: Code } | null> {
  const r = await query('*[_type == "promo" && count(codes[code == $c]) > 0]{deal, "c": codes[code == $c][0], "on": count(*[_type == "deal" && key == ^.deal && archived != true && hidden != true && !(_id in path("drafts.**"))])}', { c: code });
  const x = (r as any[]).find((y) => y.on) || null; return x ? { deal: x.deal, code: x.c } : null;
}
