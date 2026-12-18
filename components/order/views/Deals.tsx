'use client';
// Deals (/order/deals): this week's offers as ad cards, points or the reward to join for, and the spin page.
// Same as vDeals() in the old site/js/app.js.
import { S, D, R, rwGift, here } from '@/lib/order/engine';
import { ui } from '@/lib/order/ui';
import { openAccount } from '@/lib/order/bag-actions';
import { I, PtsBar, AdCard, OfferCard, img } from '../bits';
import { offerDishes } from '@/lib/order/offers';
import { useFx } from '../bag/useFx';

export default function Deals(_: { arg?: string }) {
  useFx();
  return (
    <div className="vw"><div className="page-h"><h1 className="disp">Deals</h1></div><p className="lede">This week’s offers from Sanpeggio’s. Tap one and it builds itself in your bag.</p>
      {ui.mounted && S.profile ? <div className="pad"><PtsBar /></div> : <div className="pad"><button className="reward-row" type="button" data-act="account" onClick={openAccount}><img className="rw-ic" src="/assets/img/app/rewards-coin.webp" alt="" width={40} height={40} /><span className="grow">Earn a point for every dollar. {R.reward} points = {rwGift()}. <u>Join free</u></span></button></div>}
      <div className="adgrid" style={{ marginTop: 14 }}>{D.deals.filter(here).map((d: any, i: number) => <AdCard key={d.id} d={d} i={i} />)}{offerDishes(ui.mounted ? S.store : null).map((it: any, i: number) => <OfferCard key={'o-' + it.id} it={it} i={i} />)}</div>
      <div className="pad stack" style={{ marginTop: 14 }}>
        <a className="card row" href="/offers" style={{ padding: 14 }}><img src={img('superduper')} alt="" style={{ width: 58, rotate: '30deg' }} /><span className="grow"><b style={{ font: '700 15px/1.15 var(--sans)', display: 'block' }}>Spin for a deal</b><small style={{ display: 'block', font: '500 12.5px/1.3 var(--sans)', color: 'var(--mute)' }}>Spin the pizza on our offers page for this week’s codes</small></span><span className="chip on"><I n="spin" />Spin</span></a>
        <p className="note"><I n="tag" /><span>{(() => { const ks = D.deals.filter((d: any) => d.promo && d.code && !d.dine && here(d)).map((d: any) => d.code); return ks.length ? `Codes this week: ${ks.length > 1 ? ks.slice(0, -1).join(', ') + ' and ' + ks[ks.length - 1] : ks[0]}. ` : ''; })()}Your bag finds the deal that saves you the most by itself, or type a code in. Deals can’t be used together unless they say so.</span></p>
      </div>
    </div>
  );
}
