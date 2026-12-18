'use client';
// "Is this your order?": the order once more, exactly as the store will get it, before anything is sent or charged.
// Same as review() in the old site/js/app.js; while it is being sent the buttons lock and say where it is going.
import { useRef, type ReactNode } from 'react';
import { S, STORE, LIVE, HOLD, money, totals, unit, lineTitle, readyAt, asapOK, fmtDay, fmtT } from '@/lib/order/engine';
import { closeSheet } from '@/lib/order/ui';
import { CK, confirmOrder } from '@/lib/order/bag-actions';
import { I, SumRows, LineRows } from '../bits';

const Row = ({ i, b, sm }: { i: string; b: ReactNode; sm?: ReactNode }) => <div className="rv-row"><I n={i} /><span className="grow"><b>{b}</b>{sm ? <small>{sm}</small> : null}</span></div>;

export default function ReviewSheet({ wallet, who, pay }: { wallet: string | null; who: any; pay: string }) {
  // once the order is placed the bag is empty: the sheet slides away showing the order as it was sent
  const last = useRef<ReactNode>(null), st = STORE[S.store];
  if (!S.cart.length || !st) return <>{last.current}</>;
  const t = totals(), del = S.mode === 'delivery', r = readyAt(), sch = (S.when && S.when > Date.now()) || !asapOK(), busy = CK.busy;
  const addr = del ? (who.addr || S.addr) : `${st.a}, ${st.c.split(',')[0]}`;
  return last.current = <>
    <div className="sh-head"><div className="grow"><p className="k">Check it before we send it</p><h2 className="disp">Is this your order?</h2></div><button className="sh-x" type="button" data-act="close" aria-label="Close" disabled={!!busy} onClick={() => closeSheet()}><I n="x" /></button></div>
    <div className="sh-body rv">
      <div className="rv-box">
        <Row i={del ? 'moto' : 'store'} b={del ? 'Delivery to ' + addr : 'Pickup at Sanpeggio’s ' + st.n} sm={del ? 'From Sanpeggio’s ' + st.n : addr} />
        <Row i="clock" b={`${del ? 'Arrives' : 'Ready'} ${sch ? (fmtDay(r).toLowerCase() === 'today' ? 'today at ' : fmtDay(r) + ' at ') : 'about '}${fmtT(r)}`} sm={sch ? 'Scheduled' : 'As soon as possible'} />
        <Row i="user" b={who.name} sm={who.phone ? who.phone + ' · we’ll text you when it’s ' + (del ? 'on its way' : 'ready') : ''} />
        {!del && S.curb ? <Row i="store" b="Curbside pickup" sm={S.car || ''} /> : null}
        {del ? <Row i="edit" b={S.drop === 'door' ? 'Leave it at the door' : 'Hand it to me'} sm={S.note || ''} /> : S.note ? <Row i="edit" b="Note for the kitchen" sm={S.note} /> : null}
        <Row i="card" b={pay} sm={LIVE ? '' : 'Preview: nothing is charged'} />
      </div>
      <p className="k" style={{ marginTop: 16 }}>Your order · {t.count} item{t.count > 1 ? 's' : ''}</p>
      <div className="rv-lines">{S.cart.map((l: any) => <div className="rv-line" key={l.uid}><b className="q">{l.qty}×</b><span className="grow"><b>{lineTitle(l)}</b><small><LineRows l={l} /></small></span><span className="money">{l.free ? 'Free' : money(unit(l) * l.qty)}</span></div>)}</div>
      <div className="rv-sum"><SumRows t={t} /></div>
      <p className="note" style={{ marginTop: 12 }}><I n="check" /><span>After you place it you have {HOLD / 1000} seconds to cancel, before it reaches the kitchen.</span></p>
    </div>
    <div className="sh-foot"><button className="btn line rv-edit" type="button" data-act="close" disabled={!!busy} onClick={() => closeSheet()}>Edit</button>
      <button className={'btn' + (busy ? ' busy' : '')} type="button" data-act="confirm" disabled={!!busy} aria-busy={busy ? 'true' : undefined} onClick={confirmOrder}>
        {busy ? <><span className="spin" aria-hidden="true" /><span>{busy.wallet ? `Paying with ${busy.wallet}…` : `Sending to ${busy.st}…`}</span></>
          : <span>{wallet ? <><span className="rv-yes">Pay with </span>{wallet}</> : <><span className="rv-yes">Yes, </span>place order</>} · {money(t.total)}</span>}
      </button></div>
  </>;
}
