// Combos: the add-ons that go with what was chosen, ticked in the open dish, deal or builder (the old CB object).
// Each open sheet (and the builder) holds its own combo; the functions here take it, change it and re-draw.
import { ITEM, needs, sideName, sideLine, sidePrice, addLine, pick } from '../engine';
import { emitUI, toast, reduce } from '../ui';
import { crew } from '../fx';

export type Combo = { ids: string[]; sel: string[]; pick?: Record<string, Record<string, number>>; ask?: string | null; askN?: number };

export const GREAT = ['Great combo!', 'Now that’s a combo!', 'Perfect together!'];
export const comboSum = (cb: Combo | null | undefined) => cb ? cb.sel.reduce((a, id) => a + sidePrice(id, cb.pick), 0) : 0;

// tick or untick an add-on; the price on the Add button follows
export function toggleCombo(cb: Combo | null | undefined, id: string, on?: boolean) {
  if (!cb || !cb.ids.includes(id)) return;
  const was = cb.sel.includes(id), now = on == null ? !was : on;
  cb.sel = now ? [...new Set([...cb.sel, id])] : cb.sel.filter(x => x !== id); if (!now && cb.ask && cb.ask.startsWith(id + '|')) cb.ask = null;
  emitUI();
  if (now && !was && !needs(ITEM[id]).length) crew('react', pick(GREAT), { ms: 1800 });
}
// a choice for a ticked add-on (the wings flavour, the dressing)
export function pickCombo(cb: Combo | null | undefined, id: string, g: string, i: number) {
  if (!cb) return;
  cb.pick = { ...(cb.pick || {}), [id]: { ...((cb.pick || {})[id] || {}), [g]: i } }; if (cb.ask === id + '|' + g) cb.ask = null;
  emitUI();
}
// a ticked add-on still waiting for its choice: the choice is shown and the add waits for it
export function comboWaits(cb: Combo | null | undefined) {
  if (!cb) return false; const pk = cb.pick || {};
  for (const id of cb.sel) for (const g of needs(ITEM[id])) if ((pk[id] || {})[g.k] == null) {
    cb.ask = id + '|' + g.k; cb.askN = (cb.askN || 0) + 1; emitUI();
    requestAnimationFrame(() => { const el = document.querySelector(`.cb-pick[data-id="${id}"][data-g="${g.k}"]`); if (el) el.scrollIntoView({ block: 'nearest', behavior: reduce() ? 'auto' : 'smooth' }); });
    toast({ img: ITEM[id].img, t: `Choose a ${g.n.toLowerCase()}`, s: `for your ${sideName(id)}`, ms: 2600, top: true }); return true;
  }
  return false;
}
// the chef on an open sheet suggests the first add-on; tapping the bubble ticks it
export function comboSay(cb: Combo | null | undefined) {
  const a = cb && cb.ids.find(x => !cb.sel.includes(x)); if (!a) return false;
  crew('react', `Add ${sideName(a)}? Great combo!`, { onTap: () => toggleCombo(cb, a, true), ms: 4500 }); return true;
}
// the ticked add-ons into the bag (their cards show they are in it)
export function addCombo(cb: Combo | null | undefined): string[] { const ids = cb ? [...cb.sel] : []; ids.forEach(id => addLine(sideLine(id, cb && cb.pick))); return ids; }
export const comboName = (n: string, ids: string[]) => n + (ids.length === 1 ? ' + ' + ITEM[ids[0]].n : ids.length > 1 ? ` + ${ids.length} add-ons` : '');
