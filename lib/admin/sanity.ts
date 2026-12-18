// The content store (Sanity), with the server-side key. The key never leaves the server.
import crypto from 'node:crypto';
import { PROJECT, API, dataset } from '@/lib/cms/store';
import { fail } from './http';

export { dataset };

export async function sanity(p: string, opts: { method?: string; headers?: Record<string, string>; body?: BodyInit } = {}): Promise<any> {
  const r = await fetch(`https://${PROJECT}.api.sanity.io/${API}${p}`, { ...opts, cache: 'no-store', headers: { authorization: `Bearer ${process.env.SANITY_WRITE_TOKEN}`, ...(opts.headers || {}) } });
  const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch (e) { /* not json */ }
  if (!r.ok) { console.error('sanity', r.status, t.slice(0, 300)); fail(502, 'Could not reach the content store. Try again in a minute.'); }
  return j;
}

export async function query(q: string, params: Record<string, unknown> = {}): Promise<any> {
  const qs = new URLSearchParams({ query: q, perspective: 'raw' });
  for (const k of Object.keys(params)) qs.set('$' + k, JSON.stringify(params[k]));
  return (await sanity(`/data/query/${dataset()}?${qs}`)).result;
}

export const mutate = (mutations: unknown[]) => sanity(`/data/mutate/${dataset()}?returnIds=true&visibility=sync`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ mutations }) });

// the same patch on the published document and on an open Studio draft of it (so a later Publish cannot undo it)
export async function patchDoc(id: string, set?: Record<string, unknown> | null, unset?: string[] | null) {
  const draft = await query('*[_id == $d][0]._id', { d: 'drafts.' + id });
  const p = (x: string) => ({ patch: { id: x, ...(set && Object.keys(set).length ? { set } : {}), ...(unset && unset.length ? { unset } : {}) } });
  return mutate(draft ? [p(id), p(draft)] : [p(id)]);
}

export const key = () => crypto.randomBytes(6).toString('hex');
