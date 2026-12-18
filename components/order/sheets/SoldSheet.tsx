'use client';
// A dish that is sold out today (or not made at this store) stays on the menu; tapping it opens this: the chef from the logo,
// what happened, and two dishes to have instead (the closest match and a fan favorite), each swapped into the bag in one tap.
import { ITEM, STORE, S, money, unit, quickLine, here, storeNames, insteadOf, track } from '@/lib/order/engine';
import { closeSheet } from '@/lib/order/ui';
import { quickAdd } from '@/lib/order/actions';
import { openItem } from '@/lib/order/dish-actions';
import { I } from '../bits';

export default function SoldSheet({ id }: { id: string }) {
  const it = ITEM[id]; if (!it) return null;
  const st = STORE[S.store], made = here(it), { close, fan } = insteadOf(it);
  const picks = [close && ['Closest match', close], fan && ['Fan favorite', fan]].filter(Boolean) as [string, any][];
  return <>
    <button className="sh-x" type="button" data-act="close" aria-label="Close" onClick={() => closeSheet()}><I n="x" /></button>
    <div className="so-top" aria-hidden="true"><b className="so-oops">Oops!</b><img src="/assets/img/app/chef-sorry.webp" alt="" width={216} height={240} decoding="async" /></div>
    <div className="so-body">
      <h2 className="disp">{made ? `${it.n} is out of stock` : `${it.n} isn’t made here`}</h2>
      <p className="so-s">{made ? `${st ? 'at ' + st.n + ' ' : ''}today. ` : `Only at ${storeNames(it.only)}. `}{picks.length ? 'Choose something else delicious!' : 'Have a look at the rest of the menu.'}</p>
      {picks.length ? <div className={'so-picks' + (picks.length === 1 ? ' one' : '')}>{picks.map(([k, x]) =>
        <article className="so-pick" key={x.id} data-id={x.id}>
          <button className="so-hit" type="button" data-act="item" data-id={x.id} aria-label={`${x.n}: see sizes and options`} onClick={() => { track('sold_out_look', { item_id: id, instead: x.id }); openItem(x.id); }} />
          <p className="k">{k}</p><b>{x.n}</b><span className="so-pr">{money(unit(quickLine(x)))}</span>
          <button className="btn sm" type="button" data-act="swap-in" data-id={x.id} onClick={(e) => { track('sold_out_swap', { item_id: id, instead: x.id }); const from = e.currentTarget; closeSheet(); quickAdd(x.id, from); }}>Swap it in</button>
        </article>)}</div> : null}
      <button className="btn line so-back" type="button" data-act="close" onClick={() => closeSheet()}>Back to menu</button>
    </div>
  </>;
}
