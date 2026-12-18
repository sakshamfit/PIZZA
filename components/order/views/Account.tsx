'use client';
// Account (/order/account): who you are, points and their history, saved delivery addresses, message settings, orders,
// sign out and delete. Changes go through lib/order/account.ts (the account service; a stand-in in the preview).
// Not signed in: a short invitation to sign in or join.
import { useState } from 'react';
import { S, R, P, save, rwGift } from '@/lib/order/engine';
import { ui, openSheet, toast } from '@/lib/order/ui';
import { openAccount, signout } from '@/lib/order/bag-actions';
import { updateMe, addrText, initials, PREVIEW, type Addr, type Prefs } from '@/lib/order/account';
import { I, PtsBar } from '../bits';
import { Sw, errText } from '../acct';
import { useFx } from '../bag/useFx';

const day = (t: number) => new Date(t).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: new Date(t).getFullYear() === new Date().getFullYear() ? undefined : 'numeric', timeZone: 'America/Chicago' });
const since = (t: number) => new Date(t).toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'America/Chicago' });
export const editDetails = (focus = '#ad-first') => openSheet('acct-details', { focus }, { label: 'Your details', focus });
export const editAddr = (id?: string) => openSheet('acct-addr', { id }, { label: id ? 'Edit address' : 'Add an address', focus: id ? '.sh-x' : '#aa-line' });

export default function Account(_: { arg?: string }) {
  useFx();
  const [all, setAll] = useState(false);
  const head = <div className="page-h"><h1 className="disp">Account</h1></div>;
  if (!ui.mounted) return <div className="vw">{head}</div>;
  const p = S.profile;
  if (!p) return <div className="vw">{head}
    <div className="empty acct-empty"><img src="/assets/img/app/rewards-coin.webp" alt="" width={120} height={120} /><h2>Sign in or join</h2><p>Keep your points, saved addresses and favorites on every device. All it takes is your mobile number and a texted code.</p><button className="btn" type="button" data-act="account" onClick={() => openAccount()}>Sign in or join <I n="right" /></button></div>
    <p className="lede" style={{ textAlign: 'center' }}>Ordering as a guest works too. No account needed.</p>
  </div>;

  const hist = p.hist || [], rows = all ? hist : hist.slice(0, 4);
  const setPref = async (k: keyof Prefs) => {
    const before = p.prefs, next = { ...before, [k]: !before[k] };
    S.profile.prefs = next; save();   // shows at once; put back if the service says no
    try { await updateMe({ prefs: next }); } catch (e) { if (S.profile) { S.profile.prefs = before; save(); } toast({ t: 'That didn’t save', s: errText(e) }); }
  };
  const nOrders = S.orders.length, nFavs = S.favs.length;

  return (
    <div className="vw acct">{head}
      <div className="pad"><section className="card acct-hero fx">
        <span className="acct-av" aria-hidden="true">{initials(p)}</span>
        <div className="grow"><h2 className="disp">{p.name || 'Your account'}</h2><small>{p.phone}</small><small>Member since {since(p.joined)}</small></div>
        <button className="hbtn" type="button" aria-label="Edit your name and email" onClick={() => editDetails()}><I n="edit" /></button>
      </section></div>

      <div className="sec-h"><h2 style={{ fontSize: 24 }}>Rewards</h2><small>{R.reward} points = {rwGift()}</small></div>
      <div className="pad"><PtsBar /></div>
      {hist.length ? <div className="card acct-list acct-hist" style={{ marginTop: 10 }}>
        {rows.map((h, i) => <div key={h.at + '-' + i}><span className="grow"><b>{h.why}</b><small>{day(h.at)}</small></span><em className={'acct-pts' + (h.pts < 0 ? ' neg' : '')}>{h.pts > 0 ? '+' : ''}{h.pts}</em></div>)}
        {hist.length > 4 ? <button type="button" className="acct-more" aria-expanded={all} onClick={() => setAll(!all)}><span className="grow">{all ? 'Show less' : `Show all ${hist.length}`}</span><I n="down" c="go" /></button> : null}
      </div> : null}

      <div className="sec-h"><h2 style={{ fontSize: 24 }}>Your details</h2></div>
      <div className="card acct-list">
        <button type="button" data-act="acct-name" onClick={() => editDetails()}><I n="user" /><span className="grow"><small>Name</small><b>{p.name || 'Add your name'}</b></span><span className="link">Edit</span></button>
        <button type="button" data-act="acct-phone" onClick={() => openSheet('account', { mode: 'change' }, { label: 'New mobile number', focus: '#acct-phone' })}><I n="phone" /><span className="grow"><small>Mobile · signs you in</small><b>{p.phone}</b></span><span className="link">Change</span></button>
        <button type="button" data-act="acct-email" onClick={() => editDetails('#ad-email')}><I n="mail" /><span className="grow"><small>Email · receipts</small><b className={p.email ? '' : 'acct-none'}>{p.email || 'Add an email'}</b></span><span className="link">{p.email ? 'Edit' : 'Add'}</span></button>
      </div>

      <div className="sec-h"><h2 style={{ fontSize: 24 }}>Delivery addresses</h2></div>
      <div className="card acct-list">
        {(p.addresses || []).map((a: Addr) => <button type="button" key={a.id} data-act="acct-addr" onClick={() => editAddr(a.id)}><I n="pin" /><span className="grow"><b>{a.label}{a.isDefault ? <em className="acct-def">Default</em> : null}</b><small>{addrText(a)}</small>{a.notes ? <small className="acct-note">Driver: {a.notes}</small> : null}</span><span className="link">Edit</span></button>)}
        <button type="button" className="acct-add" data-act="acct-addr-new" onClick={() => editAddr()}><I n="plus" /><span className="grow"><b>Add an address</b>{p.addresses && p.addresses.length ? null : <small>It’s ready to pick when you choose delivery.</small>}</span></button>
      </div>

      <div className="sec-h"><h2 style={{ fontSize: 24 }}>Messages</h2></div>
      <div className="card acct-sw" style={{ margin: '0 var(--gut)' }}>
        <Sw id="pref-order" on={p.prefs.orderTexts} b="Order texts" s="When your order is ready or on its way" onClick={() => setPref('orderTexts')} />
        <Sw id="pref-dtext" on={p.prefs.dealTexts} b="Deals by text" s="New offers and codes, now and then" onClick={() => setPref('dealTexts')} />
        <Sw id="pref-dmail" on={p.prefs.dealEmails} b="Deals by email" s={p.email ? `To ${p.email}` : 'Add an email first'} disabled={!p.email && !p.prefs.dealEmails} onClick={() => setPref('dealEmails')} />
      </div>

      <div className="card acct-list" style={{ marginTop: 22 }}>
        <a href={P('orders')}><I n="rcpt" /><span className="grow"><b>Orders &amp; favorites</b><small>{nOrders ? `${nOrders} order${nOrders > 1 ? 's' : ''}` : 'No orders yet'}{nFavs ? ` · ${nFavs} favorite${nFavs > 1 ? 's' : ''}` : ''}</small></span><I n="right" c="go" /></a>
        <a href="/loyalty"><I n="star" /><span className="grow"><b>How rewards work</b><small>Terms of the rewards program</small></span><I n="right" c="go" /></a>
      </div>

      <div className="card acct-list" style={{ marginTop: 12 }}>
        <button type="button" data-act="signout" onClick={signout}><I n="left" /><span className="grow"><b>Sign out</b><small>Your bag and orders stay on this device</small></span></button>
        <button type="button" className="acct-del" data-act="acct-delete" onClick={() => openSheet('acct-del', {}, { label: 'Delete your account', focus: '.sh-x' })}><I n="trash" /><span className="grow"><b>Delete account</b><small>Removes your points, details and addresses</small></span></button>
      </div>
      {PREVIEW ? <p className="lede" style={{ textAlign: 'center', marginTop: 16 }}>Preview: accounts are kept in this browser and no texts are sent until the account service is connected.</p> : null}
    </div>
  );
}
