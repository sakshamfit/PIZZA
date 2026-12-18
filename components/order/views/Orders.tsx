'use client';
// Orders (/order/orders): points, orders in progress, the usual order, favourites and recent orders with one-tap reorder.
// Same as vOrders() and usualHTML() in the old site/js/app.js.
import { S, STORE, P, money, unit, lsrc, lineImg, shortName, fmtDay, fmtT, weekday, orderClock } from '@/lib/order/engine';
import { ui } from '@/lib/order/ui';
import { reorder } from '@/lib/order/actions';
import { openAccount } from '@/lib/order/bag-actions';
import { I, PtsBar, FavCard, img } from '../bits';
import { useFx } from '../bag/useFx';

// R1: the last order, as it was, in one tap (or with changes, through the bag)
function Usual() {
  const o = S.orders[0]; if (!o) return null;
  const lines = o.lines.filter((l: any) => !l.free), n = lines.reduce((a: number, l: any) => a + l.qty, 0);
  const title = shortName(lines[0]) + (lines.length > 1 ? ` + ${lines.length - 1} more` : '');
  const sub = lines.reduce((a: number, l: any) => a + unit(l) * l.qty, 0), imgs = lines.map(lineImg).filter(Boolean);
  return <div className="usual fx"><p className="k">Your usual · {fmtDay(o.placed) === 'Today' ? 'ordered today' : 'last ordered ' + weekday(o.placed)}</p><h2 className="disp">{title}</h2><p>{n} item{n > 1 ? 's' : ''} · {lines.slice(1).map(shortName).join(', ') || 'same as last time'}</p>
    {imgs[0] ? <img className="u1" src={img(imgs[0])} alt="" /> : null}{imgs[1] && imgs[1] !== imgs[0] ? <img className="u2" src={img(imgs[1])} alt="" /> : null}
    <button className="btn cream" type="button" data-act="reorder" data-id={o.id} data-go="checkout" onClick={() => reorder(o.id, 'checkout')}>Reorder · {money(sub)}</button><button className="link u-chg" type="button" data-act="reorder" data-id={o.id} data-go="bag" onClick={() => reorder(o.id, 'bag')}>Reorder with changes</button></div>;
}

export default function Orders(_: { arg?: string }) {
  useFx();
  const head = <div className="page-h"><h1 className="disp">Orders</h1></div>;
  if (!ui.mounted) return <div className="vw">{head}</div>;
  const live = S.orders.filter((o: any) => orderClock(o).p < 1);
  return (
    <div className="vw">{head}
      {S.profile ? <div className="pad"><PtsBar /></div> : <div className="pad"><button className="reward-row" type="button" data-act="account" onClick={openAccount}><img className="rw-ic" src="/assets/img/app/rewards-coin.webp" alt="" width={40} height={40} /><span className="grow">Sign in to keep your orders and favorites on every device, and earn points. Optional.</span></button></div>}
      {!S.orders.length && !S.favs.length ? <div className="empty"><img src={img('pepperoni')} alt="" /><h2>No orders yet</h2><p>After your first order you can reorder it here in one tap.</p><a className="btn" href={P('menu')}>Start an order <I n="right" /></a></div> : null}
      {live.length ? <><div className="sec-h"><h2 style={{ fontSize: 24 }}>In progress</h2></div><div className="pad stack">{live.map((o: any) => <a className="card ocard" href={P('order/' + o.id)} key={o.id}><img src={lsrc(o.lines[0])} alt="" /><span className="grow"><span className="live">Live</span><b>#{o.id} · {o.mode === 'delivery' ? 'Delivery' : 'Pickup'} {fmtT(o.ready)}</b><small>{STORE[o.store].n} · {money(o.totals.total)}</small></span><I n="right" /></a>)}</div></> : null}
      {S.orders.length ? <div style={{ marginTop: 6 }}><Usual /></div> : null}
      {S.favs.length ? <><div className="sec-h"><h2 style={{ fontSize: 24 }}>Favorites</h2><small>One tap</small></div><div className="favs">{S.favs.map((f: any) => <FavCard key={f.id} f={f} />)}</div></> : null}
      {S.orders.length ? <><div className="sec-h"><h2 style={{ fontSize: 24 }}>Recent</h2></div><div className="pad stack">{S.orders.map((o: any) => <div className="card ocard past" key={o.id}><img src={lsrc(o.lines[0])} alt="" /><span className="grow"><b>{o.lines.map(shortName).join(', ')}</b><small>#{o.id} · {fmtDay(o.placed)} · {STORE[o.store].n} · {money(o.totals.total)}</small></span>
        <span className="oacts"><a className="chip" href={P('order/' + o.id)}>Details</a><button className="chip" type="button" data-act="reorder" data-id={o.id} data-go="bag" onClick={() => reorder(o.id, 'bag')}>With changes</button><button className="chip on" type="button" data-act="reorder" data-id={o.id} data-go="checkout" onClick={() => reorder(o.id, 'checkout')}>Reorder</button></span></div>)}</div></> : null}
    </div>
  );
}
