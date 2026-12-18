'use client';
// Each store's own stock, the team and their stores, and the toppings by pizza size.
// Stock: one store at a time (never every store by mistake). Sold out today or until a date, how many are left today,
// and, for a manager, whether the store sells it at all and its own prices.
import { useEffect, useState } from 'react';
import { useAdmin } from './context';
import { Ic } from './Icons';
import { Sw } from './Views';
import { get, sorted, pic, money, toNum, today, refOf, rowAt, liveStores, soldHere, shortDay, ROLE_NAME, type Doc, type Data } from './lib';

const cx = (...a: (string | false | null | undefined)[]) => a.filter(Boolean).join(' ');
const Th = ({ src }: { src: string }) => (src ? <img className="th" src={src} alt="" loading="lazy" /> : <span className="th none">No photo</span>);

// the store a screen is on: the one picked if this person may see it, otherwise their first store
export function pickStore(D: Data, want: string, allOK = false) {
  const st = liveStores(D), every = D.me.stores === null;
  if (want === 'all' && allOK && every && st.length > 1) return 'all';
  return st.some((x) => x.key === want) ? want : (st[0] || { key: '' }).key;
}

// ---------------------------------------------------------------- what is in the stock: dishes by menu section, toppings, shared answers
type Thing = { t: string; ref: string; d: Doc; name: string; sub: string; sizes: string[]; usual: number[] };
function things(D: Data): [string, Thing[]][] {
  const sz = D.content.builder.sizes.map((s: Doc) => `${s.inches} ${s.name}`), out: [string, Thing[]][] = [];
  sorted(D, 'category').forEach((c) => {
    const l = sorted(D, 'dish').filter((d) => d.section === c.key && !d.hidden).map((d): Thing => {
      const pz = d.kind === 'pizza', byo = d.kind === 'byo';
      return { t: 'dish', ref: refOf('dish', d), d, name: d.name, sub: d.group || c.name, sizes: pz || byo ? sz : (d.sizes || []).map((x: Doc) => x.name), usual: pz ? (d.prices || []).map(Number) : byo ? D.content.builder.sizes.map((x: Doc) => +x.price) : (d.sizes || []).map((x: Doc) => +x.price) };
    });
    if (l.length) out.push([c.name, l]);
  });
  out.push(['Toppings', sorted(D, 'topping').filter((t) => !t.hidden).map((d) => ({ t: 'topping', ref: refOf('topping', d), d, name: d.name, sub: 'Topping', sizes: [], usual: [] }))]);
  sorted(D, 'group').forEach((g) => out.push([g.name + ' (shared)', (g.options || []).map((o: Doc) => ({ t: 'opt', ref: `opt:${g.key}:${o.key}`, d: o, name: o.name, sub: g.name, sizes: [], usual: [] }))]));
  return out.filter(([, l]) => l.length);
}

function status(D: Data, x: Thing, store: string) {
  const r = rowAt(D, store, x.ref) || {}, day = today(), here = x.t === 'opt' ? r.sell !== 'off' : soldHere(D, x.d, store, x.t === 'topping' ? 'topping' : 'dish');
  const legacy = x.t !== 'opt' && (x.d.soldOut || []).some((y: Doc) => y.day >= day && (y.store === store || y.store === 'all'));
  const out = legacy || (r.out && (!r.until || r.until >= day)), left = r.left != null && r.day === day ? r.left : null;
  const bits: string[] = [];
  if (!here) bits.push('Not sold here');
  else if (out) bits.push(legacy || r.until === day ? 'Sold out today' : r.until ? `Sold out until ${shortDay(r.until)}` : 'Sold out until switched back');
  else if (left === 0) bits.push('None left today');
  else if (left != null) bits.push(`${left} left today`);
  if (r.prices && r.prices.some((p: number) => p >= 0)) bits.push('Own prices here');
  return { r, here, out: !!out || left === 0, left, txt: bits.join(' · ') };
}

export function Stock() {
  const { D, soldStore, q, A } = useAdmin(), me = D.me, st = liveStores(D), store = pickStore(D, soldStore), [open, setOpen] = useState('');
  const mgr = me.role !== 'staff', sName = (get(D, 'store', store) || {}).name;
  if (!store) return <p className="lead">No store to show.</p>;
  const groups = things(D).map(([n, l]) => [n, l.filter((x) => !q || x.name.toLowerCase().includes(q.toLowerCase()))] as [string, Thing[]]).filter(([, l]) => l.length);
  return (
    <>
      <p className="lead">Each store’s own stock. A change here is for {sName} only: the other stores do not change.</p>
      <p className="hint" style={{ margin: '-6px 0 12px' }}>The switch marks it sold out today. Tap a name for more: sold out until a date, how many are left{mgr ? ', sold here or not, and its own prices' : ''}.</p>
      {st.length > 1 ? <div className="chips" role="tablist" aria-label="Store">{st.map((x) => <button key={x.key} className={cx('chip', store === x.key && 'on')} type="button" role="tab" aria-selected={store === x.key} onClick={() => { A.setSoldStore(x.key); setOpen(''); }}>{x.name}</button>)}</div> : null}
      <input className="search" id="q" type="search" placeholder="Find a dish, topping or answer" aria-label="Find a dish, topping or answer" value={q} onChange={(e) => A.setQ(e.target.value)} />
      {groups.map(([n, l]) => (
        <section key={n} className="card"><h2>{n}</h2><ul className="rows">{l.map((x) => {
          const s = status(D, x, store), on = open === x.ref;
          return (
            <li key={x.ref} className={cx('row stock', !s.here && 'off', on && 'open')}>
              <button className="open" type="button" aria-expanded={on} onClick={() => setOpen(on ? '' : x.ref)}>{x.t === 'opt' ? null : <Th src={pic(x.t, x.d)} />}<span className="tx"><b>{x.name}</b><small>{s.txt ? <span className={s.out || !s.here ? 'bad' : ''}>{s.txt}</span> : 'On sale'}</small></span></button>
              {s.here ? <Sw on={s.out} cls="redon" label={`${x.name} sold out at ${sName}`} onToggle={(v) => A.stock(store, x.ref, { out: v }, v ? `${x.name} is sold out today at ${sName}.` : `${x.name} is back at ${sName}.`, { out: !v })} /> : null}
              {on ? <Panel x={x} store={store} sName={sName} s={s} mgr={mgr} /> : null}
            </li>
          );
        })}</ul></section>
      ))}
      {!groups.length ? <p className="empty">Nothing found.</p> : null}
    </>
  );
}

function Panel({ x, store, sName, s, mgr }: { x: Thing; store: string; sName: string; s: ReturnType<typeof status>; mgr: boolean }) {
  const { A } = useAdmin(), r = s.r, day = today();
  const [until, setUntil] = useState(r.until && r.until > day ? r.until : ''), [left, setLeft] = useState(s.left == null ? '' : String(s.left));
  const [pr, setPr] = useState<string[]>(x.sizes.map((_, i) => (r.prices && r.prices[i] >= 0 ? Number(r.prices[i]).toFixed(2) : '')));
  useEffect(() => { setLeft(s.left == null ? '' : String(s.left)); }, [s.left]);
  const go = (set: Doc, msg: string, undo?: Doc) => A.stock(store, x.ref, set, msg, undo);
  return (
    <div className="panel">
      {s.here ? <div className="pl"><b>Sold out</b>
        <div className="chips wrap">
          <button className={cx('chip', s.out && r.until === day && 'on')} type="button" onClick={() => go({ out: true }, `${x.name} is sold out today at ${sName}.`, { out: false })}>Today only</button>
          <span className="chip date"><input type="date" min={day} value={until} aria-label="Sold out until" onChange={(e) => setUntil(e.target.value)} /><button className="btn sm" type="button" disabled={!until} onClick={() => go({ out: true, until }, `${x.name} is sold out until ${shortDay(until)} at ${sName}.`, { out: false })}>Until then</button></span>
          <button className={cx('chip', s.out && r.out && !r.until && 'on')} type="button" onClick={() => go({ out: true, until: '' }, `${x.name} is sold out at ${sName} until you switch it back.`, { out: false })}>Until I switch it back</button>
          {s.out ? <button className="chip" type="button" onClick={() => go({ out: false }, `${x.name} is back at ${sName}.`)}>Back on sale</button> : null}
        </div></div> : null}
      {s.here && x.t === 'dish' ? <div className="pl"><b>How many are left today</b><p className="hint">Each order on the website takes from it. At 0 it shows as sold out. Empty = no count.</p>
        <div className="two-in"><input inputMode="numeric" value={left} aria-label="How many are left today" onChange={(e) => setLeft(e.target.value.replace(/\D/g, '').slice(0, 4))} /><button className="btn sm" type="button" onClick={() => go({ left: left === '' ? null : Number(left) }, left === '' ? `No count for ${x.name} at ${sName}.` : `${x.name}: ${left} left today at ${sName}.`)}>Save</button>{s.left != null ? <button className="btn sm" type="button" onClick={() => go({ left: null }, `No count for ${x.name} at ${sName}.`)}>Stop counting</button> : null}</div></div> : null}
      {mgr ? <div className="tog"><span><b>Sold at {sName}</b><small>Off = not on {sName}’s menu at all. The other stores do not change.</small></span><Sw on={s.here} label={`${x.name} sold at ${sName}`} onToggle={(v) => go({ sell: v ? 'on' : 'off' }, v ? `${x.name} is on ${sName}’s menu.` : `${x.name} is off ${sName}’s menu.`, { sell: '' })} /></div> : null}
      {mgr && x.t === 'dish' && x.sizes.length ? <div className="pl"><b>{sName}’s own prices</b><p className="hint">Empty = the usual price.</p>
        <div className="cols">{x.sizes.map((n, i) => <label key={i} className="f"><span style={{ color: 'var(--mute)' }}>{n}</span><span className="cash"><input inputMode="decimal" placeholder={x.usual[i] > 0 ? Number(x.usual[i]).toFixed(2) : ''} value={pr[i]} onChange={(e) => setPr((a) => a.map((y, j) => (j === i ? e.target.value : y)))} /></span></label>)}</div>
        <button className="btn sm" type="button" onClick={() => { const p = pr.map((v) => (v.trim() === '' ? null : toNum(v))); if (p.some((v) => v != null && !(v > 0))) return A.toast('A price must be a number above 0.', { bad: true }); go({ prices: p }, p.some((v) => v != null) ? `${sName} has its own prices for ${x.name}.` : `${x.name} has the usual prices at ${sName}.`); }}>Save prices</button></div> : null}
    </div>
  );
}

// ---------------------------------------------------------------- the team: who signs in, what they can do, at which stores
const mkPass = () => { const a = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789', b = new Uint32Array(14); crypto.getRandomValues(b); return Array.from(b, (n) => a[n % a.length]).join(''); };
export function Team() {
  const { D, A } = useAdmin(), me = D.me, st = liveStores(D), [f, setF] = useState<Doc | null>(null), name = (k: string) => (get(D, 'store', k) || {}).name || k;
  const blankP = () => ({ act: 'add', name: '', login: '', role: me.roles[me.roles.length - 1] || 'staff', stores: me.stores && me.stores.length === 1 ? [me.stores[0]] : [], password: '' });
  const put = (k: string, v: any) => setF((x) => ({ ...x, [k]: v }));
  async function submit() { if (!f) return; const ok = await A.person(f, f.act === 'add' ? `${f.name} can sign in now. Tell them their sign-in name and password yourself.` : 'Saved.'); if (ok) setF(null); }
  return (
    <>
      <p className="lead">Who can sign in to this page, what they can change, and at which stores.</p>
      <section className="card"><h2>What each role can do</h2><ul className="rows">
        <li className="row"><span className="tx"><b>Owner</b><small>Every store and everything here. Signs in with the main password, the name box left empty.</small></span></li>
        {D.roles.map(([k, n, h]) => <li key={k} className="row"><span className="tx"><b>{n}</b><small>{h}</small></span></li>)}</ul></section>
      <section className="card"><div className="bar"><h2 className="grow">People</h2>{me.roles.length ? <button className="btn sm red" type="button" onClick={() => setF(blankP())}><Ic n="plus" />Add a person</button> : null}</div>
        <ul className="rows">{D.people.length ? D.people.map((p) => (
          <li key={p.key} className={cx('row', p.off && 'off')}><button className="open" type="button" disabled={p.self && me.role === 'staff'} onClick={() => setF({ act: 'set', key: p.key, name: p.name, login: p.login, role: p.role, stores: p.stores, password: '', off: p.off, self: p.self })}><span className="tx"><b>{p.name}{p.self ? ' (you)' : ''}</b><small>{ROLE_NAME[p.role]} · {p.role === 'office' ? 'every store' : p.stores.map(name).join(', ')} · signs in as {p.login}{p.off ? <> · <span className="bad">Switched off</span></> : null}</small></span></button></li>
        )) : <li className="empty">Nobody yet. The owner signs in with the main password.</li>}</ul></section>
      {f ? <section className="card" id="person"><h2>{f.act === 'add' ? 'Add a person' : f.name}</h2>
        <label className="f"><span>Name</span><input value={f.name} maxLength={60} onChange={(e) => put('name', e.target.value)} /></label>
        <label className="f"><span>Sign-in name</span><input value={f.login} maxLength={80} autoCapitalize="none" spellCheck={false} onChange={(e) => put('login', e.target.value)} /><small className="hint">For example jess.pelham or their email.</small></label>
        {f.self ? null : <label className="f"><span>What they can do</span><select value={f.role} onChange={(e) => put('role', e.target.value)}>{D.roles.filter(([k]) => me.roles.includes(k) || k === f.role).map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></label>}
        {f.role !== 'office' && !f.self ? <fieldset className="f"><legend>Their stores</legend><div className="chips wrap" style={{ padding: 0 }}>{st.map((x) => { const on = (f.stores || []).includes(x.key); return <button key={x.key} type="button" className={cx('chip', on && 'on')} aria-pressed={on} onClick={() => put('stores', on ? f.stores.filter((y: string) => y !== x.key) : [...(f.stores || []), x.key])}>{x.name}</button>; })}</div></fieldset> : null}
        <label className="f"><span>{f.act === 'add' ? 'Password' : 'New password'}</span><span className="two-in"><input value={f.password} autoComplete="new-password" placeholder={f.act === 'add' ? '10 characters or more' : 'Empty = keep the one they have'} onChange={(e) => put('password', e.target.value)} /><button className="btn sm" type="button" onClick={() => put('password', mkPass())}>Make one</button></span><small className="hint">Tell it to them yourself. A new password signs them out everywhere.</small></label>
        <div className="bar" style={{ paddingTop: 10 }}>
          {f.act === 'set' && !f.self ? <><button className="btn warn" type="button" onClick={async () => { if (confirm(`Remove ${f.name}? They can no longer sign in.`) && (await A.person({ act: 'remove', key: f.key }, `${f.name} removed.`))) setF(null); }}>Remove</button>
            <button className="btn" type="button" onClick={async () => { if (await A.person({ act: f.off ? 'on' : 'off', key: f.key }, f.off ? `${f.name} can sign in again.` : `${f.name} is switched off and signed out.`)) setF(null); }}>{f.off ? 'Switch on' : 'Switch off'}</button></> : null}
          <span className="grow" /><button className="btn" type="button" onClick={() => setF(null)}>Cancel</button><button className="btn red" type="button" onClick={submit}>{f.act === 'add' ? 'Add' : 'Save'}</button></div>
      </section> : null}
    </>
  );
}

// ---------------------------------------------------------------- toppings by pizza size: which toppings each size has, and their price on it
export function ToppingSizes() {
  const { D, A } = useAdmin(), sizes = D.content.builder.sizes, [sz, setSz] = useState(0), tops = sorted(D, 'topping').filter((t) => !t.hidden), S = sizes[sz];
  const sizesOf = (t: Doc) => (t.sizes && t.sizes.length ? t.sizes : [0, 1, 2, 3]);
  const toggle = (t: Doc, on: boolean) => {
    const l = sizesOf(t).filter((i: number) => i !== sz).concat(on ? [sz] : []).sort(), next = l.length === 4 ? [] : l;
    if (!l.length) return A.toast(`${t.name} has to be made in at least one size. Hide it instead.`, { bad: true });
    A.quick(`tsize:${t.key}`, on, { op: 'set', type: 'topping', key: t.key, set: { sizes: next } }, on ? `${t.name} is on the ${S.name} again.` : `${t.name} is off the ${S.name}.`, { op: 'set', type: 'topping', key: t.key, set: { sizes: t.sizes || [] } });
  };
  return (
    <section className="card" id="tsizes"><h2>Toppings by size</h2><p className="hint">Each size has its own list: switch a topping off a size, or give it its own price there.</p>
      <div className="chips" role="tablist" aria-label="Pizza size">{sizes.map((s: Doc, i: number) => <button key={i} className={cx('chip', sz === i && 'on')} type="button" role="tab" aria-selected={sz === i} onClick={() => setSz(i)}>{s.inches} {s.name}</button>)}</div>
      <StdPrice i={sz} />
      <ul className="rows">{tops.map((t) => { const on = sizesOf(t).includes(sz); return (
        <li key={t.key} className={cx('row', !on && 'off')}><Th src={pic('topping', t)} /><span className="tx grow"><b>{t.name}</b><small>{on ? `${money((t.prices || [])[sz] >= 0 && (t.prices || [])[sz] != null ? t.prices[sz] : S.topping)} on a ${S.inches} ${S.name}` : `Not on a ${S.name}`}</small></span>
          {on ? <TopPrice t={t} i={sz} std={S.topping} /> : null}<Sw on={on} label={`${t.name} on a ${S.name}`} onToggle={(v) => toggle(t, v)} /></li>); })}</ul>
    </section>
  );
}
function StdPrice({ i }: { i: number }) {
  const { D, A } = useAdmin(), sizes = D.content.builder.sizes, cur = Number(sizes[i].topping).toFixed(2), [v, setV] = useState(cur);
  useEffect(() => { setV(cur); }, [cur, i]);
  const save = () => { const n = toNum(v); if (v === cur) return; if (n == null || !(n > 0) || n > 99) { setV(cur); return A.toast('A price must be a number above 0.', { bad: true }); } A.quick('tstd', null, { op: 'set', type: 'builder', set: { sizes: sizes.map((s: Doc, j: number) => (j === i ? { ...s, topping: n } : s)) } }, `Toppings on a ${sizes[i].name} are now ${money(n)} each, unless one has its own price.`, { op: 'set', type: 'builder', set: { sizes } }); };
  return <div className="line"><span><b>Standard price on a {sizes[i].inches} {sizes[i].name}</b><small>Every topping without its own price below.</small></span><label className="price">$<input inputMode="decimal" value={v} aria-label={`Standard topping price on a ${sizes[i].name}`} onChange={(e) => setV(e.target.value)} onBlur={save} onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }} /></label></div>;
}
function TopPrice({ t, i, std }: { t: Doc; i: number; std: number }) {
  const { A } = useAdmin(), own = (t.prices || [])[i], cur = own != null && own >= 0 ? Number(own).toFixed(2) : '', [v, setV] = useState(cur);
  useEffect(() => { setV(cur); }, [cur]);
  const save = () => {
    if (v.trim() === cur) return;
    const n = v.trim() === '' ? -1 : toNum(v); if (n == null || (n !== -1 && (!(n > 0) || n > 99))) { setV(cur); return A.toast('A price must be a number above 0, or empty for the standard price.', { bad: true }); }
    const p = [0, 1, 2, 3].map((j) => (j === i ? n : (t.prices || [])[j] ?? -1)), next = p.every((x) => x < 0) ? [] : p;
    A.quick(`tprice:${t.key}`, null, { op: 'set', type: 'topping', key: t.key, set: { prices: next } }, n < 0 ? `${t.name} has the standard price on this size.` : `${t.name} is ${money(n)} on this size.`, { op: 'set', type: 'topping', key: t.key, set: { prices: t.prices || [] } });
  };
  return <label className="price">$<input inputMode="decimal" value={v} placeholder={Number(std).toFixed(2)} aria-label={`${t.name} price on this size`} onChange={(e) => setV(e.target.value)} onBlur={save} onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }} /></label>;
}
