'use client';
// The page-wide motion that is not one section's own: blocks fading in as they scroll into view and pages fading into each
// other (was js/fade.js), reveals and tilting cards (js/pages.js), the playfulness layer (lib/site/play.ts) and the chefs
// (lib/site/crew.ts). Each starts once the page is live and undoes itself when the page goes.
import { useEffect } from 'react';
import { scope, $$, finePointer, reduced } from '@/lib/site/scope';
import { startPlay } from '@/lib/site/play';
import { startCrew } from '@/lib/site/crew';

const PICK = 'main h1, main h2, main h3, main h4, main p, main li, main figure, main img, main video, main picture, main form, main label, main .pill, main .card, main .chip, main table, main blockquote, main dl, main canvas, main button,'
  + ' .foot h2, .foot h3, .foot p, .foot li, .foot img, .foot .pill';
const SKIP = '.hero, .rv, [data-nofade], header.bar, .intro, img.rise';
const TEXT = /^(H1|H2|H3|H4|P|LABEL)$/;

// every block of content fades in as it scrolls into view; a click on a link to another page fades this one out first
export function Fades() {
  useEffect(() => {
    const root = document.documentElement;
    if (reduced()) { root.classList.remove('fx', 'fx-pre'); return; }
    const S = scope();
    root.classList.add('fx');
    const io = S.io(es => {
      const hits = es.filter(e => e.isIntersecting).map(e => e.target as HTMLElement);
      hits.sort((a, b) => a.compareDocumentPosition(b) & 4 ? -1 : 1);
      hits.forEach((el, i) => {
        io.unobserve(el);
        el.style.setProperty('--fdd', Math.min(i, 8) * 55 + 'ms');
        el.classList.remove('fd');
        el.classList.add(el.dataset.fd === 'up' ? 'fdup' : 'fdin');
      });
    }, { rootMargin: '0px 0px -4% 0px' });
    const done = (e: AnimationEvent) => {
      const el = e.target as HTMLElement;
      if ((e.animationName === 'fxIn' || e.animationName === 'fxUp') && el.dataset.fd) {
        el.classList.remove('fdin', 'fdup'); el.style.removeProperty('--fdd'); delete el.dataset.fd;
      }
    };
    S.on(window, 'animationend', done, true);
    S.on(window, 'animationcancel', done, true);
    const marked: HTMLElement[] = [];
    $$(PICK).forEach((el: HTMLElement) => {
      if (el.dataset.fd || el.closest(SKIP) || (el.parentElement && el.parentElement.closest('[data-fd]'))) return;
      const cs = getComputedStyle(el);
      if (cs.position === 'fixed') return;
      el.dataset.fd = TEXT.test(el.tagName) && cs.translate === 'none' ? 'up' : 'in';
      el.classList.add('fd'); marked.push(el);
      io.observe(el);
    });
    root.classList.remove('fx-pre');
    S.then(() => marked.forEach(el => { el.classList.remove('fd', 'fdin', 'fdup'); delete el.dataset.fd; el.style.removeProperty('--fdd'); }));

    // page to page: fade out, then go
    S.on(window, 'click', (e: MouseEvent) => {
      const a = e.target instanceof Element ? e.target.closest('a[href]') as HTMLAnchorElement | null : null;
      if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target === '_blank' || a.hasAttribute('download')) return;
      const u = new URL(a.href, location.href);
      if (u.origin !== location.origin || u.protocol.indexOf('http') !== 0) return;
      if (u.pathname === location.pathname && u.search === location.search) return;
      e.preventDefault();
      root.classList.add('leaving');
      setTimeout(() => { location.href = u.href; }, 340);
    });
    S.on(window, 'pageshow', (e: PageTransitionEvent) => { if (e.persisted) root.classList.remove('leaving'); });
    return () => S.stop();
  }, []);
  return null;
}

// .rv blocks rise in when seen; [data-tilt] cards lean toward the pointer
export function Reveals({ tilt = 8 }: { tilt?: number }) {
  useEffect(() => {
    const S = scope();
    const io = S.io(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .14, rootMargin: '0px 0px -6% 0px' });
    $$('.rv').forEach((el: HTMLElement) => {
      const sib = [...(el.parentElement as HTMLElement).children].filter(x => x.classList.contains('rv'));
      el.style.setProperty('--d', Math.min(sib.indexOf(el), 5) * 70 + 'ms'); io.observe(el);
    });
    if (finePointer() && !reduced()) $$('[data-tilt]').forEach((el: HTMLElement) => {
      S.on(el, 'pointermove', (e: PointerEvent) => { const r = el.getBoundingClientRect(); el.style.setProperty('--ry', ((e.clientX - r.left) / r.width - .5) * tilt + 'deg'); el.style.setProperty('--rx', (.5 - (e.clientY - r.top) / r.height) * tilt + 'deg'); });
      S.on(el, 'pointerleave', () => { el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg'); });
    });
    return () => S.stop();
  }, [tilt]);
  return null;
}

export function Play() {
  useEffect(() => startPlay(), []);
  return null;
}

export function Chefs() {
  useEffect(() => startCrew(), []);
  return null;
}
