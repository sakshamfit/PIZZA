'use client';
// The menu: every offer first (the deals and the dishes that are offers), notices, points, the usual order, favourites, Build Your Own, the diet filter, the category bar that
// follows the scroll, every section, and the brand links at the bottom. Drawn on the server too, so it shows at once.
import { Fragment, useEffect, useRef } from 'react';
import { S, D, ITEM, LIVE, P, pic, here } from '@/lib/order/engine';
import { offerDishes } from '@/lib/order/offers';
import { ui, reduce } from '@/lib/order/ui';
import { Notice, PtsStrip, ReorderCard, FavRow, AdCard, OfferCard, ItemCard, DietRow, dietOn, CatCard, I } from '../bits';

const SECTION_OF: Record<string, string> = { pizza: 'favorites', pasta: 'pastas', sweets: 'desserts', drinks: 'beverages' };

export default function Menu({ arg }: { arg?: string }) {
  const root = useRef<HTMLDivElement>(null);
  const m = ui.mounted;
  // a returning customer's menu waits (hidden, see app.css) until their own block above it is in place, so nothing jumps;
  // its height is kept on this phone so the next visit can leave room for it and show the menu at once
  const top = useRef<HTMLDivElement>(null);
  useEffect(() => { if (m) document.documentElement.classList.add('app-on'); }, [m]);
  useEffect(() => { if (!m || !top.current || !S.store) return; try { localStorage.setItem('sp:toph', JSON.stringify({ w: innerWidth, h: Math.round(top.current.getBoundingClientRect().height) })); } catch (e) { /* only a head start */ } });
  // categories follow the scroll (the chips on phones, the rail on desktop)
  useEffect(() => {
    const chips = [...document.querySelectorAll<HTMLElement>('#cats .cat, #rail .cat[data-cat]')];
    const spy = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return; const k = (e.target as HTMLElement).dataset.cat;
      chips.forEach(c => c.classList.toggle('on', c.dataset.cat === k));
      const on = document.querySelector<HTMLElement>(`#cats .cat[data-cat="${k}"]`), bar = document.getElementById('cats'); if (on && bar) bar.scrollTo({ left: on.offsetLeft + on.offsetWidth <= bar.clientWidth ? 0 : on.offsetLeft - 16, behavior: reduce() ? 'auto' : 'smooth' });
    }), { rootMargin: '-45% 0px -50% 0px' });
    document.querySelectorAll('.msec').forEach(s => spy.observe(s));
    return () => spy.disconnect();
  }, [ui.diet]);
  // /order/menu/wings opens at that section
  useEffect(() => {
    if (!arg) return; const id = requestAnimationFrame(() => { const s = document.getElementById('c-' + (SECTION_OF[arg] || arg)); s && s.scrollIntoView({ behavior: reduce() || !ui.prev ? 'auto' : 'smooth' }); });   // a link from outside lands straight on the section
    return () => cancelAnimationFrame(id);
  }, [arg]);

  const cats = D.cats.filter((c: any) => c.k !== 'build');
  // every offer at the top of the menu: the deals, then the dishes that are offers of their own (a combo made as a dish)
  const deals = D.deals.filter(here), offerIts = offerDishes(m ? S.store : null), offers = deals.length + offerIts.length;
  const shown = ui.diet ? D.items.filter((i: any) => !i.off && here(i) && (i.id === 'byo' || cats.some((c: any) => c.k === D.mcat(i))) && dietOn(i)).length : null;
  return (
    <div className="home" id="home-rest" ref={root}>
      {offers ? <section className="msec offers-sec" id="c-offers" data-cat="offers" aria-label="Offers">
        <div className="sec-h"><h2>Offers</h2><a className="link" href={P('deals')}>See all {offers}</a></div>
        <div className="strip ads">{deals.map((d: any, i: number) => <AdCard key={d.id} d={d} i={i} />)}{offerIts.map((it: any, i: number) => <OfferCard key={'o-' + it.id} it={it} i={deals.length + i} />)}</div>
      </section> : null}
      <div className="me-top" ref={top}>
        {m ? <Notice /> : null}
        {m && S.profile ? <PtsStrip /> : null}
        {m ? <ReorderCard /> : null}
        <div id="fav-row">{m && S.store ? <FavRow /> : null}</div>
      </div>
      <section className="msec byo-sec" id="c-build" data-cat="build" aria-label="Build your own pizza" hidden={!dietOn(ITEM.byo)}><ItemCard it={ITEM.byo} i={0} /></section>
      <DietRow count={shown} />
      <nav className="cats" id="cats" aria-label="Menu categories">{offers ? <a className="cat offers" href={P('menu/offers')} data-cat="offers"><span className="cat-ic" aria-hidden="true"><I n="tag" /></span>Offers</a> : null}{D.cats.map((c: any, i: number) => <a key={c.k} className={'cat' + (i || offers ? '' : ' on')} href={P('menu/' + c.k)} data-cat={c.k}><img src={pic(c.img)} alt="" loading="lazy" fetchPriority="low" decoding="async" />{c.n}</a>)}</nav>
      {cats.map((c: any) => {
        const its = D.items.filter((i: any) => D.mcat(i) === c.k && here(i)); if (!its.length) return null;
        const subs = [...new Set(its.map((i: any) => i.sec))] as string[];
        const visible = its.filter(dietOn).length;
        return (
          <section className="msec" id={'c-' + c.k} data-cat={c.k} aria-label={c.n} key={c.k} hidden={!visible}>
            <div className="sec-h"><h2>{c.n}</h2></div><p className="sec-d">{c.d}</p>
            {its.some((i: any) => i.cat === 'pizza') ? <p className="sec-n">Tap + to add a 14 inch Large. Tap the pizza for other sizes.</p> : null}
            {subs.map(s => { const g = its.filter((i: any) => i.sec === s); const any = g.some(dietOn); return (
              <Fragment key={s}>
                {subs.length > 1 ? <p className="sub-h" hidden={!any}>{s}</p> : null}
                <div className="grid">{g.map((it: any, i: number) => <ItemCard key={it.id} it={it} i={i} hidden={!dietOn(it)} />)}</div>
              </Fragment>); })}
          </section>
        );
      })}
      <section className="brand fx" aria-label="More from Sanpeggio’s"><p className="k" style={{ marginBottom: 10 }}>Handmade is happiness</p><CatCard /><div className="brand-grid">
        <a className="bcard c2" href="/our-story"><img src={pic('superduper')} alt="" loading="lazy" fetchPriority="low" decoding="async" /><b>Our story</b><small>Since 2000, in Chelsea</small></a>
        <a className="bcard c3" href="/inside"><img src={pic('pepperoni')} alt="" loading="lazy" fetchPriority="low" decoding="async" /><b>Inside the kitchen</b><small>How every pie is made</small></a>
        <a className="bcard c4" href="/franchise"><img src={pic('cheese')} alt="" loading="lazy" fetchPriority="low" decoding="async" /><b>Franchise</b><small>Open a Sanpeggio’s</small></a></div></section>
      <footer className="foot"><nav aria-label="Footer"><a href="/locations">Locations</a><a href="/gift-cards">Gift cards</a><a href="/loyalty">Rewards</a><a href="/join-team">Careers</a><a href="/contact-us">Contact</a><a href="/menu">Full menu</a></nav><p>© 2026 Sanpeggio’s Pizza{LIVE ? '' : ' · Preview build: orders are not sent to a store and no card is charged.'}</p></footer>
    </div>
  );
}
export { I };
