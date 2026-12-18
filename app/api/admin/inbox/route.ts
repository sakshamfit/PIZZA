// GET  -> the messages sent from the website's forms, newest first (signed-in admin only)
// POST {id, read: true|false} marks one read or unread; POST {id, remove: true} deletes it (and its file)
import { everyMethod, send, jsonBody, fail } from '@/lib/admin/http';
import { guard } from '@/lib/admin/session';
import { canMenu } from '@/lib/admin/people';
import { query, mutate } from '@/lib/admin/sanity';

export const dynamic = 'force-dynamic';

export const { GET, HEAD, POST, PUT, PATCH, DELETE, OPTIONS } = everyMethod(async (req) => {
  if (req.method === 'GET') {
    if (!canMenu(await guard(req, 'GET'))) fail(403, 'Only the owner and head office see the inbox.');
    const list = await query('*[_type == "message" && _id in path("inbox.**")] | order(at desc) [0...300] { "id": _id, form, formName, page, at, read, fields[] { label, answer }, file }');
    return send(200, { messages: list || [] });
  }
  if (!canMenu(await guard(req, 'POST'))) fail(403, 'Only the owner and head office see the inbox.');
  const b = await jsonBody(req), id = String(b.id || '');
  if (!/^inbox\.[0-9a-f-]{36}$/.test(id)) fail(400, 'Bad request.');
  if (b.remove) await mutate([{ delete: { id } }]);
  else await mutate([{ patch: { id, set: { read: !!b.read } } }]);
  return send(200, { ok: true });
});
