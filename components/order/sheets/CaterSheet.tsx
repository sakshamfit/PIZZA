'use client';
// The catering pop-up: the spread photo, the line, the tiers and a link to the catering menu. The old openCater.
import { D } from '@/lib/order/engine';
import { closeSheet } from '@/lib/order/ui';
import { CtPic, CtTiers, seenCatering } from '../bits';
import { Head } from '../dish/parts';

export default function CaterSheet() {
  return <>
    <Head t="Catering" k={D.cater.popTitle} />
    <div className="sh-body"><CtPic /><p className="it-d">{D.cater.line}</p><CtTiers /><p className="ctc-n">{D.cater.note}</p></div>
    <div className="sh-foot"><button className="btn line" type="button" data-act="close" onClick={() => closeSheet()}>Not now</button><a className="btn" href="/catering#cmenu" data-ct onClick={seenCatering}>See the menu</a></div>
  </>;
}
