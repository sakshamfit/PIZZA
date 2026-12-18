// What a link preview reads (WhatsApp, iMessage, Facebook, X, LinkedIn, Slack, Telegram, Discord): the page's own title,
// description, picture and icon, and nothing else. The real pages start with their styles (for a fast first paint),
// which pushes these tags past what some previewers read. next.config.ts sends those visitors here; people get the page.
export const revalidate = 300;

const TAGS = /<title>[\s\S]*?<\/title>|<meta (?:property|name)="(?:og:[^"]*|twitter:[^"]*|description|theme-color)"[^>]*>|<link rel="(?:icon|apple-touch-icon)"[^>]*>/g;
const FALLBACK = ['<title>Sanpeggio’s Pizza</title>', '<meta property="og:title" content="Sanpeggio’s Pizza"/>', '<meta property="og:image" content="/assets/img/og.jpg"/>', '<meta name="twitter:card" content="summary_large_image"/>'];

export async function GET(req: Request) {
  const u = new URL(req.url);
  // the address asked for: after the routing rule this is the page's own address (/menu, /order/deals …);
  // called directly, /api/share?p=/menu
  let p = u.pathname.startsWith('/api/share') ? (u.searchParams.get('p') || '/') : u.pathname + u.search;
  if (!p.startsWith('/') || p.startsWith('//')) p = '/';
  let head = '';
  try {
    const r = await fetch(u.origin + p, { headers: { 'user-agent': 'sanpeggios-link-preview' }, next: { revalidate } });
    const html = await r.text(), end = html.indexOf('</head>');
    head = end > 0 ? html.slice(0, end) : '';
  } catch { /* the plain card below */ }
  const tags = head.match(TAGS) || [];
  const out = (tags.some(t => t.includes('og:title')) ? tags : FALLBACK).map(t => t.replace(/(content|href)="\/(?!\/)/, `$1="${u.origin}/`));
  const body = `<!doctype html><html lang="en"><head><meta charset="utf-8">${out.join('')}<link rel="canonical" href="${u.origin}${p}"></head><body><a href="${p}">Sanpeggio’s Pizza</a></body></html>`;
  return new Response(body, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, s-maxage=300, stale-while-revalidate=86400' } });
}
