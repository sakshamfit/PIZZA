// Ready-made parts for the admin: the shared option groups ("Add a section"), the item templates ("Start from"),
// and the deal types and picks the site starts with. Everything made from them stays editable.
import { DEAL_TYPES, DEAL_PICKS } from './schema';

export type Content = { toppings?: any[]; builder?: any; dishes?: any[] };
type Opt = { name: string; prices: number[] };

// ---------------------------------------------------------------- shared groups, made the first time someone adds one
export const PRESETS: [string, string, string][] = [
  ['toppings', 'Additional toppings', 'Every topping, priced by size'],
  ['sauces', 'Sauces', 'Extra sauce, any of the pizza sauces'],
  ['crusts', 'Crusts', 'Pick one crust'],
  ['dips', 'Dips', 'Ranch, marinara, Alfredo …'],
  ['combo', 'Make it a combo', 'Breadsticks, a drink, a dip'],
];
const price = (c: Content, key: string, i = 0, d = 0) => { const x = (c.dishes || []).find((y) => y.key === key); const s = x && (x.sizes || [])[i]; return s && s.price > 0 ? +s.price : d; };
export function presetGroup(which: string, c: Content): { key: string; name: string; pick: string; options: Opt[] } | null {
  const b = c.builder || {};
  if (which === 'toppings') {
    const tiers = (b.sizes || []).map((s: any) => +s.topping);
    return { key: 'additional-toppings', name: 'Additional toppings', pick: 'many', options: (c.toppings || []).filter((t) => !t.hidden && t.inBuilder !== false).map((t) => ({ name: t.name, prices: tiers.length === 4 ? tiers : [1.5, 1.75, 2.25, 2.75] })) };
  }
  if (which === 'sauces') return { key: 'sauces', name: 'Extra sauce', pick: 'many', options: (b.sauces || []).filter((s: any) => !s.hidden).map((s: any) => ({ name: 'Extra ' + String(s.name).toLowerCase() + ' sauce', prices: [0.75] })) };
  if (which === 'crusts') return { key: 'crusts', name: 'Crust', pick: 'one', options: (b.crusts || []).filter((x: any, i: number) => !i || !x.hidden).map((x: any) => ({ name: x.name, prices: [+x.add || 0] })) };
  if (which === 'dips') return { key: 'dips', name: 'Dips', pick: 'many', options: ['Ranch', 'Marinara', 'Alfredo', 'Greek vinaigrette', 'Garlic butter'].map((n) => ({ name: n, prices: [price(c, 'dip', 0, 0.75)] })) };
  if (which === 'combo') return { key: 'make-it-a-combo', name: 'Make it a combo', pick: 'many', options: [{ name: 'Breadsticks', prices: [price(c, 'breadsticks', 0, 6.99)] }, { name: '20oz drink', prices: [price(c, 'bottle', 0, 3.29)] }, { name: '2 litres soda', prices: [price(c, 'two-litre', 0, 4.79)] }, { name: 'Dip cup', prices: [price(c, 'dip', 0, 0.75)] }] };
  return null;
}

// ---------------------------------------------------------------- item templates: one click fills the new dish's form
// g(...) = a shared group by its preset name; the admin makes it first if it is not there yet
export const TEMPLATES: [string, string][] = [['pizza', 'Pizza'], ['calzone', 'Calzone'], ['sub', 'Sub'], ['salad', 'Salad'], ['wings', 'Wings'], ['pasta', 'Pasta']];
const own = (title: string, pick: string, options: [string, number[]][]) => ({ title, pick, options: options.map(([name, prices]) => ({ name, prices, sizes: [] })) });
const g = (preset: string) => ({ preset });
export function template(k: string, c: Content): Record<string, any> | null {
  const sizes = (l: [string, number][]) => l.map(([name, p]) => ({ name, price: p }));
  if (k === 'pizza') return { kind: 'pizza', prices: ((c.builder || {}).sizes || []).map((s: any) => +s.price), toppings: [], sauce: '', sizes: [], choices: [] };
  if (k === 'calzone') return { kind: 'simple', sizes: sizes([['Regular', 9.99]]), choices: [{ ...g('toppings'), title: 'Fillings' }, g('dips')] };
  if (k === 'sub') return { kind: 'simple', sizes: sizes([['Regular', 10.99]]), choices: [own('Extras', 'many', [['Extra cheese', [2]]]), g('combo')] };
  if (k === 'salad') return { kind: 'simple', sizes: sizes([['Small', 6.99], ['Large', 8.99]]), choices: [own('Dressing', 'one', [['Ranch', []], ['Greek', []]]), own('Add to it', 'many', [['Chicken', [2.49, 2.99]], ['Extra feta', [1, 1.75]], ['Extra dressing', [0.75, 0.75]]])] };
  if (k === 'wings') return { kind: 'simple', sizes: sizes([['6 pcs', 9.99], ['12 pcs', 19.99]]), choices: [own('Flavour', 'one', ['Mild Buffalo', 'Hot Buffalo', 'Parmesan Garlic', 'Lemon Pepper', 'Mango Habanero'].map((n) => [n, []] as [string, number[]])), g('dips')] };
  if (k === 'pasta') return { kind: 'simple', sizes: sizes([['Regular', 10.99]]), choices: [own('Add meat', 'upto1', [['Meatball', [3.99]], ['Chicken', [4.49]]]), own('Additional garlic bread', 'many', [['Extra garlic bread', [1.99]]])] };
  return null;
}

// ---------------------------------------------------------------- the deal lists the site starts with
export const defaultDealSetup = () => ({
  types: (DEAL_TYPES as string[][]).map(([key, name]) => ({ key, name, as: key, hidden: false })),
  picks: (DEAL_PICKS as string[][]).map(([key, name]) => ({ key, name, choices: [], optional: false, hidden: false })),
});
