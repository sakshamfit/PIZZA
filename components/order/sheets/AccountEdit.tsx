'use client';
// The account screen's sheets: name and email, a delivery address (new or changed, with a note for the driver),
// and deleting the account. Each saves through lib/order/account.ts and closes with a short toast.
import { useState } from 'react';
import { S } from '@/lib/order/engine';
import { closeSheet, toast, go } from '@/lib/order/ui';
import { updateMe, saveAddr, deleteAddr, deleteAccount, okEmail, type Addr } from '@/lib/order/account';
import { AHead, Sw, BusyBtn, errText } from '../acct';
import { I } from '../bits';

export function DetailsSheet() {
  const p = S.profile || {};
  const [first, setFirst] = useState(p.first || ''), [last, setLast] = useState(p.last || ''), [email, setEmail] = useState(p.email || '');
  const [busy, setBusy] = useState(false), [err, setErr] = useState<Record<string, string>>({});
  if (!S.profile) return null;
  const ok = async () => {
    const e: Record<string, string> = {};
    if (!first.trim()) e.first = 'Add your first name.';
    if (!okEmail(email)) e.email = 'Check the email address.';
    if (Object.keys(e).length) { setErr(e); return; }
    setBusy(true); setErr({});
    try {
      // no email: no deals by email either
      await updateMe({ first: first.trim(), last: last.trim(), email: email.trim(), ...(email.trim() ? {} : { prefs: { ...S.profile.prefs, dealEmails: false } }) });
      closeSheet(); toast({ t: 'Details saved' });
    } catch (er) { setErr({ form: errText(er) }); setBusy(false); }
  };
  return <>
    <AHead k="Your account" t="Your details" />
    <div className="sh-body">
      <form className="stack" noValidate onSubmit={e => { e.preventDefault(); ok(); }}>
        <div className="two">
          <label className={'field' + (err.first ? ' bad' : '')}><span>First name</span><input id="ad-first" autoComplete="given-name" autoCapitalize="words" value={first} onChange={e => { setFirst(e.target.value); setErr({}); }} />{err.first ? <span className="err" role="alert">{err.first}</span> : null}</label>
          <label className="field"><span>Last name</span><input autoComplete="family-name" autoCapitalize="words" value={last} onChange={e => setLast(e.target.value)} /></label>
        </div>
        <label className={'field' + (err.email ? ' bad' : '')}><span>Email · for receipts (optional)</span><input id="ad-email" type="email" inputMode="email" autoComplete="email" autoCapitalize="off" placeholder="you@example.com" value={email} onChange={e => { setEmail(e.target.value); setErr({}); }} />{err.email ? <span className="err" role="alert">{err.email}</span> : null}</label>
        <p className="note"><I n="phone" /><span>Your mobile number, {S.profile.phone}, signs you in. Change it from your account.</span></p>
      </form>
      {err.form ? <p className="addr-err" role="alert">{err.form}</p> : null}
    </div>
    <div className="sh-foot"><BusyBtn busy={busy} busyLabel="Saving…" label="Save" onClick={ok} id="ad-save" /></div>
  </>;
}

const LABELS = ['Home', 'Work', 'Other'];
export function AddrSheet({ id }: { id?: string }) {
  const list: Addr[] = (S.profile && S.profile.addresses) || [], a0 = id ? list.find(x => x.id === id) : undefined;
  const [kind, setKind] = useState(a0 ? (LABELS.includes(a0.label) ? a0.label : 'Other') : list.some(x => x.label === 'Home') ? 'Work' : 'Home');
  const [name, setName] = useState(a0 && !LABELS.includes(a0.label) ? a0.label : '');
  const [line, setLine] = useState(a0 ? a0.line : ''), [apt, setApt] = useState(a0 ? a0.apt || '' : ''), [notes, setNotes] = useState(a0 ? a0.notes || '' : '');
  const [def, setDef] = useState(a0 ? !!a0.isDefault : !list.length);
  const [busy, setBusy] = useState(''), [err, setErr] = useState<Record<string, string>>({});
  if (!S.profile) return null;
  const ok = async () => {
    if (!/\d/.test(line) || line.trim().length < 6) { setErr({ line: 'Add the house number, street and city.' }); return; }
    setBusy('save'); setErr({});
    try {
      await saveAddr({ id: a0 ? a0.id : '', label: kind === 'Other' ? name.trim() || 'Other' : kind, line: line.trim(), apt: apt.trim(), notes: notes.trim(), isDefault: def });
      closeSheet(); toast({ t: a0 ? 'Address saved' : 'Address added', s: 'Pick it when you choose delivery' });
    } catch (e) { setErr({ form: errText(e) }); setBusy(''); }
  };
  const del = async () => {
    if (!a0) return; setBusy('del');
    try { await deleteAddr(a0.id); closeSheet(); toast({ t: 'Address removed' }); } catch (e) { setErr({ form: errText(e) }); setBusy(''); }
  };
  return <>
    <AHead k="Delivery address" t={a0 ? 'Edit address' : 'Add an address'} />
    <div className="sh-body">
      <form className="stack" noValidate onSubmit={e => { e.preventDefault(); ok(); }}>
        <div className="chips" role="radiogroup" aria-label="Name this address">{LABELS.map(l => <button key={l} type="button" className="chip" role="radio" aria-checked={kind === l} onClick={() => setKind(l)}>{l}</button>)}</div>
        {kind === 'Other' ? <label className="field"><span>Name it</span><input value={name} maxLength={24} placeholder="Mom’s house, the office…" onChange={e => setName(e.target.value)} /></label> : null}
        <label className={'field' + (err.line ? ' bad' : '')}><span>Street address</span><input id="aa-line" autoComplete="street-address" placeholder="House number, street, city" value={line} onChange={e => { setLine(e.target.value); setErr({}); }} />{err.line ? <span className="err" role="alert">{err.line}</span> : null}</label>
        <label className="field"><span>Apt, suite or floor (optional)</span><input autoComplete="address-line2" value={apt} onChange={e => setApt(e.target.value)} /></label>
        <label className="field"><span>Note for the driver (optional)</span><input value={notes} maxLength={140} placeholder="Gate code, which door, where to park" onChange={e => setNotes(e.target.value)} /></label>
        <div className="card acct-sw"><Sw on={def} b="My default address" s="Filled in when you choose delivery" disabled={!!a0 && !!a0.isDefault && list.length === 1} onClick={() => setDef(!def)} /></div>
      </form>
      {err.form ? <p className="addr-err" role="alert">{err.form}</p> : null}
    </div>
    <div className="sh-foot">{a0 ? <BusyBtn cls="line acct-rm" busy={busy === 'del'} busyLabel="Removing…" label={<><I n="trash" />Remove</>} disabled={!!busy} onClick={del} /> : null}<BusyBtn busy={busy === 'save'} busyLabel="Saving…" label={a0 ? 'Save' : 'Add address'} disabled={!!busy} onClick={ok} id="aa-save" /></div>
  </>;
}

export function DeleteSheet() {
  const [busy, setBusy] = useState(false), [err, setErr] = useState('');
  const p = S.profile; if (!p) return null;
  const del = async () => {
    setBusy(true); setErr('');
    try { await deleteAccount(); closeSheet(); go('menu'); toast({ t: 'Account deleted', s: 'You can still order as a guest any time.' }); } catch (e) { setErr(errText(e)); setBusy(false); }
  };
  return <>
    <AHead k="Your account" t="Delete your account?" />
    <div className="sh-body">
      <p className="it-d" style={{ marginTop: 0 }}>This removes the account for <b className="acct-num">{p.phone}</b>: your <b>{p.points} points</b>, your details, saved addresses and message choices. It can’t be undone.</p>
      <p className="note" style={{ marginTop: 12 }}><I n="rcpt" /><span>Orders you’ve already placed stay with the store for its records. Your bag and order list on this device stay too.</span></p>
      {err ? <p className="addr-err" role="alert">{err}</p> : null}
    </div>
    <div className="sh-foot"><button className="btn line" type="button" onClick={() => closeSheet()}>Keep it</button><BusyBtn cls="acct-delbtn" busy={busy} busyLabel="Deleting…" label="Delete account" onClick={del} id="acct-del-ok" /></div>
  </>;
}
