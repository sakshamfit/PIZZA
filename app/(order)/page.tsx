// The home address opens the menu of the ordering app (as it does today). Cached at the edge and refreshed from the CMS every 10 seconds.
import { content } from '@/lib/cms/store';
import OrderApp from '@/components/order/OrderApp';

export const revalidate = 10;

export default async function Home() {
  const cms = await content();
  return <OrderApp cms={cms} path="/order" />;
}
