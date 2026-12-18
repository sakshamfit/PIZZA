import Shell from '@/components/site/Shell';
import { SecHead } from '@/components/site/bits';
import { SpinSection, ScratchCard, CodeButton } from '@/components/site/Offers';
import { Jump } from '@/lib/site/markup';
import { t, img } from '@/lib/site/texts';
import { ad } from '@/lib/site/model';
import { ORDER, APP } from '@/lib/site/links';
import { pageData, pageMeta } from '@/lib/site/page';

export const revalidate = 10;
const SLUG = 'offers';
export const generateMetadata = () => pageMeta(SLUG, 'Pizza, Wings & Pasta Deals | Sanpeggio’s Pizza', 'Sanpeggio’s offers: save $19 on family night, 2 large pizzas at $12 each, 50% off the 2nd pizza, wings or pasta, free delivery over $40 and free breadsticks.');
const abs = (u: string) => (u.startsWith('assets/') ? '/' + u : u);

export default async function Offers() {
  const site = await pageData(SLUG), deals = site.deals, rows = 'Offers '.repeat(8);
  return (
    <Shell slug={SLUG} site={site}>
      <section className="spin" id="top" aria-label="Spin for a deal">
        <div className="spin-rows" aria-hidden="true"><div>{rows}</div><div className="o">{rows}</div><div>{rows}</div><div className="o">{rows}</div></div>
        <SpinSection deals={deals} labels={deals.map(d => d.label)} pie={img('assets/img/pizza.webp')}
          spinIt={t('Spin it')} seeAll={t('See every deal')} sideKick={t('The slices')}
          copy={<>
            <p className="kicker">{t(`This week · ${deals.length} deals`)}</p>
            <Jump as="h1">{t('Spin for *a deal.*')}</Jump>
            <p className="lede">{t('Flick the pizza or press spin. Wherever it stops, that slice is yours to save.')}</p>
          </>} />
      </section>

      <section className="s-ads" id="ads">
        <div className="wrap">
          <SecHead kicker="All offers" h2="This week at *Sanpeggio’s.*" note="The offers from our ads. Codes work on website and app orders; one code per order." />
          <ul className="ads">
            {site.ads.map((a, i) => (
              <li className="rv" key={i}>
                <a href={a.cta === 'Find a store' ? '/locations' : APP.deals}>
                  <img src={abs(ad(a.img, '-s'))} srcSet={`${abs(ad(a.img, '-s'))} 360w, ${abs(ad(a.img, ''))} 720w`} sizes="(max-width: 599px) 46vw, 300px" alt={a.caption} width={360} height={450} loading="lazy" />
                  <span>{a.caption}</span><b>{a.cta} →</b>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="s-offers" id="deals">
        <div className="wrap">
          <SecHead kicker="Every deal this week" h2="Scratch, reveal, *save.*" note="Scratch with your mouse or finger. Prefer to skip it? Press the card and it opens." />
          <div className="offers">
            {deals.map(d => (
              <ScratchCard tone={d.tone} id={`o-${d.key}`} key={d.key}>
                <p className="offer-big"><strong>{d.big}</strong><span>{d.small}</span></p><Jump as="h2">{d.title}</Jump><p>{d.line}</p>
                {d.codes.length ? <div className="codes">{d.codes.map(([n, c]) => <CodeButton key={c} name={n} code={c} />)}</div> : null}
                <p className="offer-fine">Valid on website orders only. T&amp;C apply.</p>
                <a className={'pill ' + (['red', 'green', 'ink'].includes(d.tone) ? 'pill-cream' : 'pill-red')} href={ORDER} rel="noopener">Order now <b></b></a>
              </ScratchCard>
            ))}
          </div>
        </div>
      </section>
    </Shell>
  );
}
