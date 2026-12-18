'use client';
// The header bar and the phone menu sheet. The bar turns solid once the page hero has scrolled away (or always, on the
// pages that ask for it); on /inside the hero scene says when. The "Order now" pill shows the bag total once the bag has
// something in it.
import { useEffect, useState } from 'react';
import { Jump } from '@/lib/site/markup';
import { ORDER } from '@/lib/site/links';
import { totals, watch, money, bagHref, type Totals } from '@/lib/site/bag';

export type HeaderMode = 'hero' | 'solid' | 'inside';
type Props = { active: string; nav: [string, string][]; more: [string, string][]; mode: HeaderMode };

export default function Header({ active, nav, more, mode }: Props) {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [bag, setBag] = useState<Totals>({ count: 0, sub: 0, total: 0 });

  // solid once the hero is behind us
  useEffect(() => {
    if (mode === 'inside') {
      const on = (e: Event) => setScrolled(!!(e as CustomEvent<boolean>).detail);
      addEventListener('sp:bar', on);
      return () => removeEventListener('sp:bar', on);
    }
    const check = () => { const hero = document.querySelector('.phero') as HTMLElement | null; setScrolled(scrollY > (hero ? hero.offsetHeight - 90 : 10)); };
    addEventListener('scroll', check, { passive: true }); check();
    return () => removeEventListener('scroll', check);
  }, [mode]);

  // the sheet: Escape closes it; on the inner pages the page behind it does not scroll
  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('keydown', key);
    if (mode !== 'inside') document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', key); document.body.style.overflow = ''; };
  }, [open, mode]);

  // the bag total
  useEffect(() => {
    let live = true;
    const paint = () => { totals().then(t => { if (live) setBag(t); }).catch(() => {}); };
    const stop = watch(paint); paint();
    return () => { live = false; stop(); };
  }, []);

  const solid = mode === 'solid' || open || scrolled;
  const cur = (href: string) => (href === '/' + active ? { 'aria-current': 'page' as const } : {});
  const pill = bag.count ? `Bag · ${money(bag.total)}` : 'Order now';
  const close = () => setOpen(false);
  return (
    <>
      <header className={'bar' + (solid ? ' solid' : '')} id="bar">
        <a className="brand" href={ORDER} aria-label="Sanpeggio's Pizza, home"><img src="/assets/img/logo.png" alt="Sanpeggio's Pizza" width={1610} height={993} /></a>
        <nav className="links" aria-label="Main">{nav.map(([h, l]) => <Jump as="a" key={h} href={h} {...cur(h)}>{l}</Jump>)}</nav>
        <div className="bar-cta">
          <a className="pill pill-cream" href={bagHref(bag)} rel="noopener">{pill}</a>
          <button className="pill pill-line menu-btn" type="button" aria-expanded={open} aria-controls="sheet" onClick={() => setOpen(o => !o)}><span>{open ? 'Close' : 'Menu'}</span><i></i></button>
        </div>
      </header>
      <div className="sheet" id="sheet" hidden={!open}>
        <nav aria-label="Mobile">
          {nav.map(([h, l], i) => <Jump as="a" key={h} href={h} style={{ '--i': i } as React.CSSProperties} onClick={close} {...cur(h)}>{l}</Jump>)}
          <Jump as="a" href={ORDER} rel="noopener" style={{ '--i': nav.length } as React.CSSProperties} onClick={close}>Order now</Jump>
        </nav>
        <p className="sheet-more">{more.map(([h, l], i) => <Jump as="a" key={h} href={h} style={{ '--i': nav.length + 1 + i } as React.CSSProperties} onClick={close} {...(h === '/' + active ? { 'aria-current': 'page' } : {})}>{l}</Jump>)}</p>
      </div>
    </>
  );
}
