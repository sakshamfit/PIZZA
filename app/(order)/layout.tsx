// The ordering app's page: title and sharing card, the brand fonts, the app's styles, the opening (chefs and logo, about 3 s).
import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { fontVars } from '@/lib/fonts';
import { SPLASH_JS } from '@/components/order/splash-script';
import { SPLASH_LOGO } from '@/lib/order/splash-logo';
import '@/styles/app.css';
import '@/styles/crew.css';

const SITE = 'https://sanpeggios-pizza.vercel.app';
export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: 'Order Sanpeggio’s Pizza | Pickup & Delivery',
  description: 'Order Sanpeggio’s hand-tossed pizza, wings and pasta for pickup or delivery from seven Birmingham-area kitchens. Online-only deals.',
  icons: { icon: '/assets/img/favicon.png', apple: '/assets/img/apple-touch-icon.png' },
  manifest: '/assets/img/manifest.json',
  openGraph: {
    type: 'website', siteName: 'Sanpeggio’s Pizza', url: SITE + '/', title: 'Order Sanpeggio’s Pizza | Pickup & Delivery',
    description: 'Hand-tossed pizza, wings and pasta from seven Birmingham-area kitchens. Order ahead, skip the wait.',
    images: [{ url: '/assets/img/og.jpg', width: 1200, height: 630, alt: 'The Sanpeggio’s Pizza logo next to a pepperoni pizza on red' }],
  },
  twitter: { card: 'summary_large_image', title: 'Order Sanpeggio’s Pizza | Pickup & Delivery', description: 'Hand-tossed pizza, wings and pasta from seven Birmingham-area kitchens. Order ahead, skip the wait.', images: ['/assets/img/og.jpg'] },
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#E30613' };

// before the first paint: a returning visitor with a store gets the store layout straight away, with room kept for their
// own block on the menu (notices, the usual order, favourites) at the height it had on this phone last time,
// and a straight visit to the bag or checkout starts fetching the bag's photos before the app's code has arrived;
// a first visit (no store yet) opens on the store sheet, so its map's code, style and street picture are fetched first
const EARLY = "try { var s = JSON.parse(localStorage.getItem('sp-app') || '{}'), H = document.documentElement;"
  + " if (!s.store) [['/assets/leaflet/leaflet.min.js', 'script'], ['/assets/leaflet/leaflet.min.css', 'style'], ['/assets/img/app/storemap.webp', 'image']].forEach(function (f) { var l = document.createElement('link'); l.rel = 'preload'; l.href = f[0]; l.as = f[1]; l.fetchPriority = 'high'; document.head.appendChild(l); });"
  + " if (s.store) { H.classList.add('has-store');"
  + " var t = JSON.parse(localStorage.getItem('sp:toph') || 'null'); if (t && Math.abs(t.w - innerWidth) < 2 && t.h >= 0 && t.h < 2000) { H.style.setProperty('--me-top', t.h + 'px'); H.classList.add('top-known'); } }"
  + " if (/^\\/order\\/(bag|checkout)/.test(location.pathname) && s.cart && s.cart.length) JSON.parse(localStorage.getItem('sp:pics') || '[]').slice(0, 6).forEach(function (h, i) {"
  + " if (typeof h !== 'string' || !/^(\\/assets\\/|https:\\/\\/cdn\\.sanity\\.io\\/)/.test(h)) return; var l = document.createElement('link'); l.rel = 'preload'; l.as = 'image'; l.href = h; if (i < 3) l.fetchPriority = 'high'; document.head.appendChild(l); });"
  + " } catch (e) {} document.documentElement.classList.add('no-intro');";

export default function OrderLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={fontVars} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: EARLY }} />
      </head>
      <body className="app">
        <div id="splash" aria-hidden="true" hidden suppressHydrationWarning><canvas className="sp-film" suppressHydrationWarning /><img className="sp-logo" src={SPLASH_LOGO} alt="" width={181} height={150} suppressHydrationWarning /><i className="sp-flood" suppressHydrationWarning /><img className="sp-full" alt="" suppressHydrationWarning /></div>
        <script dangerouslySetInnerHTML={{ __html: SPLASH_JS }} />
        {children}
      </body>
    </html>
  );
}
