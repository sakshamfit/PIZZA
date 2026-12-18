import Shell from '@/components/site/Shell';
import { Teaser } from '@/components/site/bits';
import { MenuWheel, MenuTabs, PizzaLineup, SceneFx, PickButton, type PieData } from '@/components/site/Menu';
import { Jump } from '@/lib/site/markup';
import { t, tp, img } from '@/lib/site/texts';
import { money, priceVariants } from '@/lib/site/model';
import { pageData, pageMeta } from '@/lib/site/page';

export const revalidate = 10;
const SLUG = 'menu';
export const generateMetadata = () => pageMeta(SLUG, 'MENU | Sanpeggio’s Pizza | Pizza, Wings, Pasta & More', 'Homestyle pizza, neighborhood favorites, pastas, calzones, salads, subs, wings, breads and desserts.');
const abs = (u: string) => (u.startsWith('assets/') ? '/' + u : u);
const pad = (n: number) => String(n).padStart(2, '0');

export default async function Menu() {
  const site = await pageData(SLUG);
  const pies: PieData[] = ([['Specialty', site.specialty], ['Gourmet', site.gourmet]] as const).flatMap(([g, l]) => l.map(p => ({ n: p.n, d: p.d, x: p.x ? parseFloat(p.x.replace('+$', '')) : 0, g, img: abs(p.img), shown: img(p.img) })));
  const sizes = [...site.sizes.map((s, i) => [s.inches, s.name, site.house[i]] as [string, string, number]), ...site.cauli];
  const thin = site.crusts.filter(c => c.key === 'thin' && c.note).map(c => `${c.name} crust ${c.note}.`).join(' ');
  const note = `One price, any pie. Extra cheese: ${site.sizes.map(s => `${s.name} ${money(s.cheese)}`).join(' · ')}. ${thin}`;
  const scenes = site.lists.filter(l => l.key !== 'extras');
  const extras = site.lists.find(l => l.key === 'extras');
  const tabs: [string, string][] = [['build-teaser', 'Build Your Own'], ['m-pies', site.fav], ...scenes.map(l => [`m-${l.key}`, l.title] as [string, string])];

  return (
    <Shell slug={SLUG} site={site}>
      <MenuWheel wheel={site.wheel} dish={img('assets/img/pizza.webp')}
        kick={t('Homestyle pizza since 2000')} title={<Jump as="h1" className="mw-title">{t('Our *menu.*')}</Jump>}
        desc={t('Hand-tossed, authentic New York-style crust, homemade tomato sauce, high-quality meats, a medley of melty cheeses and locally sourced veggies.')}
        spin={t('Spin the wheel')} go={t('See every pizza')} />
      <MenuTabs tabs={tabs} />
      <Teaser site={site} tone="paper" />
      <PizzaLineup pies={pies} sizes={sizes} specialty={site.specialty.length} gourmet={site.gourmet.length} watch={t('Watch it build')} addLabel={t('Add to my picks')} note={note} />

      {scenes.map((l, n) => {
        const num = n + 4, [src, tone, alt] = site.sceneOf(l.key, l.title, num);
        let k = 0;
        return (
          <section className={`msc msc-${tone}${num % 2 ? ' msc-flip' : ''}`} id={`m-${l.key}`} data-scene="" key={l.key}>
            <div className="wrap msc-grid">
              <div className="msc-copy">
                <p className="kicker">{tp(`${pad(num)} / ${site.total} · ${l.title}`)}</p>
                <Jump as="h2">{tp(l.title)}</Jump>
                <p className="msc-desc">{l.line}</p>
                <ul className="dcards" data-nofade="">
                  {l.rows.flatMap(([name, price], r) => priceVariants(price).map(([sub, shown, val], v) => (
                    <li className="dcard" style={{ '--k': k++ } as React.CSSProperties} key={`${r}-${v}`}>
                      <span className="dc-name">{name}{sub ? <small>{sub}</small> : null}</span><b className="dc-price">{shown}</b>
                      <PickButton n={name + (sub ? ` · ${sub}` : '')} p={val} i={src} label={`Add ${name}${sub ? ' ' + sub : ''} to my picks`} />
                    </li>
                  )))}
                </ul>
                {l.key === 'breads' && extras ? (
                  <div className="msc-extras"><p className="kicker">{t('Extras · 2 oz each')}</p>
                    <div className="xchips">{extras.rows.map(([xn, xp]) => <span className="xchip" key={xn}>{xn} <b>{xp}</b><PickButton n={xn} p={parseFloat(xp.slice(1))} i={src} label={`Add ${xn} to my picks`} /></span>)}</div></div>
                ) : null}
                {l.note ? <p className="mnote">{tp(l.note)}</p> : null}
              </div>
              <div className="msc-art"><button type="button" className="msc-dish" aria-label={`Spin the ${l.title.toLowerCase()} photo`}><img src={img(src)} alt={alt} loading="lazy" draggable={false} /></button><span className="msc-tip" aria-hidden="true">Drag to spin</span></div>
            </div>
            {site.bands[l.key] ? <div className="msc-band" aria-hidden="true"><div className="msc-band-in">{(site.bands[l.key] + ' ').repeat(6)}</div></div> : null}
          </section>
        );
      })}
      <SceneFx />
    </Shell>
  );
}
