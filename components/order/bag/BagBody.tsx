'use client';
// The bag's inside, the same on the bag screen, in the bag sheet (phones) and in the pane beside the menu (desktop):
// the ready time, notes about an old bag or a store switch, the lines, sold-out swaps, deal hints, the reward, combos,
// the code box, the deal that is on, and the bill. Markup and class names as bagBody() in the old site/js/app.js.
import type { MouseEvent, ReactNode } from 'react';
import {
  S, D, R, ITEM, DEAL, STORE, P, money, totals, dealHints, dealStop, stoppedDeals, typedCodes, dropCode, unit, lineTitle, lsrc, lineMark, sig, favOf, combosFor, fromPrice, comboOff,
  soldLines, outLine, subFor, quickLine, swapCfg, bagDay, dropN, RECHECK, asapOK, readyAt, fmtT, rwGift, QTY_MAX,
} from '@/lib/order/engine';
import { ui } from '@/lib/order/ui';
import { quickAdd } from '@/lib/order/actions';
import { checkout, qty, remove, edit, favLine, bogoMore, comboNo, swap, redeem, applyCode, MAX_MSG } from '@/lib/order/bag-actions';
import { openStore } from '@/lib/order/dish-actions';
import { I, PromiseCard, SumRows, Bar, img, LineRows } from '../bits';

// C2: what is one step away, only when it would beat the deal already on: free delivery, a second dish at half price
function BagHints({ t }: { t: any }) {
  return <>{dealHints(t).map(h => h.more
    ? <div className="free hint" key={h.key}><span className="hint-t"><I n="moto" /><span>Add <b>{money(h.more)}</b> more for free delivery</span></span><Bar w={+Math.min(100, h.sub! / h.over! * 100).toFixed(1)} /></div>
    : <button className="reward-row hint" type="button" data-act="bogo-more" data-uid={h.uid} key={h.key} onClick={() => bogoMore(h.uid!)}><I n="tag" /><span className="grow">{h.text}</span><span className="link">Add another</span></button>)}</>;
}
// a meal deal that has its own hours, days or kind of order: why it can't be ordered for this time, and what to do
function StopRows() {
  return <>{stoppedDeals().map((l: any) => <div className="sold-row" role="alert" key={l.uid} data-stop={l.id}><I n="clock" /><span className="grow"><b>{lineTitle(l)}</b><small>It {dealStop(DEAL[l.id])}.</small>
    <span className="sold-acts"><button className="btn sm" type="button" data-act="deal-when" onClick={() => openStore({ focusWhen: true })}>Change time</button><button className="btn sm line" type="button" data-act="remove" data-uid={l.uid} onClick={() => remove(l.uid)}>Take it out</button></span></span></div>)}</>;
}
// C8: a bag from an earlier day says so
function OldNote() {
  const day = bagDay(); if (!day && !dropN) return null;
  return <p className="note bag-old"><I n="clock" /><span>{day ? `Your bag from ${day} is still here. We checked it against today’s menu and prices.` : ''}{dropN ? `${day ? ' ' : ''}We took out ${dropN} dish${dropN > 1 ? 'es' : ''} that ${dropN > 1 ? 'are' : 'is'} no longer on the menu.` : ''}</span></p>;
}
// E3: something sold out today: a close swap in one tap, or take it out
function SoldRows() {
  const st = STORE[S.store]; if (!st) return null;
  return <>{soldLines().map((l: any) => {
    const it = ITEM[l.id], sub = subFor(it);
    return <div className="sold-row" role="alert" key={l.uid}><I n="clock" /><span className="grow"><b>{it.n} {outLine(it)}</b><small>{sub ? `Swap it for ${sub.n}, ${money(unit({ ...quickLine(sub), cfg: swapCfg(l, sub) }))}, or take it out.` : 'Please take it out to check out.'}</small>
      <span className="sold-acts">{sub ? <button className="btn sm" type="button" data-act="swap" data-uid={l.uid} data-id={sub.id} onClick={() => swap(l.uid, sub.id)}>Swap</button> : null}<button className="btn sm line" type="button" data-act="remove" data-uid={l.uid} onClick={() => remove(l.uid)}>Take it out</button></span></span></div>;
  })}</>;
}
// E7: after a store switch the bag is checked against the new store, and says what it found
function RecheckNote({ t }: { t: any }) {
  if (!RECHECK || RECHECK.to !== S.store || !S.cart.length) return null;
  const st = STORE[S.store], sold = soldLines(), n = t.count;
  const row = (ok: boolean, txt: string) => <li className={ok ? 'ok' : 'no'}><I n={ok ? 'check' : 'x'} /><span>{txt}</span></li>;
  return <div className="recheck" role="status"><p className="k">Checked for {st.n}</p><ul>
    {row(!sold.length, sold.length ? `${sold.length} of ${n} item${n > 1 ? 's' : ''} sold out here today` : `All ${n} item${n > 1 ? 's are' : ' is'} available`)}
    {row(true, 'Same prices as ' + RECHECK.fromN)}
    {row(true, t.ok ? `${t.code} applies: you save ${money(t.save)}` : 'No deal changes')}
    {row(true, `${S.mode === 'delivery' ? 'Arrives' : 'Ready'} ${asapOK() && !(S.when && S.when > Date.now()) ? 'about' : 'at'} ${fmtT(readyAt())}`)}
  </ul></div>;
}
function Line({ l }: { l: any }) {
  const mark = lineMark(l), title = lineTitle(l), saved = !!favOf(sig({ ...l, qty: 1, uid: undefined }));
  return (
    <div className="line" data-uid={l.uid}>
      {mark ? <span className="mark">{mark}</span> : <img src={lsrc(l)} alt="" />}
      <div className="grow"><b>{title}</b><span className="ds"><LineRows l={l} /></span>{!l.free && l.qty >= QTY_MAX ? <span className="l-max">{MAX_MSG}</span> : null}
        <span className="acts">
          {l.free ? null : <button className="link" type="button" data-act="edit" data-uid={l.uid} onClick={() => edit(l.uid)}>Edit</button>}
          <button className="link" type="button" data-act="remove" data-uid={l.uid} style={{ color: 'var(--mute)' }} onClick={() => remove(l.uid)}>Remove</button>
          {l.free || l.kind === 'fixed' || l.kind === 'deal' ? null : <button className={'link l-fav' + (saved ? ' on' : '')} type="button" data-act="fav-line" data-uid={l.uid} aria-label={`Save ${title} to favorites`} onClick={() => favLine(l.uid)}><I n="heart" />{saved ? 'Saved' : 'Save'}</button>}
        </span>
      </div>
      <div className="r"><span className="price money" style={{ fontSize: 19 }}>{l.free ? 'Free' : money(unit(l) * l.qty)}</span>
        {l.free ? null : <span className="mini-q"><button type="button" data-act="qty" data-uid={l.uid} data-d="-1" aria-label={`One less ${title}`} onClick={() => qty(l.uid, -1)}><I n={l.qty > 1 ? 'minus' : 'trash'} /></button><b>{l.qty}</b><button type="button" data-act="qty" data-uid={l.uid} data-d="1" className={l.qty >= QTY_MAX ? 'at-max' : undefined} aria-disabled={l.qty >= QTY_MAX || undefined} aria-label={l.qty >= QTY_MAX ? `${title}: ${QTY_MAX} is the most online` : `One more ${title}`} onClick={() => qty(l.uid, 1)}><I n="plus" /></button></span>}
      </div>
    </div>
  );
}
// the code box: what is typed stays until it is applied; a code applied from elsewhere (a toast, a link) shows in it
function CodeBox() {
  const apply = (e: MouseEvent<HTMLButtonElement>) => { const i = e.currentTarget.parentElement?.querySelector('input'); applyCode(i ? i.value : ''); };
  const more = typedCodes().length > 1;   // codes that are used together: each one can be taken off
  return <div className="code"><input id="code" key={S.code + more} placeholder="Deal or promo code" aria-label="Deal or promo code" defaultValue={more ? '' : S.code} autoCapitalize="characters" /><button className="btn dark sm" type="button" data-act="code" onClick={apply}>{S.code && !more ? 'Change' : 'Apply'}</button>
    {more ? <span className="code-chips">{typedCodes().map(k => <button className="chip" type="button" key={k} data-act="code-drop" aria-label={`Take the code ${k} off`} onClick={() => dropCode(k)}>{k}<I n="x" /></button>)}</span> : null}</div>;
}

// C7: three add-ons at most, and they can be waved away
export const bagSugg = (): string[] => comboOff() ? [] : [...new Set<string>([...combosFor(S.cart.map((l: any) => l.id), 3), ...D.addons.filter((id: string) => !S.cart.some((l: any) => l.id === id))])].slice(0, 3);

export default function BagBody({ pane, sheet }: { pane?: boolean; sheet?: boolean }) {
  const t = totals();
  if (!S.cart.length) return pane
    ? <><div className="empty" style={{ padding: '20px 0' }}><img src={img('cheese')} alt="" style={{ width: 120 }} /><p>Your bag is empty. Tap + on anything to add it.</p></div>{S.store && ui.route.name !== 'order' && !sheet ? <PromiseCard /> : null}</>
    : <div className="empty"><img src={img('cheese')} alt="" /><h2>Your bag is empty</h2><p>Tap + on any pizza and it lands here, with the total always on screen.</p><a className="btn" href={P('menu')}>Browse the menu <I n="right" /></a></div>;
  const sugg = bagSugg();
  const canRedeem = S.profile && S.profile.points >= R.reward && !S.cart.some((l: any) => l.free) && !t.rw;
  return <>
    <PromiseCard /><OldNote /><RecheckNote t={t} />
    <div className="lines">{S.cart.map((l: any) => <Line key={l.uid} l={l} />)}</div>
    <SoldRows /><StopRows />
    <BagHints t={t} />
    {canRedeem ? <button className="reward-row" type="button" data-act="redeem" onClick={redeem}><img className="rw-ic" src="/assets/img/app/rewards-coin.webp" alt="" width={40} height={40} /><span className="grow">Use {R.reward} points: {rwGift()}</span><span className="link">Add</span></button> : null}
    {sugg.length ? <><div className="k-row"><p className="k">Make it a combo · tap + to add</p><button className="link" type="button" data-act="combo-no" onClick={comboNo}>No thanks</button></div>
      <div className="addons">{sugg.map(id => { const it = ITEM[id]; return <div className="addon" key={id}><img src={img(it.img)} alt="" loading="lazy" fetchPriority="low" decoding="async" /><b>{it.n}</b><small>{fromPrice(it).replace('from ', '')}</small><button className="plus" type="button" data-act="quick" data-id={id} aria-label={`Add ${it.n}`} onClick={e => quickAdd(id, e.currentTarget)}><I n="plus" /></button></div>; })}</div></> : null}
    <CodeBox />
    {t.bad.map((x: any) => <p className="code-bad" key={x.k}>{x.k} {x.msg}.{t.ok ? ` We used ${t.code} instead: you save ${money(t.save)}.` : ''}</p>)}
    {t.ok ? <><div className="deal-on" role="status"><I n="check" /><span className="grow"><b>{t.code} applied, you save {money(t.save)}</b><small>{t.deals.filter((x: any) => x.n !== x.label).map((x: any) => x.n).join(' + ')}{t.auto ? `${t.deals.some((x: any) => x.n !== x.label) ? '. ' : ''}We added it for you.` : ''}</small></span></div>
      {t.runner ? <p className="code-why">{t.code} saves more than {t.runner.k} ({money(t.runner.save)}), so we used {t.code}. The two can’t be used together.</p> : null}</> : null}
    <div><SumRows t={t} tipLater={S.mode === 'delivery'} /></div>
    {pane && !sheet ? <button className="btn" type="button" data-act="checkout" onClick={checkout}>Checkout · {money(t.total)}</button> : null}
  </>;
}
