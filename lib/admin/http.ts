// Answers, errors and request bodies for the admin endpoints and the public form endpoint.
// Every answer is JSON, never kept by a cache and kept out of search engines.

export class HttpError extends Error {
  code: number;
  constructor(code: number, msg: string) { super(msg); this.code = code; }
}
export const fail = (code: number, msg: string): never => { throw new HttpError(code, msg); };

export function send(code: number, obj: unknown, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(obj), {
    status: code,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex', ...headers },
  });
}

type Handle = (req: Request) => Promise<Response>;

// every endpoint goes through this: errors become a short message, never a stack trace
export const handler = (fn: Handle): Handle => async (req) => {
  try { return await fn(req); } catch (e) {
    if (e instanceof HttpError) return send(e.code, { error: e.message });
    console.error(e);
    return send(500, { error: 'Something went wrong. Try again in a minute.' });
  }
};

// One function answers every method, as before: the endpoint itself says "Not allowed." (405) to the wrong one.
export function everyMethod(fn: Handle) {
  const h = handler(fn);
  return { GET: h, HEAD: h, POST: h, PUT: h, PATCH: h, DELETE: h, OPTIONS: h };
}

// the request body, read up to a limit (bigger is refused while it is still coming in)
export async function rawBody(req: Request, limit: number): Promise<Buffer> {
  if (!req.body) return Buffer.alloc(0);
  const reader = req.body.getReader(), chunks: Uint8Array[] = [];
  let n = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    n += value.length;
    if (n > limit) { reader.cancel().catch(() => {}); fail(413, 'That is too big.'); }
    chunks.push(value);
  }
  return Buffer.concat(chunks);
}

export async function jsonBody(req: Request): Promise<any> {
  const b = await rawBody(req, 300 * 1024);
  try { const j = JSON.parse(b.toString('utf8') || '{}'); if (!j || typeof j !== 'object') throw 0; return j; } catch (e) { return fail(400, 'Bad request.'); }
}

// the address a request came from (the host puts it in x-forwarded-for)
export const clientIp = (req: Request) => String(req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || '').split(',')[0].trim();

// a form or script on another website cannot post here: when the browser names an origin, it must be this host
export function sameOrigin(req: Request) {
  const o = req.headers.get('origin');
  if (!o) return;
  let host = '';
  try { host = new URL(o).host; } catch (e) { fail(403, 'Not allowed.'); }
  if (host !== req.headers.get('host')) fail(403, 'Not allowed.');
}
