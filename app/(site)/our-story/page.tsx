import Shell from '@/components/site/Shell';
import { PageHero, SecHead } from '@/components/site/bits';
import { Scrub, Count, Stack } from '@/components/site/Story';
import { Jump } from '@/lib/site/markup';
import { t, ts, img } from '@/lib/site/texts';
import { pageData, pageMeta } from '@/lib/site/page';

export const revalidate = 10;
const SLUG = 'our-story';
export const generateMetadata = () => pageMeta(SLUG, 'Our Story | Sanpeggio’s Pizza | Handmade is Happiness', 'In 2000, brothers Pat and Mike Sanford and their friend Tim Pegg opened one small pizzeria in Chelsea, Alabama. Today: seven neighborhood locations.');

const TEAM = [['team-1', 'Amareshwari K', 'Chief Executive Officer'], ['team-2', 'Sravan Kumar', 'Chief Data Officer / Chief Technology Officer'],
  ['team-3', 'Angela Ortino', 'Training / Quality Control Director'], ['team-4', 'Tushar Kalawatia', 'Branding Director']];
const CHAPTERS = [
  ['Honest Craft', 'From the first day, we kept one promise: every pie would be made by hand. Dough is hand-tossed every morning. Sauce is simmered from recipes tested at the stove. Toppings are chosen for flavour and integrity. We never trade speed for care. That is how a simple pie becomes a memory.', 'assets/img/pages/story-branding.webp', 'A Sanpeggio’s team member holding up a slice with a long cheese pull', 'red'],
  ['The Neighborhood', 'Sanpeggio’s is not a faceless chain. We are your neighbors. We are the people who deliver your dinner, who remember your order, and who are proud to serve the community that raised us. Across seven locations, we focus on serving our neighborhoods well.', 'assets/img/pages/facade-banner.webp', 'A Sanpeggio’s Pizza restaurant building', 'green'],
  ['The promise', 'We make what matters: food that feels familiar yet special, made fresh daily, served with warmth, and always dependable. Happiness is handmade. That is the promise we bake into every pizza.', 'assets/img/toss-shirt.webp', 'A pizza maker in a Happiness is Handmade shirt tossing dough', 'cream'],
  ['Founders note', 'Pat, Mike, and Tim built this place from hunger and heart. Today, their belief guides us: make honest food, treat people well, and never stop caring about how a meal is made.', 'assets/img/pages/story-bg.webp', 'A newspaper clipping showing the founders Pat Sanford, Tim Pegg and Mike Sanford', 'ink'],
];
const INTRO = 'The story of Sanpeggio’s begins with a craving for something real. In 2000, brothers Pat and Mike Sanford and their friend Tim Pegg could not find the homestyle pizzas they missed. So they made it themselves. What started as one small pizzeria in Chelsea, Alabama, grew from a kitchen table idea into a neighborhood tradition.';

export default async function OurStory() {
  const site = await pageData(SLUG);
  return (
    <Shell slug={SLUG} site={site}>
      <PageHero rows="Our story" kicker="Our story · Chelsea, Alabama" h1="Born in Chelsea. *Baked for neighbors.*"
        lede="What started as one small pizzeria in Chelsea, Alabama, grew from a kitchen table idea into a neighborhood tradition."
        pills={<><a className="pill pill-cream" href="#begin">{t('Read the story')} <b></b></a><a className="pill pill-line" href="#team">{t('Meet the team')}</a></>}
        imgs={[['assets/img/pages/story-chelsea.webp', 'An illustrated map of Chelsea, Alabama with the first Sanpeggio’s building'], ['assets/img/pages/story-bg.webp', 'A newspaper clipping about Sanpeggio’s adding a fourth site']]}
        badge={['begin', 'Read the story', 'HAPPINESS IS HANDMADE • SINCE 2000 • CHELSEA, AL • ']} />

      <section className="s-intro" id="begin">
        <div className="wrap">
          <p className="kicker rv">{t('Where it began')}</p>
          <Scrub text={ts(INTRO)} />
        </div>
      </section>

      <section className="s-nums">
        <div className="wrap nums">
          <div className="num rv" data-tilt=""><Count to={2000} plain /><span>{t('The first pizzeria opens in Chelsea, Alabama')}</span></div>
          <div className="num rv" data-tilt=""><Count to={3} /><span>{t('Pat, Mike and Tim, who could not find the pizza they missed')}</span></div>
          <div className="num rv" data-tilt=""><Count to={7} /><span>{t('Neighborhood locations today')}</span></div>
          <div className="num rv" data-tilt=""><Count to={25} /><span>{t('Years of hand-tossed dough')}</span></div>
        </div>
      </section>

      <section className="s-chapters">
        <div className="wrap">
          <SecHead kicker="What we stand for" h2="Made by hand, *every single day.*" />
          <Stack>
            {CHAPTERS.map(([title, p, src, alt, tone], i) => (
              <article className={`chap chap-${tone}`} style={{ '--i': i } as React.CSSProperties} key={i}>
                <div className="chap-copy"><b>0{i + 1}</b><Jump as="h2">{t(title)}</Jump><p>{t(p)}</p></div>
                <figure className="chap-img"><img src={img(src)} alt={alt} loading="lazy" /></figure>
              </article>
            ))}
          </Stack>
        </div>
      </section>

      <section className="s-team" id="team">
        <div className="wrap">
          <SecHead kicker="Our team" h2="The people behind *every pie.*" />
          <ul className="team">
            {TEAM.map(([pic, n, role]) => (
              <li className="tcard rv" data-tilt="" key={pic}>
                <figure><img src={img(`assets/img/pages/${pic}.webp?v=44`)} alt={n} loading="lazy" /></figure>
                <div><Jump as="h3" data-jump="">{t(n)}</Jump><p>{t(role)}</p></div>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </Shell>
  );
}
