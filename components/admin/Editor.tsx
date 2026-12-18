'use client';
// The editor that slides in: a form drawn from the schema for one document (a dish, a store, the settings …),
// or the words and pictures of one page. Nothing is saved until Save.
import { useEffect, useLayoutEffect, useRef, useState, type ChangeEvent, type ReactNode, type TextareaHTMLAttributes, type InputHTMLAttributes } from 'react';
import { EdCtx, useEd, type Actions, type Editor, type PageEditor, type DocEditor } from './context';
import { Ic } from './Icons';
import { CodesField } from './Codes';
import { dealWords, dealProblem } from '@/lib/cms/deal';
import { BUILT, thumb, options, labels, dayName, toNum, blank, setIn, getIn, spec, upload, groupOpts, type Data, type Doc } from './lib';
import { PRESETS, TEMPLATES } from '@/lib/cms/presets';
import { DEAL_TYPES, DEAL_PICKS } from '@/lib/cms/schema';
const BUILT_DEAL = new Set<string>([...(DEAL_TYPES as string[][]), ...(DEAL_PICKS as string[][])].map((x) => x[0]));   // the built-in deal types and picks: rename or hide, never remove

// whether a field shows for this document: some only for one kind of dish, some only for one kind of deal
// (when: another field has one of these answers, and shows itself; hide: all of these are so)
export function visible(f: Doc, val: Doc, F: Doc): boolean {
  const at = (k: string) => (val[k] == null || val[k] === '' ? (F[k] || {}).def : val[k]);
  if (f.only && !f.only.includes(val.kind)) return false;
  if (f.notKinds && f.notKinds.includes(val.kind)) return false;   // Build Your Own keeps its type
  if (f.if && !val[f.if]) return false;                             // shown only when another field has a value (a shared group's "leave out")
  if (f.unless && val[f.unless]) return false;                      // hidden when it has one (a dish's own answers, once a shared group is chosen)
  if (f.when && (!f.when[1].includes(at(f.when[0])) || (F[f.when[0]] && !visible(F[f.when[0]], val, F)))) return false;
  return !(f.hide && f.hide.every(([k, v]: [string, string]) => v.split('|').includes(String(at(k)))));
}
// "How much" says what the number is: a % off, an amount off, or the price
const naming = (f: Doc, k: string, val: Doc): Doc => (k !== 'percent' || val.kind !== 'code' ? f : { ...f, help: '', label: ({ percent: 'Percent off', amount: 'Dollars off', price: 'Price of each' } as Doc)[val.rule === 'bogo' ? val.getKind || 'percent' : val.rule] || f.label, money: (val.rule === 'bogo' ? val.getKind || 'percent' : val.rule) !== 'percent' });

// ---------------------------------------------------------------- the sheet
export function Sheet({ D, E, A }: { D: Data; E: Editor; A: Actions }) {
  return (
    <EdCtx.Provider value={{ D, E, A }}>
      <div id="scrim" onClick={() => A.closeSheet()} />
      <section id="sheet" className="sheet" role="dialog" aria-modal="true" aria-labelledby="sheetT">
        {E.page ? <PageSheet key={E.id} /> : <DocSheet key={E.id} />}
      </section>
    </EdCtx.Provider>
  );
}

function Top({ title, extra }: { title: string; extra?: ReactNode }) {
  const { A } = useEd();
  return <div className="sh-top"><h2 id="sheetT">{title}</h2>{extra}<button className="ib" type="button" data-close="" aria-label="Close" onClick={() => A.closeSheet()}><Ic n="x" /></button></div>;
}
function SaveBtn({ label }: { label: string }) {
  const { A } = useEd();
  const [busy, setBusy] = useState(false), live = useRef(true);
  useEffect(() => { live.current = true; return () => { live.current = false; }; }, []);
  return <button className="btn red" type="button" disabled={busy} onClick={async () => { setBusy(true); try { await A.saveEditor(); } finally { if (live.current) setBusy(false); } }}>{busy ? 'Saving…' : label}</button>;
}

function DocSheet() {
  const { D, E, A } = useEd(), e = E as DocEditor, T = D.types[e.type];
  const canRemove = !e.isNew && T.add && !(e.type === 'dish' && ['byo', 'pepperoni', 'cheese'].includes(e.key!)) && !(e.type === 'category' && ['build', 'homestyle', 'favorites'].includes(e.key!));
  return (
    <>
      <Top title={e.title} />
      <form className="sh-in" noValidate onSubmit={(ev) => ev.preventDefault()}>
        {T.words ? <Words /> : null}
        {e.isNew && e.type === 'dish' ? <StartFrom /> : null}
        {e.secs.map(([n, keys]) => {
          const shown = keys.filter((k) => visible(T.fields[k], e.val, T.fields) && !T.fields[k].inner), rows: string[][] = [];
          shown.forEach((k) => { const last = rows[rows.length - 1]; if (T.fields[k].half && last && last.length === 1 && T.fields[last[0]].half) last.push(k); else rows.push([k]); });   // two short boxes share a line
          const one = (k: string) => <Field key={k} f={naming(T.fields[k], k, e.val)} v={e.val[k]} path={k} />;
          return shown.length ? <section key={n || 'all'} className="sec">{n && e.secs.length > 1 ? <h3>{n}</h3> : null}{rows.map((r) => (r.length > 1 ? <div key={r[0]} className="two">{r.map(one)}</div> : one(r[0])))}</section> : null;
        })}
      </form>
      <div className="sh-bot">{canRemove ? <button className="btn warn" type="button" onClick={() => A.remove()}>Remove</button> : null}<button className="btn" type="button" onClick={() => A.closeSheet()}>Cancel</button><SaveBtn label={e.isNew ? 'Add' : 'Save'} /></div>
    </>
  );
}

// a new dish: one tap fills the form for a pizza, calzone, sub, salad, wings or pasta (everything stays editable)
function StartFrom() {
  const { A } = useEd(), [busy, setBusy] = useState('');
  return <section className="sec start"><h3>Start from</h3><div className="chips wrap" style={{ padding: 0 }}>{TEMPLATES.map(([k, n]) => <button key={k} type="button" className="chip" disabled={!!busy} onClick={async () => { setBusy(k); try { await A.template(k); } finally { setBusy(''); } }}>{busy === k ? 'Filling in…' : n}</button>)}</div><p className="hint">Fills in the type, sizes and choices. Change anything before you add it.</p></section>;
}

// the deal as a customer gets it, in one or two sentences, changing as the form is filled in
function Words() {
  const { D, E } = useEd(), e = E as DocEditor, names = Object.fromEntries(options(D, { from: 'dishOrGroup' }).map(([k, n, , say]) => [k, say || n])), n = (e.val.codes || []).length;
  const todo = dealProblem(e.val, n), used = ((D.uses || {})[e.key || ''] || { total: 0 }).total;
  return <div className="words" aria-live="polite"><b>What this deal does</b><p>{dealWords(e.val, (k) => names[k] || k, n)}</p>{used ? <p className="hint">Used {used} time{used > 1 ? 's' : ''} so far.</p> : null}{todo ? <p className="todo">{todo}</p> : null}</div>;
}

// ---------------------------------------------------------------- changing values
function useChange() {
  const { D, E, A } = useEd();
  const upd = (path: string, fn: (cur: any) => any) => A.updEd((x) => ({ ...x, val: setIn(x.val, path.split('.'), fn(getIn(x.val, path.split('.')))) }));
  return {
    set: (path: string, v: unknown) => upd(path, () => v),
    upd,
    add: (path: string) => upd(path, (a) => [...(a || []), blank(spec(D, E.type, path).of)]),
    rm: (path: string, i: number) => upd(path, (a) => a.filter((_: unknown, j: number) => j !== i)),
    swap: (path: string, i: number, j: number) => upd(path, (a) => { const c = [...a]; [c[i], c[j]] = [c[j], c[i]]; return c; }),
  };
}

// a text box as tall as its text
function Grow(p: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => { const x = ref.current; if (!x) return; x.style.height = 'auto'; x.style.height = Math.max(48, x.scrollHeight + 3) + 'px'; }, [p.value]);
  return <textarea ref={ref} {...p} />;
}
// a number box keeps what is typed (12. on the way to 12.50); the value is the number
function NumBox({ value, cash, onValue, ...p }: { value: any; cash?: boolean; onValue: (n: number | null) => void } & Omit<InputHTMLAttributes<HTMLInputElement>, 'value'>) {
  const fmt = (v: any) => (v == null ? '' : cash ? Number(v).toFixed(2) : String(v));
  const [text, setText] = useState(() => fmt(value));
  useEffect(() => { if (!Object.is(toNum(text), value ?? null)) setText(fmt(value)); }, [value]);   // eslint-disable-line react-hooks/exhaustive-deps
  return <input {...p} inputMode="decimal" value={text} onChange={(e) => { setText(e.target.value); onValue(toNum(e.target.value)); }} />;
}
const Help = ({ f }: { f: Doc }) => (f.help ? <p className="hint">{f.help}</p> : null);
const cashStyle = { display: 'block', margin: 0, fontWeight: 400 } as const;

// ---------------------------------------------------------------- one field; path like "choices.0.options.2.name" says where its value lives
function Field({ f, v, path, row }: { f: Doc; v: any; path: string; row?: Doc }) {
  const { D, E } = useEd(), C = useChange();
  const req = f.required ? 'true' as const : undefined;
  switch (f.type) {
    case 'text': return <label className="f"><span>{f.label}</span>{f.rows ? <Grow rows={f.rows} maxLength={f.max} value={v ?? ''} onChange={(e) => C.set(path, e.target.value)} /> : <input maxLength={f.max} value={v ?? ''} aria-required={req} autoCapitalize={f.upper ? 'characters' : undefined} spellCheck={f.upper ? false : undefined} onChange={(e) => C.set(path, f.upper ? e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '') : e.target.value)} />}<Help f={f} /></label>;
    case 'long': return <label className="f"><span>{f.label}</span><Grow rows={3} maxLength={f.max} value={v ?? ''} onChange={(e) => C.set(path, e.target.value)} /><Help f={f} /></label>;
    case 'num': return <label className="f"><span>{f.label}</span><span className={f.money ? 'cash' : ''} style={cashStyle}><NumBox key={f.money ? 'cash' : 'num'} value={v === undefined ? f.def ?? null : v} cash={f.money} aria-required={req} onValue={(n) => C.set(path, n)} /></span><Help f={f} /></label>;
    case 'bool': return <div className="tog"><span><b>{f.label}</b>{f.help ? <small>{f.help}</small> : null}</span><label className="sw"><input type="checkbox" checked={v == null ? !!f.def : !!v} aria-label={f.label} onChange={(e) => C.set(path, e.target.checked)} /><i /></label></div>;
    case 'date': return <label className="f"><span>{f.label}</span><input type="date" value={v ?? ''} onChange={(e) => C.set(path, e.target.value)} /><Help f={f} /></label>;
    case 'time': return <label className="f"><span>{f.label}</span><input type="time" value={v ?? ''} step={900} onChange={(e) => C.set(path, e.target.value)} /><Help f={f} /></label>;
    case 'select': {
      if (f.named === 'dealType') {
        const o = options(D, { from: 'dealType' }), cur = E.val.type ? `${v}~${E.val.type}` : v;
        if (cur && !o.some((x) => x[0] === cur)) o.push([cur, (D.types.deal.fields.kind.from.find((x: any) => x[0] === v) || [cur, cur])[1]]);
        return <label className="f"><span>{f.label}</span><select value={cur || ''} onChange={(e) => { const [k, t] = e.target.value.split('~'); C.set(path, k); C.set('type', t || ''); }}>{cur ? null : <option value="">Choose</option>}{o.map(([k, n]) => <option key={String(k)} value={String(k)}>{n}</option>)}</select><Help f={f} /></label>;
      }
      const o = options(D, f), num = typeof (o[0] || [])[0] === 'number';
      if (f.from === 'dealPick' && v && !o.some((x) => x[0] === v)) o.push([v, String(v).startsWith('p.') ? 'A removed pick: choose another' : v]);   // a hidden pick still shows on the deals that use it
      // a dish that becomes a pizza starts with the cheese pizza's prices for each size
      const pick = (x: string) => { C.set(path, num ? toNum(x) : x); if (path === 'kind' && E.type === 'dish' && x === 'pizza' && !(E.val.prices || []).some((p: number) => p > 0)) C.set('prices', D.content.builder.sizes.map((z: Doc) => +z.price)); };
      return <label className="f"><span>{f.label}</span><select value={v == null || v === '' ? String(f.def ?? '') : String(v)} onChange={(e) => pick(e.target.value)}>{f.def || (f.required && v) ? null : <option value="">{f.required ? 'Choose' : 'None'}</option>}{o.map(([k, n]) => <option key={String(k)} value={String(k)}>{n}</option>)}</select><Help f={f} /></label>;
    }
    case 'nums': {
      const l = labels(D, f, E.val), at = (i: number) => (n: number | null) => C.upd(path, (cur) => { const a = Array.isArray(cur) ? [...cur] : []; a[i] = n; return a.every((x) => x == null) ? [] : Array.from(a, (x) => x ?? null); });
      if (l.length < 2) return <label className="f"><span>{f.label}</span><span className="cash" style={cashStyle}><NumBox value={(v || [])[0]} cash onValue={at(0)} /></span><Help f={f} /></label>;
      const shown = (i: number) => { const x = (v || [])[i]; return f.blanks && x === -1 ? null : x; }, ph = (i: number) => (E.type === 'topping' && f.blanks ? Number(D.content.builder.sizes[i].topping).toFixed(2) : undefined);
      return <fieldset className="f"><legend>{f.label}</legend><div className="cols">{l.map((n, i) => <label key={i} className="f"><span style={{ color: 'var(--mute)' }}>{n}</span><span className="cash" style={cashStyle}><NumBox value={shown(i)} placeholder={ph(i)} cash onValue={at(i)} /></span></label>)}</div><Help f={f} /></fieldset>;
    }
    case 'many': {
      const sel: any[] = v || [], o: [any, string, string?][] = f.from === 'dishSizeIndex' ? (E.val.sizes || []).map((s: Doc, i: number) => [i, s.name || 'Size ' + (i + 1)]) : f.from === 'groupOptions' ? groupOpts(D, (row || {}).group) as [any, string][] : options(D, f);
      if (f.chips || ['day', 'pizzaSizeIndex', 'dishSizeIndex'].includes(f.from)) {
        const pick = (k: any) => C.upd(path, (cur) => { const s = new Set(cur || []); if (s.has(k)) s.delete(k); else s.add(k); return [...s]; });
        return <fieldset className="f"><legend>{f.label}</legend><div className="chips wrap" style={{ padding: 0 }}>{o.map(([k, n]) => <button key={String(k)} className={'chip' + (sel.includes(k) ? ' on' : '')} type="button" aria-pressed={sel.includes(k)} onClick={() => pick(k)}>{n}</button>)}</div><p className="hint">{sel.length ? f.help || '' : f.none ? `${f.none} ${f.help || ''}` : f.from === 'day' ? 'None chosen = every day.' : 'None chosen = every size.'}</p></fieldset>;
      }
      return (
        <fieldset className="f"><legend>{f.label}</legend>
          <div className="pick">{sel.map((k) => <span key={k} className="tag">{(o.find((x) => x[0] === k) || [k, k])[1]}<button type="button" aria-label="Remove" onClick={() => C.upd(path, (cur) => (cur || []).filter((x: unknown) => x !== k))}><Ic n="x" /></button></span>)}</div>
          {sel.length < (f.max || 30) ? <select value="" aria-label={'Add to ' + f.label} onChange={(e) => { const x = e.target.value; if (x) C.upd(path, (cur) => [...(cur || []), x]); }}><option value="">Add…</option>{[...new Set(o.map((x) => x[2]))].map((g) => { const l = o.filter((x) => x[2] === g && !sel.includes(x[0])).map(([k, n]) => <option key={String(k)} value={String(k)}>{n}</option>); return g && l.length ? <optgroup key={g} label={g}>{l}</optgroup> : l; })}</select> : null}
          <Help f={f} /></fieldset>
      );
    }
    case 'image': return <ImageField f={f} v={v} path={path} row={row} />;
    case 'list': return f.codes ? <CodesField f={f} v={v || []} /> : <ListField f={f} v={v || []} path={path} />;
    default: return null;
  }
}

// a picture: the owner's own, or the one built into the site
function ImageField({ f, v, path, row }: { f: Doc; v: any; path: string; row?: Doc }) {
  const { E } = useEd(), C = useChange();
  const own = v && v.url ? v.url : '';
  const def = f.builtIn ? '/' + f.builtIn : f.builtInFrom ? (row ? BUILT.block(row) : E.isNew ? '' : BUILT[E.type] ? BUILT[E.type](E.val) : '') : '';
  const src = own ? thumb(own) : E.type === 'dish' && !E.val.image ? '' : def;
  const send = useUpload((r) => C.set(path, { asset: r.asset, url: r.url, opaque: r.opaque }));
  return (
    <>
      <span className="lb">{f.label}</span>
      <div className={'pic' + (E.type === 'catering' || E.type === 'settings' ? ' dark' : '')}>
        <span className="box">{src ? <img src={src} alt="" /> : 'No photo'}</span>
        <span className="acts">
          <label className={'btn sm' + (send.busy ? ' saving' : '')}>{send.busy ? 'Sending…' : own || src ? 'Change picture' : 'Choose picture'}<input type="file" accept="image/*" onChange={send.pick} /></label>
          {own ? <button className="btn sm warn" type="button" onClick={() => C.set(path, null)}>{def ? 'Back to the original' : 'Remove picture'}</button> : null}
          {f.help ? <small className="hint">{f.help}</small> : null}
        </span>
      </div>
    </>
  );
}
// choosing a picture: it is shrunk, sent, and put in the field (saved with the rest on Save)
function useUpload(done: (r: { asset: string; url?: string; opaque?: boolean }) => void) {
  const { E, A } = useEd();
  const [busy, setBusy] = useState(false), live = useRef(true);
  useEffect(() => { live.current = true; return () => { live.current = false; }; }, []);
  async function pick(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files && e.target.files[0]; e.target.value = '';
    if (!file) return;
    const id = E.id, now = A.editorNow();
    setBusy(true);
    try {
      const r = await upload(file, (now && now.val && (now.val.name || now.val.title)) || (now && now.page) || E.type);
      const still = A.editorNow(); if (!still || still.id !== id) return;
      done(r); A.toast('Picture ready. Tap Save to use it.');
    } catch (er) { A.oops(er); } finally { if (live.current) setBusy(false); }
  }
  return { busy, pick };
}

// a list of lines: sizes, choices, opening hours, catering tabs …
function ListField({ f, v, path }: { f: Doc; v: Doc[]; path: string }) {
  const { D, E } = useEd(), C = useChange();
  const K = Object.keys(f.of), hours = K.includes('open') && K.includes('close');
  const flat = K.length <= 3 && K.every((k) => ['text', 'num', 'date', 'nums', 'bool'].includes(f.of[k].type)) && !hours && !K.some((k) => f.of[k].type === 'nums' && labels(D, f.of[k], E.val).length > 1);
  const ctl = (i: number) => (f.fixed ? null : <>
    <button className="ib" type="button" aria-label="Move up" disabled={!i} onClick={() => C.swap(path, i - 1, i)}><Ic n="up" /></button>
    <button className="ib" type="button" aria-label="Move down" disabled={i >= v.length - 1} onClick={() => C.swap(path, i, i + 1)}><Ic n="down" /></button>
    {E.type === 'dealSetup' && BUILT_DEAL.has((v[i] || {}).key) ? null : <button className="ib" type="button" aria-label="Remove" onClick={() => C.rm(path, i)}><Ic n="x" /></button>}
  </>);
  const item = (r: Doc, i: number) => {
    const p = `${path}.${i}`, key = r._ck || i;
    if (hours) return (
      <div key={key} className="it"><b>{dayName(D, r.day)}</b>
        <div className="tog"><span><small>Closed</small></span><label className="sw redon"><input type="checkbox" checked={!!r.closed} aria-label="Closed" onChange={(e) => C.set(p + '.closed', e.target.checked)} /><i /></label></div>
        {r.closed ? null : <><Field f={f.of.open} v={r.open} path={p + '.open'} /><Field f={f.of.close} v={r.close} path={p + '.close'} /></>}
      </div>
    );
    const inner = K.filter((k) => visible(f.of[k], r, f.of)).map((k) => <Field key={k} f={f.of[k]} v={r[k]} path={`${p}.${k}`} row={r} />);   // a line's own fields show for its kind (a deal pick's choices)
    const nm = r[K.find((k) => f.of[k].type === 'text')!] || (r.group ? ((D.content.groups || []).find((g: Doc) => g.key === r.group) || {}).name || '' : ''), head = nm && r.group ? nm + ' (shared)' : nm;
    if (flat) return <div key={key} className="it">{inner}{f.fixed ? null : <button className="ib rm" type="button" aria-label="Remove" onClick={() => C.rm(path, i)}><Ic n="x" /></button>}</div>;
    if (K.length <= 6 && K.every((k) => ['text', 'num'].includes(f.of[k].type))) return <div key={key} className="it"><header><b>{head}</b>{ctl(i)}</header><div className="cols">{inner}</div></div>;
    return <div key={key} className="it"><header><b>{head}</b>{ctl(i)}</header>{inner}</div>;
  };
  return (
    <div className={'lst' + (hours ? ' hours' : flat ? ' flat' : '')}>
      <span className="lb">{f.label}</span>
      {v.map(item)}
      {f.fixed || v.length >= f.max ? null : f.presets ? <Presets path={path} /> : <button className="btn sm" type="button" onClick={() => C.add(path)}><Ic n="plus" />{f.addLabel || 'Add'}</button>}
      {f.help ? <p className="hint" style={{ marginTop: 6 }}>{f.help}</p> : null}
    </div>
  );
}

// the choices of a dish: add a ready-made shared section (made the first time), or a question of the dish's own
function Presets({ path }: { path: string }) {
  const { D, E, A } = useEd(), C = useChange(), [busy, setBusy] = useState('');
  const add = async (which: string) => {
    setBusy(which);
    try {
      const g = await A.preset(which); if (!g) return;
      C.upd(path, (a) => [...(a || []), { ...blank(spec(D, E.type, path).of), group: g, title: '' }]);
    } finally { setBusy(''); }
  };
  return <div className="presets"><span className="hint">Add a section:</span>{PRESETS.map(([k, n, h]) => <button key={k} type="button" className="btn sm" title={h} disabled={!!busy} onClick={() => add(k)}><Ic n="plus" />{busy === k ? 'Adding…' : n}</button>)}<button className="btn sm" type="button" onClick={() => C.add(path)}><Ic n="plus" />Your own question</button></div>;
}

// ---------------------------------------------------------------- the words and pictures of a page
const nice = (s: string) => ({ top: 'Top of the page', order: 'Bottom of every page', 'build-teaser': 'Build Your Own card', plan: 'Form', cmenu: 'Menu', foot: 'Footer' } as Record<string, string>)[s] || (s ? s.replace(/^(s|m)-/, '').replace(/[-_]/g, ' ').replace(/^./, (c) => c.toUpperCase()) : 'Page');
const TAGS: Record<string, string> = { h1: 'Headline', h2: 'Headline', h3: 'Small headline', h4: 'Small headline', a: 'Button or link', button: 'Button', img: 'Picture' };

function PageSheet() {
  const { D, E, A } = useEd(), e = E as PageEditor, k = e.page, P = D.pages[k], T = D.types.page;
  const parts = [...new Set(P.fields.map((f) => f.part))];
  const [stamp] = useState(() => Date.now());
  return (
    <>
      <Top title={P.name} extra={k === 'shared' ? null : <a className="ib" href={`/${k}?v=${stamp}`} target="_blank" rel="noopener" aria-label="Open the page"><Ic n="eye" /></a>} />
      <form className="sh-in" noValidate onSubmit={(ev) => ev.preventDefault()}>
        <p className="hint" style={{ marginBottom: 14 }}>*word* makes a word stand out. Empty a box to get the original words back. Prices, dishes and stores come from their own screens.</p>
        {e.keys.length ? <section className="sec"><h3>Google</h3>{['title', 'description'].map((x) => <Field key={x} f={T.fields[x]} v={e.val[x]} path={x} />)}{['menu', 'locations'].includes(k) ? null : <Field f={T.fields.hidden} v={e.val.hidden} path="hidden" />}</section> : null}
        {parts.map((p) => <section key={p} className="sec"><h3>{nice(p)}</h3>{P.fields.filter((f) => f.part === p).map((f) => (f.type === 'image' ? <PagePic key={f.k} f={f} /> : <PageText key={f.k} f={f} />))}</section>)}
      </form>
      <div className="sh-bot"><button className="btn" type="button" onClick={() => A.closeSheet()}>Cancel</button><SaveBtn label="Save" /></div>
    </>
  );
}
function PagePic({ f }: { f: Doc }) {
  const { D, E, A } = useEd(), e = E as PageEditor, o = D.content.pages[e.page] || { texts: {}, images: {} };
  const up = e.images[f.k], own = up === null ? '' : up ? up.url : (o.images || {})[f.k];
  const send = useUpload((r) => A.updEd((x) => ({ ...(x as PageEditor), images: { ...(x as PageEditor).images, [f.k]: r } })));
  return (
    <div className="pt"><span className="lb">{f.alt || 'Picture'}</span>
      <div className="pic"><span className="box"><img src={own ? thumb(own) : '/' + f.v} alt="" loading="lazy" /></span>
        <span className="acts"><label className={'btn sm' + (send.busy ? ' saving' : '')}>{send.busy ? 'Sending…' : 'Change picture'}<input type="file" accept="image/*" onChange={send.pick} /></label>
          {own ? <button className="btn sm warn" type="button" onClick={() => A.updEd((x) => ({ ...(x as PageEditor), images: { ...(x as PageEditor).images, [f.k]: null } }))}>Back to the original</button> : null}</span></div>
    </div>
  );
}

function PageText({ f }: { f: Doc }) {
  const { D, E, A } = useEd(), e = E as PageEditor, o = D.content.pages[e.page] || { texts: {}, images: {} };
  const was = (o.texts || {})[f.k], v: string = f.k in e.texts ? (e.texts[f.k] ?? f.v) : was ?? f.v, ch = v !== f.v, shown = e.raw[f.k] ?? v;
  const name = TAGS[f.tag] || 'Text', max = Math.max(140, Math.round(f.v.length * 1.6) + 60);
  const [rows] = useState(() => Math.max(1, Math.min(7, Math.ceil(v.length / 52) + (v.match(/\n/g) || []).length)));
  function type(raw: string) {
    const t = raw.trim(), base = was ?? f.v;
    A.updEd((x) => {
      const p = x as PageEditor, texts = { ...p.texts };
      if (t === base) delete texts[f.k]; else texts[f.k] = t === '' || t === f.v ? null : t;
      return { ...p, texts, raw: { ...p.raw, [f.k]: raw } };
    });
  }
  function reset() { A.updEd((x) => { const p = x as PageEditor, raw = { ...p.raw }; delete raw[f.k]; return { ...p, texts: { ...p.texts, [f.k]: null }, raw }; }); }
  return (
    <div className={'pt' + (ch ? ' ch' : '')}>
      <label className="f" style={{ marginBottom: 4 }}><span>{name}</span><Grow rows={rows} maxLength={max} value={shown} onChange={(ev) => type(ev.target.value)} /></label>
      {ch ? <button className="rs" type="button" onClick={reset}>Back to: {f.v.length > 60 ? f.v.slice(0, 58) + '…' : f.v}</button> : null}
    </div>
  );
}

