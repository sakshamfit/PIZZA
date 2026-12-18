// Offers on dishes: the red OFFER tag on a dish's picture, the offers running on it in its sheet, and the dishes that are
// offers of their own (a combo made as a dish) at the top of the menu. A dish's "OFFER tag" setting in the admin can switch
// the tag on (Always) or off (Never); by itself it shows when a running deal names the dish, or the dish sits in a menu
// section called something with Offer, Deal or Combo in it.
import { D } from './engine';

const DISH = (k: string) => !!k && k[0] !== '_' && !k.startsWith('cat:');
// the dishes a deal names: what is bought, what gets cheaper, the items a % or $ off is for, the free dish, and the dish its
// "add it for me" button puts in the bag ("any large pizza" and whole sections name no dish of their own)
export function dealDishes(d: any): Set<string> {
  const r = D.promos[d.id], out = new Set<string>();
  if (r) [...(r.buy || []), ...(r.get || []), ...(r.scope === 'items' ? r.items || [] : []), r.dish || ''].filter(DISH).forEach((k: string) => out.add(k.split('@')[0]));
  (d.adds || []).forEach(([id]: [string]) => out.add(id));
  return out;
}
// the running offers on this dish (a deal on the menu today, at this store); store: none = every store
export const dishOffers = (it: any, store: string | null) => !it || it.offer === 'off' ? [] : D.deals.filter((d: any) => d.promo && !d.dine && D.here(d, store) && dealDishes(d).has(it.id));
// a dish that is an offer of its own: switched on in the admin, or in an offers section
const offerSec = (it: any) => /offer|deal|combo/i.test(((D.CATS || {})[it.mc] || {}).n || '');
export const ownOffer = (it: any) => !!it && it.id !== 'byo' && (it.offer === 'on' || (it.offer !== 'off' && offerSec(it)));
export const offerTag = (it: any, store: string | null) => ownOffer(it) || dishOffers(it, store).length > 0;
export const offerDishes = (store: string | null) => D.items.filter((it: any) => ownOffer(it) && D.here(it, store));
