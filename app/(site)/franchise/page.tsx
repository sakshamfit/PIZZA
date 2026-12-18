import Shell from '@/components/site/Shell';
import { SecHead, field } from '@/components/site/bits';
import { Count } from '@/components/site/Story';
import { FMap, WhyBoxes, Register } from '@/components/site/Franchise';
import { Jump } from '@/lib/site/markup';
import { t, img } from '@/lib/site/texts';
import { pageData, pageMeta } from '@/lib/site/page';

export const revalidate = 10;
const SLUG = 'franchise';
export const generateMetadata = () => pageMeta(SLUG, 'Franchise Opportunities | Sanpeggio’s Pizza', 'Join Sanpeggio’s family: 25 years of proven craft, a neighborhood-first model and full operational support.');

const WHY: [string, string][] = [['Proven craft', '25 years of recipes, process, and product standards.'], ['Neighborhood-first model', 'We focus on take-home and delivery so our businesses fit local rhythms.'],
  ['Operational support', 'Comprehensive training, supply-chain guidance, and marketing templates to help you open and grow.'], ['Brand that matters', 'A simple, heartfelt proposition customers trust.']];
const LOOK = ['Local operators who value craft and community.', 'Business partners committed to quality and service.', 'Financial readiness and local market understanding.'];

export default async function Franchise() {
  const site = await pageData(SLUG), fr = site.contact.fr;
  return (
    <Shell slug={SLUG} site={site} mode="solid">
      <section className="fh" id="top" aria-label="Franchise with Sanpeggio’s">
        <div className="wrap fh-grid">
          <div className="fh-copy">
            <p className="kicker">{t('Join Sanpeggio’s family')}</p>
            <Jump as="h1">{t('Seven stores. *Your city next?*')}</Jump>
            <p className="lede">{t('Sanpeggio’s began as one neighborhood kitchen and grew because people love real food, made by real hands. If you share that belief, there is a place for you at our table.')}</p>
            <div className="fh-nums"><p><Count to={25} /><span>{t('years of craft')}</span></p><p><Count to={7} /><span>{t('stores')}</span></p><p><Count to={1} /><span>{t('family')}</span></p></div>
            <p className="pills"><a className="pill pill-red" href="#register">{t('Drop your pin')} <b></b></a><a className="pill pill-ink" href="#why">{t('Why franchise with us')}</a></p>
          </div>
          <FMap locs={site.locs} />
        </div>
      </section>

      <section className="fwhy" id="why">
        <div className="wrap">
          <SecHead kicker="Why franchise with us" h2="Happiness is *handmade.*" note="Four reasons, four boxes. Tap one to open it." />
          <WhyBoxes items={WHY.map(([a, b], i) => ({ title: a, line: b, box: t(a), label: t(`0${i + 1} · ${a}`) }))} first={t(`**01 · ${WHY[0][0]}.** ${WHY[0][1]}`, <><b>01 · {WHY[0][0]}.</b> {WHY[0][1]}</>)} />
        </div>
      </section>

      <section className="s-look">
        <div className="wrap look-grid">
          <figure className="look-img rv" data-tilt=""><img className="rise" src={img('assets/img/pages/facade-banner.webp')} alt="A Sanpeggio’s restaurant building" loading="lazy" /></figure>
          <div><SecHead kicker="What we look for" h2="Partners who *care.*" /><ul className="ticks">{LOOK.map(l => <li className="tick rv" key={l}><span className="tick-box" aria-hidden="true"></span>{t(l)}</li>)}</ul></div>
        </div>
      </section>

      <section className="s-form" id="register">
        <Register locs={site.locs} dest={fr}
          side={<><p className="kicker">{t('Franchising')}</p><Jump as="h2">{t('Let’s talk about *your market.*')}</Jump><p>{t(`Type your city and watch your pin drop. Or write to us at [${fr}](mailto:${fr}).`)}</p></>}
          title={<Jump as="h2">{t('Register *an interest.*')}</Jump>} sub={<a href={`mailto:${fr}`}>{t(fr)}</a>} button={t('Submit')}
          fields={[field('Name', 'name', 'text', true), field('Email', 'email', 'email', true), field('Phone', 'phone', 'tel', true), field('City / Market', 'market', 'text', true),
            field('Short note about experience', 'note', 'textarea', true, undefined, true)]} />
      </section>
    </Shell>
  );
}
