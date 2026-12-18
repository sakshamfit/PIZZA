'use client';
// The bag screen (/order/bag): the bag with Checkout pinned at the bottom. Same as vBag() in the old site/js/app.js.
import { S, P, money, totals } from '@/lib/order/engine';
import { ui } from '@/lib/order/ui';
import { checkout } from '@/lib/order/bag-actions';
import { I } from '../bits';
import BagBody from '../bag/BagBody';

export default function Bag(_: { arg?: string }) {
  const m = ui.mounted, t = m ? totals() : { count: 0, total: 0 };
  return (
    <div className="vw">
      <div className="page-h"><a className="hbtn" href={P('menu')} aria-label="Back to the menu"><I n="left" /></a><h1 className="disp">Your bag</h1>{t.count ? <span className="k">{t.count} item{t.count > 1 ? 's' : ''}</span> : null}</div>
      <div className="pad stack" id="bag-b">{m ? <BagBody /> : null}</div>
      {m && S.cart.length ? <div className="foot-bar"><button className="btn" type="button" data-act="checkout" onClick={checkout}>Checkout · {money(t.total)} <I n="right" /></button></div> : null}
    </div>
  );
}
