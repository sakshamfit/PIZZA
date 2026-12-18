// "Inside the kitchen" (was js/site.js, without the old long intro): the pinned hero scene driven by scroll (the pizza
// rolls away, the lady with the pizza rises, toppings fall onto her pizza, the story card takes over), the pizza that rolls
// across the "why" section, and the favourites list where the pizza following the pointer turns into the dish it is over.
import { scope, $, $$, cl, mix, reduced, finePointer } from './scope';
import { ptr } from './play';

const map = (p: number, a: number, b: number) => cl((p - a) / (b - a));
const E = {
  out: (x: number) => 1 - Math.pow(1 - x, 3), in: (x: number) => x * x * x, io: (x: number) => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2,
  back: (x: number) => 1 + 2.70158 * Math.pow(x - 1, 3) + 1.70158 * Math.pow(x - 1, 2),
};

// Toppings fall from the top of the screen and land on her pizza only. Each: size (fraction of the pizza's width), how many
// pictures of it exist, how much it lies flat (1 = fully).
const KIND: Record<string, [number, number, number]> = { pepperoni: [.14, 4, 1], basil: [.15, 4, 1], mushroom: [.145, 3, 1], olive: [.08, 4, 1], tomato: [.12, 3, 1], pepper: [.155, 3, 1], mozzarella: [.095, 3, .45], chilli: [.19, 2, .8] };
const DROPS = ['pepperoni', 'basil', 'mushroom', 'olive', 'tomato', 'pepperoni', 'pepper', 'olive', 'basil', 'mozzarella', 'mushroom', 'pepperoni', 'olive', 'tomato', 'basil', 'chilli', 'pepper', 'mozzarella'];
// the picture of each falling topping, in order
export const TOPPINGS = (() => { const used: Record<string, number> = {}; return DROPS.map(k => { used[k] = (used[k] || 0) % KIND[k][1] + 1; return `/assets/img/toppings/${k}-${used[k]}.webp`; }); })();
const favSrc = (k: string) => `/assets/img/favs/${k}.webp?v=9`;

export function startScene(): () => void {
  const S = scope(), reduce = reduced(), body = document.body;
  const stage = $('#stage'), hero = $('.hero'), pizza = $('#pizza'), lady = $('#lady'), ladyImg = $('#lady img'), shout = $$('#shout > div'), panel = $('#story');
  if (!stage || !hero || !pizza || !lady || !ladyImg || !panel) return () => S.stop();
  const copyKids = [...$('#panel-copy').children] as HTMLElement[], heroBits = [...$('#hero-copy').children] as HTMLElement[], rows = $$('.row', stage), panelTop = $('.panel-top'), hint = $('.panel-top .hint');

  // The pizza she holds, as an ellipse inside her picture: centre x, centre y, half-width, half-height (fractions) and tilt in degrees.
  const PZ = (ladyImg.dataset.pizza || '.5,.72,.42,.2,0').split(',').map(Number);
  const tops = ($$('#tops-front img') as HTMLImageElement[]).map((el, i) => {
    const kind = DROPS[i];
    // spread over the pizza like seeds in a sunflower, kept off the rim where her hands are
    const k = (i * 7) % DROPS.length, rad = .8 * Math.sqrt((k + .6) / DROPS.length), ang = k * 2.39996 + .6;
    const it = { el, kind, i, u: rad * Math.cos(ang), v: rad * Math.sin(ang), t0: .135 + i * .021, spin0: (i * 67) % 360, dir: i % 2 ? 1 : -1, phase: i * 1.9, kickT: -9, w: 0, h: 0, ar: 1 };
    S.on(el, 'pointerdown', () => { it.kickT = performance.now(); });
    if (finePointer()) S.on(el, 'pointerenter', () => { if (performance.now() - it.kickT > 450) it.kickT = performance.now(); });
    return it;
  });

  let vw = 0, vh = 0, mobile = false, pinPx = 1, D = 0, ladyAR = 1, p = 0, ps = 0, live = false, solid: boolean | null = null;
  const forced: number | null = null;
  const bar = (on: boolean) => { if (on !== solid) { solid = on; dispatchEvent(new CustomEvent('sp:bar', { detail: on })); } };
  function measure() {
    vw = stage.clientWidth; vh = stage.clientHeight; mobile = vw < 760; pinPx = Math.max(1, hero.offsetHeight - vh); D = pizza.offsetWidth;
    ladyAR = (ladyImg.naturalWidth || 1) / (ladyImg.naturalHeight || 1);
    for (const it of tops) { it.el.style.display = mobile && it.i >= 13 ? 'none' : ''; it.ar = (it.el.naturalWidth || 1) / (it.el.naturalHeight || 1); }
  }

  function scene(now: number) {
    const tt = now / 1000;
    p = forced !== null ? forced : cl(scrollY / pinPx);
    ps = forced !== null ? forced : ps + (p - ps) * (reduce ? 1 : .14);
    if (Math.abs(p - ps) < .0004) ps = p;
    const a = E.back(map(ps, 0, .12)), c = E.io(map(ps, .62, .95));
    // the pointer leans the whole scene a little (zero on touch screens)
    const P = ptr; P.x += (P.tx - P.x) * .06; P.y += (P.ty - P.y) * .06;

    // giant wordmark rows drift, and slide against each other as you scroll
    const dim = mix(1, .3, map(ps, .05, .16));
    rows.forEach((r, i) => { const dir = i % 2 ? 1 : -1; r.style.transform = `translate3d(${dir * (ps * vw * .38 + (tt * 14) % (vw * .5)) - i * vw * .09 - (dir > 0 ? vw * .5 : 0) + P.x * dir * 18}px, ${P.y * 8}px, 0)`; r.style.opacity = dim; });

    // the top-down pizza turns slowly, then rolls away like a wheel as soon as you scroll
    const tr = E.io(map(ps, 0, .15)), dist = tr * (vw / 2 + D * .75);
    const px = vw / 2 - dist + P.x * 26, py = vh * (mobile ? .42 : .44) - Math.sin(Math.PI * tr) * vh * .05 + P.y * 16;
    pizza.style.transform = `translate3d(${px - D / 2}px, ${py - D / 2}px, 0) rotate(${tt * 6 - dist / (D / 2) * 57.3}deg) scale(${mix(1, .86, tr)})`;

    const hc = map(ps, 0, .07);
    heroBits.forEach((el, i) => { el.style.opacity = String(1 - hc); el.style.transform = `translate3d(0, ${-hc * (24 + i * 14)}px, 0)`; });

    // the lady: peeking from the story card, up into the hero, then back down into the card
    const w1 = mobile ? vw * 1.14 : Math.min(vw * .60, vh * .98 * ladyAR), h1 = Math.min(.96 * vh, w1 / ladyAR);
    const w2 = mobile ? vw * .94 : vw * .44, h2 = Math.min((mobile ? .5 : .82) * vh, w2 / ladyAR);
    const top1 = vh - h1 * .985, top2 = vh - h2 * .985, xc2 = mobile ? .5 * vw : .73 * vw, peek = vh * (mobile ? .72 : .585);
    let h = mix(h2, h1, a), xc = mix(xc2, .5 * vw, a), top = mix(peek, top1, a);
    h = mix(h, h2, c); xc = mix(xc, xc2, c) - P.x * 12 * (1 - c); top = mix(top, top2, c) + Math.sin(tt * 1.3) * 4 * (1 - c) - P.y * 6 * (1 - c);
    const lw = h * ladyAR, lx = xc - lw / 2;
    lady.style.transform = `translate3d(${xc - vh * ladyAR / 2}px, ${top}px, 0) scale(${h / vh})`;

    const k = E.out(map(ps, .07, .2)), ko = map(ps, .57, .7);
    shout.forEach((s, i) => { s.style.opacity = String(k * (1 - ko)); s.style.transform = `translate3d(${(1 - k) * (i ? .45 : -.45) * vw}px, ${-ps * 50}px, 0) scale(${mix(.8, 1, k)})`; });

    // the story card rises and takes over the screen
    const inset = mix(mobile ? 10 : 24, 0, c), rad = mix(28, 0, c);
    panel.style.transform = `translate3d(0, ${mix((mobile ? .80 : .78) * vh, 0, c)}px, 0)`;
    panel.style.clipPath = `inset(0 ${inset}px 0 ${inset}px round ${rad}px ${rad}px 0 0)`;
    panelTop.style.opacity = String(1 - map(ps, .62, .74)); hint.style.opacity = String(.7 * (1 - map(ps, 0, .06)));
    copyKids.forEach((el, i) => { const r = E.out(map(ps, .72 + i * .035, .9 + i * .035)); el.style.opacity = String(r); el.style.transform = `translate3d(0, ${(1 - r) * 38}px, 0)`; });

    // toppings drop from the top of the screen straight onto her pizza, land with a little pop, and stay on it
    const pcx = lx + PZ[0] * lw, pcy = top + PZ[1] * h, prx = PZ[2] * lw, pry = PZ[3] * h, tilt = PZ[4] * Math.PI / 180, flat = pry / prx;
    for (const it of tops) {
      const [size, , lay] = KIND[it.kind];
      const ex = it.u * prx, ey = it.v * pry;
      const X = pcx + ex * Math.cos(tilt) - ey * Math.sin(tilt), Y = pcy + ex * Math.sin(tilt) + ey * Math.cos(tilt);
      const near = mix(.86, 1.1, (it.v + 1) / 2);   // pieces at the front of the pizza are closer to us
      const s = size * 2 * prx * near, w = it.ar >= 1 ? s : s * it.ar, hh = it.ar >= 1 ? s / it.ar : s;
      if (w !== it.w) { it.w = w; it.h = hh; it.el.style.width = w + 'px'; it.el.style.height = hh + 'px'; }
      const u = map(ps, it.t0, it.t0 + .11), fall = E.in(Math.min(u / .78, 1)), land = map(u, .78, 1), pop = Math.sin(Math.PI * land);
      const kd = (now - it.kickT) / 1000, kick = kd >= 0 && kd < .5 ? Math.sin(Math.PI * kd / .5) : 0;
      const y = mix(-hh * 1.5, Y, fall) - pop * hh * .14 - kick * hh * 1.3;
      // pieces bound for the middle of the pizza start out to one side, so nothing drops across her face
      const sg = Math.abs(it.u) < .08 ? it.dir : Math.sign(it.u);
      const side = sg * Math.max(0, lw * .21 - Math.abs(ex)) * (1 - E.io(map(fall, .4, .97)));
      const x = X + side + Math.sin((1 - fall) * 4 + it.phase) * hh * .3 * (1 - fall);
      const lie = mix(1, mix(1, flat, lay), E.out(map(u, .55, .95))) + kick * (1 - flat) * .6;
      const spin = it.spin0 + it.dir * (1 - fall) * 300 + kick * it.dir * 180;
      it.el.style.transform = `translate3d(${x - w / 2}px, ${y - hh / 2}px, 0) rotate(${PZ[4]}deg) scale(1, ${Math.min(lie, 1)}) rotate(${spin}deg) scale(${(1 + .3 * pop + .2 * kick) * mix(1.25, 1, fall)})`;
    }
    bar(ps > .8 || scrollY > pinPx + 4);
  }

  // a pizza that rolls across the "why" section as it passes
  const roller = $('#roller'), why = $('.why');
  function roll() {
    if (!roller || !why) return;
    const r = why.getBoundingClientRect(), H = innerHeight; if (r.bottom < -200 || r.top > H + 200) return;
    const pr = cl((H - r.top) / (H + r.height)), w = roller.offsetWidth, x = mix(-w * 1.1, innerWidth + w * .1, pr);
    roller.style.transform = `translate3d(${x}px, 0, 0) rotate(${x / (w / 2) * 57.3}deg)`;
  }
  function frame(now: number) {
    if (live) { if (scrollY < hero.offsetHeight + 50) scene(now); else bar(true); roll(); }
    S.raf(frame);
  }
  // the hero comes in (the class starts its entrance), after the first frame has put everything in place
  function enterHero() {
    measure(); live = true;
    S.raf(now => { scene(now); body.classList.remove('booting'); body.classList.add('hero-in', 'logo-landed'); });
    // images report their size late: measure again once they have it
    Promise.all([...tops.map(t => t.el), ladyImg].map((im: HTMLImageElement) => (im.decode ? im.decode().catch(() => {}) : 0))).then(() => { if (S.alive) measure(); });
  }
  S.on(window, 'resize', measure); S.on(window, 'orientationchange', measure);
  S.then(() => { body.classList.remove('hero-in'); });

  S.on(document, 'click', (e: MouseEvent) => {
    const a = e.target instanceof Element ? e.target.closest('a[href^="#"]') : null; if (!a) return;
    const id = a.getAttribute('href');
    if (id === '#story') { e.preventDefault(); scrollTo({ top: pinPx * .985, behavior: reduce ? 'auto' : 'smooth' }); }
    else if (id === '#top') { e.preventDefault(); scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }); }
  });

  // ------------------------------------------------------------------ favourites: the pizza following the pointer turns into whichever dish it is over
  const favList = $('#fav-list'), disc = $('#fav-disc');
  if (favList && disc) {
    // fetch the six pizzas before the list is reached, so every swap is instant
    S.io((es, ob) => { if (!es[0].isIntersecting) return; ob.disconnect(); $$('#fav-list a[data-pizza]').forEach(a => { const i = new Image(); i.src = favSrc(a.dataset.pizza); }); }, { rootMargin: '600px 0px' }).observe(favList);
    if (finePointer() && !reduce) {
      const spin = $('.fd-spin', disc), name = $('.fd-name', disc);
      let front = $('.fd-a', disc), back = $('.fd-b', disc), cur: string | null = null;
      let dx = 0, dy = 0, tx = 0, ty = 0, rot = 0, on = false, dh = 0;
      const dish = (a: HTMLElement) => {
        const k = a.dataset.pizza; if (!k || k === cur) return;
        const first = !cur; cur = k;
        back.src = favSrc(k); back.style.zIndex = 2; front.style.zIndex = 1;
        back.getAnimations().forEach((x: Animation) => x.cancel()); front.getAnimations().forEach((x: Animation) => x.cancel());
        if (first) back.animate([{ opacity: 1 }, { opacity: 1 }], { duration: 1, fill: 'forwards' });
        else {
          back.animate([{ opacity: 0, transform: 'rotate(-150deg) scale(.3)' }, { opacity: 1, transform: 'rotate(14deg) scale(1.07)', offset: .7 }, { opacity: 1, transform: 'none' }], { duration: 560, easing: 'cubic-bezier(.3, .7, .3, 1)', fill: 'forwards' });
          front.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'rotate(160deg) scale(.45)' }], { duration: 360, easing: 'cubic-bezier(.5, 0, .9, .4)', fill: 'forwards' });
        }
        [front, back] = [back, front];
        const h3 = a.querySelector('h3') as HTMLElement;
        name.textContent = h3.getAttribute('aria-label') || h3.textContent;
        name.animate([{ transform: 'scale(.6)', opacity: 0 }, { transform: 'scale(1.12)', opacity: 1, offset: .6 }, { transform: 'none', opacity: 1 }], { duration: 420, easing: 'ease-out' });
      };
      const follow = () => {
        dx += (tx - dx) * .16; dy += (ty - dy) * .16; rot += (tx - dx) * .06 + .35;
        disc.style.transform = `translate3d(${dx + 40}px, ${dy - dh / 2}px, 0)`; spin.style.transform = `rotate(${rot}deg)`;
        if (on) S.raf(follow);
      };
      $$('#fav-list a[data-pizza]').forEach(a => S.on(a, 'pointerenter', () => dish(a)));
      S.on(favList, 'pointermove', (e: PointerEvent) => {
        tx = e.clientX; ty = e.clientY;
        if (!on) { on = true; dx = tx; dy = ty; dh = disc.offsetWidth; disc.classList.add('on'); const a = e.target instanceof Element ? e.target.closest('a[data-pizza]') as HTMLElement | null : null; if (a) dish(a); S.raf(follow); }
      });
      S.on(favList, 'pointerleave', () => { on = false; disc.classList.remove('on'); });
    }
  }

  S.raf(frame);
  enterHero();
  return () => S.stop();
}
