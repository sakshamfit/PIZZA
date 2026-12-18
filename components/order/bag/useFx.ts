'use client';
// Blocks marked .fx fade in as they scroll into view (the old fxObserve): run after every drawing of a screen.
import { useEffect } from 'react';

export function useFx() {
  useEffect(() => {
    const els = [...document.querySelectorAll<HTMLElement>('#view .fx:not(.in)')]; if (!els.length) return;
    if (!('IntersectionObserver' in window)) { els.forEach(e => e.classList.add('in')); return; }
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -6% 0px' });
    els.forEach(e => io.observe(e)); return () => io.disconnect();
  });
}
