// What every brand page does first: read the content, send a hidden page home, put the owner's edits in place,
// and read the menu, stores and deals into the tables the page draws from.
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { content, BUILT_IN, type Content } from '@/lib/cms/store';
import { setEdits } from './texts';
import { model, nowCentral, type Site } from './model';

export const SITE_URL = 'https://sanpeggios-pizza.vercel.app';
const BUILT: Content = { ...BUILT_IN, pages: {} };

// the content; if even the built-in copy cannot be read through the store, the built-in copy as it is
// (Next's own signals, such as a redirect, pass straight through)
async function read(): Promise<Content> {
  try { return await content(); } catch (e) {
    if (e && typeof e === 'object' && 'digest' in e) throw e;
    console.error('content', (e as Error).message);
    return BUILT;
  }
}

export async function pageData(slug: string): Promise<Site> {
  const c = await read();
  if (c.pages && c.pages[slug] && c.pages[slug].hidden) redirect('/');
  const [today, wd] = nowCentral();
  try {
    const site = model(c, today, wd);
    setEdits(c.pages, slug);
    return site;
  } catch (e) {   // content the pages cannot read: the page as it was built
    console.error('page', slug, (e as Error).message);
    setEdits({}, slug);
    return model(BUILT, today, wd);
  }
}

// title and description: the owner's, or the page's own
export async function pageMeta(slug: string, title: string, description: string | ((c: Content) => string)): Promise<Metadata> {
  const c = await read();
  const p = (c.pages && c.pages[slug]) || { title: '', description: '' };
  let own = typeof description === 'string' ? description : '';
  if (typeof description === 'function') try { own = description(c); } catch { own = description(BUILT_IN); }
  const t = p.title || title, d = p.description || own;
  return {
    title: t, description: d,
    icons: { icon: [{ url: '/assets/img/favicon.png', type: 'image/png' }], apple: '/assets/img/apple-touch-icon.png' },
    openGraph: { type: 'website', siteName: 'Sanpeggio’s Pizza', title: t, description: d, url: `${SITE_URL}/${slug}`,
      images: [{ url: `${SITE_URL}/assets/img/og.jpg`, width: 1200, height: 630, alt: 'The Sanpeggio’s Pizza logo next to a pepperoni pizza on red' }] },
    twitter: { card: 'summary_large_image', title: t, description: d, images: [`${SITE_URL}/assets/img/og.jpg`] },
  };
}
