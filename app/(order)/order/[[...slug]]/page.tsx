// Every address of the ordering app: /order, /order/deals, /order/bag, /order/checkout, /order/menu/wings,
// /order/confirmed/1042, /order/track/1042 … Cached at the edge and refreshed from the CMS every 10 seconds;
// the visitor's own bag, store and orders fill in in the browser.
import { content } from '@/lib/cms/store';
import OrderApp from '@/components/order/OrderApp';

export const revalidate = 10;
export const dynamicParams = true;
// the main screens are built ahead; any other address is built on its first visit and then cached the same way
export function generateStaticParams() {
  return [[], ['deals'], ['bag'], ['checkout'], ['orders'], ['more'], ['build'], ['search'], ['account']].map(slug => ({ slug }));
}

export default async function OrderPage({ params }: { params: Promise<{ slug?: string[] }> }) {
  const { slug } = await params;
  const cms = await content();
  return <OrderApp cms={cms} path={'/order' + (slug && slug.length ? '/' + slug.map(encodeURIComponent).join('/') : '')} />;
}
