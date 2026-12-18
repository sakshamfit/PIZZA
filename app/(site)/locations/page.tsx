import Shell from '@/components/site/Shell';
import { PageHero } from '@/components/site/bits';
import { Stores } from '@/components/site/Widgets';
import { t } from '@/lib/site/texts';
import { ORDER } from '@/lib/site/links';
import { pageData, pageMeta } from '@/lib/site/page';

export const revalidate = 10;
const SLUG = 'locations';
export const generateMetadata = () => pageMeta(SLUG, 'Locations | Sanpeggio’s Pizza', 'Seven Sanpeggio’s Pizza stores: Valleydale, Trussville, Chelsea, Five Points South, Highway 150, Highway 280 and Pelham.');

export default async function Locations() {
  const site = await pageData(SLUG);
  return (
    <Shell slug={SLUG} site={site}>
      <PageHero rows="Locations" kicker="Seven neighborhood kitchens" h1="Find your *Sanpeggio’s.*"
        lede="Seven stores across the Birmingham area. Point at a store to find it on the map, then order, cater or get directions."
        pills={<><a className="pill pill-cream" href="#stores">{t('See all stores')} <b></b></a><a className="pill pill-line" href={ORDER} rel="noopener">{t('Order now')}</a></>}
        imgs={[['assets/img/pages/facade-banner.webp', 'A Sanpeggio’s Pizza restaurant building'], ['assets/img/pages/franchise-banner.webp', 'A Sanpeggio’s Pizza storefront']]}
        badge={['stores', 'See all stores', 'VALLEYDALE • TRUSSVILLE • CHELSEA • FIVE POINTS • HWY 150 • HWY 280 • PELHAM • ']} short />
      <section className="s-locs" id="stores">
        <Stores locs={site.locs} />
      </section>
    </Shell>
  );
}
