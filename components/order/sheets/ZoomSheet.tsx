'use client';
// Photo zoom: the 2K original over everything (the dish sheet stays open under it). Pinch, scroll or tap to zoom,
// drag to pan, Escape or × to close. The old openZoom / zoomSet / closeZoom. It lives on its own layer at the end of
// the page, so opening it never closes the sheet it was opened from.
import { useEffect, useRef } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { pic } from '@/lib/order/engine';
import { closeSheet } from '@/lib/order/ui';
import { I } from '../bits';

type Ctl = { open: (k: string, name: string) => void };
let ctl: Ctl | null = null, root: Root | null = null, wait: [string, string] | null = null;

// open the zoom on a photo (lib/order/dish-actions.ts openZoom)
export function showZoom(k: string, name: string) {
  if (ctl) { ctl.open(k, name); return; }
  wait = [k, name];
  if (!root) { const host = document.createElement('div'); host.id = 'zoom-host'; document.body.append(host); root = createRoot(host); root.render(<ZoomLayer />); }
}

function ZoomLayer() {
  const el = useRef<HTMLDivElement>(null), im = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const Z = { el: el.current!, img: im.current!, s: 1, x: 0, y: 0, pts: new Map<number, number[]>(), d0: 0, s0: 1 };
    function zoomSet(s: number, cx?: number, cy?: number) {
      const r = Z.el.getBoundingClientRect();
      s = Math.max(1, Math.min(4, s));
      if (cx != null && cy != null) { const k = s / Z.s; Z.x = cx - r.width / 2 - (cx - r.width / 2 - Z.x) * k; Z.y = cy - r.height / 2 - (cy - r.height / 2 - Z.y) * k; }
      Z.s = s; if (s === 1) { Z.x = 0; Z.y = 0; }
      const mx = (s - 1) * r.width / 2, my = (s - 1) * r.height / 2; Z.x = Math.max(-mx, Math.min(mx, Z.x)); Z.y = Math.max(-my, Math.min(my, Z.y));
      Z.img.style.transform = `translate(${Z.x}px, ${Z.y}px) scale(${s})`; Z.el.classList.toggle('zoomed', s > 1);
    }
    let hideT: any = 0;
    const open = (k: string, name: string) => {
      clearTimeout(hideT);
      Z.img.src = pic(k, '-l'); Z.img.alt = name || ''; const hi = new Image(); hi.onload = () => { if (!Z.el.hidden && Z.img.dataset.k === k) Z.img.src = hi.src; }; hi.src = pic(k, '-xl'); Z.img.dataset.k = k;
      Z.el.hidden = false; Z.s = 1; zoomSet(1); requestAnimationFrame(() => Z.el.classList.add('on')); (Z.el.querySelector('.zoom-x') as HTMLElement).focus({ preventScroll: true });
    };
    const close = () => { Z.el.classList.remove('on'); hideT = setTimeout(() => { Z.el.hidden = true; }, 250); };
    let moved = false, last: number[] | null = null;
    const wheel = (e: WheelEvent) => { e.preventDefault(); zoomSet(Z.s * (e.deltaY < 0 ? 1.18 : 1 / 1.18), e.clientX, e.clientY); };
    const down = (e: PointerEvent) => { if ((e.target as Element).closest('button')) return; Z.pts.set(e.pointerId, [e.clientX, e.clientY]); moved = false; last = [e.clientX, e.clientY]; if (Z.pts.size === 2) { const [a, b] = [...Z.pts.values()]; Z.d0 = Math.hypot(a[0] - b[0], a[1] - b[1]); Z.s0 = Z.s; } Z.el.setPointerCapture(e.pointerId); };
    const move = (e: PointerEvent) => {
      if (!Z.pts.has(e.pointerId)) return; Z.pts.set(e.pointerId, [e.clientX, e.clientY]);
      if (Z.pts.size === 2) { const [a, b] = [...Z.pts.values()]; zoomSet(Z.s0 * Math.hypot(a[0] - b[0], a[1] - b[1]) / Z.d0, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); moved = true; return; }
      if (Z.s > 1 && last) { const dx = e.clientX - last[0], dy = e.clientY - last[1]; if (Math.abs(dx) + Math.abs(dy) > 2) moved = true; Z.x += dx; Z.y += dy; zoomSet(Z.s); }
      last = [e.clientX, e.clientY];
    };
    const up = (e: PointerEvent) => { if (!Z.pts.has(e.pointerId)) return; Z.pts.delete(e.pointerId); if (!moved && !(e.target as Element).closest('button') && Z.pts.size === 0) zoomSet(Z.s > 1 ? 1 : 2.6, e.clientX, e.clientY); last = null; };
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape' && !Z.el.hidden) { e.stopImmediatePropagation(); close(); } };
    Z.el.addEventListener('wheel', wheel, { passive: false }); Z.el.addEventListener('pointerdown', down); Z.el.addEventListener('pointermove', move);
    Z.el.addEventListener('pointerup', up); Z.el.addEventListener('pointercancel', up); addEventListener('keydown', key, true);
    (Z.el.querySelector('.zoom-x') as HTMLElement).onclick = close;
    ctl = { open }; if (wait) { const [k, n] = wait; wait = null; open(k, n); }
    return () => { ctl = null; Z.el.removeEventListener('wheel', wheel); Z.el.removeEventListener('pointerdown', down); Z.el.removeEventListener('pointermove', move); Z.el.removeEventListener('pointerup', up); Z.el.removeEventListener('pointercancel', up); removeEventListener('keydown', key, true); };
  }, []);
  return <div className="zoom" id="zoom" hidden role="dialog" aria-modal="true" aria-label="Photo, zoomed" ref={el}><div className="zoom-stage"><img alt="" ref={im} /></div><button className="sh-x zoom-x" type="button" data-act="zoom-close" aria-label="Close the photo"><I n="x" /></button><p className="zoom-hint">Pinch, scroll or tap to zoom</p></div>;
}

// opened as a sheet (openSheet('zoom', { k, name })): the zoom opens on its own layer instead
export default function ZoomSheet({ k, name }: { k: string; name: string }) {
  useEffect(() => { closeSheet(); if (k) showZoom(k, name); }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}
