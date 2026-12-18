'use client';
// The pizza drawn from its choices: the sauce-and-cheese photo on the crust chosen, the toppings in pieces (whole, on a half,
// twice for extra), dropping on as they are added. One drawing for every pizza: the builder and the pizza sheet both use it,
// so a pizza added to the menu (a house pizza, a specialty, a new gourmet pie) gets it by itself.
import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { reduce } from '@/lib/order/ui';
import { pieces, pieceImg, baseImg, baseAlt, type Art } from '@/lib/order/dish/build';

// the pizza under the toppings: the new photo fades in over the old one once it has loaded
function drawBase(box: HTMLElement | null, B: Art, now?: boolean) {
  if (!box) return;
  const src = baseImg(B, B.cfg), top = box.lastElementChild as HTMLElement | null; if (box.dataset.want === src) return;
  box.dataset.want = src; if (top && top.dataset.src === src && box.children.length === 1) return;
  const e = new Image(); e.className = 'base'; e.alt = baseAlt(B.cfg); e.dataset.src = src; e.decoding = 'async';
  const put = () => {
    if (baseImg(B, B.cfg) !== src || !document.contains(box)) return;   // another sauce was picked while this one loaded
    const old = [...box.children]; box.append(e);
    if (now || reduce()) { old.forEach(x => x.remove()); return; }
    e.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 420, easing: 'ease-out' }).onfinish = () => old.forEach(x => x.remove());
  };
  e.onload = put; e.onerror = () => { e.onerror = null; e.src = '/assets/img/app/pie.webp'; };
  e.src = src;
}

export function PizzaArt({ B, id, place = 'whole', className, style, children }: { B: Art; id?: string; place?: string; className?: string; style?: CSSProperties; children?: ReactNode }) {
  const bases = useRef<HTMLSpanElement>(null), first = useRef(true);
  useEffect(() => { drawBase(bases.current, B, first.current); first.current = false; });
  return (
    <div className={'bpz' + (className ? ' ' + className : '')} id={id} data-place={place} style={style}>
      <span className="hl" /><span className="bases" ref={bases} />
      {pieces(B).map(({ k, x, y, r, w, i }) => <img key={k + '.' + ((B.gen || {})[k] || 0) + '.' + i} src={pieceImg(k, i)} alt="" className={'tp' + (B.anim && B.anim.has(k) && !reduce() ? ' drop' : '')} data-k={k} style={{ left: x.toFixed(2) + '%', top: y.toFixed(2) + '%', width: w + '%', rotate: r + 'deg', '--r0': (r + 90) + 'deg', '--dl': (i * 35) + 'ms' } as CSSProperties} />)}
      {children}
    </div>
  );
}
