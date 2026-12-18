// Addresses. The ordering app moved from index.html#… to /order/…; the brand pages keep their own addresses (/catering …).
export const ORDER = '/order';
export const APP = {
  menu: '/order',
  deals: '/order/deals',
  build: '/order/build',
  bag: '/order/bag',
  orders: '/order/orders',
  more: '/order/more',
  category: (k: string) => `/order/menu/${k}`,
  store: (k: string) => `/order?store=${encodeURIComponent(k)}`,
};

// an old-style address (as the owner may still write it in the CMS) -> the new one
export function mapHref(u: string): string {
  const m = /^index\.html([?#].*)?$/i.exec(u);
  if (m) {
    const rest = m[1] || '';
    if (rest.startsWith('?')) return ORDER + rest;
    const h = rest.slice(1);
    if (!h || h === 'menu') return APP.menu;
    if (h.startsWith('menu/')) return APP.category(h.slice(5));
    return `${ORDER}/${h}`;
  }
  const p = /^([a-z0-9-]+)\.html([?#].*)?$/i.exec(u);
  if (p) return `/${p[1]}${p[2] || ''}`;
  return u;
}
