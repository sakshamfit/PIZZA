// Catering hero (was the first part of js/catering.js): the scooter rider plays by itself once the page opens (no scrolling
// needed): he rides across, he brakes, the box opens, red floods out and the party packs pop out.
import { scope, $, $$, cl, mix, reduced } from './scope';

const inOut = (t: number) => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2, out3 = (t: number) => 1 - Math.pow(1 - t, 3);

export function startRide(ride: HTMLElement): () => void {
  const S = scope(), reduce = reduced();
  const stage = $('.ride-stage', ride), rider = $('.rider', stage), wheels = $$('.wheel', rider), openImg = $('.rb-open', rider), puffs = $('.puffs', rider);
  const copy = $('.ride-copy', stage), signs = $$('.sign', stage), packs = $$('.pack', stage), feed = $('.ride-feed', stage), hint = $('.ride-hint', stage), flood = $('.ride-flood', stage), road = $('.road', stage);
  const rowsInk = $$('.ride-rows.ink div', stage), rowsCream = $$('.ride-rows.cream div', stage), streaks = $$('.streaks i', stage);
  let W = 0, H = 0, rw = 0, rh = 0, rTop = 0, x0 = 0, x1 = 0, tyre = 1, small = false, targets: number[][] = [];
  let xs: number | null = null, speed = 0, tilt = 0, raf = 0, live = true, lastPuff = 0, p = reduce ? 1 : 0, t0 = 0;
  const HOLD = 1600, PLAY = 7200;   // the headline stays a moment, then the ride plays through in about seven seconds
  function measure() {
    W = stage.clientWidth; H = stage.clientHeight; small = W < 900;
    rw = rider.offsetWidth; rh = rider.offsetHeight; rTop = H - (road.offsetHeight - 24) - rh;
    x0 = small ? -rw * .42 : -rw * .1; x1 = small ? (W - rw) / 2 : W * .54; tyre = rw * .1207;
    stage.style.setProperty('--pole', '0px');
    signs.forEach(s => { $('i', s).style.height = Math.max(40, H - road.offsetHeight - rTop + 16) + 'px'; });
    const pw = packs[0].offsetWidth, ph = packs[0].offsetHeight;
    targets = small
      ? [[W * .035, 92 + 40, -4], [W * .35, 92 + 30, 2], [W * .665, 92 + 40, 5]]
      : [[W * .05, H * .25, -8], [W * .22, H * .16, 3], [W * .39, H * .1, 9]];
    if (small) stage.style.setProperty('--packs-bottom', (92 + 40 + ph) + 'px');
    targets.forEach(t => { t[0] = Math.min(t[0], W - pw - 6); });
    xs = null;
  }
  function puff(now: number, moving: boolean) {
    if (reduce || now - lastPuff < (moving ? 110 : 420)) return; lastPuff = now;
    const i = document.createElement('i'); puffs.append(i);
    const s = .6 + Math.random() * .7, dx = -(moving ? 160 : 70) - Math.random() * 60, dy = -30 - Math.random() * 50;
    i.animate([{ transform: `translate(0, 0) scale(${s * .5})`, opacity: .9 }, { transform: `translate(${dx}%, ${dy}%) scale(${s * 1.6})`, opacity: 0 }], { duration: 900 + Math.random() * 400, easing: 'ease-out' }).onfinish = () => i.remove();
  }
  function frame(now: number) {
    raf = 0; if (!live) return;
    if (!reduce) { if (!t0) t0 = now; p = cl((now - t0 - HOLD) / PLAY); }
    // rider position: eased along the road between p .06 and .5, smoothed so it still looks like riding
    const tx = mix(x0, x1, inOut(cl((p - .06) / .44)));
    if (xs === null || reduce) xs = tx;
    const prev = xs; xs += (tx - xs) * .16; const v = xs - prev; const acc = v - speed; speed = v;
    tilt += (cl(-acc * .9, -2.2, 2.2) - tilt) * .2;
    const bob = Math.abs(speed) > .3 ? Math.sin(xs / 22) * 1.4 : Math.sin(now / 260) * .6;
    rider.style.transform = `translate3d(${xs.toFixed(1)}px, ${bob.toFixed(2)}px, 0) rotate(${tilt.toFixed(2)}deg)`;
    const rot = (xs - x0) / tyre * 57.2958; wheels.forEach(w => { w.style.rotate = rot.toFixed(1) + 'deg'; });
    const blur = cl((Math.abs(speed) - 1.5) / 7); rider.style.setProperty('--blur', blur.toFixed(2));
    const x = xs;
    streaks.forEach((s, i) => { const len = 120 + i * 60; s.style.width = len + 'px'; s.style.left = (x - len + rw * (.04 + i * .03)) + 'px'; s.style.top = (rTop + rh * (.3 + i * .15)) + 'px'; s.style.opacity = (blur * .9).toFixed(2); });
    if (p < .5) puff(now, Math.abs(speed) > .4);
    // headline out, signs flip up one by one, then fold away as the box opens
    const c = cl((p - .03) / .12); copy.style.opacity = (1 - c).toFixed(3); copy.style.transform = `translate3d(${(-c * 60).toFixed(1)}px, 0, 0)`; copy.style.visibility = c >= 1 ? 'hidden' : '';
    signs.forEach((s, i) => { const k = out3(cl((p - (.15 + i * .09)) / .07)), gone = cl((p - .48) / .05); s.style.setProperty('--fold', ((1 - k) * 90).toFixed(1) + 'deg'); s.style.opacity = (1 - gone).toFixed(2); });
    // the lid opens, steam, the red flood pours out of the box
    const lid = cl((p - .5) / .03); openImg.style.opacity = lid.toFixed(2); rider.style.setProperty('--steam', cl((p - .51) / .04).toFixed(2));
    const bx = x + rw * .18, by = rTop + rh * .2, fk = out3(cl((p - .52) / .14));
    flood.style.setProperty('--fx', bx.toFixed(0) + 'px'); flood.style.setProperty('--fy', by.toFixed(0) + 'px'); flood.style.setProperty('--fr', (fk * Math.hypot(W, H) * 1.05).toFixed(0) + 'px');
    // packs fly out of the box to their places
    const pw = packs[0].offsetWidth, ph = packs[0].offsetHeight;
    packs.forEach((el, i) => {
      const t = cl((p - (.56 + i * .045)) / .13), e = out3(t), [tx2, ty2, tr] = targets[i] || targets[targets.length - 1];
      const px = mix(bx - pw / 2, tx2, e), py = mix(by - ph / 2, ty2, e) - Math.sin(Math.PI * t) * H * .16;
      el.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0) rotate(${(tr * e + (1 - e) * -70).toFixed(1)}deg) scale(${(.2 + .8 * e).toFixed(3)})`;
      el.style.opacity = cl(t * 4).toFixed(2); el.style.pointerEvents = t > .9 ? 'auto' : 'none'; el.tabIndex = t > .9 ? 0 : -1;
    });
    const f = cl((p - .66) / .08); feed.style.opacity = f.toFixed(2); feed.style.transform = `translate3d(0, ${((1 - out3(f)) * 30).toFixed(1)}px, 0)`; feed.style.visibility = f <= 0 ? 'hidden' : '';
    hint.style.opacity = cl(1 - p * 14).toFixed(2);
    const d = 1 - p; rowsInk.forEach((r, i) => { r.style.transform = `translate3d(${((i % 2 ? -1 : 1) * p * 22 - 10).toFixed(2)}%, 0, 0)`; }); rowsCream.forEach((r, i) => { r.style.transform = `translate3d(${((i % 2 ? 1 : -1) * d * 18 - 12).toFixed(2)}%, 0, 0)`; });
    if (!reduce && (p < 1 || Math.abs(speed) > .05)) raf = S.raf(frame); else raf = 0;
  }
  measure();
  S.on(window, 'resize', () => { measure(); if (reduce) frame(performance.now()); });
  S.then(() => { puffs.textContent = ''; });
  if (reduce) { frame(performance.now()); return () => S.stop(); }
  S.io(es => { live = es[0].isIntersecting; if (live && !raf) raf = S.raf(frame); }).observe(ride);
  raf = S.raf(frame);
  return () => S.stop();
}
