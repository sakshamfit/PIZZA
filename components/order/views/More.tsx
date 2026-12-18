'use client';
// More (/order/more): catering, rewards, the brand pages, your account (or sign in), start over. Same as vMore() in the old
// site/js/app.js. Opening it counts as seeing catering for the day (the dot on More goes).
import { useEffect } from 'react';
import { S, D, LIVE, P } from '@/lib/order/engine';
import { ui } from '@/lib/order/ui';
import { openAccount, resetAll } from '@/lib/order/bag-actions';
import { I, CtPic, CtTiers, mem, today, seenCatering } from '../bits';

export default function More(_: { arg?: string }) {
  useEffect(() => { mem('sp:cater-dot', today()); document.dispatchEvent(new Event('sp:cater-seen')); }, []);
  const m = ui.mounted, p = m ? S.profile : null;
  // a brand page the owner hid in the CMS is left out
  const L = (h: string, i: string, t: string) => (D.hiddenPages || []).includes(h.slice(1)) ? null : <a href={h} key={h}><I n={i} /><span className="grow">{t}</span><I n="right" c="go" /></a>;
  return (
    <div className="vw"><div className="page-h"><h1 className="disp">More</h1></div>
      <div className="pad"><div className="ctw"><a className="ctc" href="/catering" data-ct onClick={seenCatering} aria-label="Catering: feed 5 to 50 and more. See the catering menu"><CtPic /><span className="ctc-b"><span className="k">{D.cater.kicker}</span><h2 className="disp">Catering</h2><span className="ctc-s">{D.cater.line}</span><CtTiers /><span className="ctc-n">{D.cater.note}</span><span className="btn">See the catering menu</span></span></a></div></div>
      <div className="mgrid one"><button className="bcard c3 rw" type="button" data-act="account" style={{ textAlign: 'left' }} onClick={openAccount}><img src="/assets/img/app/rewards-wide.webp" alt="" width={1200} height={516} /><b>Rewards</b><small>{p ? p.points + ' points' : 'A point for every dollar'}</small></button></div>
      <div className="card mlist">{L('/gift-cards', 'gift', 'Gift cards')}{L('/locations', 'pin', 'Locations & hours')}{L('/our-story', 'book', 'Our story')}{L('/inside', 'film', 'Inside the kitchen')}{L('/menu', 'slice', 'The full menu, story style')}{L('/offers', 'spin', 'Spin for a deal')}{L('/franchise', 'flag', 'Own a franchise')}{L('/join-team', 'brief', 'Join our team')}{L('/contact-us', 'chat', 'Contact us')}</div>
      <div className="card mlist">{p ? <a href={P('account')} data-act="acct"><I n="user" /><span className="grow">Your account · {p.name}</span><I n="right" c="go" /></a>
        : <button type="button" data-act="account" onClick={() => openAccount()}><I n="user" /><span className="grow">Sign in or join (optional)</span><I n="right" c="go" /></button>}
        <button type="button" data-act="reset" onClick={resetAll}><I n="spin" /><span className="grow">{LIVE ? 'Start over (clears what this browser saved)' : 'Start over (clears this browser’s preview data)'}</span></button></div>
      <p className="lede" style={{ textAlign: 'center', marginTop: 16 }}>Seven Birmingham-area kitchens · Handmade is happiness{LIVE ? null : <><br />Preview build for review: no orders are sent and no cards are charged.</>}</p>
    </div>
  );
}
