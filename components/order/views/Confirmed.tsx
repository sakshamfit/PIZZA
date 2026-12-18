'use client';
// K8, K11: the confirmation (/order/confirmed/1042): order number, where and when, what is in it, call the store, add it to
// the calendar, a few seconds to cancel; the tracker is one tap away. Same as vConfirmed() in the old site/js/app.js.
import { useEffect, useState } from 'react';
import { S, STORE, LIVE, P, money, unit, lineTitle, fmtDay, fmtT, digits } from '@/lib/order/engine';
import { ui, go } from '@/lib/order/ui';
import { cancelOrder, calendar, acctQuick } from '@/lib/order/bag-actions';
import { I, LineRows, dealRows } from '../bits';

// the bill as it was paid
export function OrderSum({ o, t = o.totals }: { o: any; t?: any }) {
  return <div className="tk-sum"><p><span>Subtotal</span><span>{money(t.sub)}</span></p>
    {dealRows(t, o.code).map(x => <p key={x.label}><span>{x.label}</span><span>−{money(x.disc)}</span></p>)}
    {t.rw ? <p><span>Rewards</span><span>−{money(t.rw)}</span></p> : null}
    {o.mode === 'delivery' ? <p><span>Delivery fee</span><span>{t.fee ? money(t.fee) : 'Free'}</span></p> : null}
    {t.tip ? <p><span>Tip</span><span>{money(t.tip)}</span></p> : null}
    {t.svc ? <p><span>Merchant service fee</span><span>{money(t.svc)}</span></p> : null}
    <p><span>Estimated tax</span><span>{money(t.tax)}</span></p>
    <p className="tk-total"><span>{o.pay === 'Pay at pickup' ? 'Total to pay at pickup' : 'Total paid'}</span><span>{money(t.total)}</span></p></div>;
}

export default function Confirmed({ arg }: { arg?: string }) {
  const m = ui.mounted, [, setTick] = useState(0);
  const o = m ? S.orders.find((x: any) => String(x.id) === String(arg)) : null;
  // the bar at the top counts down the seconds left to cancel
  useEffect(() => {
    if (!m) return; if (!o) { go('orders'); return; }
    const iv = setInterval(() => { setTick(x => x + 1); if (!((o.hold || 0) > Date.now())) clearInterval(iv); }, 500);
    return () => clearInterval(iv);
  }, [m, o]);
  if (!o) return <div className="vw tk cf" />;
  const st = STORE[o.store], del = o.mode === 'delivery', t = o.totals, first = String(o.name || '').split(' ')[0], pts = Math.floor(t.sub - t.disc);
  const dirs = st.map || `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(st.n + ' Sanpeggio’s Pizza ' + st.a + ' ' + st.c)}`;
  const when = o.scheduled ? (fmtDay(o.ready).toLowerCase() === 'today' ? 'today at' : fmtDay(o.ready) + ' at') : 'about';
  const hl = (o.hold || 0) - Date.now();
  return (
    <div className="vw tk cf">
      <div className="tk-hold" id="t-hold" hidden={!(hl > 0)}><span className="tk-hold-n" id="t-hold-n">{hl > 0 ? Math.ceil(hl / 1000) : 10}</span><span className="grow"><b>Sending it to the kitchen…</b><small>Changed your mind? You can still cancel.</small></span><button className="pill-btn" type="button" data-act="cancel-order" data-id={o.id} onClick={() => cancelOrder(o.id)}>Cancel order</button></div>
      <section className="card cf-top">
        <span className="cf-tick" aria-hidden="true"><I n="check" /></span>
        <p className="k">Order SP {o.id} · {del ? 'Delivery' : 'Pickup'}</p>
        <h1 className="disp">{o.scheduled ? 'Order scheduled' : 'Order placed'}{first && first !== 'Guest' ? <>,<br />thanks {first}</> : null}</h1>
        <div className="cf-when"><small>{del ? 'Arrives' : 'Ready'} {when}</small><b>{fmtT(o.ready)}</b></div>
        <p className="cf-sub">{o.phone ? `We’ll text ${o.phone} when it’s ${del ? 'on its way' : 'ready'}.` : 'This page and the tracker update by themselves.'}</p>
        <a className="btn cf-track" href={P('order/' + o.id)}>Track your order <I n="right" /></a>
      </section>
      <section className="card cf-card">
        <h2 className="disp">{del ? 'Delivering to' : 'Pick up at'}</h2>
        <p className="tk-strong">{del ? o.addr : 'Sanpeggio’s ' + st.n}</p>
        <p className="tk-dim">{del ? `From Sanpeggio’s ${st.n} · ${o.drop === 'door' ? 'leave it at the door' : 'hand it to me'}` : `${st.a}, ${st.c}${o.curb ? ` · curbside: ${o.curb}` : ''}`}</p>
        {o.note ? <p className="tk-dim">Note: {o.note}</p> : null}
        {o.pay === 'Pay at pickup' ? <p className="tk-dim">Pay {money(t.total)} at the counter. Give the name “{o.name}”.</p> : del ? null : <p className="tk-dim">Give the name “{o.name}” at the counter.</p>}
        <div className="tk-btns">{del ? null : <a className="pill-btn red" href={dirs} target="_blank" rel="noopener"><I n="nav" />Directions</a>}<a className="pill-btn line" href={`tel:+1${digits(st.ph)}`}><I n="phone" />Call {st.n}</a><button className="pill-btn line" type="button" data-act="ics" data-id={o.id} onClick={() => calendar(o)}><I n="clock" />Add to calendar</button></div>
      </section>
      <section className="card cf-card"><h2 className="disp">Your order</h2>
        {o.lines.map((l: any) => <div className="tk-line" key={l.uid}><div><b>{l.qty} × {lineTitle(l)}</b><small><LineRows l={l} /></small></div><span>{l.free ? 'Free' : money(unit(l) * l.qty)}</span></div>)}
        <OrderSum o={o} />
      </section>
      {S.profile ? null : <section className="card cf-acct"><img className="rw-ic" src="/assets/img/app/rewards-coin.webp" alt="" width={44} height={44} /><div className="grow"><b>Keep the {pts} points from this order</b><small>Join with {o.phone || 'your mobile number'}: we text you a code, that’s all. One-tap reorder and favorites on every device too.</small></div><button className="btn sm" type="button" data-act="acct-quick" data-id={o.id} onClick={() => acctQuick(o.id)}>Join</button></section>}
    </div>
  );
}
