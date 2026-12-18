// The owner's own words and pictures from the CMS, put into the page.
// Every editable piece is found by a key made from its default wording ("t" + the first 10 hex of its sha1) or, for a
// picture, from its address ("i" + …). These are the same keys site/api/_lib/texts.py made, so every edit saved in the
// CMS keeps working and lib/cms/page-fields.json stays right. A page calls setEdits() once, then writes its text as
//   {t('Born in Chelsea. *Baked for neighbors.*')}   wording written the way the owner writes it in the CMS
//   {tp(dish.name)}                                  wording from the menu data, shown as it is
//   src={img('assets/img/pages/story-bg.webp')}      a picture
import { createHash } from 'crypto';
import { cache, type ReactNode } from 'react';
import { markup, plainText } from './markup';

export const keyOf = (s: string) => createHash('sha1').update(s.replace(/\s+/g, ' ').trim(), 'utf8').digest('hex').slice(0, 10);

type Edits = { texts: Record<string, string>; images: Record<string, string> };
const edits = cache((): Edits => ({ texts: {}, images: {} }));   // one per request

// the page's edits, on top of the ones made "on every page"
export function setEdits(pages: Record<string, { texts?: Record<string, string>; images?: Record<string, string> }> | undefined, slug: string) {
  const all = (pages && pages.shared) || {}, mine = (pages && pages[slug]) || {};
  const e = edits();
  e.texts = { ...(all.texts || {}), ...(mine.texts || {}) };
  e.images = { ...(all.images || {}), ...(mine.images || {}) };
}

const edited = (text: string) => {
  const v = edits().texts['t' + keyOf(text)];
  return v && v !== text ? v : null;
};

// editable text written with *outline*, **bold**, [link](address) and line breaks; `own` is how the page draws it when the
// owner has not changed it, where that differs from the plain markup (a <b> rather than a <strong>)
export function t(text: string, own?: ReactNode): ReactNode {
  const v = edited(text);
  return v !== null ? markup(v) : own !== undefined ? own : markup(text);
}
// editable text that comes from the menu data: shown exactly as it is unless the owner changed it
export function tp(text: string): ReactNode {
  const v = edited(text);
  return v ? markup(v) : text;
}
// the same, as plain words (for a script that reads the words, not the markup)
export function ts(text: string): string {
  const v = edited(text);
  return v ? plainText(v) : plainText(text);
}

// an editable picture: its address on this site, or the owner's replacement
export function img(src: string): string {
  const m = /^(assets\/img\/[^"?]+)/.exec(src);
  if (m && !m[1].includes('logo') && !m[1].includes('/toppings/') && !m[1].includes('/favicon')) {
    const u = edits().images['i' + keyOf(m[1])];
    if (u) return `${u}?w=1600&fit=max&auto=format`;
  }
  return src.startsWith('assets/') ? '/' + src : src;
}
