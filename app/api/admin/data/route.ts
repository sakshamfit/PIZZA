// GET -> everything the admin page edits, the form definitions, and the editable words and pictures of every page
import { everyMethod, send } from '@/lib/admin/http';
import { guard } from '@/lib/admin/session';
import { defaultDealSetup } from '@/lib/cms/presets';
import { canMenu, atStore, meOf, team, ROLES, canTeam } from '@/lib/admin/people';
import { types, PAGES } from '@/lib/admin/check';
import { load } from '@/lib/cms/store';
import { allCodes, usage } from '@/lib/admin/promo';
import { normalDeal } from '@/lib/cms/deal';

export const dynamic = 'force-dynamic';

export const { GET, HEAD, POST, PUT, PATCH, DELETE, OPTIONS } = everyMethod(async (req) => {
  const who = await guard(req, 'GET'), menu = canMenu(who);
  const [content, codes, uses, people] = await Promise.all([load({ fresh: true, token: process.env.SANITY_WRITE_TOKEN }), menu ? allCodes() : {}, menu ? usage() : {}, who.role === 'staff' ? [] : team()]);
  // each deal in today's shape, with its own codes (only the admin gets to see those) and how often it was used
  content.deals = content.deals.map((d: any) => ({ ...normalDeal(d), codes: (codes[d.key] || []).map(({ _key, code, note, starts, ends, single, off }) => ({ _key, code, note: note || '', starts: starts || '', ends: ends || '', single: !!single, off: !!off })) }));
  // a store's team sees its own stores only (their stock and settings); the menu and deals are shared, to look at
  if (!menu) { content.stores = content.stores.filter((x: any) => atStore(who, x.key)); content.stock = content.stock.filter((x: any) => atStore(who, x.store)); }
  // the team accounts this person may manage (never a password)
  const ppl = (people as any[]).filter((p) => canTeam(who, p.role, p.stores || []) || p.key === who.id).map((p) => ({ key: p.key, name: p.name, login: p.login, role: p.role, stores: p.stores || [], off: !!p.off, self: p.key === who.id }));
  if (!content.dealSetup) content.dealSetup = defaultDealSetup();   // the built-in deal lists until they are first changed
  const images = {};   // the pictures an owner put on pages, with their store ids
  return send(200, { content, types, pages: PAGES, images, uses, me: meOf(who), people: ppl, roles: ROLES });
});
