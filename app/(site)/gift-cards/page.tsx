import Shell from '@/components/site/Shell';
import { PageHero } from '@/components/site/bits';
import { GiftCard } from '@/components/site/Widgets';
import { Jump } from '@/lib/site/markup';
import { t } from '@/lib/site/texts';
import { pageData, pageMeta } from '@/lib/site/page';

export const revalidate = 10;
const SLUG = 'gift-cards';
const BUY = 'https://order.toasttab.com/egiftcards/sanpeggios-pizza-birmingham', BALANCE = 'https://www.toasttab.com/sanpeggios-pizza-birmingham/findcard';
export const generateMetadata = () => pageMeta(SLUG, 'Gift Cards | Sanpeggio’s Pizza', 'Sanpeggio’s gift cards: buy one or check your balance at any of our seven locations.');

export default async function GiftCards() {
  const site = await pageData(SLUG);
  return (
    <Shell slug={SLUG} site={site}>
      <PageHero rows="Gift cards" kicker="Gift cards" h1="Give a little *handmade happiness.*"
        lede="A Sanpeggio’s gift card is good for pizza, wings, pasta and more. Pick one up, or check your balance, at any of our locations."
        pills={<><a className="pill pill-cream" href={BUY} target="_blank" rel="noopener">{t('Buy now')} <b></b></a><a className="pill pill-line" href={BALANCE} target="_blank" rel="noopener">{t('Check balance')}</a></>}
        imgs={[['assets/img/pages/gift-banner.webp', 'A Sanpeggio’s gift card above a pizza'], ['assets/img/favs/hawaiian.webp?v=9', 'A Hawaiian Punch pizza']]}
        badge={['gift', 'See the gift card', 'GIFT CARDS • HAPPINESS IS HANDMADE • ']} short />
      <section className="s-gift" id="gift">
        <div className="wrap gift-grid">
          <div className="gcard-wrap rv">
            <GiftCard>
              <span className="gface gfront"><img src="/assets/img/logo.png" alt="" /><b>{t('Gift card')}</b><i>{t('Happiness is handmade')}</i></span>
              <span className="gface gback"><b>{t('Good at all seven Sanpeggio’s locations')}</b><i>{t('Pizza · Wings · Pasta · Catering')}</i><span className="gstripe"></span></span>
              <span className="gshine" aria-hidden="true"></span>
            </GiftCard>
            <p className="gtip">{t('Move over the card, tap it to flip')}</p>
          </div>
          <div className="gift-copy rv">
            <p className="kicker">{t('Gift cards')}</p>
            <Jump as="h2">{t('The easiest *yes.*')}</Jump>
            <p>{t('Birthdays, thank-yous, game days and “just because”. Buy a card or check its balance at any of our stores.')}</p>
            <p className="pills"><a className="pill pill-red" href={BUY} target="_blank" rel="noopener">{t('Buy now')} <b></b></a><a className="pill pill-ink" href={BALANCE} target="_blank" rel="noopener">{t('Check balance')}</a></p>
          </div>
        </div>
      </section>
    </Shell>
  );
}
