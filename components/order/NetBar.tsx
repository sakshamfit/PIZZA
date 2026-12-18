'use client';
// E6: offline: a bar says so and that the bag is saved; it goes when the connection is back
import { useEffect, useState } from 'react';
import { toast } from '@/lib/order/ui';
import { I } from './bits';

export const offline = () => typeof navigator !== 'undefined' && !navigator.onLine;

export default function NetBar() {
  const [off, setOff] = useState(false);
  useEffect(() => {
    const f = () => { const o = !navigator.onLine; setOff(was => { if (was && !o) toast({ t: 'Back online', s: 'You can carry on where you were.' }); return o; }); };
    addEventListener('offline', f); addEventListener('online', f); document.addEventListener('sp:net', f);
    return () => { removeEventListener('offline', f); removeEventListener('online', f); document.removeEventListener('sp:net', f); };
  }, []);
  if (!off) return null;
  return <div id="net" className="net" role="status"><I n="x" /><span className="grow"><b>You’re offline.</b> Your bag is saved. Orders go through when the connection is back.</span>
    <button type="button" data-act="net-retry" onClick={() => { if (navigator.onLine) setOff(false); else toast({ t: 'Still offline', s: 'Your bag is saved. Try again when you have a signal.', top: true }); }}>Retry</button></div>;
}
// call when something found the phone offline (placing an order), so the bar shows at once
export const netBar = () => document.dispatchEvent(new Event('sp:net'));
