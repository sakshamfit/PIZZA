import Shell from '@/components/site/Shell';
import { SecHead } from '@/components/site/bits';
import Builder from '@/components/site/Builder';
import { Jump } from '@/lib/site/markup';
import { t, img } from '@/lib/site/texts';
import { money } from '@/lib/site/model';
import { pageData, pageMeta } from '@/lib/site/page';

export const revalidate = 10;
const SLUG = 'build';
export const generateMetadata = () => pageMeta(SLUG, 'Build Your Own Pizza | Sanpeggio’s Pizza', 'Build your own Sanpeggio’s pizza: 4 sizes, 3 crusts and 20 toppings on hand-tossed New York-style dough.');

export default async function Build() {
  const site = await pageData(SLUG);
  const from = money(Math.min(...site.tiers.map(x => x.value)));
  return (
    <Shell slug={SLUG} site={site} mode="solid">
      <section className="m-build bd" id="top">
        <div className="wrap bd-head">
          <nav className="crumbs" aria-label="Breadcrumb"><a href="/menu">Menu</a><span aria-hidden="true">/</span><span aria-current="page">Build Your Own</span></nav>
          <Jump as="h1">{t('Build *your own.*')}</Jump>
          <p className="lede">{t('Hand-tossed New York-style crust, homemade sauce and melty cheese. Pick a size and a crust, then pile it on.')}</p>
        </div>
        <Builder sizes={site.sizes} crusts={site.crusts} rules={site.crustRules} tops={site.tops} pie={img('assets/img/cheese-pie.webp')}
          steps={[t('1 · Choose your size'), t('2 · Choose your crust'), t('3 · Choose your toppings')]} />
      </section>

      <section className="bd-more">
        <div className="wrap">
          <SecHead kicker="Not sure yet?" h2="Or pick a *favourite.*" />
          <div className="bd-links">
            <a className="bd-link rv" href="/menu#m-pies"><img src="/assets/img/favs/supreme.webp?v=9" alt="" loading="lazy" /><span><b>Specialty &amp; gourmet</b>{site.specialty.length + site.gourmet.length} house pizzas, one price per size</span><i className="pill pill-red">Menu <b></b></i></a>
            <a className="bd-link rv" href="/catering"><img src="/assets/img/menu/wings.webp" alt="" loading="lazy" /><span><b>Catering</b>Feeding a crowd? Party pizzas from {from}</span><i className="pill pill-red">Catering <b></b></i></a>
            <a className="bd-link rv" href="/offers"><img src="/assets/img/pizza-m.webp" alt="" loading="lazy" /><span><b>This week’s deals</b>Spin the pizza for 50% off and more</span><i className="pill pill-red">Offers <b></b></i></a>
          </div>
        </div>
      </section>
    </Shell>
  );
}
