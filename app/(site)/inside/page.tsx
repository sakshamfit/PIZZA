import Shell from '@/components/site/Shell';
import { Teaser, SecHead } from '@/components/site/bits';
import { Count } from '@/components/site/Story';
import { SceneFx, Toppings, Reel } from '@/components/site/Inside';
import { Jump } from '@/lib/site/markup';
import { t, img } from '@/lib/site/texts';
import { pageData, pageMeta } from '@/lib/site/page';

export const revalidate = 10;
const SLUG = 'inside';
export const generateMetadata = () => pageMeta(SLUG, "Inside Sanpeggio's | Happiness is Handmade", 'Hand-tossed dough, patient sauces and honest toppings: how every Sanpeggio’s pie is made, since 2000.');

const CLIPS = [
  { name: '01-dough', label: 'dough', aria: 'A pizza maker tossing dough high into the air', cap: 'Hand-tossed dough, daily.', line: 'Stretched by hand and thrown high, every morning.', short: 'Dough' },
  { name: '02-sauce', label: 'sauce', aria: 'Tomato sauce spread over the pizza base with a ladle', cap: 'Sauces stirred with patience.', line: 'Spread in slow spirals, right to the edge.', short: 'Sauce' },
  { name: '03-cheese', label: 'cheese and toppings', aria: 'Mozzarella and toppings falling onto the sauced base', cap: 'Real ingredients. Real taste.', line: 'A shower of mozzarella, then the toppings.', short: 'Cheese' },
  { name: '04-pull', label: 'built your way', aria: 'A slice lifted from a baked pizza with a long cheese pull', cap: 'Built your way.', line: 'Out of the oven, the way you ordered it.', short: 'Your way' },
];
const FAVS = [
  ['mr-meaty', 'Mr. Meaty', 'Pepperoni, ham, bacon, beef and sausage.'], ['supreme', 'Supreme', 'Pepperoni, beef and sausage, mushrooms, green peppers and onion.'],
  ['veggie', 'Very Veggie', 'Mushroom, onions, green peppers, black olives and tomatoes.'], ['tikka', 'Chicken Tikka Masala', 'Signature tikka masala sauce, tikka masala chicken, red onions, jalapeños and arugula.'],
  ['hawaiian', 'Hawaiian Punch', 'A melted medley of cheeses and sauce, topped with ham and pineapple.'], ['meatballs', 'Chef’s Meatballs', 'Our pizza chef Dan’s favorite, with meatballs, spinach, mushrooms and red onions.'],
];

export default async function Inside() {
  const site = await pageData(SLUG);
  const row = 'Sanpeggio’s  '.repeat(8);
  return (
    <Shell slug="" site={site} mode="inside" tilt={9}>
      {/* hero: a pinned scene driven by scroll */}
      <section className="hero" id="top" aria-label="Sanpeggio's Pizza">
        <div className="stage" id="stage">
          <h1 className="sr">Sanpeggio&apos;s Pizza. Happiness is handmade.</h1>
          <div className="rows" aria-hidden="true">
            <div className="row fill">{row}</div><div className="row line">{row}</div><div className="row fill">{row}</div><div className="row line">{row}</div><div className="row fill">{row}</div>
          </div>
          <div className="hero-pizza" id="pizza"><picture><source media="(max-width: 759px)" srcSet="/assets/img/pizza-m.webp" /><img src={img('assets/img/pizza.webp')} alt="" width={1300} height={1301} decoding="async" /></picture></div>
          <div className="shout" id="shout" aria-hidden="true"><div className="sh-l"><span>Happiness</span><span>is</span></div><div className="sh-r"><span>Hand</span><span>made</span></div></div>
          <div className="tops tops-back" id="tops-back" aria-hidden="true"></div>

          <div className="panel" id="story">
            <div className="panel-top"><span>{t('Our story')}</span><i></i><span className="hint">{t('Scroll')}</span></div>
            <div className="panel-copy" id="panel-copy">
              <p className="kicker">{t('Our story')}</p>
              <Jump as="h2">{t('25 years of handcrafting happiness.')}</Jump>
              <p>{t('For 25 years, we have been hand-tossing dough, simmering sauces, and choosing honest ingredients to bring warm, neighborhood pizza to your table.')}</p>
              <a className="pill pill-red" href="#make">{t('See how we make it')} <b></b></a>
            </div>
          </div>

          <div className="lady" id="lady"><picture><source media="(max-width: 759px)" srcSet="/assets/img/lady-m.webp?v=44" /><img src={img('assets/img/lady.webp?v=44')} alt="A woman in red sunglasses and a black shirt holding out an oversized pepperoni pizza" data-pizza="0.4945,0.7790,0.4427,0.1581,0.7" decoding="async" /></picture></div>
          <Toppings />

          <div className="hero-copy" id="hero-copy">
            <p className="kicker">{t('25 years of handcrafting happiness')}</p>
            <div className="pills"><a className="pill pill-cream" href="#make">{t("Explore how it's made")}</a><a className="pill pill-line" href="#order">{t('Order now')}</a></div>
          </div>
        </div>
      </section>

      <div className="ticker" aria-hidden="true"><div className="ticker-in">{Array.from({ length: 12 }, (_, i) => <Jump as="span" key={i}>Happiness is handmade</Jump>)}</div></div>

      <section className="make" id="make">
        <div className="wrap">
          <SecHead kicker="How we make it" h2="Built by hand, *every single pie.*" />
          <Reel clips={CLIPS.map(c => ({ ...c, cap: t(c.cap), line: t(c.line) }))} customize={t('Customize your pie')}
            hintD={t('Drag across a video to scrub, hold it for slow motion.')} hintM={t('Swipe across a video to scrub, hold it for slow motion.')} />
        </div>
      </section>

      <Teaser site={site} tone="cream" />

      <section className="why" id="why">
        <div className="roller" id="roller" aria-hidden="true"><img src="/assets/img/pizza-m.webp" alt="" loading="lazy" width={760} height={761} /></div>
        <div className="wrap why-grid">
          <div className="why-copy rv">
            <p className="kicker">{t("Why Sanpeggio's")}</p>
            <Jump as="h2">{t("Made like it's going to *our own family dinner.*")}</Jump>
            <p>{t('We start with what matters: fresh dough, thoughtful sauces, and toppings chosen for flavour and honest quality. Every pizza is made to order, and every order is prepared like it were going to our own family dinner. That care shows up in the crust, in the cheese pull, and in the smiles that come with every delivery.')}</p>
            <a className="pill pill-cream" href="#favorites">{t('See the favorites')} <b></b></a>
          </div>
          <div className="why-art">
            <figure className="card photo rv" data-tilt=""><img className="rise" src={img('assets/img/toss-shirt.webp')} alt="A Sanpeggio's pizza maker tossing dough high in the kitchen" loading="lazy" width={1100} height={1375} /></figure>
            <div className="card stat rv" data-tilt=""><Count to={25} ms={1300} /><span>{t('years of hand-tossed, neighborhood pizza')}</span></div>
            <figure className="card photo wide rv" data-tilt=""><img className="rise" src={img('assets/img/store.webp')} alt="A Sanpeggio's Pizza restaurant front" loading="lazy" width={1600} height={1160} /></figure>
          </div>
        </div>
      </section>

      <section className="favs" id="favorites">
        <div className="wrap">
          <SecHead kicker="Neighborhood favorites" h2="Can’t decide? *Try a favorite.*" />
          <ul className="fav-list" id="fav-list">
            {FAVS.map(([k, n, d], i) => (
              <li className="rv" key={k}><a href="/menu#m-specialty" data-pizza={k}><b>0{i + 1}</b><Jump as="h3">{t(n)}</Jump><p>{t(d)}</p><img className="fav-thumb" src={img(`assets/img/favs/${k}.webp?v=44`)} alt="" loading="lazy" width={600} height={600} /><i></i></a></li>
            ))}
          </ul>
          <p className="center rv"><a className="pill pill-red" href="/menu">{t('See the full menu')} <b></b></a></p>
        </div>
        <div className="fav-disc" id="fav-disc" aria-hidden="true"><div className="fd-spin"><img className="fd-a" alt="" /><img className="fd-b" alt="" /></div><span className="fd-name"></span></div>
      </section>

      <section className="loved" id="loved">
        <div className="wrap loved-grid">
          <SecHead kicker="Reviews" h2="Loved across *the neighborhood.*" />
          <figure className="card quote rv" data-tilt="">
            <Jump as="div" className="stars" aria-label="5 out of 5 stars">★★★★★</Jump>
            <blockquote>{t('The pizza was the best I’d ever had. The sauce was smooth, and they were very generous with the toppings. It was prepared fast and the staff were pleasant and helpful. Overall I think this is the best pizza experience I’ve had in years, and will definitely be coming back.')}</blockquote>
            <figcaption>{t('Gail Sanchez')}</figcaption>
          </figure>
          <figure className="card photo rv" data-tilt=""><img className="rise" src={img('assets/img/pie-red.webp')} alt="A slice being lifted from a pepperoni pizza" loading="lazy" width={1600} height={900} /></figure>
        </div>
      </section>
      <SceneFx />
    </Shell>
  );
}
