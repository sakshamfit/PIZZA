// The brand pages (menu, catering, offers, stores, our story …): their own root layout, fonts and stylesheets.
import type { Viewport } from 'next';
import type { ReactNode } from 'react';
import { fontVars } from '@/lib/fonts';
import '@/styles/site/site.css';
import '@/styles/site/pages.css';
import '@/styles/site/appbar.css';
import '@/styles/site/crew.css';
import '@/styles/site/menu.css';
import '@/styles/site/catering.css';
import '@/styles/site/offers.css';
import '@/styles/site/franchise.css';

export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#E30613' };

// before the first paint: the page fades in, and the blocks that fade in as they are reached wait hidden until the page is
// live (a safety timer shows them anyway if the scripts never arrive)
const BOOT = "if(!matchMedia('(prefers-reduced-motion: reduce)').matches){var r=document.documentElement;r.classList.add('fx','fx-pre');setTimeout(function(){r.classList.remove('fx-pre')},4000)}";

export default function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={fontVars} data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: BOOT }} />
      </head>
      <body className="page logo-landed has-abar" suppressHydrationWarning>{children}</body>
    </html>
  );
}
