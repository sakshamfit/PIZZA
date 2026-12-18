'use client';
// The contact, job, franchise and catering forms: check the answers, then send them to the team's inbox (read in the admin).
// The request is the one the old pages sent: POST /api/inbox {form, page, fields: {label: answer}, file?: {name, type, data}, hp}.
import { useRef, useState, type FormEvent, type ReactNode } from 'react';
import { reduced } from '@/lib/site/scope';

export type Field = { label: string; name: string; kind?: string; req?: boolean; opts?: string[]; full?: boolean; ph?: string };
type Props = {
  id: string; form: 'catering' | 'franchise' | 'contact' | 'jobs'; dest: string; fields: Field[];
  title: ReactNode; sub?: ReactNode; button: ReactNode;
  onField?: (name: string, value: string, now?: boolean) => void; onDone?: (done: boolean) => void; onReset?: () => void;
};

const readFile = (file: File) => new Promise<string>((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1] || ''); r.onerror = no; r.readAsDataURL(file); });
const AUTO: Record<string, string> = { email: 'email', tel: 'tel' };

function Control({ f, onField, onFile, fileName }: { f: Field; onField?: Props['onField']; onFile: (name: string) => void; fileName?: string }) {
  const kind = f.kind || 'text', req = !!f.req;
  type Ev = FormEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>;
  const input = onField ? { onChange: (e: Ev) => onField(f.name, e.currentTarget.value), onBlur: (e: Ev) => onField(f.name, e.currentTarget.value, true) } : {};
  if (kind === 'textarea') return <textarea name={f.name} rows={4} required={req} placeholder={f.ph || ''} {...input}></textarea>;
  if (kind === 'select') return <select name={f.name} required={req} defaultValue="" {...input}><option value="">{f.ph || 'Choose'}</option>{(f.opts || []).map(o => <option key={o}>{o}</option>)}</select>;
  if (kind === 'chips') return <span className="fchips">{(f.opts || []).map((o, i) => <label key={o}><input type="radio" name={f.name} value={o} required={req && i === 0} /><span>{o}</span></label>)}</span>;
  if (kind === 'file') return <span className="ffile"><input type="file" name={f.name} accept=".pdf,.doc,.docx" onChange={e => onFile(e.currentTarget.files && e.currentTarget.files[0] ? e.currentTarget.files[0].name : '')} /><span>{fileName || 'Upload file'}</span></span>;
  const auto = kind === 'email' || kind === 'tel' || f.name === 'name' ? { autoComplete: AUTO[kind] || 'name' } : {};
  return <input type={kind} name={f.name} required={req} placeholder={f.ph || ''} {...auto} {...input} />;
}

export default function Form({ id, form, dest, fields, title, sub, button, onField, onDone, onReset }: Props) {
  const ref = useRef<HTMLFormElement>(null), doneRef = useRef<HTMLDivElement>(null);
  const [bad, setBad] = useState<Set<string>>(new Set());
  const [sending, setSending] = useState(false);
  const [err, setErr] = useState('');
  const [done, setDone] = useState(false);
  const [first, setFirst] = useState('');
  const [files, setFiles] = useState<Record<string, string>>({});
  const smooth = (): ScrollBehavior => (reduced() ? 'auto' : 'smooth');

  async function send(f: HTMLFormElement) {
    const out: Record<string, string> = {}; let file: { name: string; type: string; data: string } | null = null;
    setErr(''); setSending(true);
    try {
      for (const fd of fields) {
        const el = f.elements.namedItem(fd.name) as any; if (!el) continue;
        if (fd.kind === 'file') {
          const x = (el as HTMLInputElement).files && (el as HTMLInputElement).files![0];
          if (x) { if (x.size > 3 * 1024 * 1024) throw new Error('The file can be up to 3 MB.'); file = { name: x.name, type: x.type, data: await readFile(x) }; }
          continue;
        }
        const v = fd.kind === 'chips' ? ([...f.querySelectorAll<HTMLInputElement>(`input[name="${fd.name}"]`)].find(r => r.checked) || { value: '' }).value : el.value;
        if (String(v).trim()) out[fd.label] = String(v);
      }
      const hp = f.elements.namedItem('hp') as HTMLInputElement | null;
      const r = await fetch('/api/inbox', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ form, page: location.pathname, fields: out, file, hp: hp ? hp.value : '' }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || '');
    } catch (e) {
      setErr(((e as Error) && (e as Error).message ? (e as Error).message + ' ' : 'It did not send. ') + 'Please try again, or call us at (205) 623-2777.');
      setSending(false); throw e;
    }
    setSending(false);
  }

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = e.currentTarget, wrong = new Set<string>();
    for (const fd of fields) {
      if (!fd.req) continue;
      if (fd.kind === 'chips') { if (![...f.querySelectorAll<HTMLInputElement>(`input[name="${fd.name}"]`)].some(r => r.checked)) wrong.add(fd.name); continue; }
      const el = f.elements.namedItem(fd.name) as HTMLInputElement | null;
      if (el && (!el.checkValidity() || !String(el.value).trim())) wrong.add(fd.name);
    }
    setBad(wrong);
    if (wrong.size) { requestAnimationFrame(() => { const b = f.querySelector('.bad'); if (b) b.scrollIntoView({ behavior: smooth(), block: 'center' }); }); return; }
    const name = f.elements.namedItem('name') as HTMLInputElement | null;
    setFirst((name && name.value.trim().split(' ')[0]) || '');
    send(f).then(() => {
      setDone(true); onDone && onDone(true);
      requestAnimationFrame(() => doneRef.current && doneRef.current.scrollIntoView({ behavior: smooth(), block: 'center' }));
    }, () => {});
  }

  function again() {
    if (ref.current) ref.current.reset();
    setDone(false); setFiles({}); setBad(new Set()); onDone && onDone(false);
  }

  return (
    <form className="sform rv" id={id} data-dest={dest} noValidate ref={ref} onSubmit={submit} onReset={() => { setFiles({}); if (onReset) setTimeout(onReset, 0); }}>
      {title}{sub ? <p className="fsub">{sub}</p> : null}
      <div className="fgrid">
        {fields.map(f => (
          <label key={f.name} className={[f.full ? 'full' : '', bad.has(f.name) ? 'bad' : ''].filter(Boolean).join(' ') || undefined}>
            <span className="flabel">{f.label}{f.req ? <i>*</i> : null}</span>
            <Control f={f} onField={onField} onFile={n => setFiles(x => ({ ...x, [f.name]: n }))} fileName={files[f.name]} />
          </label>
        ))}
      </div>
      <button className={'pill pill-red' + (sending ? ' sending' : '')} type="submit" disabled={sending}>{button} <b></b></button>
      <p className="ferr" role="alert" hidden={!err}>{err}</p><input className="hp" name="hp" tabIndex={-1} autoComplete="off" aria-hidden="true" />
      <div className="fdone" hidden={!done} ref={doneRef}><strong>Thanks<span className="fname">{first ? ', ' + first : ''}</span>!</strong><p>We got your message and will get back to you soon.</p><button type="button" className="pill pill-cream freset" onClick={again}>Send another</button></div>
    </form>
  );
}
