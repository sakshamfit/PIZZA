'use client';
// Search (/order/search): what people type, the dishes and deals best first. Drinks are found by brand (coke, sprite),
// the cauliflower crust by "gluten", and "veggie" leaves out anything with meat. Same as vSearch() in the old site/js/app.js.
import { useEffect, useRef, useState } from 'react';
import { D, P, money, norm, near, findItems, fromPrice } from '@/lib/order/engine';
import { quickAdd } from '@/lib/order/actions';
import { openItem, openDeal, adSrc, hasAd } from '@/lib/order/dish-actions';
import { I, img } from '../bits';

export default function Search(_: { arg?: string }) {
  const q = useRef<HTMLInputElement>(null), [v, setV] = useState('');
  // listened to on the field itself, so a script that fills it in is heard too
  useEffect(() => {
    const i = q.current; if (!i) return; const f = () => setV(i.value.trim().toLowerCase()); i.addEventListener('input', f);
    const t = setTimeout(() => i.focus(), 80); return () => { clearTimeout(t); i.removeEventListener('input', f); };
  }, []);
  const its = v ? findItems(v) : D.items.slice(0, 30);
  const dl = v ? D.deals.filter((d: any) => !d.off && norm(d.title + ' ' + (d.line || '') + ' ' + (d.code || '') + ' ' + (d.tag || '') + ' deal offer coupon').split(' ').some((w: string) => v.split(/\s+/).every(x => w.startsWith(norm(x).split(' ')[0]) || near(w, norm(x))))) : [];
  return (
    <div className="vw"><div className="page-h"><a className="hbtn" href={P('menu')} aria-label="Back"><I n="left" /></a><h1 className="disp">Search</h1></div>
      <div className="srch"><input id="q" ref={q} type="search" placeholder="Pizza, wings, salad…" aria-label="Search the menu" autoComplete="off" /></div>
      <div className="pad" id="q-res" style={{ marginTop: 8 }}>
        {/gluten|celiac|\bgf\b/.test(v) ? <p className="note" style={{ marginBottom: 10 }}>Our cauliflower crust is gluten-free, on any 12” pizza (+{money(3)}). Choose it under Crust.</p> : null}
        {dl.map((d: any) => <div className="res" key={'d-' + d.id}><button type="button" className="row grow" data-act="deal-open" data-id={d.id} style={{ textAlign: 'left' }} onClick={() => openDeal(d.id)}>{hasAd(d) ? <img src={adSrc(d)} alt="" loading="lazy" /> : <span className="res-tag" aria-hidden="true"><I n="tag" /></span>}<span className="grow"><b>{d.title}</b><small>Deal · {d.tag || d.line || ''}</small></span></button></div>)}
        {its.map((i: any) => <div className="res" key={i.id}><button type="button" className="row grow" data-act="item" data-id={i.id} style={{ textAlign: 'left' }} onClick={() => openItem(i.id)}>{i.img ? <img src={img(i.img)} alt="" loading="lazy" fetchPriority="low" decoding="async" /> : <span className="mark">{i.mark}</span>}<span className="grow"><b>{i.n}</b><small>{i.sec} · {fromPrice(i)}</small></span></button>
          {i.id === 'byo' ? null : <button className="plus" type="button" data-act="quick" data-id={i.id} aria-label={`Add ${i.n}`} onClick={e => quickAdd(i.id, e.currentTarget)}><I n="plus" /></button>}</div>)}
        {!its.length && !dl.length ? <p className="note">Nothing matches. Try “wings” or “alfredo”.</p> : null}
      </div>
    </div>
  );
}
