// "How we make it" (was js/reel.js): four short videos that play one after another as a single story.
// Tap or click a step to jump to it, drag across the playing video to scrub, hold it for slow motion, arrows and space on
// the keyboard. onPaused tells the page when the Play / Pause button should change its word.
import { scope, $, $$, reduced, finePointer } from './scope';

export type ReelApi = { toggle(): void };

export function startReel(reel: HTMLElement, onPaused: (p: boolean) => void): [() => void, ReelApi] {
  const S = scope();
  const panels = $$('.r-panel', reel) as HTMLElement[], vids = panels.map(p => $('video', p) as HTMLVideoElement);
  const segs = $$('#r-segs .r-seg') as HTMLElement[], bars = segs.map(s => $('i', s) as HTMLElement);
  const flash = $('.r-flash', reel) as HTMLElement | null;
  const reduce = reduced(), fine = finePointer();
  const small = () => document.documentElement.clientWidth < 760;
  let active = 0, inView = false, loaded = false, paused = reduce, raf = 0, gesture: any = null;
  const urls: string[] = [];

  const badges = panels.map(p => { const b = S.add(document.createElement('span')); b.className = 'r-badge'; p.append(b); return b; });
  const badge = (txt: string) => { badges.forEach((b, k) => { b.textContent = txt; b.classList.toggle('show', !!txt && k === active); }); };
  S.then(() => { urls.forEach(u => URL.revokeObjectURL(u)); vids.forEach(v => { v.pause(); }); });

  // each clip is small (0.3-1.3 MB), so it is fetched whole and played from memory: scrubbing is then instant
  async function load() {
    if (loaded) return; loaded = true;
    const order = vids.map((_, k) => (active + k) % vids.length);
    for (const k of order) {
      if (!S.alive) return;
      const v = vids[k], url = (small() ? v.dataset.m : v.dataset.d) || '';
      try { const r = await fetch(url); if (!r.ok) throw new Error(String(r.status)); const u = URL.createObjectURL(await r.blob()); urls.push(u); if (!S.alive) return; v.src = u; }
      catch { if (!S.alive) return; v.src = url; }
      v.preload = 'auto';
      if (k === active) play();
    }
  }
  function play() { const v = vids[active]; if (!inView || paused || !v.src) return; v.playbackRate = 1; const p = v.play(); if (p) p.catch(() => {}); }
  const sync = () => onPaused(paused);
  function setActive(i: number, fromUser?: boolean) {
    const prev = active; active = (i + panels.length) % panels.length;
    panels.forEach((p, k) => p.classList.toggle('on', k === active));
    segs.forEach((s, k) => s.setAttribute('aria-selected', String(k === active)));
    vids.forEach((v, k) => { if (k !== active) { v.pause(); if (k !== prev || fromUser) try { v.currentTime = 0; } catch { /* not loaded */ } } });
    bars.forEach((b, k) => { if (k !== active) b.style.transform = `scaleX(${k < active ? 1 : 0})`; });
    const v = vids[active]; v.preload = 'auto';
    try { v.currentTime = 0; } catch { /* not loaded */ }
    if (fromUser && paused && !reduce) { paused = false; sync(); }
    badge(''); play(); kick();
    if (fromUser && flash) { flash.classList.remove('go'); void flash.offsetWidth; flash.classList.add('go'); }
  }
  // when one step ends the next one plays; after the last, the story starts again
  vids.forEach((v, k) => S.on(v, 'ended', () => { if (k === active && !gesture) setActive(active + 1); }));

  function tick() {
    raf = 0; const v = vids[active];
    if (v.duration) bars[active].style.transform = `scaleX(${Math.min(1, v.currentTime / v.duration)})`;
    if (inView) raf = S.raf(tick);
  }
  const kick = () => { if (!raf && inView) raf = S.raf(tick); };

  S.io(es => {
    const e = es[0];
    if (e.isIntersecting && !loaded) load();
    inView = e.intersectionRatio > .35;
    if (inView) { play(); kick(); } else vids.forEach(v => v.pause());
  }, { threshold: [0, .35, .6], rootMargin: '400px 0px 400px 0px' }).observe(reel);

  segs.forEach((s, k) => S.on(s, 'click', () => setActive(k, true)));
  const toggle = () => { paused = !paused; sync(); paused ? vids[active].pause() : play(); };
  sync();

  // pointer: a tap on another step opens it; on the playing step a tap pauses, a sideways drag scrubs, a hold plays in slow motion
  panels.forEach((p, k) => {
    S.on(p, 'pointerdown', (e: PointerEvent) => {
      if (e.button > 0) return;
      if (k !== active) { gesture = { k, x: e.clientX, y: e.clientY, other: true }; return; }
      const v = vids[active];
      gesture = { k, x: e.clientX, y: e.clientY, t0: v.currentTime || 0, mode: 'tap', id: e.pointerId, w: p.clientWidth };
      gesture.hold = S.later(() => { if (gesture && gesture.mode === 'tap') { gesture.mode = 'slow'; v.playbackRate = .25; if (v.paused && loaded) v.play().catch(() => {}); badge('Slow motion'); p.classList.add('held'); } }, 260);
    });
    S.on(p, 'pointermove', (e: PointerEvent) => {
      const g = gesture; if (!g || g.other || g.k !== k) return;
      const dx = e.clientX - g.x, dy = e.clientY - g.y;
      if (g.mode === 'tap' && Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy)) {
        S.clear(g.hold); g.mode = 'scrub'; vids[k].pause(); badge('Scrubbing'); p.classList.add('held');
        try { p.setPointerCapture(g.id); } catch { /* gone */ }
      }
      if (g.mode === 'tap' && Math.abs(dy) > 12) { S.clear(g.hold); gesture = null; return; }   // a vertical swipe on a phone is a scroll
      if (g.mode === 'scrub') {
        const v = vids[k], d = v.duration || 5;
        const t = Math.max(0, Math.min(d - .05, g.t0 + dx / g.w * d * 1.4));
        try { v.currentTime = t; } catch { /* not loaded */ }
        bars[k].style.transform = `scaleX(${t / d})`;
      }
    });
    const end = (e: PointerEvent) => {
      const g = gesture; gesture = null; if (!g || g.k !== k) return;
      if (g.other) { if (e.type === 'pointerup' && Math.hypot(e.clientX - g.x, e.clientY - g.y) < 12) setActive(k, true); return; }
      S.clear(g.hold); p.classList.remove('held'); badge('');
      const v = vids[k];
      if (g.mode === 'slow') { v.playbackRate = 1; if (paused) v.pause(); }
      else if (g.mode === 'scrub') { if (!paused) play(); }
      else if (e.type === 'pointerup') {
        toggle();
        if (flash) { const r = reel.getBoundingClientRect(); flash.style.setProperty('--fx', (e.clientX - r.left) + 'px'); flash.style.setProperty('--fy', (e.clientY - r.top) + 'px'); flash.classList.remove('go'); void flash.offsetWidth; flash.classList.add('go'); }
      }
    };
    S.on(p, 'pointerup', end); S.on(p, 'pointercancel', end);
    // on a desktop, pointing at a closed step lets it move a little, as a preview
    if (fine) {
      S.on(p, 'pointerenter', () => { if (k === active || !loaded) return; const v = vids[k]; v.playbackRate = .6; v.play().catch(() => {}); });
      S.on(p, 'pointerleave', () => { if (k === active) return; vids[k].pause(); });
    }
  });

  S.on(reel, 'keydown', (e: KeyboardEvent) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); setActive(active + 1, true); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); setActive(active - 1, true); }
    else if (e.key === ' ' || e.key === 'k') { e.preventDefault(); toggle(); }
  });
  segs.forEach((s, k) => s.setAttribute('aria-selected', String(k === active)));
  return [() => S.stop(), { toggle }];
}
