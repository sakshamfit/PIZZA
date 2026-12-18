'use client';
// Small pieces the account screens share: the sheet's top line (with Back), an on/off row, the busy button.
import type { ReactNode } from 'react';
import { closeSheet } from '@/lib/order/ui';
import { I } from './bits';

export function AHead({ k, t, back }: { k?: string; t: string; back?: () => void }) {
  return <div className="sh-head">{back ? <button className="sh-x" type="button" aria-label="Back" onClick={back}><I n="left" /></button> : null}<div className="grow">{k ? <p className="k">{k}</p> : null}<h2 className="disp">{t}</h2></div><button className="sh-x" type="button" data-act="close" aria-label="Close" onClick={() => closeSheet()}><I n="x" /></button></div>;
}
export function Sw({ on, b, s, onClick, disabled, id }: { on: boolean; b: string; s?: ReactNode; onClick: () => void; disabled?: boolean; id?: string }) {
  return <button type="button" className="sw-row" role="switch" id={id} aria-checked={on} disabled={disabled} onClick={onClick}><span className="grow"><b>{b}</b>{s ? <small>{s}</small> : null}</span><span className="sw" aria-hidden="true"><i /></span></button>;
}
export function BusyBtn({ busy, label, busyLabel, onClick, disabled, cls = '', id }: { busy: boolean; label: ReactNode; busyLabel: string; onClick: () => void; disabled?: boolean; cls?: string; id?: string }) {
  return <button className={'btn' + (cls ? ' ' + cls : '') + (busy ? ' busy' : '')} type="button" id={id} disabled={busy || disabled} aria-busy={busy ? 'true' : undefined} onClick={onClick}>{busy ? <><span className="spin" aria-hidden="true" /><span>{busyLabel}</span></> : label}</button>;
}
export const errText = (e: any) => (e && e.message) || 'Something went wrong. Try again.';
