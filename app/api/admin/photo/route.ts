// POST with the photo bytes (the page shrinks it first) -> stored; the answer is the picture to put in a field and save
import { everyMethod, send, rawBody, fail } from '@/lib/admin/http';
import { guard } from '@/lib/admin/session';
import { canMenu } from '@/lib/admin/people';
import { sanity, dataset } from '@/lib/admin/sanity';

export const dynamic = 'force-dynamic';

// what the bytes really are (the file name and the browser's word for it are not trusted)
function kind(b: Buffer): [string, string] | null {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return ['image/jpeg', 'jpg'];
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return ['image/png', 'png'];
  if (b.subarray(0, 4).toString() === 'RIFF' && b.subarray(8, 12).toString() === 'WEBP') return ['image/webp', 'webp'];
  return null;
}

export const { GET, HEAD, POST, PUT, PATCH, DELETE, OPTIONS } = everyMethod(async (req) => {
  if (!canMenu(await guard(req, 'POST'))) fail(403, 'Only the owner and head office change pictures.');
  const name = String(new URL(req.url, 'http://x').searchParams.get('name') || 'photo').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40) || 'photo';
  const buf = await rawBody(req, 4.2 * 1024 * 1024), k = kind(buf);
  if (!k) return fail(400, 'Use a JPG, PNG or WebP picture.');
  const up = await sanity(`/assets/images/${dataset()}?filename=${encodeURIComponent(name + '.' + k[1])}`, { method: 'POST', headers: { 'content-type': k[0] }, body: new Uint8Array(buf) });
  const a = up && up.document;
  if (!a || !a._id) fail(502, 'The picture could not be saved. Try again.');
  const d = (a.metadata && a.metadata.dimensions) || {};
  return send(200, { asset: a._id, url: a.url, opaque: a.metadata ? a.metadata.isOpaque !== false : true, width: d.width, height: d.height });
});
