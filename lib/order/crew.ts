// @ts-nocheck
/* The chefs from the Sanpeggio's logo. One chef pops up only when you select something (open a dish, add it, add a deal,
   pick a topping) and says something about it: "Chicken Tikka Masala? Spicy pick, good choice!" Nothing else: no hello,
   no wandering, no tricks (the user found the rest distracting, 22 Nov 2026). They stand behind the tab bar on phones,
   behind the bottom edge on desktop, behind a toast or the top of an open sheet.
   Each chef is a puppet built from the logo film's own drawings (/assets/sprites/*.webp): body, eyes that blink, brows,
   a hat that tips and, for the middle chef, the arm with the pizza peel that waves.
   When something has a good add-on, the chef suggests it ("Add breadsticks? Great combo!") and tapping the bubble adds it.
   API: Crew.react(text, { onTap, ms }), Crew.choose(id, name), Crew.added(id, name), Crew.deal(id), Crew.hush(), Crew.make(c, k) for the order tracker scene */
// started once by the ordering app in the browser
export function startCrew() {
  if (window.Crew) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const app = document.body.classList.contains('app');
  // stage coordinates of each drawing (from assets/sprites/sprites.json): x, y, w, h
  const P = { 'L-brow1': [611, 402, 22, 14], 'L-brow2': [572, 425, 18, 19], 'L-eye': [593, 432, 16, 27], 'L-hat': [445, 243, 238, 202], 'L-base': [420, 319, 346, 542],
    'M-brow1': [809, 340, 25, 12], 'M-brow2': [858, 347, 24, 15], 'M-eye': [856, 359, 18, 25], 'M-arm': [893, 105, 295, 417], 'M-hat': [751, 208, 265, 147], 'M-base': [637, 290, 318, 506],
    'R-brow1': [1093, 410, 26, 12], 'R-brow2': [1139, 432, 16, 28], 'R-eye': [1112, 444, 24, 23], 'R-hat': [1072, 262, 244, 211], 'R-base': [891, 365, 322, 485] };
  const CHEFS = {
    L: { parts: ['L-base', 'L-brow1', 'L-brow2', 'L-eye', 'L-hat'], hat: [585, 372], box: [420, 243, 346, 618], slot: .06 },
    M: { parts: ['M-base', 'M-brow1', 'M-brow2', 'M-eye', 'M-arm', 'M-hat'], hat: [852, 318], arm: [914, 484], box: [637, 105, 551, 691], slot: .36 },
    R: { parts: ['R-base', 'R-brow1', 'R-brow2', 'R-eye', 'R-hat'], hat: [1150, 418], box: [891, 262, 425, 588], slot: .7 },
  };
  const LINES = {
    tikka: 'Chicken Tikka Masala? Spicy pick, good choice!', superduper: 'Ten toppings! You mean business.', 'mr-meaty': 'Mr. Meaty! A person of taste.',
    supreme: 'Supreme? Supremely good choice!', veggie: 'Very Veggie, very good!', hawaiian: 'Hawaiian Punch! Sweet one.', fajita: 'Fajita Fiesta! Olé!',
    meatballs: 'Chef Dan’s favorite. Good one!', bbq: 'BBQ Chicken, smoky and good!', buffalo: 'Buffalo Chicken? Brave and tasty!', white: 'The White! Garlic lovers unite.',
    alfredo: 'Spinach & Bacon Alfredo, creamy pick!', pesto: 'Pesto! Fresh choice.', pepperoni: 'The classic. Respect!', cheese: 'Simple and perfect.',
    byo: 'Build it your way, chef!', wings: 'Wings! Mild or hot?', boneless: 'Boneless, no mess. Nice!', cheesebread: 'Cheese bread is always a yes.',
    breadsticks: 'Breadsticks, the perfect sidekick.', greek: 'A Greek salad! Good balance.', tossed: 'Fresh and crunchy, good one!', dip: 'Extra dip? Smart.',
    spaghetti: 'Spaghetti night!', 'alfredo-pasta': 'Fettuccine Alfredo, so creamy!', lasagna: 'Lasagna! Layers of love.', ziti: 'Baked ziti, comfort food!',
    kids: 'One for the little chef!', 'cal-supreme': 'Calzone! Pizza’s cozy cousin.', 'cal-veggie': 'Veggie calzone, good one!', 'cal-byo': 'Your own calzone? Nice!',
    'sub-italian': 'The Italian sub, bellissimo!', 'sub-chicken': 'Chicken sub, good choice!', 'sub-meatball': 'Meatball sub, yes chef!', 'sub-ham': 'Ham & cheese, a classic!',
    'sub-veggie': 'Veggie sub, crisp pick!', cookie: 'Cookie for dessert? Smart.', tiramisu: 'Tiramisu! Sweet finish.', limoncello: 'Limoncello cake, so fresh!',
    'two-litre': 'Drinks for the table!', bottle: 'Ice cold, good call.', tea: 'Sweet tea, very Alabama!', fountain: 'Refreshing!',
    family: 'Family night! Everyone’s happy.', duo: 'Two pizzas at $12 each. Deal!', bogopizza: 'Second pizza half off. Smart!', bogopasta: 'Pasta for two, half off!',
    bogowings: 'Double wings, half off the second!', freedel: 'Free delivery over $40!', breadsticks_deal: 'Free breadsticks, yes please!', lunch: 'Lunch in 7 minutes. We’re fast!',
  };
  const GOOD = ['Good choice!', 'Good one!', 'Ooh, nice pick!', 'Great taste!', 'Yes, chef!', 'That one’s a favorite!'];
  const ADDED = ['In the bag!', 'Great pick!', 'Coming right up!', 'Good one!', 'Into the oven soon!'];
  const TAPS = ['Hey! Hungry?', 'Fresh dough, every day.', 'Hand-tossed, just for you.', 'Hee hee, that tickles!', 'Pizza time?', 'Happiness is handmade!', 'Try the Super-Duper!', 'We’re the chefs from the logo!'];
  const pick = a => a[Math.floor(Math.random() * a.length)];

  let layer, chefs = {}, ready = false, busy = 0, lastWho = 'R', lastUser = Date.now(), hideT = {};
  const k = () => innerWidth >= 1024 ? .26 : innerWidth >= 640 ? .24 : .2;

  function puppet(c, onTap) {
    const d = CHEFS[c], [bx, by, bw, bh] = d.box;
    const el = document.createElement('div'); el.className = `chef chef-${c}`; el.dataset.c = c;
    el.innerHTML = '<div class="cf-bob"><div class="cf-flip"><div class="cf-fig"></div></div></div><div class="cf-say" role="status" aria-live="polite"></div>';
    const fig = el.querySelector('.cf-fig'); fig.style.width = bw + 'px'; fig.style.height = bh + 'px';
    for (const p of d.parts) {
      const [x, y, w, h] = P[p], im = new Image(); im.src = `/assets/sprites/${p}.webp`; im.alt = ''; im.draggable = false; im.decoding = 'async';
      im.className = 'cf-' + p.slice(2).replace(/\d$/, '');
      Object.assign(im.style, { left: x - bx + 'px', top: y - by + 'px', width: w + 'px', height: h + 'px' });
      if (p.endsWith('hat')) im.style.transformOrigin = `${d.hat[0] - x}px ${d.hat[1] - y}px`;
      if (p === 'M-arm') im.style.transformOrigin = `${d.arm[0] - x}px ${d.arm[1] - y}px`;
      fig.append(im);
    }
    el.style.setProperty('--bd', (Math.random() * 3).toFixed(2) + 's');
    if (onTap) fig.addEventListener('click', e => { e.stopPropagation(); onTap(); });
    return el;
  }
  // where the chefs stand: behind the top edge of an open sheet, the toast, the tab bar, or the bottom of the window
  function anchor() {
    const sh = document.getElementById('sheet');
    if (sh && !sh.hidden && document.body.classList.contains('sheet-open')) { const r = sh.getBoundingClientRect();
      // a full-screen sheet has no edge to stand on: the chef stands beside the picture, at the bottom left of it
      const pic = sh.classList.contains('full') && sh.querySelector('.sh-pic'); if (pic) { const q = pic.getBoundingClientRect(); return { b: innerHeight - q.bottom, z: 101, l: q.left, r: q.right, peek: true, pic: true }; }
      return { b: innerHeight - r.top - 2, z: 95, l: r.left, r: r.right, peek: r.top < 210 }; }
    const t = document.querySelector('.toast.on:not(.top), .abar-toast.on');
    if (t) { const r = t.getBoundingClientRect(); return { b: innerHeight - r.top - 2, z: app ? 109 : 59, l: r.left, r: r.right, under: true }; }
    // bars pinned to the bottom of a screen (the builder's Add bar, the bag's Checkout bar): stand behind them, never over the button
    for (const [sel, z] of [['#b-foot', 29], ['.foot-bar', 19]]) {
      const f = document.querySelector(sel); if (!f || !f.offsetParent) continue;
      const r = f.getBoundingClientRect(); if (r.top < innerHeight - 20 && r.bottom > innerHeight - 220) return { b: innerHeight - r.top - 2, z, l: r.left, r: r.right };
    }
    const tabs = document.querySelector('#tabs, .abar');
    if (tabs && getComputedStyle(tabs).display !== 'none') { const r = tabs.getBoundingClientRect(); return { b: innerHeight - r.top - 6, z: app ? 69 : 47, l: 0, r: innerWidth }; }
    const v = document.getElementById('view'); const r = v ? v.getBoundingClientRect() : { left: 0, right: innerWidth };
    return { b: 0, z: 60, l: Math.max(0, r.left), r: Math.min(innerWidth, r.right) };
  }
  function place(c, a, x) {
    const el = chefs[c], kk = k(), w = CHEFS[c].box[2] * kk;
    el.style.setProperty('--k', kk); el.style.width = w + 'px'; el.style.height = CHEFS[c].box[3] * kk + 'px';
    if (x == null) x = a.l + (a.r - a.l) * CHEFS[c].slot;
    el.style.left = Math.max(a.l + 4, Math.min(a.r - w - 4, x)) + 'px';
    layer.style.bottom = a.b + 'px'; layer.style.zIndex = a.z; layer.classList.toggle('in-pic', !!a.pic); layer.dataset.r = a.pic ? a.r : '';
  }
  function bubble(c, text, onTap) {
    const el = chefs[c], say = el.querySelector('.cf-say');
    say.textContent = text || ''; say.classList.toggle('on', !!text); say.classList.toggle('tap', !!onTap);
    if (text && onTap) { const add = document.createElement('b'); add.className = 'cf-add'; add.textContent = '+ Add'; say.append(' ', add); }
    say.onclick = onTap ? e => { e.stopPropagation(); onTap(); hide(c); } : null;
    say.style.setProperty('--sx', '0px');
    if (text && el.classList.contains('side')) { const r = el.getBoundingClientRect(); say.style.maxWidth = Math.max(140, Math.min(layer.dataset.r ? 220 : 260, (+layer.dataset.r || innerWidth) - r.right - 4)) + 'px'; }
    else say.style.maxWidth = '';
    if (text && !el.classList.contains('side')) { const r = el.getBoundingClientRect(), bw = say.offsetWidth, x0 = r.left + r.width / 2 - bw / 2; let sx = 0; if (x0 < 8) sx = 8 - x0; if (x0 + bw > innerWidth - 8) sx = innerWidth - 8 - (x0 + bw); say.style.setProperty('--sx', sx + 'px'); }
  }
  function show(c, mode, text, ms = 2800, onTap) {
    if (!ready) return;
    const el = chefs[c]; clearTimeout(hideT[c]);
    el.classList.remove('walking', 'is-peek', 'is-pop', 'is-hide'); void el.offsetWidth;
    el.classList.add(mode === 'peek' ? 'is-peek' : 'is-pop');
    if (mode !== 'peek') { el.classList.remove('talk', 'hop'); void el.offsetWidth; el.classList.add('talk', 'hop'); }
    bubble(c, text, onTap);
    hideT[c] = setTimeout(() => hide(c), ms);
  }
  // now = vanish at once (the sheet or toast it stood on has gone), otherwise duck down behind it
  function hide(c, now) {
    const el = chefs[c]; if (!el) return; clearTimeout(hideT[c]);
    if (now) { el.classList.add('is-gone'); requestAnimationFrame(() => requestAnimationFrame(() => el.classList.remove('is-gone'))); }
    el.classList.remove('is-peek', 'is-pop', 'talk', 'hop', 'walking', 'side'); el.classList.add('is-hide'); bubble(c, '');
    if (!anyUp()) stopWatch();
  }
  const anyUp = () => ['L', 'M', 'R'].some(x => chefs[x] && (chefs[x].classList.contains('is-pop') || chefs[x].classList.contains('is-peek')));
  // while a chef is up it rides on what it stands on (a toast or sheet still sliding in, a sheet that grows) and leaves the
  // moment that thing goes (sheet closed with × or swiped down, toast gone, another bar takes over), the tab is hidden,
  // or the person scrolls with a finger, wheel or keys
  let watchT = 0, placed = null;
  function startWatch(a) { placed = a; if (!watchT) watchT = setInterval(check, 100); }
  function stopWatch() { clearInterval(watchT); watchT = 0; placed = null; }
  function check() {
    if (!placed) return stopWatch();
    if (document.hidden) return Crew.hush(true);
    if (placed.alt) { if (document.body.classList.contains('sheet-open')) Crew.hush(true); return; }
    const a = anchor();
    if (a.z !== placed.z) return Crew.hush(true);
    if (Math.abs(a.b - placed.b) > 1) { layer.style.bottom = a.b + 'px'; placed = a; }
  }
  const scrolled = () => { if (placed) Crew.hush(false); };
  addEventListener('wheel', scrolled, { passive: true }); addEventListener('touchmove', scrolled, { passive: true });
  addEventListener('keydown', e => { if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', ' ', 'Home', 'End'].includes(e.key)) scrolled(); });
  // where along its edge the chef covers the fewest buttons, links and fields (with its speech bubble); if every spot covers some,
  // it only peeks over the edge
  const HITS = 'button, a[href], input, select, textarea, [role="radio"], [role="tab"], .tile, .chip, .addon, .pk, .opt, label.field';
  function freeSpot(c, a0) {
    const kk = k(), w = CHEFS[c].box[2] * kk, h = CHEFS[c].box[3] * kk;
    const all = [...document.querySelectorAll(HITS)].filter(e => !e.closest('#crew, #sheet, .toast')).map(e => e.getBoundingClientRect()).filter(r => r.width > 2 && r.height > 2 && r.bottom > 0 && r.top < innerHeight);
    const area = R => all.reduce((s0, q) => { const ox = Math.min(R.r, q.right) - Math.max(R.l, q.left), oy = Math.min(R.b, q.bottom) - Math.max(R.t, q.top); return ox > 0 && oy > 0 ? s0 + ox * oy : s0; }, 0);
    // on a wide screen the chef may also stand at the bottom of the window, wherever that is free (under the side menu, under the bag)
    const edges = [[a0, 0], ...(innerWidth >= 1024 && a0.b > 0 ? [[{ b: 0, z: 60, l: 0, r: innerWidth, alt: true }, 160]] : [])]; let best = null;
    for (const [a, pen] of edges) {
      const bot = innerHeight - a.b, span = a.r - a.l - w - 8, def = a.l + (a.r - a.l) * CHEFS[c].slot; if (span <= 0) continue;
      for (let i = 0; i <= 20; i++) {
        const x = a.l + 4 + span * i / 20;
        for (const [mode, vis] of [['pop', .76], ['peek', .4]]) {
          const top = bot - h * vis, body = area({ l: x + w * .12, r: x + w * .88, t: top, b: bot - 2 }), say = area({ l: x + w / 2 - 115, r: x + w / 2 + 115, t: top - 64, b: top + 6 });
          const score = body + say + pen + (mode === 'peek' ? 900 : 0) + Math.abs(x - def) * .3;
          if (!best || score < best.score) best = { x, mode, score, a };
        }
      }
    }
    if (best && best.score - (best.mode === 'peek' ? 900 : 0) - Math.abs(best.x - (best.a.l + (best.a.r - best.a.l) * CHEFS[c].slot)) * .3 - (best.a.alt ? 160 : 0) > 40) return null;   // every spot would cover a button: the chef stays away this time
    return best || { x: undefined, mode: 'pop', a: a0 };
  }
  function next() { const order = ['L', 'M', 'R']; lastWho = order[(order.indexOf(lastWho) + 1) % 3]; return lastWho; }
  const Crew = {
    react(text, o = {}) {
      if (!ready) return;
      const a = anchor(), c = o.who || next();
      ['L', 'M', 'R'].forEach(x => { if (x !== c) hide(x); });
      // little room above a tall sheet: the chef stands at its left edge and talks sideways
      chefs[c].classList.toggle('side', !!a.peek);
      const spot = !a.peek && !a.pic && o.x == null && a.z !== 95 ? freeSpot(c, a) : { x: a.peek ? a.l + 10 : o.x, mode: 'pop', a };
      if (!spot) return;
      place(c, spot.a, spot.x); show(c, spot.mode, text, o.ms || 2800, o.onTap); busy = Date.now(); startWatch(spot.a);
    },
    choose(id, name) { Crew.react(LINES[id] || `${name}? ${pick(GOOD)}`); },
    added(id, name) { Crew.react(`${pick(ADDED)}${name ? ` ${name} is in your bag.` : ''}`); },
    deal(id) { Crew.react(LINES[id === 'breadsticks' ? 'breadsticks_deal' : id] || pick(GOOD)); },
    hush(now = true) { if (!ready) return; ['L', 'M', 'R'].forEach(c => hide(c, now)); stopWatch(); },
    // a chef for a scene inside the page (the order tracker): place it yourself; el.say(text), el.act('hop' | 'spin')
    make(c, kk = .2) {
      let el;
      el = puppet(c, () => { el.say(pick(TAPS)); el.act(Math.random() < .3 ? 'spin' : 'hop'); });
      el.classList.add('chef-scene'); el.style.setProperty('--k', kk); el.style.width = CHEFS[c].box[2] * kk + 'px'; el.style.height = CHEFS[c].box[3] * kk + 'px';
      const say = el.querySelector('.cf-say');
      el.say = (t, ms = 2600) => { say.textContent = t; say.classList.add('on'); clearTimeout(el._t); el._t = setTimeout(() => say.classList.remove('on'), ms); };
      el.act = cls => { el.classList.remove('talk', 'hop', 'spin'); void el.offsetWidth; el.classList.add('talk', cls || 'hop'); };
      return el;
    },
  };
  window.Crew = Crew;

  function init() {
    if (ready) return;
    layer = document.createElement('div'); layer.id = 'crew'; layer.setAttribute('role', 'region'); layer.setAttribute('aria-label', 'The Sanpeggio’s chefs');
    for (const c of ['L', 'M', 'R']) { chefs[c] = puppet(c); chefs[c].classList.add('is-hide'); layer.append(chefs[c]); }
    document.body.append(layer); ready = true;
    const a = anchor(); ['L', 'M', 'R'].forEach(c => place(c, a));
    addEventListener('resize', () => { const a2 = anchor(); ['L', 'M', 'R'].forEach(c => { if (!chefs[c].classList.contains('walking')) place(c, a2); }); });
  }
  const start = () => (window.requestIdleCallback ? requestIdleCallback(init, { timeout: 2000 }) : setTimeout(init, 900));
  if (document.getElementById('intro') && !document.documentElement.classList.contains('no-intro')) document.addEventListener('sp:intro-done', start, { once: true });
  else if (document.readyState === 'complete') start(); else addEventListener('load', start, { once: true });
  // if the intro is skipped, start anyway
  setTimeout(() => { if (!ready && !document.getElementById('intro')) start(); }, 6000);
}
