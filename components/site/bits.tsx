// Small pieces several pages share: a section heading, the build-your-own card, a page hero and the form block.
import type { ReactNode } from 'react';
import { Jump } from '@/lib/site/markup';
import { t, img } from '@/lib/site/texts';
import { money, type Site } from '@/lib/site/model';
import TeaserCard from './TeaserCard';
import Phero from './Phero';
import Form, { type Field } from './Form';

export function SecHead({ kicker, h2, note }: { kicker: string; h2: string; note?: string }) {
  return (
    <header className="sec-head rv">
      <p className="kicker">{t(kicker)}</p>
      <Jump as="h2">{t(h2)}</Jump>
      {note ? <p className="sec-note">{t(note)}</p> : null}
    </header>
  );
}

export function Teaser({ site, tone }: { site: Site; tone: 'paper' | 'cream' }) {
  const s = site.sizes[2];
  return (
    <section className={`teaser tz-${tone}`} id="build-teaser">
      <div className="wrap">
        <TeaserCard base={s.price} top={s.top} startPrice={money(s.price)} pie="/assets/img/cheese-pie.webp?v=44" copy={
          <div className="tz-copy">
            <p className="kicker">{t('Make it yours')}</p>
            <Jump as="h2">{t('Build *your own.*')}</Jump>
            <p>{t(`4 sizes, ${site.crusts.length} crusts, ${site.tops.length} toppings. Watch every topping land, then order it.`)}</p>
            <span className="pill pill-cream">{t('Open the builder')} <b></b></span>
          </div>
        } />
      </div>
    </section>
  );
}

type Hero = { rows: string; kicker: string; h1: string; lede: string; pills: ReactNode; imgs: [string, string][]; badge: [string, string, string]; short?: boolean };
// the red hero of the inner pages, with the owner's words and pictures in it
export function PageHero({ rows, kicker, h1, lede, pills, imgs, badge, short }: Hero) {
  return <Phero rows={rows} kicker={t(kicker)} h1={<Jump as="h1">{t(h1)}</Jump>} lede={t(lede)} pills={pills} imgs={imgs.map(([s, a]) => [img(s), a])} badge={badge} short={short} />;
}

export function FormBlock(p: { id: string; form: 'catering' | 'franchise' | 'contact' | 'jobs'; dest: string; title: string; sub?: string; button?: string; fields: Field[] }) {
  return <Form id={p.id} form={p.form} dest={p.dest} fields={p.fields} title={<Jump as="h2">{t(p.title)}</Jump>} sub={p.sub ? t(p.sub) : undefined} button={t(p.button || 'Submit')} />;
}

export const field = (label: string, name: string, kind = 'text', req = false, opts?: string[], full = false, ph = ''): Field => ({ label, name, kind, req, opts, full, ph });
