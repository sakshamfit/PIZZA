'use client';
// The ordering app's phone tab bar on the brand pages, with the bag total, and the small "added" note with a link to the bag.
// (The body carries the has-abar class from the layout, so the room for the bar is there from the first paint.)
import { useEffect, useRef, useState } from 'react';
import { totals, watch, onAdded, money, type Totals } from '@/lib/site/bag';
import { APP } from '@/lib/site/links';

const Icon = ({ d }: { d: React.ReactNode }) => <svg viewBox="0 0 24 24" aria-hidden="true">{d}</svg>;
const I = {
  menu: <><path d="M3.5 7.5c5.5-3.3 11.5-3.3 17 0L12 21.5 3.5 7.5z" /><path d="M5 10c4.6-2.4 9.4-2.4 14 0" /></>,
  deals: <><path d="M3 12V4h8l10 10-8 8L3 12z" /><circle cx="7.5" cy="8" r="1.6" /></>,
  bag: <><path d="M5 8h14l-1.2 13H6.2L5 8z" /><path d="M9 10V6.5a3 3 0 016 0V10" /></>,
  orders: <><path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3z" /><path d="M9 8h6M9 12h6" /></>,
  more: <><rect x="4" y="4" width="6.5" height="6.5" rx="2" /><rect x="13.5" y="4" width="6.5" height="6.5" rx="2" /><rect x="4" y="13.5" width="6.5" height="6.5" rx="2" /><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="2" /></>,
};

export default function AppBar() {
  const [bag, setBag] = useState<Totals>({ count: 0, sub: 0, total: 0 });
  const [note, setNote] = useState<{ title: string; sub: string; on: boolean }>({ title: '', sub: '', on: false });
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    let live = true;
    const paint = () => { totals().then(t => { if (live) setBag(t); }).catch(() => {}); };
    const stop = watch(paint); paint();
    const off = onAdded(n => { clearTimeout(timer.current); setNote({ ...n, on: true }); timer.current = setTimeout(() => setNote(x => ({ ...x, on: false })), 3800); });
    return () => { live = false; stop(); off(); clearTimeout(timer.current); };
  }, []);

  const full = bag.count > 0;
  return (
    <>
      <nav className="abar" aria-label="Order">
        <a href={APP.menu}><Icon d={I.menu} />Menu</a>
        <a href={APP.deals}><Icon d={I.deals} />Deals</a>
        <a className={'abar-bag' + (full ? ' full' : '')} href={full ? APP.bag : APP.menu} aria-label={full ? `Bag, ${bag.count} item${bag.count > 1 ? 's' : ''}, ${money(bag.total)}` : 'Start an order'}>
          <Icon d={I.bag} /><span>{full ? money(bag.total) : 'Order'}</span><em hidden={!full}>{bag.count}</em>
        </a>
        <a href={APP.orders}><Icon d={I.orders} />Orders</a>
        <a href={APP.more}><Icon d={I.more} />More</a>
      </nav>
      <div className={'abar-toast' + (note.on ? ' on' : '')} role="status">
        {note.title && <><span><b>{note.title}</b>{note.sub ? <small>{note.sub}</small> : null}</span><a href={APP.bag}>View bag</a></>}
      </div>
    </>
  );
}
