'use client';
// C5: the bag over the menu on phones, with Checkout pinned at the bottom (bag, then checkout: two taps).
// Same as openBag() and paintBagSheet() in the old site/js/app.js.
import { S, money, totals } from '@/lib/order/engine';
import { closeSheet } from '@/lib/order/ui';
import { checkout } from '@/lib/order/bag-actions';
import { I } from '../bits';
import BagBody from '../bag/BagBody';

export default function BagSheet() {
  const t = totals();
  return <>
    <div className="sh-head"><h2 className="disp">Your bag{t.count ? <> <small className="bs-n">{t.count} item{t.count > 1 ? 's' : ''}</small></> : null}</h2><button className="sh-x" type="button" data-act="close" aria-label="Close" onClick={() => closeSheet()}><I n="x" /></button></div>
    <div className="sh-body"><div className="stack" id="bag-sh"><BagBody pane sheet /></div></div>
    <div className="sh-foot" id="bag-sf">{S.cart.length
      ? <button className="btn" type="button" data-act="checkout" onClick={checkout}>Checkout · {money(t.total)} <I n="right" /></button>
      : <button className="btn line" type="button" data-act="close" onClick={() => closeSheet()}>Keep browsing</button>}</div>
  </>;
}
