// POST {form, page, fields: {label: answer}, file?: {name, type, data (base64)}, hp} -> the message is kept for the team, who read it
// in the admin (Inbox). Messages are stored with a private id ("inbox.…"), which the public content API never returns.
// A file (a resume) is stored with the content store's files; only someone with its long address can open it.
import crypto from 'node:crypto';
import { everyMethod, send, rawBody, fail, clientIp, sameOrigin } from '@/lib/admin/http';
import { sanity, mutate, dataset } from '@/lib/admin/sanity';
import { clean } from '@/lib/admin/check';

export const dynamic = 'force-dynamic';

const FORMS: Record<string, string> = { contact: 'Contact', jobs: 'Join our team', franchise: 'Franchise', catering: 'Catering plan' };
const FILES: Record<string, string> = { 'application/pdf': 'pdf', 'application/msword': 'doc', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx' };
const recent = new Map<string, number[]>();   // address -> times sent (per server instance)

export const { GET, HEAD, POST, PUT, PATCH, DELETE, OPTIONS } = everyMethod(async (req) => {
  if (req.method !== 'POST') fail(405, 'Not allowed.');
  sameOrigin(req);
  const ip = clientIp(req), now = Date.now();
  const mine = (recent.get(ip) || []).filter((t) => now - t < 10 * 60e3); if (mine.length >= 6) fail(429, 'Too many messages. Please try again in a few minutes.');
  let b: any; try { b = JSON.parse((await rawBody(req, 4.3 * 1024 * 1024)).toString('utf8') || '{}'); } catch (e) { fail(400, 'Bad request.'); }
  if (b.hp) return send(200, { ok: true });   // a robot filled the hidden box
  const form = FORMS[b.form] ? b.form : null; if (!form) fail(400, 'Bad request.');
  const fields: { _key: string; _type: string; label: string; answer: string }[] = [];
  for (const [k, v] of Object.entries(b.fields || {}).slice(0, 30)) { const label = clean(k, 60), answer = clean(v, 3000, true); if (label && answer) fields.push({ _key: crypto.randomBytes(5).toString('hex'), _type: 'row', label, answer }); }
  if (!fields.length) fail(400, 'The form is empty.');
  const doc: Record<string, unknown> = { _id: 'inbox.' + crypto.randomUUID(), _type: 'message', form, formName: FORMS[form], page: clean(b.page || '', 80), at: new Date().toISOString(), read: false, fields };
  if (b.file && b.file.data) {
    const ext = FILES[b.file.type]; if (!ext) fail(400, 'Please send the file as PDF or Word.');
    const bytes = Buffer.from(String(b.file.data), 'base64'); if (!bytes.length || bytes.length > 3 * 1024 * 1024) fail(413, 'The file can be up to 3 MB.');
    const name = clean(b.file.name || 'file.' + ext, 80).replace(/[^\w. -]+/g, '_');
    const up = await sanity(`/assets/files/${dataset()}?filename=${encodeURIComponent(name)}`, { method: 'POST', headers: { 'content-type': b.file.type }, body: new Uint8Array(bytes) });
    if (up && up.document) doc.file = { name, url: up.document.url, size: bytes.length };
  }
  await mutate([{ create: doc }]);
  mine.push(now); recent.set(ip, mine); if (recent.size > 5000) recent.clear();
  return send(200, { ok: true });
});
