// Small moments that are drawn straight on the page: a dish flying into the bag, the bag bumping, confetti, the chefs.
import { D, topImg } from './engine';
import { reduce, isWide } from './ui';

const $ = (s: string) => document.querySelector(s) as HTMLElement | null;

// the chefs (lib/order/crew.ts) are decoration: nothing breaks if they are off or not started yet
export const crew = (fn: string, ...a: any[]) => {
  if (!D || (!D.set.chefs && fn !== 'hush' && fn !== 'make')) return;
  try { const C = (window as any).Crew; if (C) C[fn](...a); } catch (e) { /* the chefs are only decoration */ }
};

export function bump() {
  [$('#tab-bag'), $('#pane h2')].forEach(b => { if (!b) return; b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); });
}
const bagTarget = () => isWide() ? $('#pane h2') : $('#tab-bag');
// the dish's picture flies in an arc into the bag
export function fly(from: Element | null | undefined) {
  const tgt = bagTarget(); if (!from || !tgt || reduce()) { bump(); return; }
  const r = from.getBoundingClientRect(), t = tgt.getBoundingClientRect(); if (!r.width) { bump(); return; }
  const c = from.cloneNode() as HTMLElement; c.className = 'flyer'; c.removeAttribute('loading');
  Object.assign(c.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
  document.body.append(c);
  const dx = t.left + t.width / 2 - (r.left + r.width / 2), dy = t.top + t.height / 2 - (r.top + r.height / 2);
  const a = c.animate([{ transform: 'translate(0,0) scale(1) rotate(0deg)', opacity: 1 },
    { offset: .55, transform: `translate(${dx * .45}px, ${Math.min(dy * .35, 0) - 70}px) scale(.62) rotate(160deg)`, opacity: 1 },
    { transform: `translate(${dx}px, ${dy}px) scale(.14) rotate(320deg)`, opacity: .5 }], { duration: 720, easing: 'cubic-bezier(.45,0,.55,1)' });
  a.onfinish = () => { c.remove(); bump(); };
}
export function confetti() {
  if (reduce()) return;
  const ks = ['pepperoni', 'mushrooms', 'green-peppers', 'black-olives', 'pineapple', 'onions'];
  for (let i = 0; i < 18; i++) {
    const e = new Image(); e.src = topImg(ks[i % ks.length]); e.className = 'confetti'; e.alt = '';
    e.style.left = (8 + Math.random() * 84) + 'vw'; e.style.top = '-40px'; document.body.append(e);
    e.animate([{ transform: 'translateY(0) rotate(0deg)', opacity: 1 }, { transform: `translateY(${70 + Math.random() * 30}vh) rotate(${360 + Math.random() * 360}deg)`, opacity: 0 }],
      { duration: 1600 + Math.random() * 900, delay: Math.random() * 300, easing: 'cubic-bezier(.3,.6,.4,1)' }).onfinish = () => e.remove();
  }
}
// the longest wording that fits an element at its current width (the header store bar)
export function fitText(el: HTMLElement | null, texts: string[]): string {
  if (!el) return texts[0] || '';
  const rg = document.createRange();
  for (const t of texts) { el.textContent = t; rg.selectNodeContents(el); if (!el.clientWidth || rg.getBoundingClientRect().width <= el.getBoundingClientRect().width + .1) return t; }
  return el.textContent || '';
}
// run once after the opening has gone (about 3 s, once per visit), or now when there is none
export function afterSplash(fn: () => void, ms: number) {
  if ((window as any).SP_SPLASH) document.addEventListener('sp:splash-done', () => setTimeout(fn, ms), { once: true }); else setTimeout(fn, ms);
}
