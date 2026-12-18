// The pizza builder's working state (the old B) and its drawing rules: where each topping's pieces go,
// which photo is the base under them (one per sauce and cheese level).
import { D, ITEM, pizzaCfg, combosFor, topImg, SAUCE_KEY } from '../engine';
import type { Combo } from './combo';

export type Build = {
  id: string; cfg: any; editUid: string | null; qty: number; step: number; place: string; cb: Combo | null;
  spots?: Record<string, { key: string; pts: number[][] }>; anim?: Set<string>; gen?: Record<string, number>;
};
// what the pizza drawing needs: the pizza's choices, and where its toppings' pieces went (the builder, the pizza sheet)
export type Art = { cfg: any; step?: number; spots?: Record<string, { key: string; pts: number[][] }>; anim?: Set<string>; gen?: Record<string, number> };
export const artOf = (cfg: any): Art => { const a: Art = { cfg, step: 4 }; dropTops(a, new Set(Object.keys(cfg.tops || {}))); return a; };
// the builder that is open (or was left half done: coming back to /order/build shows it again)
export const BLD: { B: Build | null } = { B: null };

export const STEPS = ['Size', 'Crust', 'Sauce', 'Cheese', 'Toppings'];
export const PZ = [150, 196, 228, 258];
export const freshBuild = (): Build => ({ id: 'byo', cfg: pizzaCfg(ITEM.byo), editUid: null, qty: 1, step: 0, place: 'whole', cb: { ids: combosFor(['byo']), sel: [] } });

export const hash = (s: string) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
// Where a topping's pieces go. Each topping is spread evenly over the whole cheese (or its half), out to the crust, leaving
// as much room as it can to the toppings already there. Once placed, pieces stay where they are.
const CHEESE_R = 40.5;   // cheese radius, % of the picture's width
const TOP_W: Record<string, number> = { pepperoni: 15, ham: 11, bacon: 12.5, chicken: 11.5, meatballs: 12, sausage: 11.5, beef: 11.5, mushrooms: 13, onions: 14, 'red-onions': 14, 'white-onions': 14, 'green-peppers': 14, 'banana-peppers': 12, jalapenos: 11, 'black-olives': 8.5, 'green-olives': 8.5, 'sun-dried-tomatoes': 11, tomatoes: 14, spinach: 12, pineapple: 11.5, 'hot-peppers': 13 };
const topW = (k: string) => TOP_W[k] || 12;
function layout(B: Art, k: string, v: any, taken: number[][]) {
  let seed = hash(k + v.w) % 2147483646 + 1; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let i = 0; i < 5; i++) rnd();
  const w = topW(k), kinds = Object.keys(B.cfg.tops).length, half = v.w !== 'whole', side = v.w === 'left' ? -1 : 1;
  const N = Math.round((w < 10 ? 18 : 15) * (kinds > 8 ? .67 : kinds > 4 ? .8 : 1) * (v.x > 1 ? 1.5 : 1) * (half ? .5 : 1));
  const R1 = CHEESE_R - w * .42, gap = w * .4, pts: number[][] = [];
  const keep = (p: number[]) => {   // inside the cheese, and on its own side of the cut
    if (half && side * (p[0] - 50) < gap) p[0] = 50 + side * gap;
    const dx = p[0] - 50, dy = p[1] - 50, r = Math.hypot(dx, dy);
    if (r > R1) { p[0] = 50 + dx * R1 / r; p[1] = 50 + dy * R1 / r; if (half && side * (p[0] - 50) < gap) { p[0] = 50 + side * gap; p[1] = 50 + Math.sign(dy || 1) * Math.sqrt(R1 * R1 - gap * gap); } }
  };
  // start on a spiral, then let the pieces push apart until they fill the cheese; other toppings push too, more gently
  const a0 = rnd() * Math.PI * 2, G = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < N; i++) { const p = half ? [50 + side * (gap + rnd() * (R1 - gap)), 50 + (rnd() - .5) * 1.8 * R1] : [50 + R1 * Math.sqrt((i + .5) / N) * Math.cos(a0 + i * G), 50 + R1 * Math.sqrt((i + .5) / N) * Math.sin(a0 + i * G)]; keep(p); pts.push(p); }
  const own = R1 * Math.sqrt((half ? 2.15 : 4.5) / N);
  for (let t = 0; t < 90; t++) {
    const f = .5 * (1 - t / 110);
    pts.forEach((p, i) => {
      let mx = 0, my = 0;
      const push = (q: number[], reach: number, k2: number) => { const dx = p[0] - q[0], dy = p[1] - q[1], d = Math.hypot(dx, dy) || .01; if (d < reach) { mx += dx / d * (reach - d) * k2; my += dy / d * (reach - d) * k2; } };
      pts.forEach((q, j) => { if (j !== i) push(q, own, .5); });
      taken.forEach(q => push(q, (w + q[3]) * .46, .3));
      p[0] += mx * f; p[1] += my * f; keep(p);
    });
  }
  return pts.map(([x, y]) => [x + (rnd() - .5) * 1.4, y + (rnd() - .5) * 1.4, Math.round(rnd() * 360), w]);
}
function piecesFor(B: Art, k: string, v: any) {
  const key = k + '|' + v.w + '|' + v.x; B.spots = B.spots || {};
  if (!B.spots[k] || B.spots[k].key !== key) {
    const taken: number[][] = []; Object.entries(B.spots).forEach(([o, s]) => { if (o !== k && B.cfg.tops[o]) taken.push(...s.pts); });
    B.spots[k] = { key, pts: layout(B, k, v, taken) };
  }
  return B.spots[k].pts;
}
// toppings photographed as several different pieces; the rest have one
const PIECES: Record<string, number> = { sausage: 6, beef: 6, bacon: 6, chicken: 6, ham: 6, meatballs: 6, onions: 6, 'red-onions': 6, 'white-onions': 6, pineapple: 6 };
export const pieceImg = (k: string, i: number) => PIECES[k] ? topImg(`${k}-${1 + i % PIECES[k]}`) : topImg(k);
// every piece on the pizza, wide flat toppings underneath, small ones on top, mixed together
export function pieces(B: Art) {
  Object.keys(B.spots || {}).forEach(k => { if (!B.cfg.tops[k]) delete B.spots![k]; });
  const all: { k: string; x: number; y: number; r: number; w: number; i: number; z: number }[] = [];
  Object.entries<any>(B.cfg.tops).forEach(([k, v]) => piecesFor(B, k, v).forEach(([x, y, r, w], i) => all.push({ k, x, y, r, w, i, z: -w + (hash(k + i) % 100) / 22 })));
  return all.sort((p, q) => p.z - q.z);
}
// the toppings that drop onto the pizza at the next drawing (the old drawTops(animateKeys))
export function dropTops(B: Art, keys: Set<string>) { B.anim = keys; B.gen = B.gen || {}; keys.forEach(k => { B.gen![k] = (B.gen![k] || 0) + 1; }); }

// the pizza under the toppings: one photo per sauce and cheese level
export const baseKey = (c: any) => `${SAUCE_KEY[c.sauce] || 'red'}-${(c.cheese || 'Regular').toLowerCase()}`;
// the same photo on the crust chosen (thin & crispy and cauliflower versions: work-28nov/crusts.py)
const crustTail = (c: any) => c && (c.crust === 'thin' || c.crust === 'cauli') ? '--' + c.crust : '';
export const baseImg = (B: Art | null, c: any) => `/assets/img/app/base/${baseKey(B && B.step === 2 ? { ...c, cheese: 'None' } : c)}${crustTail(c)}.webp`;   // on the sauce step, the sauce before the cheese goes on
export const baseAlt = (c: any) => `Your pizza: ${c.sauce.toLowerCase()} sauce, ${c.cheese === 'None' ? 'no' : c.cheese.toLowerCase()} cheese`;
// the other sauces (or cheese levels) are fetched while the customer reads the step, so a tap shows the new pizza at once
const warmed = new Set<string>();
export function warmBases(B: Build) {
  const c = B.cfg, list = B.step === 1 || B.step === 2 ? D.sauces.map((s: string) => ({ ...c, sauce: s })) : B.step === 3 ? D.cheeses.map((q: string) => ({ ...c, cheese: q })) : [];
  if (B.step <= 1) D.crusts.forEach((cr: any) => { const u = baseImg(B, { ...c, crust: cr.k }); if (!warmed.has(u)) { warmed.add(u); const i = new Image(); i.src = u; } });   // the crust step: each crust's photo ready
  list.filter((x: any) => x.sauce !== 'Tikka masala' || c.sauce === 'Tikka masala').map((x: any) => B.step === 1 ? `/assets/img/app/base/${baseKey({ ...x, cheese: 'None' })}${crustTail(x)}.webp` : baseImg(B, x)).forEach((u: string) => { if (!warmed.has(u)) { warmed.add(u); const i = new Image(); (i as any).fetchPriority = 'low'; i.src = u; } });
}
