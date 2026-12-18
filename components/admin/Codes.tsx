'use client';
// A deal's own promo codes: each with what it is for, its dates, whether it works once, and how often it was used.
// A long list stays short: a line per code, opened to change it. "Make several" writes many single-use codes at once.
import { useState } from 'react';
import { useEd, type DocEditor } from './context';
import { Ic } from './Icons';
import { rowId, today, type Doc } from './lib';
import { codeStatus, dayTxt } from '@/lib/cms/deal';

const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';   // no O, 0, I, 1 or L: easy to read out loud
const random = (n: number) => Array.from(crypto.getRandomValues(new Uint32Array(n)), (x) => LETTERS[x % LETTERS.length]).join('');
const tidy = (s: string, n: number) => s.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, n);
const FEW = 12;

export function CodesField({ f, v }: { f: Doc; v: Doc[] }) {
  const { D, E, A } = useEd(), used = ((D.uses || {})[(E as DocEditor).key || ''] || { codes: {} }).codes as Record<string, number>, day = today();
  const [open, setOpen] = useState<string | null>(null), [all, setAll] = useState(false), [mk, setMk] = useState(false);
  const [many, setMany] = useState({ n: '10', pre: '', note: '', ends: '' });
  const put = (fn: (l: Doc[]) => Doc[]) => A.updEd((x) => ({ ...x, val: { ...(x as DocEditor).val, codes: fn((x as DocEditor).val.codes || []) } }) as any);
  const set = (ck: string, o: Doc) => put((l) => l.map((r) => (r._ck === ck ? { ...r, ...o } : r)));
  const add = () => { const r = { _ck: rowId(), code: '', note: '', starts: '', ends: '', single: false, off: false }; put((l) => [...l, r]); setOpen(r._ck); setAll(true); };
  const count = Math.max(1, Math.min(f.max - v.length, parseInt(many.n, 10) || 0));
  function make() {
    const have = new Set(v.map((r) => r.code)), out: Doc[] = [];
    while (out.length < count) { const code = tidy(many.pre, 12) + random(6); if (have.has(code)) continue; have.add(code); out.push({ _ck: rowId(), code, note: many.note.trim(), starts: '', ends: many.ends, single: true, off: false }); }
    put((l) => [...l, ...out]); setMk(false); A.toast(`${out.length} codes made. Tap Save to use them.`);
  }
  async function copy() { try { await navigator.clipboard.writeText(v.map((r) => r.code).filter(Boolean).join('\n')); A.toast('Codes copied.'); } catch { A.toast('Could not copy. Select and copy them by hand.', { bad: true }); } }
  const list = all ? v : v.slice(0, FEW);
  return (
    <div className="lst codes">
      <span className="lb">{f.label}{v.length ? <em>{v.length} code{v.length > 1 ? 's' : ''}{v.some((r) => used[r.code]) ? ` · ${v.filter((r) => used[r.code]).length} used` : ''}</em> : null}</span>
      {list.map((r) => {
        const n = used[r.code] || 0, s = codeStatus(r, day, n), on = open === r._ck, id = 'code-' + r._ck;
        return (
          <div key={r._ck} className={'cd' + (on ? ' on' : '')}>
            <button className="cd-h" type="button" aria-expanded={on} aria-controls={id} onClick={() => setOpen(on ? null : r._ck)}>
              <span className="tx"><b>{r.code || 'New code'}</b><small>{[r.note, r.single ? 'Single use' : '', r.starts && `from ${dayTxt(r.starts)}`, r.ends && `until ${dayTxt(r.ends)}`, n && !r.single ? `used ${n} time${n > 1 ? 's' : ''}` : ''].filter(Boolean).join(' · ') || 'Tap to set it up'}</small></span>
              <span className={'st st-' + s.split(' ')[0].toLowerCase()}>{s}</span>
            </button>
            {on ? <div className="cd-b" id={id}>
              <label className="f"><span>Code</span><input value={r.code} maxLength={20} autoCapitalize="characters" spellCheck={false} aria-required onChange={(e) => set(r._ck, { code: tidy(e.target.value, 20) })} /></label>
              <label className="f"><span>What it is for</span><input value={r.note || ''} maxLength={60} onChange={(e) => set(r._ck, { note: e.target.value })} /><p className="hint">Only you see this.</p></label>
              <div className="two"><label className="f"><span>Starts</span><input type="date" value={r.starts || ''} onChange={(e) => set(r._ck, { starts: e.target.value })} /></label><label className="f"><span>Ends</span><input type="date" value={r.ends || ''} onChange={(e) => set(r._ck, { ends: e.target.value })} /></label></div>
              {([['single', 'Single use', 'Works for one order only.'], ['off', 'Switched off', 'Nobody can use it until you switch it on again.']] as const).map(([k, b, h]) => <div key={k} className="tog"><span><b>{b}</b><small>{h}</small></span><label className="sw"><input type="checkbox" checked={!!r[k]} aria-label={b} onChange={(e) => set(r._ck, { [k]: e.target.checked })} /><i /></label></div>)}
              <button className="btn sm warn" type="button" onClick={() => { put((l) => l.filter((x) => x._ck !== r._ck)); setOpen(null); }}>Remove this code</button>
            </div> : null}
          </div>
        );
      })}
      {v.length > FEW ? <button className="btn sm" type="button" onClick={() => setAll(!all)}>{all ? 'Show fewer' : `Show all ${v.length}`}</button> : null}
      {mk ? <div className="it mk">
        <div className="two"><label className="f"><span>How many</span><input inputMode="numeric" value={many.n} onChange={(e) => setMany({ ...many, n: e.target.value.replace(/\D/g, '').slice(0, 3) })} /></label><label className="f"><span>Starts with</span><input value={many.pre} maxLength={12} placeholder="VIP" autoCapitalize="characters" spellCheck={false} onChange={(e) => setMany({ ...many, pre: tidy(e.target.value, 12) })} /></label></div>
        <div className="two"><label className="f"><span>What they are for</span><input value={many.note} maxLength={60} onChange={(e) => setMany({ ...many, note: e.target.value })} /></label><label className="f"><span>End on</span><input type="date" value={many.ends} onChange={(e) => setMany({ ...many, ends: e.target.value })} /></label></div>
        <p className="hint" style={{ marginBottom: 12 }}>Each one works for one order, for example {tidy(many.pre, 12) || 'VIP'}7KQ4MX.</p>
        <p className="mk-b"><button className="btn sm" type="button" onClick={() => setMk(false)}>Cancel</button><button className="btn sm red" type="button" onClick={make}>Make {count} code{count > 1 ? 's' : ''}</button></p>
      </div> : v.length < f.max ? <p className="mk-b"><button className="btn sm" type="button" onClick={add}><Ic n="plus" />{f.addLabel}</button><button className="btn sm" type="button" onClick={() => setMk(true)}><Ic n="plus" />Make several single-use codes</button>{v.length > 1 ? <button className="btn sm" type="button" onClick={copy}>Copy all</button> : null}</p> : null}
      {f.help ? <p className="hint" style={{ marginTop: 8 }}>{f.help}</p> : null}
    </div>
  );
}
