'use client';
// Checkout (/order/checkout), one page: the ready time, the wallet this device has, name and mobile, the drop-off or the
// kitchen note, the card (or Apple Pay on Apple devices), the tip, points, and the bill. Same as vCheckout() in the old site/js/app.js.
// The fields are not controlled: what is typed stays in them while the rest of the screen follows the state.
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type FocusEvent, type FormEvent } from 'react';
import {
  S, R, STORE, LIVE, P, CO, CHECK, money, r2, totals, track, wallets, payAtOK, cardOn, digits, rwGift, phoneTyping,
} from '@/lib/order/engine';
import { ui, go, reduce } from '@/lib/order/ui';
import { afterSplash } from '@/lib/order/fx';
import { storeBar } from '@/lib/order/actions';
import { offerCombo } from '@/lib/order/dish-actions';
import {
  CK, resetCheckout, markField, fieldTyped, cardTyped, setTip, tipTyped, noteTyped, setDrop, setCurb, carTyped, coPay, review, payWallet, redeemTog, openAccount,
  type AlertAct,
} from '@/lib/order/bag-actions';
import { I, PromiseCard, SumRows } from '../bits';

const COIN = <img className="rw-ic" src="/assets/img/app/rewards-coin.webp" alt="" width={40} height={40} />;
const APPLE = <svg width="18" height="22" viewBox="0 0 17 21" fill="#fff" aria-hidden="true"><path d="M14.1 11.1c0-2.5 2-3.7 2.1-3.8-1.2-1.7-3-1.9-3.6-2-1.5-.2-3 .9-3.8.9-.8 0-2-.9-3.3-.9C3.8 5.4 2.2 6.4 1.3 8c-1.9 3.2-.5 8 1.3 10.6.9 1.3 2 2.7 3.3 2.7 1.3-.1 1.8-.9 3.4-.9s2 .9 3.4.8c1.4 0 2.3-1.3 3.2-2.6 1-1.5 1.4-2.9 1.4-3-.1 0-2.7-1-2.8-4.1zM11.6 3.6c.7-.9 1.2-2 1-3.2-1 0-2.3.7-3 1.6-.7.8-1.2 2-1.1 3.1 1.2.1 2.3-.6 3.1-1.5z" /></svg>;
const GOOGLE = <svg width="22" height="22" viewBox="0 0 48 48" aria-hidden="true"><path fill="#4285F4" d="M45 24.5c0-1.6-.1-3.1-.4-4.5H24v8.5h11.8c-.5 2.7-2.1 5-4.4 6.6v5.5h7.1c4.2-3.9 6.5-9.6 6.5-16.1z" /><path fill="#34A853" d="M24 46c5.9 0 10.9-2 14.5-5.4l-7.1-5.5c-2 1.3-4.5 2.1-7.4 2.1-5.7 0-10.6-3.9-12.3-9.1H4.4v5.7C8 41.1 15.4 46 24 46z" /><path fill="#FBBC05" d="M11.7 28.1c-.4-1.3-.7-2.7-.7-4.1s.3-2.8.7-4.1v-5.7H4.4C2.9 17.1 2 20.5 2 24s.9 6.9 2.4 9.8l7.3-5.7z" /><path fill="#EA4335" d="M24 10.8c3.2 0 6.1 1.1 8.4 3.3l6.3-6.3C34.9 4.2 29.9 2 24 2 15.4 2 8 6.9 4.4 14.2l7.3 5.7c1.7-5.2 6.6-9.1 12.3-9.1z" /></svg>;

// K6: tips 15 / 20 / 22 % (as on the stores' Toast site) or another amount; pickup tips folded away; nothing chosen until the customer chooses
function TipBlock({ t }: { t: any }) {
  const del = S.mode === 'delivery', base = r2(t.sub - t.disc - t.rw), c = S.tip || null, other = !!c && c.amt != null;
  const inner = <>
    <div className="tips" role="group" aria-label="Tip">
      {[15, 20, 22].map(p => { const on = !!c && c.p === p; return <button key={p} type="button" className={'tip-c' + (on ? ' on' : '')} data-act="tip" data-p={p} aria-pressed={on} onClick={() => setTip(String(p))}><b>{p}%</b><small>{money(r2(base * p / 100))}</small></button>; })}
      <button type="button" className={'tip-c' + (other ? ' on' : '')} data-act="tip" data-p="other" aria-pressed={other} onClick={() => setTip('other')}><b>Other</b><small>{other && c.amt ? money(c.amt) : 'Amount'}</small></button>
    </div>
    {other ? <label className={'field tip-amt' + (c.err ? ' bad' : '')} id="f-tip"><span>Tip amount, $</span><input name="tipamt" type="text" inputMode="decimal" autoComplete="off" enterKeyHint="done" defaultValue={c.amt ? c.amt : ''} placeholder="5.00" aria-invalid={!!c.err} />{c.err ? <span className="err" role="alert">{c.err}</span> : <span className="hint">You’re adding {money(c.amt || 0)}</span>}</label> : null}
    {c ? <button className="link tip-no" type="button" data-act="tip" data-p="none" onClick={() => setTip('none')}>No tip</button> : null}
  </>;
  return del ? <div className="tip-box" id="co-tip"><p className="k">Tip your driver <em>optional</em></p>{inner}</div>
    : <details className="tip-box" id="co-tip" open={!!c}><summary><span className="k">Add a tip for the kitchen</span><em>optional</em><I n="down" /></summary>{inner}</details>;
}
// K7: a note for the kitchen; for delivery, how to hand it over
function NoteBlock() {
  const del = S.mode === 'delivery', d = S.drop || 'hand', curb = !del && !!S.curb;
  const field = <label className="field"><span>{del ? 'Gate code, apartment, where to leave it' : 'Anything the kitchen should know'}</span><textarea name="note" rows={2} maxLength={140} placeholder="Optional" defaultValue={S.note || ''} /></label>;
  return del ? <div className="tip-box" id="co-note"><p className="k">Drop-off</p><div className="tips two" role="radiogroup" aria-label="Drop-off">{[['hand', 'Hand it to me'], ['door', 'Leave it at the door']].map(([k, n]) => <button key={k} type="button" className={'tip-c' + (d === k ? ' on' : '')} role="radio" aria-checked={d === k} data-act="drop" data-d={k} onClick={() => setDrop(k)}><b>{n}</b></button>)}</div>{field}</div>
    : <><div className="tip-box" id="co-curb"><p className="k">How you pick it up</p><div className="tips two" role="radiogroup" aria-label="How you pick it up">{[[false, 'I’ll come inside'], [true, 'Curbside']].map(([k, n]) => <button key={String(k)} type="button" className={'tip-c' + (curb === k ? ' on' : '')} role="radio" aria-checked={curb === k} data-act="curb" data-v={String(k)} onClick={() => setCurb(!!k)}><b>{n}</b></button>)}</div>
      {curb ? <label className={'field' + (CK.fld['f-car'] && CK.fld['f-car'].bad ? ' bad' : '')} id="f-car" style={{ marginTop: 10 }}><span>Your car: colour, make and model</span><input name="car" autoComplete="off" enterKeyHint="done" maxLength={60} placeholder="Red Honda Civic" defaultValue={S.car || ''} />{CK.fld['f-car'] && CK.fld['f-car'].err ? <span className="err">{CK.fld['f-car'].err}</span> : <span className="hint">We’ll bring it out to your car when it’s ready.</span>}</label> : null}</div>
      <details className="tip-box" id="co-note" open={!!S.note}><summary><span className="k">Notes for the kitchen</span><em>optional</em><I n="down" /></summary>{field}</details></>;
}
// R5: points: use the reward here, or what this order earns
function RwRow({ t }: { t: any }) {
  const p = S.profile.points, earn = Math.floor(t.sub - t.disc);
  if (p >= R.reward && R.rewardOff > 0) return <button className="reward-row rw-tog" type="button" role="switch" aria-checked={!!S.redeem} data-act="redeem-tog" onClick={redeemTog}>{COIN}<span className="grow"><b>Use {R.reward} of your {p} points</b><small>{rwGift()} · this order still earns {earn}</small></span><span className="sw" aria-hidden="true"><i /></span></button>;
  return <p className="reward-row">{COIN}<span className="grow">You have <b>{p} points</b>. This order earns <b>{earn}</b>{p < R.reward && p + earn >= R.reward ? `, enough for ${rwGift()} next time` : ''}.</span></p>;
}
// the box above the form: a declined card, a store that did not take the order, no connection
function Alert() {
  const a = CK.alert, busy = !!CK.busy;
  const act = (x: AlertAct, i: number) => x.href ? <a key={i} className={x.cls} href={x.href}>{x.label}</a>
    : <button key={i} className={x.cls} type="button" data-act={x.act} {...Object.fromEntries(Object.entries(x.data || {}).map(([k, v]) => ['data-' + k, v]))} disabled={busy && (x.act === 'place' || x.act === 'wallet')} onClick={x.run}>{x.label}</button>;
  return <div className="decline" id="co-decline" role="alert" hidden={!a || a.hidden}>{a ? <><I n={a.icon} /><span className="grow"><b>{a.title}</b><small>{a.body}</small>{a.acts.length ? <span className="fail-acts">{a.acts.map(act)}</span> : null}</span></> : null}</div>;
}

export default function Checkout(_: { arg?: string }) {
  useState(() => { resetCheckout(); return 0; });   // a fresh screen every time it opens
  const m = ui.mounted, [, setTick] = useState(0), ready = useRef<{ txt: string | null; wait: boolean }>({ txt: null, wait: false });
  useEffect(() => {
    if (!m) return;
    if (!S.cart.length) { go('bag'); return; }
    const t = setTimeout(() => track('checkout_started'), 0);
    let on = true; afterSplash(() => { if (on && ui.route.name === 'checkout') offerCombo(); }, reduce() ? 60 : 520);
    // the ready time follows the clock while the form is being filled in, and says so when it moves
    const iv = setInterval(() => { const p = document.querySelector('#co .promise'); ready.current = { txt: p ? p.textContent : null, wait: true }; setTick(x => x + 1); }, 15000);
    return () => { clearTimeout(t); on = false; clearInterval(iv); };
  }, [m]);
  useLayoutEffect(() => {
    const r = ready.current; if (!r.wait) return; r.wait = false;
    const p = document.querySelector('#co .promise') as HTMLElement | null; if (!p || r.txt == null || p.textContent === r.txt) return;
    p.classList.remove('updated'); void p.offsetWidth; p.classList.add('updated'); p.setAttribute('aria-live', 'polite');
  });

  const head = <div className="page-h"><a className="hbtn" href={P('bag')} aria-label="Back to the bag"><I n="left" /></a><h1 className="disp">Checkout</h1><span className="k ok">1 page</span></div>;
  if (!m || !S.cart.length) return <div className="vw">{head}</div>;
  const t = totals(), g = S.profile || S.guest || {}, st = STORE[S.store], payOK = payAtOK(t), W = wallets(), busy = CK.busy;
  if (!payOK) CO.pay = 'card';
  const card = cardOn();
  const f = (id: string) => CK.fld[id] || {}, cls = (id: string) => 'field' + (f(id).bad ? ' bad' : '') + (f(id).ok ? ' ok' : '');
  const err = (id: string) => f(id).err ? <span className="err">{f(id).err}</span> : null, inv = (id: string) => f(id).inv;

  // typing: errors go, the card number and expiry format themselves, the tip and the note are kept
  const input = (e: FormEvent<HTMLFormElement>) => {
    const x = e.target as HTMLInputElement, fl = x.closest('.field'); if (fl && fl.id) fieldTyped(fl.id);
    if (x.name === 'exp') { let v = digits(x.value).slice(0, 4); if (v.length > 2) v = v.slice(0, 2) + '/' + v.slice(2); x.value = v; }
    if (x.name === 'card') { x.value = digits(x.value).slice(0, 19).replace(/(\d{4})(?=\d)/g, '$1 '); cardTyped(); }
    if (x.name === 'tipamt') tipTyped(x.value);
    if (x.name === 'phone') { const v = phoneTyping(x.value); if (v !== x.value) x.value = v; }
    if (x.name === 'note') noteTyped(x.value);
    if (x.name === 'car') carTyped(x.value);
  };
  // K3: a field says what is wrong as soon as you leave it, not only when you press Place order
  const left = (e: FocusEvent<HTMLFormElement>) => { const x = e.target as unknown as HTMLInputElement, n = x.name, c = (CHECK as any)[n]; if (!c || !x.value.trim()) return; markField(n, c(x.value.trim())); };

  return (
    <div className="vw">
      {head}
      <form className="pad stack" id="co" noValidate onInput={input} onBlur={left} onSubmit={e => e.preventDefault()}>
        <PromiseCard />
        {W.length ? <><p className="k" style={{ marginTop: 6 }}>Fastest: one tap</p>
          {W.includes('Apple Pay') ? <button className="apay" type="button" data-act="wallet" data-w="Apple Pay" aria-label="Pay with Apple Pay" disabled={!!busy} onClick={() => payWallet('Apple Pay')}>{APPLE}Pay</button> : null}
          {W.includes('Google Pay') ? <button className="gpay" type="button" data-act="wallet" data-w="Google Pay" aria-label="Pay with Google Pay" disabled={!!busy} onClick={() => payWallet('Google Pay')}>{GOOGLE}Pay</button> : null}
          <p className="or">or pay as a guest</p></> : <p className="k" style={{ marginTop: 6 }}>Pay as a guest · no account needed</p>}
        <Alert />
        <label className={cls('f-name')} id="f-name"><span>Name for the order</span><input name="name" autoComplete="name" autoCapitalize="words" enterKeyHint="next" defaultValue={g.name || ''} required aria-invalid={inv('f-name')} />{err('f-name')}</label>
        <label className={cls('f-phone')} id="f-phone"><span>Mobile · for the “ready” text</span><input name="phone" type="tel" inputMode="tel" autoComplete="tel" enterKeyHint="next" defaultValue={g.phone || ''} placeholder="(205) 555-0142" required aria-invalid={inv('f-phone')} />{err('f-phone')}</label>
        {S.mode === 'delivery' ? <div className={cls('f-addr')} id="f-addr"><span>Deliver to</span><button type="button" className="addr-row" data-act="store" onClick={() => storeBar(null, false)}>{S.addr || 'Add your address'}<b className="link">Change</b></button>{err('f-addr')}</div> : null}
        <NoteBlock />
        {payOK ? <div className="seg" role="radiogroup" aria-label="How to pay" style={{ '--at': card ? 0 : 1 } as CSSProperties}><button type="button" role="radio" aria-checked={card} data-act="co-pay" data-p="card" onClick={() => coPay('card')}><I n="card" />Card</button><button type="button" role="radio" aria-checked={!card} data-act="co-pay" data-p="store" onClick={() => coPay('store')}><I n="store" />Pay at pickup</button></div>
          : <p className="k" style={{ marginTop: 4 }}>Pay by card</p>}
        {card ? <>
          <label className={cls('f-card')} id="f-card"><span>Card number</span><input name="card" inputMode="numeric" autoComplete="cc-number" enterKeyHint="next" placeholder="1234 1234 1234 1234" aria-invalid={inv('f-card')} />{err('f-card')}</label>
          <div className="two"><label className={cls('f-exp')} id="f-exp"><span>Expiry</span><input name="exp" inputMode="numeric" autoComplete="cc-exp" enterKeyHint="next" placeholder="MM/YY" aria-invalid={inv('f-exp')} />{err('f-exp')}</label><label className={cls('f-cvc')} id="f-cvc"><span>CVC</span><input name="cvc" inputMode="numeric" autoComplete="cc-csc" enterKeyHint="done" placeholder="123" aria-invalid={inv('f-cvc')} />{err('f-cvc')}</label></div>
          {LIVE ? null : <p className="note"><I n="card" /><span>Preview: nothing is charged and card details are never saved. Use 4242 4242 4242 4242 to try it, or 4000 0000 0000 0002 to see a declined card.</span></p>}
        </> : <p className="note"><I n="store" /><span>Pay at the counter when you pick it up at {st.n}.</span></p>}
        <TipBlock t={t} />
        {S.profile ? <RwRow t={t} /> : <button className="reward-row" type="button" data-act="account" onClick={() => openAccount()}>{COIN}<span className="grow">Earn <b>{Math.floor(t.sub - t.disc)} points</b> on this order. <u>Sign in or join</u> (optional)</span></button>}
        <div id="co-sum"><SumRows t={t} /></div>
      </form>
      <div className="foot-bar"><button className={'btn' + (busy ? ' busy' : '')} type="button" data-act="place" id="co-place" disabled={!!busy} aria-busy={busy ? 'true' : undefined} onClick={() => review(null)}>
        {busy ? <><span className="spin" aria-hidden="true" /><span>{busy.wallet ? `Paying with ${busy.wallet}…` : `Sending to ${busy.st}…`}</span></> : `Place order · ${money(t.total)}`}
      </button><p style={{ textAlign: 'center', font: '500 11.5px/1.3 var(--sans)', color: 'var(--mute)', marginTop: 9 }}>No account needed{LIVE ? '' : ' · Preview build: no order is sent to the store'}</p></div>
    </div>
  );
}
