'use client';
// Inbox: the messages sent from the website's forms (contact, catering plans, franchise interest, job applications).
import { Fragment, useCallback, useEffect, useRef, useState } from 'react';
import { useAdmin } from './context';
import { Ic } from './Icons';
import { api, post } from './lib';

type Msg = { id: string; form: string; formName?: string; page?: string; at: string; read?: boolean; fields?: { label: string; answer: string }[]; file?: { name?: string; url?: string; size?: number } };
const LEAD = 'Messages from the website’s forms: contact, catering plans, franchise interest and job applications.';
const when = (t: string) => new Date(t).toLocaleString('en-US', { timeZone: 'America/Chicago', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });

export function Inbox() {
  const { A } = useAdmin();
  const [list, setList] = useState<Msg[] | null>(null);
  const [err, setErr] = useState('');
  const live = useRef(true);
  const reload = useCallback(async () => {
    try { const r = await api('inbox'); if (live.current) { setList(r.messages || []); setErr(''); } } catch (e) { if (live.current) setErr((e as Error).message || 'Could not load the messages.'); }
  }, []);
  useEffect(() => { live.current = true; reload(); return () => { live.current = false; }; }, [reload]);

  const read = async (m: Msg) => { try { await post('inbox', { id: m.id, read: !m.read }); await reload(); } catch (e) { A.oops(e); } };
  const del = async (m: Msg) => { if (!confirm('Delete this message? It cannot be brought back.')) return; try { await post('inbox', { id: m.id, remove: true }); A.toast('Deleted'); await reload(); } catch (e) { A.oops(e); } };

  if (err) return <section className="card"><p className="err">{err}</p></section>;
  if (!list) return <><p className="lead">{LEAD}</p><p className="hint">Loading…</p></>;
  return (
    <>
      <p className="lead">{LEAD}</p>
      {list.length ? list.map((m) => (
        <section key={m.id} className={'card msg' + (m.read ? '' : ' new')}>
          <div className="msg-h"><b>{m.formName || m.form}</b><small>{when(m.at)}{m.read ? null : <> · <span className="bad">New</span></>}</small></div>
          <dl>{(m.fields || []).map((f, i) => <Fragment key={i}><dt>{f.label}</dt><dd>{String(f.answer ?? '').split('\n').map((line, j) => <Fragment key={j}>{j ? <br /> : null}{line}</Fragment>)}</dd></Fragment>)}</dl>
          {m.file && m.file.url ? <p><a className="lnk" href={`${m.file.url}?dl=${encodeURIComponent(m.file.name || 'file')}`} target="_blank" rel="noopener"><Ic n="pages" />{m.file.name || 'Attached file'}</a></p> : null}
          <div className="msg-a"><button className="btn sm" type="button" onClick={() => read(m)}>{m.read ? 'Mark as new' : 'Mark as read'}</button><button className="btn sm warn" type="button" onClick={() => del(m)}>Delete</button></div>
        </section>
      )) : <section className="card"><p className="hint">No messages yet. When someone sends a form on the website, it shows up here.</p></section>}
    </>
  );
}
