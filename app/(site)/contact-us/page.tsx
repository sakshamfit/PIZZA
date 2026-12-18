import Shell from '@/components/site/Shell';
import { PageHero, FormBlock, field } from '@/components/site/bits';
import { TelChips } from '@/components/site/Widgets';
import { Jump } from '@/lib/site/markup';
import { t } from '@/lib/site/texts';
import { pageData, pageMeta } from '@/lib/site/page';

export const revalidate = 10;
const SLUG = 'contact-us';
export const generateMetadata = () => pageMeta(SLUG, 'CONTACT US | SANPEGGIO’S PIZZA', 'Contact Sanpeggio’s Pizza: send a message or call one of our seven stores.');

export default async function Contact() {
  const site = await pageData(SLUG), c = site.contact, names = site.locs.map(l => l.name);
  return (
    <Shell slug={SLUG} site={site}>
      <PageHero rows="Contact us" kicker="Contact us" h1="Say hello to *your neighbors.*"
        lede="Questions, feedback or a special request? Send a note, or call your nearest store."
        pills={<><a className="pill pill-cream" href="#write">{t('Write to us')} <b></b></a><a className="pill pill-line" href="/locations">{t('Find a store')}</a></>}
        imgs={[['assets/img/pages/franchise-45.webp', 'Two smiling Sanpeggio’s team members'], ['assets/img/pages/facade-banner.webp', 'A Sanpeggio’s restaurant building']]}
        badge={['write', 'Write to us', 'SAY HELLO • WE’RE YOUR NEIGHBORS • ']} short />
      <section className="s-form" id="write">
        <div className="wrap form-grid">
          <div className="form-side rv">
            <p className="kicker">{t('Call a store')}</p>
            <Jump as="h2">{t('Rather *talk?*')}</Jump>
            <p>{t('Pick your store to see its number.')}</p>
            <TelChips locs={site.locs} />
            <p className="mnote">{t(`Jobs: [${c.hr}](mailto:${c.hr})\nFranchising: [${c.fr}](mailto:${c.fr})`)}</p>
          </div>
          <FormBlock id="contact-form" form="contact" dest="the store you choose" title="Send us *a message.*" fields={[
            field('Name', 'name', 'text', true), field('Email', 'email', 'email', true), field('Phone', 'phone', 'tel', true), field('Location', 'location', 'select', true, names, false, 'Choose Location'),
            field('Message', 'message', 'textarea', false, undefined, true), field('Date and time', 'when', 'datetime-local')]} />
        </div>
      </section>
    </Shell>
  );
}
