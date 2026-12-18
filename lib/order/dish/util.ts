// Small helpers for the dish, deal, store and builder screens.
import { ui } from '../ui';

// a sharper photo replaces the small one once it has loaded (data-want holds the bigger file)
export function sharpen(el: HTMLImageElement | null | undefined) {
  const big = el && el.dataset.want; if (!el || !big || el.getAttribute('src') === big) return;
  const im = new Image(); im.onload = () => { if (el.dataset.want === big && document.contains(el)) el.src = big; }; im.src = big;
}
// the category of what is open, lit in the desktop rail
export const railOn = (k: string) => { document.querySelectorAll<HTMLElement>('#rail .cat[data-cat]').forEach(a => a.classList.toggle('on', a.dataset.cat === k)); };
export const esc = (s: any) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' } as any)[c]);
// hi: fetched ahead of the photos (the store map on a first visit); a preload of the same style sheet does not count as loaded
export const loadCSS = (href: string, hi?: boolean) => new Promise<void>(res => { if (document.querySelector(`link[rel="stylesheet"][href="${href}"]`)) return res(); const l = document.createElement('link'); l.rel = 'stylesheet'; if (hi) l.setAttribute('fetchpriority', 'high'); l.href = href; l.onload = l.onerror = () => res(); document.head.append(l); });
export const loadScript = (src: string, hi?: boolean) => new Promise((res, rej) => { const s = document.createElement('script'); if (hi) s.setAttribute('fetchpriority', 'high'); s.src = src; s.onload = res; s.onerror = rej; document.head.append(s); });
// the sheet that is up (or sliding up) is still this one
export const sheetUp = () => typeof document !== 'undefined' && document.body.classList.contains('sheet-open');
export const sheetHas = (st: any) => !!ui.sheet && ui.sheet.props && ui.sheet.props.st === st;
// restart a CSS animation on an element (a poke, a pop, a "choose one" shake)
export const replay = (el: Element | null | undefined, cls: string) => { if (!el) return; el.classList.remove(cls); void (el as HTMLElement).offsetWidth; el.classList.add(cls); };
