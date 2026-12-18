// How the owner writes text in the CMS, turned into React: *word* = the outlined word, **word** = bold, [words](link) = a link,
// Enter = a new line. Also the letter split the headings use (each letter its own span, so it can jump).
// No server code here: client components use it too.
import { Fragment, cloneElement, isValidElement, type ReactElement, type ReactNode } from 'react';
import { mapHref } from './links';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const unesc = (s: string) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&amp;/g, '&');
const SAFE = /^(https?:\/\/|mailto:|tel:|#|[a-z0-9-]+(\.html)?([#?].*)?$|index\.html)/i;

// the same steps, in the same order, as to_html() in site/api/_lib/texts.py
function toHtml(s: string): string {
  let h = esc(s.trim());
  h = h.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  h = h.replace(/\*(.+?)\*/g, '<em>$1</em>');
  h = h.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_m, a: string, u: string) => {
    const url = unesc(u).trim();
    return SAFE.test(url) ? `<a href="${esc(url).replace(/"/g, '&quot;')}" rel="noopener">${a}</a>` : a;
  });
  return h.replace(/\r/g, '').replace(/\n/g, '<br>');
}

type Box = { tag: string; href?: string; kids: ReactNode[] };

// the few tags toHtml writes, back into elements
export function markup(s: string): ReactNode {
  const root: Box = { tag: '', kids: [] }, stack: Box[] = [root];
  const html = toHtml(s), re = /<(\/?)(strong|em|a|br)((?:\s[^>]*)?)>/g;
  let last = 0, m: RegExpExecArray | null, n = 0;
  const text = (x: string) => { if (x) stack[stack.length - 1].kids.push(unesc(x)); };
  const close = (b: Box): ReactNode => b.tag === 'a'
    ? <a key={n++} href={mapHref(b.href || '')} rel="noopener">{b.kids}</a>
    : b.tag === 'strong' ? <strong key={n++}>{b.kids}</strong> : <em key={n++}>{b.kids}</em>;
  while ((m = re.exec(html))) {
    text(html.slice(last, m.index)); last = re.lastIndex;
    const [, end, tag, attrs] = m;
    if (tag === 'br') { stack[stack.length - 1].kids.push(<br key={n++} />); continue; }
    if (!end) { const h = /href="([^"]*)"/.exec(attrs); stack.push({ tag, href: h ? unesc(h[1]) : '', kids: [] }); continue; }
    const at = stack.map(b => b.tag).lastIndexOf(tag);
    if (at < 1) continue;
    while (stack.length > at) { const b = stack.pop()!; stack[stack.length - 1].kids.push(close(b)); }
  }
  text(html.slice(last));
  while (stack.length > 1) { const b = stack.pop()!; stack[stack.length - 1].kids.push(close(b)); }
  const k = root.kids;
  return k.length === 1 ? k[0] : k.length ? <>{k}</> : '';
}

// what a browser would show as the text of that markup (no tags, no line breaks)
export function plainText(s: string): string {
  return unesc(toHtml(s).replace(/<br>/g, '').replace(/<[^>]+>/g, ''));
}

// the text of some React nodes, as textContent would read it
export function textOf(node: ReactNode): string {
  if (node == null || typeof node === 'boolean') return '';
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(textOf).join('');
  if (isValidElement(node)) return textOf((node.props as { children?: ReactNode }).children);
  return '';
}

const KEEP = new Set(['b', 'i', 'img', 'svg', 'br']);
// every word its own unbreakable span, every letter a span inside it (the same markup js/play.js made)
export function letters(node: ReactNode, k = 'w'): ReactNode {
  if (node == null || typeof node === 'boolean') return node;
  if (typeof node === 'string' || typeof node === 'number') {
    return String(node).split(/(\s+)/).filter(Boolean).map((p, i) => /^\s+$/.test(p)
      ? ' '
      : <span key={k + i} className="w" aria-hidden="true">{[...p].map((c, j) => <span key={j} className="l">{c}</span>)}</span>);
  }
  if (Array.isArray(node)) return node.map((x, i) => <Fragment key={k + '.' + i}>{letters(x, k + '.' + i)}</Fragment>);
  if (isValidElement(node)) {
    const el = node as ReactElement<{ children?: ReactNode }>;
    if (el.type === Fragment) return letters(el.props.children, k + 'f');
    if (typeof el.type === 'string' && !KEEP.has(el.type)) return cloneElement(el, undefined, letters(el.props.children, k + 'e'));
  }
  return node;
}

type JumpProps = { as?: 'h1' | 'h2' | 'h3' | 'span' | 'a' | 'div'; children?: ReactNode } & Record<string, unknown>;
// a heading (or link) whose letters jump when touched; the whole text stays readable as its label
export function Jump({ as = 'h2', children, ...rest }: JumpProps) {
  const Tag = as as 'h2';
  const label = textOf(children).replace(/\s+/g, ' ').trim();
  return <Tag aria-label={(rest['aria-label'] as string) || label || undefined} {...rest}>{letters(children)}</Tag>;
}
