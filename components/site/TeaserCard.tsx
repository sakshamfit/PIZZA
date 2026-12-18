'use client';
// Build-your-own preview card: toppings keep landing on the little pizza while it is on screen; the card opens the builder.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { scope, reduced } from '@/lib/site/scope';
import { APP } from '@/lib/site/links';

const KINDS: [string, number, number, number][] = [['pepperoni', 4, 7, .135], ['mushroom', 3, 5, .125], ['olive', 4, 7, .07], ['pepper', 3, 5, .15], ['basil', 4, 4, .12]];
const money = (v: number) => '$' + v.toFixed(2);

export default function TeaserCard({ copy, base, top, startPrice, pie }: { copy: ReactNode; base: number; top: number; startPrice: string; pie: string }) {
  const card = useRef<HTMLAnchorElement>(null), layer = useRef<HTMLDivElement>(null), price = useRef<HTMLElement>(null);
  const [n, setN] = useState<number | null>(null);

  useEffect(() => {
    const el = card.current, lay = layer.current; if (!el || !lay) return;
    const S = scope(), reduce = reduced();
    let step = 0, timer: any, live = false, seed = 9;
    const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    const show = (k: number) => { setN(k); if (!reduce && price.current) price.current.animate([{ transform: 'scale(1.12)' }, { transform: 'none' }], { duration: 380, easing: 'ease-out' }); };
    const drop = ([file, variants, count, size]: [string, number, number, number]) => {
      for (let i = 0; i < count; i++) {
        const r = 36 * Math.sqrt(rnd()), a = rnd() * 6.283, im = new Image();
        im.src = `/assets/img/toppings/${file}-${i % variants + 1}.webp`; im.alt = '';
        im.style.cssText = `left:${(50 + r * Math.cos(a)).toFixed(1)}%;top:${(50 + r * Math.sin(a)).toFixed(1)}%;width:${size * 100}%;--r0:${(rnd() * 360) | 0}deg;--r1:${(rnd() * 360) | 0}deg;--dl:${i * 60}ms`;
        lay.append(im);
      }
    };
    const tick = () => {
      if (!live) return;
      if (step < KINDS.length) { drop(KINDS[step]); step++; show(step); timer = S.later(tick, 1200); }
      else { [...lay.children].forEach(c => { c.classList.add('out'); S.later(() => c.remove(), 340); }); step = 0; show(0); timer = S.later(tick, 900); }
    };
    S.then(() => { lay.textContent = ''; });
    if (reduce) { KINDS.slice(0, 3).forEach(drop); setN(3); return () => S.stop(); }
    S.io(es => { live = es[0].isIntersecting; S.clear(timer); if (live) timer = S.later(tick, 350); }, { threshold: .3 }).observe(el);
    S.on(el, 'pointermove', (e: PointerEvent) => { const r = el.getBoundingClientRect(); el.style.setProperty('--mx', (e.clientX - r.left) + 'px'); el.style.setProperty('--my', (e.clientY - r.top) + 'px'); });
    return () => S.stop();
  }, []);

  return (
    <a className="tz" href={APP.build} aria-label="Build your own pizza. Open the builder" ref={card}>
      {copy}
      <div className="tz-pie" aria-hidden="true"><div className="tz-spin"><img src={pie} alt="" loading="lazy" width={1100} height={1106} /><div className="tz-layer" ref={layer}></div></div></div>
      <div className="tz-steps" aria-hidden="true">
        <span className="tz-step"><i>1</i>Size<b>14”</b></span>
        <span className="tz-step"><i>2</i>Crust<b>NY</b></span>
        <span className="tz-step tz-on"><i>3</i>Toppings<b className="tz-n">{n ?? 0}</b></span>
        <strong className="tz-price" data-base={base} data-top={top} ref={price}>{n === null ? startPrice : money((base || 14.49) + n * (top || 2.25))}</strong>
      </div>
    </a>
  );
}
