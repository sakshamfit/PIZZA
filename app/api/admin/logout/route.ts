// POST -> clears the session cookie
import { everyMethod, send } from '@/lib/admin/http';
import { guard, endSession } from '@/lib/admin/session';

export const dynamic = 'force-dynamic';

export const { GET, HEAD, POST, PUT, PATCH, DELETE, OPTIONS } = everyMethod(async (req) => {
  await guard(req, 'POST', { auth: false });
  return send(200, { ok: true }, { 'set-cookie': endSession() });
});
