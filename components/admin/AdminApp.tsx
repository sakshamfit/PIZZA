'use client';
// Sanpeggio's admin. Talks only to /api/admin/* (the content store's key never reaches the browser).
// The forms are drawn from the same definitions the server checks against (lib/cms/schema.js).
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { api, post, save, onSignedOut, clone, eq, pack, tagRows, get, all, LISTS, sorted, SECTIONS, sectionsFor, tabsFor, ROLE_NAME, type Data, type Doc } from './lib';
import { template as templateOf } from '@/lib/cms/presets';
import { AdminCtx, type Actions, type AdminState, type Editor, type ToastOpts } from './context';
import { Sprite, Ic } from './Icons';
import { Login } from './Login';
import { View } from './Views';
import { Sheet, visible } from './Editor';

// what changed in the editor, as it goes to the server
export const changed = (E: Editor) => Object.fromEntries(E.keys.filter((k) => !eq(pack(E.val[k]), pack(E.orig[k]))).map((k) => [k, pack(E.val[k])]));
const dirty = (E: Editor | null) => !!E && (E.page ? Object.keys(E.texts).length > 0 || Object.keys(E.images).length > 0 || Object.keys(changed(E)).length > 0 : Object.keys(changed(E)).length > 0);

type Toast = { msg: string; bad?: boolean; undo?: () => void; on: boolean; n: number };
let edIds = 0;

export default function AdminApp() {
  const [phase, setPhase] = useState<'boot' | 'login' | 'app'>('boot');
  const [loginMsg, setLoginMsg] = useState('');
  const [loginFocus, setLoginFocus] = useState(0);
  const [D, setD] = useState<Data | null>(null);
  const [cur, setCur] = useState('today');
  const [q, setQ] = useState('');
  const [move, setMove] = useState(false);
  const [cat, setCat] = useState<string>('');
  const [soldStore, setSoldStore] = useState('');   // the store picked on Today and Stock: never every store unless someone picks that
  const [pending, setPending] = useState<Record<string, unknown>>({});
  const [ed, setEd] = useState<Editor | null>(null);
  const [toastS, setToastS] = useState<Toast | null>(null);

  // the latest of each, for the buttons' work that finishes later
  const edRef = useRef<Editor | null>(null), DRef = useRef<Data | null>(null), lastFocus = useRef<Element | null>(null), toastT = useRef<ReturnType<typeof setTimeout>>(undefined), toastN = useRef(0);
  useLayoutEffect(() => { edRef.current = ed; }, [ed]);
  useLayoutEffect(() => { DRef.current = D; }, [D]);

  // ---------------------------------------------------------------- server
  const load = useCallback(async () => {
    const d: Data = await api('data');
    DRef.current = d; setD(d);
    setCat((c) => (!c || !d.content.categories.some((x: Doc) => x.key === c) ? 'homestyle' : c));
    return d;
  }, []);
  const refresh = load;

  // ---------------------------------------------------------------- toast
  const toast = useCallback((msg: string, o: ToastOpts = {}) => {
    clearTimeout(toastT.current);
    const n = ++toastN.current;
    setToastS({ msg, bad: o.bad, undo: o.undo, on: false, n });
    requestAnimationFrame(() => setToastS((t) => (t && t.n === n ? { ...t, on: true } : t)));
    toastT.current = setTimeout(() => setToastS((t) => (t && t.n === n ? { ...t, on: false } : t)), o.bad ? 6000 : o.undo ? 6000 : 2800);
  }, []);
  const oops = useCallback((e: any) => { if (e && e.status !== 401) toast(e.message || 'Something went wrong. Try again.', { bad: true }); }, [toast]);

  // ---------------------------------------------------------------- the editor sheet
  const closeSheet = useCallback((force?: boolean) => {
    const E = edRef.current; if (!E) return true;
    if (!force && dirty(E) && !confirm('Leave without saving?')) return false;
    edRef.current = null; setEd(null);
    return true;
  }, []);
  const open = (E: Editor) => { lastFocus.current = document.activeElement; edRef.current = E; setEd(E); };

  // ---------------------------------------------------------------- sign in
  const showLogin = useCallback((msg?: string) => { closeSheet(true); setPhase('login'); setLoginMsg(msg || ''); setLoginFocus((n) => n + 1); }, [closeSheet]);
  const go = useCallback(() => {
    const k = location.hash.slice(1).split('/')[0];
    setCur(SECTIONS.some((s) => s[0] === k) || k === 'more' ? k : 'today'); setQ(''); setMove(false); scrollTo(0, 0);
  }, []);
  const start = useCallback(async () => { await load(); setPhase('app'); go(); }, [load, go]);

  const booted = useRef(false);
  useEffect(() => {
    onSignedOut(showLogin);
    if (booted.current) return; booted.current = true;
    start().catch((e) => { if (e.status !== 401) showLogin(e.message); });
  }, [start, showLogin]);

  // ---------------------------------------------------------------- what the buttons do
  const actionsNow: Actions = {
    setCat: (k) => { setCat(k); setQ(''); setMove(false); },
    setSoldStore,
    setQ,
    toggleMove: () => setMove((m) => !m),
    async quick(id, shown, body, msg, undo) {
      setPending((p) => ({ ...p, [id]: shown }));
      try {
        await save(body); await refresh();
        toast(msg, { undo: undo ? async () => { try { await save(undo); await refresh(); toast('Put back.'); } catch (e) { oops(e); } } : undefined });
      } catch (e) { oops(e); await refresh().catch(() => {}); } finally { setPending((p) => { const n = { ...p }; delete n[id]; return n; }); }
    },
    async moveItem(t, k, d) {
      const Dn = DRef.current!, c = cat;
      const list = (t === 'dish' ? sorted(Dn, 'dish').filter((x) => x.section === c && x.key !== 'byo') : sorted(Dn, t).filter((x) => t !== 'category' || x.key !== 'build')).map((x) => x.key as string);
      const i = list.indexOf(k), j = i + d; if (i < 0 || j < 0 || j >= list.length) return;
      [list[i], list[j]] = [list[j], list[i]];
      const objs = all(Dn, t), ord = list.map((x) => objs.find((o) => o.key === x)!.order).sort((a, b) => a - b);
      const next: Data = { ...Dn, content: { ...Dn.content, [LISTS[t]]: objs.map((o) => (list.includes(o.key) ? { ...o, order: ord[list.indexOf(o.key)] } : o)) } };
      DRef.current = next; setD(next);
      try { await save({ op: 'order', type: t, keys: list }); toast('Order saved.'); } catch (e) { oops(e); await refresh().catch(() => {}); }
    },
    async stock(store, ref, set, msg, undo) {
      const id = `stock:${store}:${ref}`;
      setPending((p) => ({ ...p, [id]: true }));
      try {
        await save({ op: 'stock', store, ref, set }); await refresh();
        if (msg) toast(msg, { undo: undo ? async () => { try { await save({ op: 'stock', store, ref, set: undo }); await refresh(); toast('Put back.'); } catch (e) { oops(e); } } : undefined });
      } catch (e) { oops(e); await refresh().catch(() => {}); } finally { setPending((p) => { const n = { ...p }; delete n[id]; return n; }); }
    },
    async preset(which) {
      try { const r = await save({ op: 'preset', which }); await refresh(); return r.key as string; } catch (e) { oops(e); return null; }
    },
    // a new dish filled from a template; its shared groups are made first if they are not there yet
    async template(k) {
      const Dn = DRef.current!, t = templateOf(k, { toppings: Dn.content.toppings, builder: Dn.content.builder, dishes: Dn.content.dishes }); if (!t) return;
      const ch: Doc[] = [];
      try {
        for (const c of t.choices || []) { if (c.preset) { const r = await save({ op: 'preset', which: c.preset }); ch.push({ group: r.key, title: c.title || '', pick: '', leave: [], options: [] }); } else ch.push(c); }
        if (ch.some((c) => c.group)) await refresh();   // once, for the shared sections made just now
      } catch (e) { oops(e); return; }
      const T = DRef.current!.types.dish;
      const sec = k === 'pizza' ? null : sorted(DRef.current!, 'category').find((c) => c.key === k + 's' || c.key === k || c.key.startsWith(k));   // a calzone goes under Calzones
      actionsNow.updEd((e) => ({ ...e, val: { ...e.val, ...t, ...(sec ? { section: sec.key } : {}), choices: tagRows(ch, T.fields.choices), sizes: tagRows(t.sizes || [], T.fields.sizes) } }));
      toast(`Filled in as a ${k}. Change anything before you add it.`);
    },
    async person(body, msg) {
      try { await save({ op: 'person', ...body }); await refresh(); toast(msg); return true; } catch (e) { oops(e); return false; }
    },
    refresh,
    edit(type, key, o = {}) {
      const Dn = DRef.current!, T = Dn.types[type];
      const doc = o.isNew ? { kind: type === 'deal' ? 'bundle' : 'simple', section: cat, ...(type === 'dish' ? { sizes: [{ name: 'Regular', price: null }], choices: [], pairs: [] } : {}), ...(type === 'deal' ? { parts: [], days: [], auto: false, combine: false } : {}) } : get(Dn, type, key);
      if (!doc) return;
      const secs: [string, string[]][] = T.sections ? T.sections.filter(([n]: [string]) => !o.sec || n === o.sec) : [['', Object.keys(T.fields)]];
      const keys = secs.flatMap((x) => x[1]), val = clone(doc);
      keys.forEach((k) => { const f = T.fields[k]; if ((f.type === 'list' || f.type === 'many' || f.type === 'nums') && !Array.isArray(val[k])) val[k] = []; });
      const orig = o.isNew ? {} : clone(val);
      keys.forEach((k) => { val[k] = tagRows(val[k], T.fields[k]); });
      open({ id: ++edIds, type, key: key ?? null, isNew: !!o.isNew, orig, val, secs, keys, title: o.isNew ? `New ${T.title.toLowerCase()}` : o.sec || (T.single ? T.title : doc[T.label]) });
    },
    openPage(k) {
      const Dn = DRef.current!, P = Dn.pages[k], o = Dn.content.pages[k] || { texts: {}, images: {} };
      const v = () => ({ title: o.title || P.title, description: o.description || P.description, hidden: !!o.hidden });
      open({ id: ++edIds, type: 'page', page: k, key: k, isNew: false, orig: v(), val: v(), keys: k === 'shared' ? [] : ['title', 'description', 'hidden'], texts: {}, images: {}, raw: {}, title: P.name });
    },
    async signout() { await post('logout').catch(() => {}); setD(null); DRef.current = null; showLogin(); },
    toast,
    oops,
    closeSheet,
    async saveEditor() {
      const E = edRef.current, Dn = DRef.current; if (!E || !Dn) return;
      try {
        if (E.page) {
          const set: Doc = changed(E), P = Dn.pages[E.page]; if (set.title === P.title) set.title = ''; if (set.description === P.description) set.description = '';
          const images = Object.fromEntries(Object.entries(E.images).map(([k, v]) => [k, v ? { asset: v.asset } : null]));
          if (!Object.keys(set).length && !Object.keys(E.texts).length && !Object.keys(images).length) { closeSheet(true); return; }
          await save({ op: 'page', key: E.page, set, texts: E.texts, images });
        } else {
          const set = changed(E); if (!Object.keys(set).length && !E.isNew) { closeSheet(true); return; }
          if (E.isNew) {
            const F = Dn.types[E.type].fields;
            const full: Doc = Object.fromEntries(E.keys.filter((k) => visible(F[k], E.val, F) && E.val[k] != null && E.val[k] !== '').map((k) => [k, pack(E.val[k])])); delete full.hidden;
            const r = await save({ op: 'new', type: E.type, set: full }), t = E.type;
            if (t === 'dish') setCat(E.val.section);
            closeSheet(true); await refresh(); toast('Added. It is switched off until you turn it on.');
            if (t === 'category') setCat(r.key);
            return;
          }
          await save({ op: 'set', type: E.type, key: E.key, set });
        }
        closeSheet(true); await refresh(); toast('Saved. It shows on the website in about a minute.');
      } catch (e) { oops(e); }
    },
    async remove() {
      const E = edRef.current, Dn = DRef.current; if (!E || !Dn) return;
      const T = Dn.types[E.type], n = E.val[T.label];
      if (!confirm(`Remove “${n}”? It goes off the website.`)) return;
      const body = { type: E.type, key: E.key };
      try {
        await save({ op: 'remove', ...body }); closeSheet(true); await refresh();
        toast(`${n} removed.`, { undo: async () => { try { await save({ op: 'restore', ...body }); await refresh(); toast('Brought back.'); } catch (e) { oops(e); } } });
      } catch (e) { oops(e); }
    },
    updEd(fn) { setEd((e) => { const n = e && fn(e); edRef.current = n; return n; }); },
    editorNow: () => edRef.current,
  };
  // one set of functions for the whole life of the page, always running the latest code above
  const latest = useRef(actionsNow);
  useLayoutEffect(() => { latest.current = actionsNow; });
  const A = useMemo(() => Object.fromEntries(Object.keys(actionsNow).map((k) => [k, (...a: unknown[]) => (latest.current as any)[k](...a)])) as Actions, []);   // eslint-disable-line react-hooks/exhaustive-deps

  // ---------------------------------------------------------------- the page around it
  // moving between screens; with an editor open, it asks first
  useEffect(() => {
    if (phase !== 'app') return;
    const onHash = () => { if (edRef.current && !closeSheet()) { history.back(); return; } go(); };
    addEventListener('hashchange', onHash);
    return () => removeEventListener('hashchange', onHash);
  }, [phase, closeSheet, go]);
  // keys: Escape closes the editor, Enter does not send it, Tab stays inside it
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const E = edRef.current, t = e.target as Element | null;
      if (e.key === 'Escape' && E) closeSheet();
      if (e.key === 'Enter' && E && t && t.matches && t.matches('.sheet input:not([type=file])')) e.preventDefault();
      if (e.key === 'Tab' && E) {
        const sheet = document.getElementById('sheet'); if (!sheet) return;
        const f = [...sheet.querySelectorAll<HTMLElement>('button:not([disabled]), input:not([type=file]), select, textarea, a[href]')].filter((x) => x.offsetParent);
        if (!f.length) return;
        if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
      }
    };
    const onLeave = (e: BeforeUnloadEvent) => { if (dirty(edRef.current)) { e.preventDefault(); e.returnValue = ''; } };
    addEventListener('keydown', onKey); addEventListener('beforeunload', onLeave);
    return () => { removeEventListener('keydown', onKey); removeEventListener('beforeunload', onLeave); };
  }, [closeSheet]);
  // while the editor is open the page behind it stands still; when it closes, focus goes back where it was
  const edOpen = !!ed;
  useEffect(() => {
    if (!edOpen) return;
    const b = document.body; b.style.overflow = 'hidden'; b.classList.add('editing');
    const t = setTimeout(() => { const x = document.querySelector<HTMLElement>('#sheet .sh-top [data-close]'); if (x) x.focus({ preventScroll: true }); }, 30);
    return () => {
      clearTimeout(t); b.style.overflow = ''; b.classList.remove('editing');
      const l = lastFocus.current as HTMLElement | null; if (l && document.contains(l) && l.focus) l.focus({ preventScroll: true });
    };
  }, [edOpen]);

  const state: AdminState | null = useMemo(() => (D ? { D, cat, soldStore, q, move, pending, A } : null), [D, cat, soldStore, q, move, pending, A]);
  // a store's team only reaches its own screens (the server checks every change too)
  const mine = D ? sectionsFor(D.me) : SECTIONS, at = cur === 'more' || mine.some((x) => x[0] === cur) ? cur : 'today', tabs = D ? tabsFor(D.me) : [];
  const title = at === 'more' ? 'More' : (SECTIONS.find((s) => s[0] === at) || [])[1];

  return (
    <>
      <Sprite />
      {phase === 'login' && <Login msg={loginMsg} focus={loginFocus} onSignedIn={start} />}
      {phase === 'app' && state && (
        <AdminCtx.Provider value={state}>
          <div id="app">
            <aside className="side">
              <img className="logo" src="/assets/img/logo.png" alt="Sanpeggio’s Pizza" width={120} height={74} />
              <nav id="nav" aria-label="Admin">
                {mine.map(([k, n]) => <a key={k} href={'#' + k} className={k === at ? 'on' : ''} aria-current={k === at ? 'page' : undefined}><Ic n={k} />{n}</a>)}
              </nav>
              <div className="side-foot">
                {D && D.me ? <p className="who"><b>{D.me.name}</b><small>{ROLE_NAME[D.me.role]}{D.me.stores && D.me.stores.length ? ' · ' + D.me.stores.map((k) => (get(D, 'store', k) || {}).name).filter(Boolean).join(', ') : ''}</small></p> : null}
                <a className="lnk" href="/" target="_blank" rel="noopener"><Ic n="eye" />View the site</a>
                <button className="lnk" type="button" onClick={() => A.signout()}><Ic n="out" />Sign out</button>
              </div>
            </aside>
            <div className="main">
              <header className="top"><img src="/assets/img/logo.png" alt="Sanpeggio’s Pizza" width={66} height={41} /><h1 id="title">{title}</h1><a className="ib" href="/" target="_blank" rel="noopener" aria-label="View the site"><Ic n="eye" /></a></header>
              <div id="view" tabIndex={-1}><View cur={at} /></div>
            </div>
            <nav id="tabs" className="tabs" aria-label="Admin">
              {tabs.map(([k, n]) => <a key={k} href={'#' + k} className={k === at || (k === 'more' && !tabs.some((t) => t[0] === at)) ? 'on' : ''}><Ic n={k} />{n}</a>)}
            </nav>
          </div>
          {ed && <Sheet D={state.D} E={ed} A={A} />}
        </AdminCtx.Provider>
      )}
      <div id="toast" role="status" aria-live="polite" className={[toastS && toastS.bad ? 'bad' : '', toastS && toastS.on ? 'on' : ''].filter(Boolean).join(' ') || undefined}>
        {toastS && <><span>{toastS.msg}</span>{toastS.undo && <button type="button" onClick={() => { const u = toastS.undo!; setToastS((t) => (t ? { ...t, on: false } : t)); u(); }}>Undo</button>}</>}
      </div>
    </>
  );
}
