import Shell from '@/components/site/Shell';
import { PageHero, FormBlock, field } from '@/components/site/bits';
import { Jump } from '@/lib/site/markup';
import { t } from '@/lib/site/texts';
import { pageData, pageMeta } from '@/lib/site/page';

export const revalidate = 10;
const SLUG = 'join-team';
export const generateMetadata = () => pageMeta(SLUG, 'Pizza Restaurant Jobs & Careers | Sanpeggio’s Pizza', 'Work with us at Sanpeggio’s Pizza. Apply online or email hr@sanpeggiopizza.com.');

export default async function JoinTeam() {
  const site = await pageData(SLUG), hr = site.contact.hr, names = site.locs.map(l => l.name);
  return (
    <Shell slug={SLUG} site={site}>
      <PageHero rows="Join team" kicker="Work with us" h1="We’d love to have you *join our team!*"
        lede="Please use the form below to apply. Feel free to send in your resume even if you don’t see the position you’re looking for listed."
        pills={<><a className="pill pill-cream" href="#apply">{t('Apply now')} <b></b></a><a className="pill pill-line" href={`mailto:${hr}`}>{t(hr)}</a></>}
        imgs={[['assets/img/pages/franchise-45.webp', 'Two smiling Sanpeggio’s team members behind the counter'], ['assets/img/toss-shirt.webp', 'A pizza maker tossing dough']]}
        badge={['apply', 'Apply now', 'HAND-TOSSED • HAPPINESS IS HANDMADE • WORK WITH US • ']} short />
      <section className="s-form" id="apply">
        <div className="wrap form-grid">
          <div className="form-side rv">
            <p className="kicker">{t('Careers')}</p>
            <Jump as="h2">{t('Toss dough. *Make friends.*')}</Jump>
            <p>{t(`Also email us at [${hr}](mailto:${hr}).`)}</p>
            <img className="form-pie" src="/assets/img/favs/veggie.webp?v=9" alt="" aria-hidden="true" loading="lazy" />
          </div>
          <FormBlock id="job-form" form="jobs" dest={hr} title="Apply *here.*" fields={[
            field('Name', 'name', 'text', true), field('Email', 'email', 'email'), field('Phone', 'phone', 'tel'), field('Location', 'location', 'select', true, names, false, 'Choose Location'),
            field('Cover Letter', 'cover', 'textarea', true, undefined, true), field('Resumé', 'resume', 'file', false, undefined, true)]} />
        </div>
      </section>
    </Shell>
  );
}
