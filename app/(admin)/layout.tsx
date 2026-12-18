// The admin page's own page shell (/admin): its fonts and its stylesheet, nothing from the website or the ordering app.
import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { fontVars } from '@/lib/fonts';
import '@/styles/admin/admin.css';

// a shared admin link shows a proper card (the brand picture), and stays out of search engines
const SITE = 'https://sanpeggios-pizza.vercel.app', DESC = 'Change the menu, prices, deals, stores, opening hours and pages of the Sanpeggio’s website.';
export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: 'Sanpeggio’s admin',
  description: DESC,
  openGraph: { type: 'website', siteName: 'Sanpeggio’s Pizza', url: SITE + '/admin', title: 'Sanpeggio’s admin', description: DESC, images: [{ url: '/assets/img/og.jpg', width: 1200, height: 630, alt: 'The Sanpeggio’s Pizza logo next to a pepperoni pizza on red' }] },
  twitter: { card: 'summary_large_image', title: 'Sanpeggio’s admin', description: DESC, images: ['/assets/img/og.jpg'] },
  robots: { index: false, follow: false },
  icons: { icon: [{ url: '/assets/img/favicon.png', type: 'image/png' }], apple: '/assets/img/apple-touch-icon.png' },
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#FFF8EA' };

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={fontVars}>
      <body>
        {children}
        <noscript>This page needs JavaScript.</noscript>
      </body>
    </html>
  );
}
