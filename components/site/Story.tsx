'use client';
// Our story: words that light up as you read, numbers that count up, chapters that stack as they scroll by.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { scope, cl, mix, reduced } from '@/lib/site/scope';

const HOT = /^(2000|Chelsea|Pat|Mike|Tim|Pegg|Sanford|homestyle|themselves\.|tradition\.)/;

export function Scrub({ text }: { text: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    const p = ref.current; if (!p) return;
    const S = scope(), words = [...p.querySelectorAll('.sw')];
    const run = () => {
      const r = p.getBoundingClientRect(), k = cl((innerHeight * .82 - r.top) / (r.height + innerHeight * .35));
      const n = Math.round(k * words.length);
      words.forEach((w, i) => { const on = i < n; w.classList.toggle('on', on); w.classList.toggle('hot', on && w.classList.contains('hot-w')); });
    };
    S.on(window, 'scroll', run, { passive: true }); run();
    return () => S.stop();
  }, []);
  return <p className="scrub" data-scrub="" ref={ref}>{text.split(/(\s+)/).map((w, i) => /^\s+$/.test(w) ? w : w ? <span key={i} className={'sw' + (HOT.test(w) ? ' hot-w' : '')}>{w}</span> : null)}</p>;
}

// a number that counts up the first time it is seen (from 25 below it when plain, otherwise from 0)
export function Count({ to, plain, ms = 1400 }: { to: number; plain?: boolean; ms?: number }) {
  const ref = useRef<HTMLElement>(null);
  const [v, setV] = useState(to);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const S = scope(), from = plain ? to - 25 : 0;
    setV(from);
    S.io((es, ob) => {
      if (!es[0].isIntersecting) return; ob.disconnect();
      const t0 = performance.now(), go = (now: number) => { const k = Math.min(1, (now - t0) / ms); setV(Math.round(mix(from, to, 1 - Math.pow(1 - k, 3)))); if (k < 1) S.raf(go); };
      S.raf(go);
    }, { threshold: .6 }).observe(el);
    return () => S.stop();
  }, [to, plain, ms]);
  return <strong data-count={to} {...(plain ? { 'data-plain': '' } : {})} ref={ref}>{v}</strong>;
}

// the chapters shrink and dim a little as the next one slides over them (wide screens)
export function Stack({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const box = ref.current; if (!box || reduced()) return;
    const S = scope(), chaps = [...box.querySelectorAll<HTMLElement>('.chap')];
    const run = () => {
      if (innerWidth < 900) { chaps.forEach(c => { c.style.transform = ''; }); return; }
      chaps.forEach((c, i) => {
        const next = chaps[i + 1]; if (!next) return;
        const k = cl(1 - (next.getBoundingClientRect().top - c.getBoundingClientRect().top) / c.offsetHeight);
        c.style.transform = `scale(${1 - k * .06})`; c.style.filter = `brightness(${1 - k * .25})`;
      });
    };
    S.on(window, 'scroll', run, { passive: true }); run();
    return () => S.stop();
  }, []);
  return <div className="stack" ref={ref}>{children}</div>;
}
