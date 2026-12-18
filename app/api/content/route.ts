// GET /api/content      -> the whole menu, prices, deals, stores, catering and settings as JSON (public, read only)
// GET /api/content?js=1 -> the same as a script that sets window.SP_CMS (kept for older pages and outside tools)
// Kept at the network edge for 10 seconds. If the store cannot be reached, the built-in copy goes out.
import { load, builtIn } from '@/lib/cms/store';

export const dynamic = 'force-dynamic';
const LINE = new RegExp('[' + String.fromCharCode(0x2028, 0x2029) + ']', 'g');   // line separators break a script

export async function GET(req: Request) {
  const js = new URL(req.url).searchParams.get('js') === '1';
  let c, ok = true;
  try { c = await load({ wait: js ? 2500 : 6000 }); } catch (e) { console.error('content', (e as Error).message); ok = false; c = builtIn(); }
  const pages = Object.fromEntries(Object.entries<any>(c.pages || {}).map(([k, p]) => [k, js ? { hidden: p.hidden } : p]));
  const body = JSON.stringify({ ...c, pages }).replace(/</g, '\\u003c').replace(LINE, ' ');
  return new Response(js ? (ok ? `window.SP_CMS=${body};` : '/* content store not reachable: the built-in menu is used */') : body, {
    headers: {
      'content-type': js ? 'text/javascript; charset=utf-8' : 'application/json; charset=utf-8',
      'cache-control': ok ? 'public, max-age=0, s-maxage=10, stale-while-revalidate=30, stale-if-error=604800' : 'public, max-age=0, s-maxage=5',
      'access-control-allow-origin': '*',
      'x-robots-tag': 'noindex',
    },
  });
}
