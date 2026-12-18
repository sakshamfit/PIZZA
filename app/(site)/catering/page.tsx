import Shell from '@/components/site/Shell';
import { Teaser, field } from '@/components/site/bits';
import { Ride, CateringMenu, Plan } from '@/components/site/Catering';
import { Jump } from '@/lib/site/markup';
import { t, tp } from '@/lib/site/texts';
import { money } from '@/lib/site/model';
import { pageData, pageMeta } from '@/lib/site/page';

export const revalidate = 10;
const SLUG = 'catering';
export const generateMetadata = () => pageMeta(SLUG, 'Pizza Catering, Wings & Pasta Trays | Sanpeggio’s Pizza',
  c => `On-demand catering: 14 inch pizzas from ${money(Math.min(...c.catering.tiers.map((x: any) => +x.price)))}, wings by the 50 and 100, pans of pasta and salad, subs and desserts.`);

export default async function Catering() {
  const site = await pageData(SLUG), link = site.cateringLink;
  return (
    <Shell slug={SLUG} site={site} mode="solid">
      <Ride tiers={site.tiers} adds={site.adds.map(([n, p]) => `${n} ${p}`).join(' · ')} shout={t('The more you feed, \nthe less you pay.')} openMenu={t('Open the full menu')}
        copy={
          <div className="ride-copy">
            <p className="kicker">{t('On-demand catering menu')}</p>
            <Jump as="h1">{t('Bring the magic *to your celebrations.*')}</Jump>
            <p className="lede">{t('Kids’ birthdays, game days, office lunches. Easy to plan, easy to serve, and always made with love.')}</p>
            <p className="pills"><a className="pill pill-red" href="#cmenu">{t('See the catering menu')} <b></b></a><a className="pill pill-ink" href="#plan">{t('Plan my party')}</a></p>
          </div>
        } />

      <section className="cmenu" id="cmenu">
        <CateringMenu tiers={site.tiers} blocks={site.blocks} adds={site.adds} note={site.pizzaNote}
          head={<div className="cm-head"><p className="kicker">{t('The catering menu')}</p><Jump as="h2">{t('Feed the *whole party.*')}</Jump><p>{t(`24-hour notice preferred · Pick up only · [Order catering online](${link})`)}</p></div>} />
      </section>
      <Teaser site={site} tone="cream" />

      <section className="s-form" id="plan">
        <Plan tiers={site.tiers.map(x => [x.name, x.from, x.value] as [string, number, number])}
          top={<><p className="kicker">{t('Customize catering')}</p><Jump as="h2">{t('Easy to plan, *easy to serve.*')}</Jump><p>{t('Tell us how many people are coming and we’ll suggest the pack. Prefer to order online? Use the catering order page and pick your nearest store.')}</p></>}
          pills={<p className="pills"><a className="pill pill-red" href={link} rel="noopener">{t('Order catering online')} <b></b></a></p>}
          title={<Jump as="h2">{t('Let’s plan *your party.*')}</Jump>} sub={t('Tell us about your event and the nearest store will help you plan it.')} button={tp('Send my plan')}
          fields={[field('Name', 'name', 'text', true), field('Email', 'email', 'email', true), field('Phone', 'phone', 'tel', true), field('Company Name', 'company'),
            field('Pickup / Delivery', 'mode', 'chips', true, ['Pickup', 'Delivery']), field('Location', 'location', 'select', true, site.locs.map(l => l.name), false, 'Choose Location'),
            field('Address', 'address', 'text', true, undefined, true), field('Event type', 'event', 'chips', false, ['Birthday', 'Game day', 'Office', 'Family', 'Other'], true),
            field('No. of people', 'people', 'number', true), field('Date and time', 'when', 'datetime-local', true)]} />
      </section>
    </Shell>
  );
}
