// A little helper for the page engines: everything an engine starts (listeners, frames, timers, observers, nodes it added)
// is recorded, so stop() undoes all of it when the component that started the engine goes away.
export type Scope = ReturnType<typeof scope>;

export function scope() {
  const undo: (() => void)[] = [];
  const timers = new Set<ReturnType<typeof setTimeout>>();
  let alive = true;
  const s = {
    get alive() { return alive; },
    on<T extends EventTarget>(target: T | null | undefined, type: string, fn: (e: any) => void, opts?: boolean | AddEventListenerOptions) {
      if (!target) return;
      target.addEventListener(type, fn, opts);
      undo.push(() => target.removeEventListener(type, fn, opts));
    },
    raf(fn: (t: number) => void) { return requestAnimationFrame(t => { if (alive) fn(t); }); },
    later(fn: () => void, ms = 0) { const id = setTimeout(() => { timers.delete(id); if (alive) fn(); }, ms); timers.add(id); return id; },
    clear(id: ReturnType<typeof setTimeout> | undefined) { if (id === undefined) return; clearTimeout(id); clearInterval(id); timers.delete(id); },
    every(fn: () => void, ms: number) { const id = setInterval(() => { if (alive) fn(); }, ms); timers.add(id); return id; },
    io(fn: IntersectionObserverCallback, opts?: IntersectionObserverInit) { const o = new IntersectionObserver((es, ob) => { if (alive) fn(es, ob); }, opts); undo.push(() => o.disconnect()); return o; },
    ro(fn: ResizeObserverCallback) { const o = new ResizeObserver((es, ob) => { if (alive) fn(es, ob); }); undo.push(() => o.disconnect()); return o; },
    mo(fn: MutationCallback) { const o = new MutationObserver((rs, ob) => { if (alive) fn(rs, ob); }); undo.push(() => o.disconnect()); return o; },
    // a node the engine put into the page: taken out again on stop
    add<N extends Node>(n: N): N { undo.push(() => { if (n.parentNode) n.parentNode.removeChild(n); }); return n; },
    then(fn: () => void) { undo.push(fn); },
    stop() {
      if (!alive) return; alive = false;
      timers.forEach(id => { clearTimeout(id); clearInterval(id); }); timers.clear();
      for (let i = undo.length - 1; i >= 0; i--) { try { undo[i](); } catch { /* already gone */ } }
      undo.length = 0;
    },
  };
  return s;
}

export const $ = (sel: string, root: ParentNode = document): any => root.querySelector(sel);
export const $$ = (sel: string, root: ParentNode = document): any[] => [...root.querySelectorAll(sel)];
export const cl = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;
export const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const finePointer = () => matchMedia('(hover: hover) and (pointer: fine)').matches;
