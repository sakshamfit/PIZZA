'use client';
// The admin's screens: Today, Menu, Deals, Stores, Pizza builder, Catering, Pages, Inbox, Settings and More (on phones).
import { memo, useEffect, useState, type ReactNode } from 'react';
import { useAdmin } from './context';
import { Ic } from './Icons';
import { Inbox } from './Inbox';
import { whenTxt } from '@/lib/cms/deal';
import { get, all, sorted, pic, thumb, BUILT, isOut, outCount, outStores, priceOf, money, options, today, toNum, refOf, rowAt, liveStores, soldHere, shortDay, groupOpts, ROLE_NAME, sectionsFor, type Doc, type Data } from './lib';
import { Stock, Team, ToppingSizes, pickStore } from './Stock';

// ---------------------------------------------------------------- small parts
export function Sw({ on, label, cls = '', disabled, onToggle }: { on: boolean; label: string; cls?: string; disabled?: boolean; onToggle: (on: boolean) => void }) {
  return <label className={'sw ' + cls}><input type="checkbox" checked={on} disabled={disabled} aria-label={label} onChange={(e) => onToggle(e.target.checked)} /><i /></label>;
}
const Th = ({ src, cls = '' }: { src: string; cls?: string }) => (src ? <img className={'th ' + cls} src={src} alt="" loading="lazy" /> : <span className={'th none ' + cls}>No photo</span>);
function MoveBtns({ i, n, t, k }: { i: number; n: number; t: string; k: string }) {
  const { A } = useAdmin();
  return <span className="mv"><button className="ib" type="button" aria-label="Move up" disabled={!i} onClick={() => A.moveItem(t, k, -1)}><Ic n="up" /></button><button className="ib" type="button" aria-label="Move down" disabled={i >= n - 1} onClick={() => A.moveItem(t, k, 1)}><Ic n="down" /></button></span>;
}
const Bad = ({ children }: { children: ReactNode }) => <span className="bad">{children}</span>;
const Right = () => <span style={{ color: 'var(--mute)' }}><Ic n="right" /></span>;
const cx = (...a: (string | false | null | undefined)[]) => a.filter(Boolean).join(' ');

// a switch on a screen: shows the new state at once and greys its line while it saves
function useQuick() {
  const { pending, A } = useAdmin();
  return {
    shown: (id: string, v: boolean) => (id in pending ? (pending[id] as boolean) : v),
    busy: (id: string) => id in pending,
    A,
  };
}

// the price of a one-size dish, changed right in the list
function PriceInput({ d }: { d: Doc }) {
  const { D, A } = useAdmin();
  const shown = Number(d.sizes[0].price || 0).toFixed(2);
  const [text, setText] = useState(shown);
  useEffect(() => { setText(shown); }, [shown, D]);   // after every reload it shows what is saved
  function commit() {
    if (text === shown) return;
    const v = toNum(text), old = d.sizes;
    if (v == null || !(v > 0) || v > 999.99) { setText(Number(old[0].price).toFixed(2)); return A.toast('A price must be a number above 0.', { bad: true }); }
    if (v === old[0].price) { setText(v.toFixed(2)); return; }
    A.quick('price:' + d.key, null, { op: 'set', type: 'dish', key: d.key, set: { sizes: [{ ...old[0], price: v }] } }, `${d.name} is now ${money(v)}.`, { op: 'set', type: 'dish', key: d.key, set: { sizes: old } });
  }
  return <label className="price">$<input inputMode="decimal" value={text} aria-label={'Price of ' + d.name} onChange={(e) => setText(e.target.value)} onBlur={commit} onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }} /></label>;
}

// ---------------------------------------------------------------- Today
function Today() {
  const { D, soldStore, q } = useAdmin(), { shown, busy, A } = useQuick(), me = D.me;
  const st = sorted(D, 'store').filter((s) => !s.hidden), s = D.content.settings, at = pickStore(D, soldStore, true), L = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', timeZone: 'America/Chicago' });
  const items = ([...sorted(D, 'dish').filter((d) => !d.hidden && d.key !== 'byo').map((d) => ['dish', d]), ...sorted(D, 'topping').filter((d) => !d.hidden).map((d) => ['topping', d])] as [string, Doc][]).filter(([, d]) => !q || d.name.toLowerCase().includes(q.toLowerCase()));
  const gone = items.filter(([t, d]) => outCount(D, d, t)), list = q ? items : gone;
  const live = D.content.stores.filter((x: Doc) => !x.hidden);
  const soldRow = ([t, d]: [string, Doc]) => {
    const id = `sold:${t}:${d.key}`, outs = outStores(D, d, t), n = outs.length, on = shown(id, isOut(D, d, at, t));
    return (
      <li key={t + d.key} className={cx('row', busy(id) && 'saving')}><Th src={pic(t, d)} /><span className="tx grow"><b>{d.name}</b><small>{t === 'topping' ? 'Topping' : (get(D, 'category', d.section) || {}).name}{n ? <> · <Bad>{n === live.length && n > 1 ? 'All stores' : outs.map((x) => x.name).join(', ')}</Bad></> : null}</small></span>
        <Sw on={on} cls="redon" label={d.name + ' sold out'} onToggle={(v) => { const where = at === 'all' ? 'every store' : (get(D, 'store', at) || {}).name; A.stock(at, refOf(t, d), { out: v }, v ? `${d.name} is sold out today at ${where}.` : `${d.name} is back at ${where}.`, { out: !v }); }} /></li>
    );
  };
  const appLines: [string, string, string?][] = [['ordering', 'Online orders', 'Off stops checkout in every store'], ['noticeOn', 'Message at the top', s.notice ? s.notice : 'Write the message in Settings first'], ['popDeal', 'Deal pop-up'], ['popCatering', 'Catering pop-up'], ['noteCatering', 'Catering notification']];
  return (
    <>
      <p className="lead">{L}. Changes show on the website in about a minute.</p>
      <div className="two today-cols"><div>
        <section className="card"><h2>Sold out today</h2><p className="hint">Only at the store chosen here. It comes back by itself tomorrow. For longer, a count of how many are left, or the store’s own prices, use Stock.</p>
          <div className="chips" role="tablist" aria-label="Store">{[...st.map((x) => [x.key, x.name]), ...(me.stores === null && st.length > 1 ? [['all', `All ${st.length} stores`]] : [])].map(([k, n]) => <button key={k} className={cx('chip', at === k && 'on', k === 'all' && 'every')} type="button" role="tab" aria-selected={at === k} onClick={() => A.setSoldStore(k)}>{n}</button>)}</div>
          {at === 'all' ? <p className="warnline">Every store at once: a switch here marks it at all {st.length} stores.</p> : null}
          <input className="search" id="q" type="search" placeholder="Find a dish or topping" aria-label="Find a dish or topping" value={q} onChange={(e) => A.setQ(e.target.value)} />
          <ul className="rows" id="sold">{list.length ? list.slice(0, 60).map(soldRow) : <li className="empty">{q ? 'Nothing found.' : 'Nothing is sold out. Search for a dish to switch it off for today.'}</li>}</ul></section></div><div>
        <section className="card"><h2>Stores taking orders</h2>{st.map((x) => { const id = 'pause:' + x.key; return (
          <div key={x.key} className={cx('line', busy(id) && 'saving')}><span><b>{x.name}</b><small>{x.paused ? <span style={{ color: 'var(--redd)', fontWeight: 600 }}>Not taking online orders</span> : `${x.minutes} minutes`}</small></span>
            <Sw on={shown(id, !x.paused)} label={x.name + ' takes online orders'} onToggle={(v) => A.quick(id, v, { op: 'set', type: 'store', key: x.key, set: { paused: !v } }, v ? `${x.name} takes orders again.` : `${x.name} stopped taking online orders.`, { op: 'set', type: 'store', key: x.key, set: { paused: v } })} /></div>); })}</section>
        {me.menu ? <section className="card"><h2>On the app</h2>{appLines.map(([k, n, h]) => { const id = 'setting:' + k; return (
          <div key={k} className={cx('line', busy(id) && 'saving')}><span><b>{n}</b>{h ? <small>{h}</small> : null}</span>
            <Sw on={shown(id, !!s[k])} disabled={k === 'noticeOn' && !s.notice} label={n} onToggle={(v) => A.quick(id, v, { op: 'set', type: 'settings', set: { [k]: v } }, 'Saved.', { op: 'set', type: 'settings', set: { [k]: !v } })} /></div>); })}</section> : null}
      </div></div>
    </>
  );
}

// a switch that takes a dish, deal or topping off the site
function OnSwitch({ t, d, label }: { t: string; d: Doc; label: string }) {
  const { shown, A } = useQuick(), id = `onmenu:${t}:${d.key}`, n = d.name || d.title;
  return <Sw on={shown(id, !d.hidden)} label={label} onToggle={(v) => A.quick(id, v, { op: 'set', type: t, key: d.key, set: { hidden: !v } }, v ? `${n} is on.` : `${n} is off.`, { op: 'set', type: t, key: d.key, set: { hidden: v } })} />;
}
const rowBusy = (pending: Record<string, unknown>, ids: string[]) => ids.some((x) => x in pending);

// ---------------------------------------------------------------- Menu
function Menu() {
  const { D, cat, q, move, pending, A } = useAdmin();
  const cats = sorted(D, 'category').filter((c) => c.key !== 'build'), list = sorted(D, 'dish').filter((d) => (q ? d.name.toLowerCase().includes(q.toLowerCase()) : d.section === cat && d.key !== 'byo'));
  const count = (k: string) => all(D, 'dish').filter((d) => d.section === k).length;
  let last: string | null = null; const n = list.length, rows: ReactNode[] = [];
  list.forEach((d, i) => {
    const g = q ? (get(D, 'category', d.section) || {}).name : d.group || '';
    if (g && g !== last) rows.push(<li key={'g' + i} className="row grp">{g}</li>);
    last = g;
    const one = d.kind === 'simple' && (d.sizes || []).length === 1, oc = outCount(D, d);
    rows.push(
      <li key={d.key} className={cx('row', d.hidden && 'off', rowBusy(pending, ['onmenu:dish:' + d.key, 'price:' + d.key]) && 'saving')}>
        <button className="open" type="button" onClick={() => A.edit('dish', d.key)}><Th src={pic('dish', d)} /><span className="tx"><b>{d.name}</b><small>{d.hidden ? <Bad>Off the menu</Bad> : oc ? <Bad>Sold out today in {oc} store{oc > 1 ? 's' : ''}</Bad> : one ? d.description : priceOf(d)}</small></span></button>
        {move ? <MoveBtns i={i} n={n} t="dish" k={d.key} /> : <>{one ? <PriceInput d={d} /> : null}<OnSwitch t="dish" d={d} label={d.name + ' on the menu'} /></>}
      </li>,
    );
  });
  return (
    <>
      <div className="bar"><div className="grow"><input className="search" id="q" type="search" placeholder="Find a dish" aria-label="Find a dish" value={q} onChange={(e) => A.setQ(e.target.value)} /></div><button className="btn red" type="button" onClick={() => A.edit('dish', null, { isNew: true })}><Ic n="plus" />New dish</button></div>
      <div className="chips" role="tablist" aria-label="Menu sections">{cats.map((c) => <button key={c.key} className={cx('chip', c.key === cat && !q && 'on')} type="button" role="tab" aria-selected={c.key === cat && !q} onClick={() => A.setCat(c.key)}>{c.name}<em>{count(c.key)}</em></button>)}</div>
      <section className="card"><div className="bar"><p className="hint grow">The switch takes a dish off the menu. Tap the name to change everything else.</p>{q ? null : <><button className="btn sm" type="button" onClick={() => A.toggleMove()}>{move ? 'Done' : 'Reorder'}</button><button className="btn sm" type="button" onClick={() => A.edit('category', cat)}>Edit section</button></>}</div>
        <ul className="rows">{rows.length ? rows : <li className="empty">No dishes here yet.</li>}</ul></section>
      <Groups />
      <section className="card"><h2>Menu sections</h2><ul className="rows">{cats.map((c, i) => (
        <li key={c.key} className={cx('row', c.hidden && 'off')}><button className="open" type="button" onClick={() => A.edit('category', c.key)}><Th src={pic('category', c)} /><span className="tx"><b>{c.name}</b><small>{c.hidden ? <Bad>Hidden</Bad> : count(c.key) + (count(c.key) === 1 ? ' dish' : ' dishes')}</small></span></button><MoveBtns i={i} n={cats.length} t="category" k={c.key} /></li>
      ))}</ul><div style={{ paddingTop: 12 }}><button className="btn sm" type="button" onClick={() => A.edit('category', null, { isNew: true })}><Ic n="plus" />New section</button></div></section>
    </>
  );
}

// ---------------------------------------------------------------- Deals
function Deals() {
  const { D, pending, A } = useAdmin(), l = sorted(D, 'deal'), t = today(), usedOf = (k: string) => ((D.uses || {})[k] || { total: 0 }).total;
  return (
    <>
      <div className="bar"><p className="lead grow" style={{ margin: 0 }}>Deals and promo codes, in the order they show.</p><button className="btn" type="button" onClick={() => A.edit('dealSetup')}>Types and picks</button><button className="btn red" type="button" onClick={() => A.edit('deal', null, { isNew: true })}><Ic n="plus" />New deal</button></div>
      <section className="card"><ul className="rows">{l.map((d, i) => {
        const ended = d.ends && d.ends < t, later = d.starts && d.starts > t;
        return (
          <li key={d.key} className={cx('row', (d.hidden || ended) && 'off', rowBusy(pending, ['onmenu:deal:' + d.key]) && 'saving')}><button className="open" type="button" onClick={() => A.edit('deal', d.key)}><Th src={pic('deal', d)} cls="tall" /><span className="tx"><b>{d.title}</b><small>{d.hidden ? <Bad>Switched off</Bad> : ended ? <Bad>{'Ended ' + d.ends}</Bad> : later ? 'Starts ' + d.starts : d.kind === 'code' ? (d.code ? 'Code ' + d.code : d.auto !== false ? 'Applies by itself' : `${(d.codes || []).length} code${(d.codes || []).length === 1 ? '' : 's'}`) : d.kind === 'dine' ? 'Dine-in' : money(d.price || 0)}{whenTxt(d) ? ' · ' + whenTxt(d) : ''}{d.ends && !ended ? ' · until ' + d.ends : ''}{usedOf(d.key) ? ` · used ${usedOf(d.key)} time${usedOf(d.key) > 1 ? 's' : ''}` : ''}</small></span></button>
            <MoveBtns i={i} n={l.length} t="deal" k={d.key} /><OnSwitch t="deal" d={d} label={d.title + ' is on'} /></li>
        );
      })}</ul></section>
    </>
  );
}

// ---------------------------------------------------------------- Stores
function Stores() {
  const { D, A } = useAdmin(), me = D.me;
  return (
    <>
      <div className="bar"><p className="lead grow" style={{ margin: 0 }}>{me.role === 'staff' ? 'Pause online orders or mark the store busy.' : 'Address, hours, holidays and preparation time.'}</p>{me.stores === null ? <button className="btn" type="button" onClick={() => A.edit('store', null, { isNew: true })}><Ic n="plus" />New store</button> : null}</div>
      <section className="card"><ul className="rows">{sorted(D, 'store').map((s) => (
        <li key={s.key} className={cx('row', s.hidden && 'off')}><button className="open" type="button" onClick={() => A.edit('store', s.key, me.role === 'staff' ? { sec: 'Today' } : {})}><span className="tx"><b>{s.name}</b><small>{s.hidden ? <Bad>Hidden</Bad> : s.paused ? <Bad>Not taking online orders</Bad> : `${s.address}, ${s.city}`}<br />{s.phone} · {s.minutes} minutes{s.delivery === false ? ' · pickup only' : ''}</small></span></button><Right /></li>
      ))}</ul></section>
    </>
  );
}

// ---------------------------------------------------------------- Pizza builder
function Builder() {
  const { D, pending, A } = useAdmin(), byo = get(D, 'dish', 'byo'), tops = sorted(D, 'topping');
  return (
    <>
      <section className="card"><h2>Sizes, crusts and sauces</h2><p className="hint">{D.content.builder.sizes.map((s: Doc) => `${s.inches} ${s.name} ${money(s.price)}`).join(' · ')}</p><button className="btn" type="button" onClick={() => A.edit('builder')}>Change prices, crusts and sauces</button></section>
      <section className="card"><h2>Build Your Own card</h2><ul className="rows">{byo ? <li className="row"><button className="open" type="button" onClick={() => A.edit('dish', 'byo')}><Th src={pic('dish', byo)} /><span className="tx"><b>{byo.name}</b><small>{byo.description}</small></span></button><Right /></li> : null}</ul></section>
      <ToppingSizes />
      <section className="card"><div className="bar"><h2 className="grow">Toppings</h2><button className="btn sm" type="button" onClick={() => A.edit('topping', null, { isNew: true })}><Ic n="plus" />New topping</button></div><ul className="rows">{tops.map((t, i) => { const oc = outCount(D, t, 'topping'); return (
        <li key={t.key} className={cx('row', t.hidden && 'off', rowBusy(pending, ['onmenu:topping:' + t.key]) && 'saving')}><button className="open" type="button" onClick={() => A.edit('topping', t.key)}><Th src={pic('topping', t)} /><span className="tx"><b>{t.name}</b><small>{t.hidden ? <Bad>Hidden</Bad> : oc ? <Bad>Sold out today in {oc} store{oc > 1 ? 's' : ''}</Bad> : t.inBuilder ? 'In Build Your Own' : 'Only on house pizzas'}</small></span></button>
          <MoveBtns i={i} n={tops.length} t="topping" k={t.key} /><OnSwitch t="topping" d={t} label={t.name} /></li>); })}</ul></section>
    </>
  );
}

// ---------------------------------------------------------------- Catering
function Catering() {
  const { D, A } = useAdmin(), k = D.content.catering;
  return (
    <>
      <section className="card"><h2>Pizza prices</h2><ul className="rows">{k.tiers.map((t: Doc, i: number) => <li key={i} className="row"><span className="tx grow"><b>{t.name}</b><small>{t.people} people</small></span><span className="price ro">{money(t.price)}</span></li>)}</ul></section>
      <section className="card"><h2>Catering menu</h2><ul className="rows">{k.blocks.map((b: Doc, i: number) => <li key={i} className="row"><Th src={b.photo && b.photo.url ? thumb(b.photo.url) : BUILT.block(b)} /><span className="tx grow"><b>{b.name}</b><small>{(b.rows || []).map((r: Doc) => `${r.name} ${r.price}`).join(' · ')}</small></span></li>)}</ul></section>
      <button className="btn red" type="button" onClick={() => A.edit('catering')}>Edit catering</button>
    </>
  );
}

// ---------------------------------------------------------------- Pages
function Pages() {
  const { D, A } = useAdmin();
  return (
    <>
      <p className="lead">The words and pictures of every page.</p>
      <section className="card"><ul className="rows">{Object.entries(D.pages).map(([k, p]) => {
        const o = D.content.pages[k] || {}, n = Object.keys(o.texts || {}).length + Object.keys(o.images || {}).length;
        return <li key={k} className={cx('row', o.hidden && 'off')}><button className="open" type="button" onClick={() => A.openPage(k)}><span className="tx"><b>{p.name}</b><small>{o.hidden ? <><Bad>Hidden</Bad> · </> : null}{p.fields.length} pieces{n ? ` · ${n} changed` : ''}</small></span></button><Right /></li>;
      })}</ul></section>
    </>
  );
}

// ---------------------------------------------------------------- Settings
function Settings() {
  const { D, A } = useAdmin(), s = D.content.settings, T = D.types.settings;
  const show = (f: Doc, v: any) => (f.type === 'bool' ? (v ? 'On' : 'Off') : f.type === 'image' ? (v && v.url ? 'Your picture' : 'The original') : f.money ? (v == null ? '' : money(v)) : f.type === 'select' ? ((options(D, f).find((o) => o[0] === v) || [])[1] || '') : String(v ?? ''));
  return (
    <>
      {T.sections.map(([n, keys]: [string, string[]]) => (
        <section key={n} className="card"><div className="bar"><h2 className="grow">{n}</h2><button className="btn sm" type="button" onClick={() => A.edit('settings', null, { sec: n })}>Change</button></div>
          {keys.map((k) => <div key={k} className="line"><span><small>{T.fields[k].label}</small><b style={{ overflowWrap: 'anywhere' }}>{show(T.fields[k], s[k]) || <span style={{ color: 'var(--mute)', fontWeight: 400 }}>Empty</span>}</b></span></div>)}</section>
      ))}
      <button className="btn warn" type="button" onClick={() => A.signout()}><Ic n="out" />Sign out</button>
    </>
  );
}

// ---------------------------------------------------------------- More (the phone's fifth tab)
function More() {
  const { D, A } = useAdmin(), mine = sectionsFor(D.me).map((x) => x[0]);
  return (
    <>
      <div className="moregrid">{[['stores', 'Stores'], ['team', 'Team'], ['inbox', 'Inbox'], ['builder', 'Pizza builder'], ['catering', 'Catering'], ['pages', 'Pages'], ['settings', 'Settings']].filter(([k]) => mine.includes(k)).map(([k, n]) => <a key={k} href={'#' + k}><Ic n={k} />{n}</a>)}</div>
      <div style={{ paddingTop: 18 }}><a className="lnk" href="/" target="_blank" rel="noopener"><Ic n="eye" />View the site</a><button className="lnk" type="button" onClick={() => A.signout()}><Ic n="out" />Sign out</button></div>
    </>
  );
}

// ---------------------------------------------------------------- shared option groups (on the Menu screen)
function Groups() {
  const { D, A } = useAdmin(), l = sorted(D, 'group'), uses = (k: string) => all(D, 'dish').filter((d) => (d.choices || []).some((c: Doc) => c.group === k)).length;
  return (
    <section className="card"><div className="bar"><h2 className="grow">Shared option groups</h2><button className="btn sm" type="button" onClick={() => A.edit('group', null, { isNew: true })}><Ic n="plus" />New group</button></div>
      <p className="hint">One list of answers (Additional toppings, Dips, Sauces …) that many dishes use. Change it here and every dish using it changes. Sold out at a store (under Stock) hides that answer at that store only.</p>
      <ul className="rows">{l.length ? l.map((g, i) => <li key={g.key} className="row"><button className="open" type="button" onClick={() => A.edit('group', g.key)}><span className="tx"><b>{g.name}</b><small>{(g.options || []).length} answers · {g.pick === 'one' ? 'pick one' : g.pick === 'upto1' ? 'pick one or none' : g.max ? `up to ${g.max}` : 'pick any'} · used by {uses(g.key)} dish{uses(g.key) === 1 ? '' : 'es'}</small></span></button><MoveBtns i={i} n={l.length} t="group" k={g.key} /></li>) : <li className="empty">None yet. Add one here, or with “Add a section” when you change a dish.</li>}</ul></section>
  );
}

const SCREENS: Record<string, () => ReactNode> = { stock: Stock, team: Team, today: Today, menu: Menu, deals: Deals, stores: Stores, builder: Builder, catering: Catering, inbox: Inbox, pages: Pages, settings: Settings, more: More };
export const View = memo(function View({ cur }: { cur: string }) { const S = SCREENS[cur] || Today; return <S />; });
