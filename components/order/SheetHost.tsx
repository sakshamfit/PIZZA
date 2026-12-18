'use client';
// The sheet: the panel that slides up from the bottom (phones) or opens in the middle (desktop). Drag its top down to close
// it, Escape closes it, Tab stays inside it. What is inside comes from components/order/sheets (by kind).
import { useEffect, useRef, useState } from 'react';
import { ui, closeSheet, isWide } from '@/lib/order/ui';
import { crew } from '@/lib/order/fx';
import { SHEETS } from './sheets';

// The close button takes the focus (and its ring) only for someone using the keyboard; after a tap, or when a sheet opens
// by itself, the sheet takes the focus quietly, so no ring shows on the × (Safari draws one for focus set by the page).
let viaKeys = false;
if (typeof window !== 'undefined') { addEventListener('keydown', () => { viaKeys = true; }, true); addEventListener('pointerdown', () => { viaKeys = false; }, true); }

export default function SheetHost() {
  const s = ui.sheet;
  const [shown, setShown] = useState<typeof s>(null), [open, setOpen] = useState(false);
  const el = useRef<HTMLElement>(null), last = useRef<Element | null>(null), drag = useRef<{ y: number; dy: number; id: number } | null>(null);
  // open: draw it, then slide it in on the next frames; close: slide out, then remove it
  useEffect(() => {
    if (s) {
      if (!shown) last.current = document.activeElement;
      setShown(s); document.body.style.overflow = 'hidden';
      const id = requestAnimationFrame(() => requestAnimationFrame(() => { setOpen(true); document.body.classList.add('sheet-open'); }));
      return () => cancelAnimationFrame(id);
    }
    if (!shown) return;
    crew('hush'); setOpen(false); document.body.classList.remove('sheet-open'); document.body.style.overflow = '';
    const t = setTimeout(() => setShown(null), 380);
    const f = last.current as HTMLElement | null; if (f && document.contains(f)) f.focus({ preventScroll: true });
    return () => clearTimeout(t);
  }, [s && s.key]);   // eslint-disable-line react-hooks/exhaustive-deps
  // focus the close button, the sheet itself or what the sheet asked for, once it is in
  useEffect(() => {
    if (!s) return; const t = setTimeout(() => { const root = el.current; if (!root) return; const f = (s.opts.focus && s.opts.focus !== '.sh-x' && root.querySelector(s.opts.focus)) || (viaKeys ? root.querySelector('.sh-x') : root); (f as HTMLElement | null)?.focus({ preventScroll: true }); }, 60);
    return () => clearTimeout(t);
  }, [s && s.key]);   // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (!ui.sheet) return;
      if (e.key === 'Escape') closeSheet();
      if (e.key === 'Tab' && el.current) {
        const f = [...el.current.querySelectorAll<HTMLElement>('button:not([disabled]), input, select, textarea, a[href]')].filter(x => x.offsetParent); if (!f.length) return;
        const a = f[0], z = f[f.length - 1]; if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
      }
    };
    addEventListener('keydown', key); return () => removeEventListener('keydown', key);
  }, []);
  const cur = s || shown;
  const Body = cur ? SHEETS[cur.kind] : null;
  // drag the top of the sheet down to close it (phones)
  const down = (e: React.PointerEvent) => {
    if (isWide() || !(e.target as Element).closest('.grab, .sh-head') || (e.target as Element).closest('button, input, select')) return;
    drag.current = { y: e.clientY, dy: 0, id: e.pointerId }; el.current?.classList.add('dragging'); el.current?.setPointerCapture(e.pointerId);
  };
  const move = (e: React.PointerEvent) => { const d = drag.current; if (!d || e.pointerId !== d.id || !el.current) return; d.dy = Math.max(0, e.clientY - d.y); el.current.style.transform = `translateY(${d.dy}px)`; };
  const end = () => { const d = drag.current; if (!d || !el.current) return; el.current.classList.remove('dragging'); drag.current = null; el.current.style.transform = ''; if (d.dy > 110) closeSheet(); };
  return <>
    <div className="scrim" id="scrim" hidden={!cur} data-act="close" onClick={() => closeSheet()} />
    <section ref={el} tabIndex={-1} className={'sheet' + (cur && cur.opts.full ? ' full' : '') + (cur && cur.opts.cls ? ' ' + cur.opts.cls : '')} id="sheet" role="dialog" aria-modal="true" aria-label={(cur && cur.opts.label) || 'Details'} hidden={!cur}
      onPointerDown={down} onPointerMove={move} onPointerUp={end} onPointerCancel={end} data-open={open ? '1' : undefined}>
      {cur ? <><div className="grab" aria-hidden="true" />{Body ? <Body key={cur.key} {...cur.props} /> : null}</> : null}
    </section>
  </>;
}
