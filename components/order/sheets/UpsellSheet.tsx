'use client';
// At checkout, once per order: "Make it a combo?" with what goes with the bag, big photos of what is ticked, one tap to add.
// The old offerCombo (opened from lib/order/dish-actions.ts) / renderUp / up-add.
import { ITEM, money, pick, pic } from '@/lib/order/engine';
import { closeSheet, toast } from '@/lib/order/ui';
import { crew } from '@/lib/order/fx';
import { comboSum, comboWaits, addCombo, GREAT } from '@/lib/order/dish/combo';
import { ComboRow, SharpImg } from '../dish/parts';

export default function UpsellSheet({ st: UP }: { st: any }) {
  if (!UP) return null;
  const CB = UP.cb, sel = CB.ids.filter((id: string) => CB.sel.includes(id)), show: string[] = sel.length ? sel : CB.ids.slice(0, 1), key = show.join();
  return <>
    <div className={'up-pics' + (sel.length ? '' : ' off')} id="up-pics" data-key={key} data-n={show.length}>{show.map(id => <figure key={key + '|' + id}><SharpImg src={pic(ITEM[id].img)} want={pic(ITEM[id].img, '-l')} alt={ITEM[id].n} /></figure>)}</div>
    <div className="up-main"><p className="k">Before you pay</p><h2 className="disp">Make it a combo?</h2><p className="up-s">Goes great with your {UP.name}.</p><div id="cb-row"><ComboRow cb={CB} /></div>
      <div className="up-acts"><button className="btn" type="button" data-act="up-add" id="up-add" onClick={() => upAdd(UP)}>{sel.length ? <span>Add to order · {money(comboSum(CB))}</span> : 'Continue to checkout'}</button><button className="up-no" type="button" data-act="close" onClick={() => closeSheet()}>No, thanks</button></div></div>
  </>;
}

function upAdd(UP: any) {
  const CB = UP.cb;
  if (comboWaits(CB)) return;
  const names = CB.ids.filter((id: string) => CB.sel.includes(id)).map((id: string) => ITEM[id].n), ids = addCombo(CB); closeSheet();
  if (!ids.length) return;
  toast({ img: ITEM[ids[0]].img, t: `Added: ${ids.length > 1 ? ids.length + ' add-ons' : names[0]}`, s: 'Great combo! The total is updated.' });
  setTimeout(() => crew('react', pick(GREAT), { ms: 2000 }), 500);
}
