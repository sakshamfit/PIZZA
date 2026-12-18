// Each store's own stock: what it sells, what is sold out and until when, how many are left today, and its own prices.
// One document per store (stock-<store>), one row per thing: a dish ('dish:<key>'), a topping ('top:<key>') or an answer
// in a shared option group ('opt:<group>:<answer>'). A thing with no row is sold as usual. Read by the site, the admin and the server.
export type StockRow = {
  ref: string;
  sell?: 'on' | 'off';            // sold at this store or not (beats the dish's own "Only at these stores")
  out?: boolean;                  // sold out here …
  until?: string | null;          // … until the end of this day (YYYY-MM-DD); empty = until someone switches it back
  left?: number | null;           // how many are left on `day`; 0 = sold out for the rest of that day
  day?: string | null;
  prices?: number[];              // this store's own price for each size; -1 = the usual price
};
export type StockDoc = { store: string; rows: StockRow[] };
export type StockMap = Record<string, Record<string, StockRow>>;

export const stockMap = (stock: StockDoc[] | undefined): StockMap =>
  Object.fromEntries((stock || []).filter((s) => s && s.store).map((s) => [s.store, Object.fromEntries((s.rows || []).filter((r) => r && r.ref).map((r) => [r.ref, r]))]));

// the thing a dish, topping or answer is known by in the stock
export const refOf = (x: any): string => (x ? x.ref || (x.k ? 'top:' + x.k : x.id ? 'dish:' + x.id : x.key ? 'dish:' + x.key : '') : '');

export const isOut = (r: StockRow | undefined, today: string) => !!r && ((!!r.out && (!r.until || r.until >= today)) || (r.left != null && r.day === today && r.left <= 0));
export const leftOf = (r: StockRow | undefined, today: string) => (r && r.left != null && r.day === today ? Math.max(0, r.left) : null);
export const priceAt = (r: StockRow | undefined, i: number) => (r && Array.isArray(r.prices) && r.prices[i] != null && r.prices[i] >= 0 ? +r.prices[i] : null);

// sold here? A row's on / off wins; otherwise the dish's own list of stores (empty = every store)
export const soldAt = (r: StockRow | undefined, only: string[] | undefined, store: string) => (r && r.sell === 'off' ? false : r && r.sell === 'on' ? true : !only || !only.length || only.includes(store));
