'use client';
// Build your own: pick a size (the pizza grows), a crust and toppings (they drop onto the pizza); the price follows,
// and "Add to bag" puts that exact pizza in the ordering app's bag.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { add as addToBag, getSP } from '@/lib/site/bag';
import { ORDER } from '@/lib/site/links';

type Size = { inches: string; name: string; price: number; top: number };
type Rule = { k: string; add: number; only?: number[] };
type Props = { sizes: Size[]; crusts: { key: string; name: string; note: string }[]; rules: Rule[]; tops: string[]; pie: string; steps: [ReactNode, ReactNode, ReactNode] };
type Drop = { id: number; name: string; src: string; style: React.CSSProperties; out: boolean };

const money = (v: number) => '$' + v.toFixed(2);
const FILE: Record<string, string> = Object.fromEntries(Object.entries({ Pepperoni: 'pepperoni', 'Black Olives': 'olive', 'Green Olives': 'olive', 'Green Peppers': 'pepper', 'Banana Peppers': 'pepper', 'Hot Peppers': 'chilli', Jalapeños: 'chilli', Mushrooms: 'mushroom', 'Sun-Dried Tomatoes': 'tomato', Spinach: 'basil' }).map(([k, v]) => [k.toLowerCase(), v]));
const fileOf = (n: string) => FILE[n.toLowerCase()];

export default function Builder({ sizes, crusts, rules, tops, pie, steps }: Props) {
  const SZ = sizes.map(s => ({ in: parseInt(s.inches, 10) || 12, name: s.name, price: s.price, top: s.top }));
  const fits = (c: number, s: number) => !rules[c] || !rules[c].only || rules[c].only!.includes(s);
  const [size, setSize] = useState(2);
  const [crust, setCrust] = useState(0);
  const [on, setOn] = useState<string[]>([]);
  const [drops, setDrops] = useState<Drop[]>([]);
  const seed = useRef(11), uid = useRef(0), inch = useRef<HTMLSpanElement>(null), pieRef = useRef<HTMLImageElement>(null);
  const rnd = () => { seed.current = (seed.current * 16807) % 2147483647; return seed.current / 2147483647; };

  const s = SZ[size], frac = .48 + (s.in - 7) / 9 * .52;
  const total = s.price + on.length * s.top + ((rules[crust] || { add: 0 }).add || 0);
  useEffect(() => {
    if (inch.current) inch.current.animate([{ transform: 'scale(1.3)' }, { transform: 'none' }], { duration: 350, easing: 'ease-out' });
  }, [size]);

  const pickSize = (i: number) => { setSize(i); if (!fits(crust, i)) setCrust(0); };
  const pickCrust = (i: number) => { setCrust(i); if (!fits(i, size) && rules[i].only) setSize(rules[i].only![0]); };
  function toggle(name: string) {
    if (on.includes(name)) {
      setOn(o => o.filter(x => x !== name));
      setDrops(d => d.map(x => (x.name === name ? { ...x, out: true } : x)));
      setTimeout(() => setDrops(d => d.filter(x => !(x.name === name && x.out))), 340);
      return;
    }
    setOn(o => [...o, name]);
    const f = fileOf(name); if (!f) return;
    const add: Drop[] = [];
    for (let k = 0; k < 6; k++) {
      const r = 36 * Math.sqrt(rnd()), a = rnd() * 6.283;
      add.push({ id: uid.current++, name, src: `/assets/img/toppings/${f}-${k % 2 + 1}.webp`, out: false,
        style: { left: `${50 + r * Math.cos(a)}%`, top: `${50 + r * Math.sin(a)}%`, width: `${f === 'olive' ? 7 : 12}%`, '--r0': `${(rnd() * 360) | 0}deg`, '--r1': `${(rnd() * 360) | 0}deg`, '--dl': `${k * 60}ms` } as React.CSSProperties });
    }
    setDrops(d => [...d, ...add]);
  }

  async function bag(e: React.MouseEvent) {
    e.preventDefault();
    const D = await getSP(), t: Record<string, { w: string; x: number }> = {};
    on.forEach(n => { const x = D.tops.find((y: any) => y.n.toLowerCase() === n.toLowerCase()); if (x) t[x.k] = { w: 'whole', x: 1 }; });
    const k = (crusts[crust] || { key: 'ny' }).key;
    addToBag({ kind: 'byo', id: 'byo', cfg: { size, crust: D.crusts.find((c: any) => c.k === k && (!c.only || c.only.includes(size))) ? k : 'ny', sauce: 'Homemade red', cheese: 'Regular', tops: t } }, pieRef.current, 'your pizza');
  }

  return (
    <div className="wrap mb-grid">
      <div className="mb-stage">
        <div className="mb-ring" id="mb-ring"><img src={pie} alt="A cheese pizza that grows with the size you pick" id="mb-pie" ref={pieRef} style={{ width: frac * 100 + '%', height: frac * 100 + '%' }} /><span className="mb-in" id="mb-in" ref={inch}>{s.in}”</span></div>
        <div className="mb-layer" id="mb-layer" aria-hidden="true" style={{ inset: (1 - frac) / 2 * 100 + '%' }}>
          {drops.map(d => <img key={d.id} src={d.src} alt="" style={d.style} className={d.out ? 'out' : undefined} />)}
        </div>
      </div>
      <div className="mb-copy">
        <p className="mb-step">{steps[0]}</p>
        <div className="sizes" id="sizes">
          {sizes.map((z, i) => <button type="button" className="size" data-i={i} aria-pressed={i === size} key={i} onClick={() => pickSize(i)}><b>{z.inches}</b><span>{z.name}</span><em>{money(z.price)}</em></button>)}
        </div>
        <p className="mb-step">{steps[1]}</p>
        <div className="crusts" id="crusts">
          {crusts.map((c, i) => <button type="button" className="chip" data-crust={i} data-k={c.key} aria-pressed={i === crust} key={c.key} disabled={!fits(i, size) && (rules[i].only || []).length > 1} onClick={() => pickCrust(i)}>{c.name}{c.note ? <> <small>{c.note}</small></> : null}</button>)}
        </div>
        <p className="mb-step">{steps[2]} <small id="tp-each">{money(s.top)} each on a {s.name}</small></p>
        <div className="chips mb-tops" id="mb-tops">
          {tops.map(n => <button type="button" className="chip" aria-pressed={on.includes(n)} key={n} onClick={() => toggle(n)}>{n}</button>)}
        </div>
        <div className="mb-total"><span>Your pizza</span><strong id="mb-total">{money(total)}</strong><a className="pill pill-red" href={ORDER} onClick={bag}>Add to bag <b></b></a></div>
        <p className="mnote mnote-auto">Prices before tax. Topping prices: {sizes.map(z => `${z.name} ${money(z.top)}`).join(', ')}.</p>
      </div>
    </div>
  );
}
