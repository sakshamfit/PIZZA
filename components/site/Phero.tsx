'use client';
// The red page hero: drifting wordmark rows, two floating photos, toppings that dodge the pointer, and a spinning badge
// that points down the page. The words come in already written (and already edited by the owner) from the page.
import { useEffect, useRef, type ReactNode } from 'react';
import { scope, finePointer, reduced } from '@/lib/site/scope';

const TOPS = ['pepperoni-1', 'basil-2', 'mushroom-1', 'olive-2', 'tomato-1', 'pepper-2'];

type Props = {
  rows: string; kicker: ReactNode; h1: ReactNode; lede: ReactNode; pills: ReactNode;
  imgs: [string, string][]; badge: [string, string, string]; short?: boolean; extra?: ReactNode;
};

export function Badge({ target, label, text }: { target: string; label: string; text: string }) {
  return (
    <a className="badge-spin" href={`#${target}`} aria-label={label}>
      <svg viewBox="0 0 200 200" aria-hidden="true"><defs><path id={`bp-${target}`} d="M100,100 m-74,0 a74,74 0 1,1 148,0 a74,74 0 1,1 -148,0" /></defs><circle cx="100" cy="100" r="98" /><text><textPath href={`#bp-${target}`}>{text}</textPath></text></svg>
      <b>↓</b>
    </a>
  );
}

export default function Phero({ rows, kicker, h1, lede, pills, imgs, badge, short, extra }: Props) {
  const ref = useRef<HTMLElement>(null);
  const row = (rows + '  ').repeat(8);

  // drifting rows, floating photos, toppings that dodge the pointer and hop when tapped
  useEffect(() => {
    const hero = ref.current; if (!hero) return;
    const S = scope(), fine = finePointer(), reduce = reduced();
    const rowEls = [...hero.querySelectorAll<HTMLElement>('.phero-rows .row')], floats = [...hero.querySelectorAll<HTMLElement>('.phero-float')], tops = [...hero.querySelectorAll<HTMLElement>('.phero-top')];
    const P = { x: 0, y: 0, tx: 0, ty: 0, px: -999, py: -999 };
    if (fine) S.on(window, 'pointermove', (e: PointerEvent) => { P.tx = e.clientX / innerWidth * 2 - 1; P.ty = e.clientY / innerHeight * 2 - 1; P.px = e.clientX; P.py = e.clientY; }, { passive: true });
    const T = tops.map((el, i) => ({ el, x: 0, y: 0, vx: 0, vy: 0, ph: i * 1.7 }));
    T.forEach(t => S.on(t.el, 'pointerdown', () => { t.vy -= 18; t.vx += (Math.random() - .5) * 20; }));
    let vis = true;
    S.io(es => { vis = es[0].isIntersecting; if (vis) S.raf(loop); }).observe(hero);
    function loop(now: number) {
      if (!vis) return;
      const t = now / 1000, sy = scrollY, W = innerWidth;
      P.x += (P.tx - P.x) * .06; P.y += (P.ty - P.y) * .06;
      rowEls.forEach((r, i) => { const d = i % 2 ? 1 : -1; r.style.transform = `translate3d(${d * (sy * .5 + (t * 16) % (W * .5)) - (d > 0 ? W * .5 : 0) + P.x * d * 20}px, ${P.y * 8}px, 0)`; });
      if (!reduce) floats.forEach((f, i) => { const k = i ? -1 : 1; f.style.transform = `translate3d(${P.x * 18 * k}px, ${Math.sin(t * .9 + i * 2) * 8 + P.y * 12 * k - sy * (i ? .16 : .08)}px, 0)`; });
      for (const p of T) {
        const r = p.el.getBoundingClientRect(), cx = r.left + r.width / 2 - p.x, cy = r.top + r.height / 2 - p.y;
        const dx = cx + p.x - P.px, dy = cy + p.y - P.py, d = Math.hypot(dx, dy);
        let fx = 0, fy = 0; if (d < 150 && d > .1) { const f = (1 - d / 150) * 2.6; fx = dx / d * f; fy = dy / d * f; }
        p.vx = (p.vx + fx - p.x * .07) * .86; p.vy = (p.vy + fy - p.y * .07) * .86; p.x += p.vx; p.y += p.vy;
        const bob = reduce ? 0 : Math.sin(t * 1.2 + p.ph) * 7;
        p.el.style.transform = `translate3d(${p.x}px, ${p.y + bob}px, 0) rotate(${(reduce ? 0 : t * 12) + p.ph * 50 + p.x}deg)`;
      }
      S.raf(loop);
    }
    S.raf(loop);
    return () => S.stop();
  }, []);

  return (
    <section className={'phero' + (short ? ' phero--short' : '')} id="top" ref={ref}>
      <div className="phero-rows" aria-hidden="true"><div className="row fill">{row}</div><div className="row line">{row}</div><div className="row fill">{row}</div><div className="row line">{row}</div></div>
      <div className="wrap phero-in">
        <div className="phero-copy">
          <p className="kicker">{kicker}</p>
          {h1}
          <p className="lede">{lede}</p>
          <p className="pills">{pills}</p>
        </div>
        <div className="phero-art">
          {imgs.map(([src, alt], i) => (
            <div className={`phero-float f${i + 1}`} key={i}>
              <figure className="phero-card"><img src={src} alt={alt} {...(i === 0 ? { fetchPriority: 'high' as const } : { loading: 'lazy' as const })} decoding="async" /></figure>
            </div>
          ))}
          {TOPS.map((t, i) => <img key={t} className={`phero-top t${i}`} src={`/assets/img/toppings/${t}.webp`} alt="" aria-hidden="true" />)}
          <Badge target={badge[0]} label={badge[1]} text={badge[2]} />
        </div>
      </div>{extra}
    </section>
  );
}
