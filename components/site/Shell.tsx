// Every brand page: the header, the page itself, the closing "Happiness is handmade" block with the footer, and the
// page-wide motion (fades, reveals, toys, chefs) and the ordering app's tab bar.
import type { ReactNode } from 'react';
import Header, { type HeaderMode } from './Header';
import AppBar from './AppBar';
import { Fades, Reveals, Play, Chefs } from './Effects';
import { Jump } from '@/lib/site/markup';
import { t, tp } from '@/lib/site/texts';
import { ORDER } from '@/lib/site/links';
import type { Site } from '@/lib/site/model';

export function Closing({ site }: { site: Site }) {
  const c = site.contact;
  return (
    <section className="order" id="order">
      <div className="wrap order-in">
        <Jump as="h2" className="rv">{t('Happiness is *handmade.*')}</Jump>
        <p className="rv">{tp(c.footerLine)}</p>
        <p className="pills rv"><a className="pill pill-red" href={ORDER} rel="noopener">{t('Order now')} <b></b></a><a className="pill pill-ink" href={c.ig} rel="noopener">{tp(c.igName)}</a></p>
        <p className="toy-hint rv">{t('Psst, the toppings below are yours to toss around')}</p>
      </div>
      <footer className="foot wrap">
        <a className="foot-logo" href={ORDER} aria-label="Home"><img src="/assets/img/logo.png" alt="" width={1610} height={993} loading="lazy" /></a>
        <nav aria-label="Footer">{site.nav.map(([h, l]) => <Jump as="a" key={h} href={h}>{l}</Jump>)}</nav>
        <ul className="foot-more">
          {site.more.map(([h, l]) => <li key={h}><Jump as="a" href={h}>{l}</Jump></li>)}
          <li><Jump as="a" href={c.ig} rel="noopener">{c.igName}</Jump></li>
        </ul>
        <p>{c.copyright}</p>
      </footer>
    </section>
  );
}

type Props = { slug: string; site: Site; mode?: HeaderMode; tilt?: number; children: ReactNode };
export default function Shell({ slug, site, mode = 'hero', tilt = 8, children }: Props) {
  return (
    <>
      <Header active={slug} nav={site.nav} more={site.more} mode={mode} />
      <main className={`page-${slug || 'inside'}`}>
        {children}
        <Closing site={site} />
      </main>
      <Reveals tilt={tilt} />
      <AppBar />
      <Play />
      <Chefs />
      <Fades />
    </>
  );
}
