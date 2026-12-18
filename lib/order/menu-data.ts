/* Sanpeggio's ordering app: menu, stores and deals. Prices from the current sanpeggiopizza.com menu.
   Sample values (to be replaced by the store system): prep times, opening hours, delivery fee, tax rate, reward rules. */
import { normalDeal, PIZZA_KEYS } from '@/lib/cms/deal';
import { makeRule } from './deal-rules';
import { stockMap, refOf, isOut, leftOf, priceAt, soldAt, type StockMap } from '@/lib/cms/stock';

// createMenu(cms): the built-in menu with the owner's CMS content applied (the same on the server and in the browser)
export function createMenu(cms?: any): any {
  const T = (k, n, byo = true) => ({ k, n, byo });
  const tops = [T('pepperoni', 'Pepperoni'), T('sausage', 'Sausage'), T('beef', 'Beef'), T('ham', 'Ham'), T('bacon', 'Bacon'), T('chicken', 'Chicken'),
    T('meatballs', 'Meatballs'), T('mushrooms', 'Mushrooms'), T('onions', 'Onions'), T('red-onions', 'Red onions'), T('white-onions', 'White onions'), T('green-peppers', 'Green peppers'), T('black-olives', 'Black olives'),
    T('green-olives', 'Green olives'), T('sun-dried-tomatoes', 'Sun-dried tomatoes'), T('spinach', 'Spinach'), T('pineapple', 'Pineapple'),
    T('jalapenos', 'Jalapeños'), T('banana-peppers', 'Banana peppers'), T('hot-peppers', 'Hot peppers'), T('tomatoes', 'Tomatoes', false)];
  const sizes = [{ in: '7”', n: 'Small' }, { in: '12”', n: 'Medium' }, { in: '14”', n: 'Large' }, { in: '16”', n: 'X-Large' }];
  const house = [10.99, 17.99, 20.99, 23.99];
  const P = (id, n, d, img, tops, o: any = {}) => ({ id, cat: 'pizza', kind: 'pizza', n, d, img, tops, prices: house.map(p => +(p + (o.plus || 0)).toFixed(2)), ...o });
  const S = (id, cat, sec, n, d, img, groups, o: any = {}) => ({ id, cat, sec, kind: 'simple', n, d, img, groups, ...o });
  const one = p => [{ k: 'size', n: 'Size', one: true, ch: [{ n: 'Regular', p }] }];
  const flavours = { k: 'flav', n: 'Flavour', one: true, ch: ['Mild Buffalo', 'Hot Buffalo', 'Parmesan Garlic', 'Lemon Pepper', 'Mango Habanero'].map(n => ({ n })) };
  const dress = { k: 'dress', n: 'Dressing', one: true, ch: [{ n: 'Ranch' }, { n: 'Greek' }] };
  const saladAdd = { k: 'add', n: 'Add to it', ch: [{ n: 'Chicken', p: [2.49, 2.99] }, { n: 'Extra feta', p: [1.00, 1.75] }, { n: 'Extra dressing', p: [.75, .75] }] };
  // max: 1 = pick one or none (a pasta takes one meat at most)
  const pastaAdd = { k: 'add', n: 'Add meat', max: 1, ch: [{ n: 'Meatball', p: 3.99 }, { n: 'Chicken', p: 4.49 }] };
  const pastaBread = { k: 'bread', n: 'Additional garlic bread', ch: [{ n: 'Extra garlic bread', p: 1.99 }] };
  const calSauce = { k: 'sauce', n: 'Additional sauce', ch: [{ n: 'Extra homemade sauce', p: .75 }] };
  const soda = { k: 'flav', n: 'Drink', one: true, ch: ['Coca-Cola', 'Diet Coke', 'Coca-Cola Zero Sugar', 'Sprite', 'Pibb Extra', 'Minute Maid Lemonade', 'Dasani Water'].map(n => ({ n })) };
  const subAdd = { k: 'add', n: 'Extras', ch: [{ n: 'Extra cheese', p: 2.00 }] };

  const items: any[] = [
    // pizza: the two classics are build-your-own pizzas with a preset
    { id: 'pepperoni', cat: 'pizza', sec: 'Homestyle Pizza', kind: 'byo', n: 'Pepperoni', d: 'Hand-tossed New York-style crust, homemade sauce, cheese medley and pepperoni.', img: 'pepperoni', preset: ['pepperoni'] },
    { id: 'cheese', cat: 'pizza', sec: 'Homestyle Pizza', kind: 'byo', n: 'Cheese', d: 'Our homemade sauce and a melty cheese medley on hand-tossed dough.', img: 'cheese', preset: [] },
    P('superduper', 'Super-Duper Supreme', 'Pepperoni, mushrooms, green peppers, onions, beef, sausage, black olives, bacon, ham & pineapple.', 'superduper', ['pepperoni', 'mushrooms', 'green-peppers', 'onions', 'beef', 'sausage', 'black-olives', 'bacon', 'ham', 'pineapple'], { sec: 'Specialty Pizzas', plus: 1, tag: '10 toppings' }),
    P('mr-meaty', 'Mr. Meaty', 'Pepperoni, ham, bacon, beef & sausage.', 'mr-meaty', ['pepperoni', 'ham', 'bacon', 'beef', 'sausage'], { sec: 'Specialty Pizzas', tag: '5 meats' }),
    P('supreme', 'Supreme', 'Pepperoni, beef & sausage, mushrooms, green peppers & onion.', 'supreme', ['pepperoni', 'beef', 'sausage', 'mushrooms', 'green-peppers', 'onions'], { sec: 'Specialty Pizzas' }),
    P('veggie', 'Very Veggie', 'Mushroom, onions, green peppers, black olives & tomatoes.', 'veggie', ['mushrooms', 'onions', 'green-peppers', 'black-olives', 'tomatoes'], { sec: 'Specialty Pizzas', tag: 'Meat-free' }),
    P('tikka', 'Chicken Tikka Masala', 'Signature tikka masala sauce, tikka masala chicken, red onions, jalapeños and arugula.', 'tikka', ['chicken', 'onions', 'jalapenos'], { sec: 'Gourmet Pizzas', plus: 2, sauce: 'Tikka masala', tag: 'Spicy' }),
    P('hawaiian', 'Hawaiian Punch', 'A melted medley of cheeses and sauce, topped with ham & pineapple.', 'hawaiian', ['ham', 'pineapple'], { sec: 'Gourmet Pizzas' }),
    P('fajita', 'Fajita Fiesta', 'Cheese medley and sauce topped with fajita chicken, green peppers & onions.', 'fajita', ['chicken', 'green-peppers', 'onions'], { sec: 'Gourmet Pizzas' }),
    P('meatballs', 'Chef’s Meatballs', 'Pizza chef Dan’s favorite, with meatballs, spinach, mushrooms & red onions.', 'meatballs', ['meatballs', 'spinach', 'mushrooms', 'onions'], { sec: 'Gourmet Pizzas' }),
    P('bbq', 'BBQ Chicken', 'Barbecue sauce, cheese medley & chicken.', 'bbq', ['chicken'], { sec: 'Gourmet Pizzas', sauce: 'BBQ' }),
    P('buffalo', 'Buffalo Chicken', 'Mild buffalo sauce, cheese medley & chicken.', 'buffalo', ['chicken'], { sec: 'Gourmet Pizzas', sauce: 'Mild Buffalo' }),
    P('white', 'White', 'Alfredo sauce, cheese medley & garlic.', 'white', [], { sec: 'Gourmet Pizzas', sauce: 'Alfredo' }),
    P('alfredo', 'Spinach & Bacon Alfredo', 'Alfredo sauce, cheese medley, bacon & spinach.', 'alfredo', ['bacon', 'spinach'], { sec: 'Gourmet Pizzas', sauce: 'Alfredo' }),
    P('pesto', 'Pesto', 'Fresh pesto sauce and sun-dried tomatoes, topped with cheese medley.', 'pesto', ['sun-dried-tomatoes'], { sec: 'Gourmet Pizzas', sauce: 'Pesto' }),
    // build your own
    { id: 'byo', cat: 'build', sec: 'Build Your Own', kind: 'byo', n: 'Build Your Own Pizza', d: 'Your size, your crust, your sauce and up to 20 toppings. Half-and-half welcome.', img: 'byo', preset: [] },
    // wings & sides
    S('wings', 'wings', 'Wings', 'Traditional Wings', 'Mild or hot, enough to share. Served with Ranch.', 'wings-mild', [{ k: 'size', n: 'Size', one: true, ch: [{ n: '6 pcs', p: 9.99 }, { n: '12 pcs', p: 19.99 }] }, flavours]),
    S('boneless', 'wings', 'Wings', 'Boneless Wings', 'All the flavour, no bones. Served with Ranch.', 'boneless-mild', [{ k: 'size', n: 'Size', one: true, ch: [{ n: '6 pcs', p: 6.99 }, { n: '12 pcs', p: 12.99 }] }, flavours]),
    S('cheesebread', 'wings', 'Breads', 'Cheese Bread', 'Baked fresh in our ovens, with homemade sauce to dip.', 'breads', [{ k: 'size', n: 'Size', one: true, ch: [{ n: 'Small', p: 8.99 }, { n: 'Large', p: 12.99 }] }]),
    S('breadsticks', 'wings', 'Breads', 'Breadsticks', 'Buttery, garlicky and baked fresh.', 'breadsticks', one(6.99)),
    S('greek', 'wings', 'Salads', 'Greek Salad', 'Crisp greens, fresh veggies and feta with house-made dressing.', 'salad', [{ k: 'size', n: 'Size', one: true, ch: [{ n: 'Small', p: 6.99 }, { n: 'Large', p: 8.99 }] }, dress, saladAdd]),
    S('tossed', 'wings', 'Salads', 'Tossed Salad', 'Crisp greens and fresh veggies with house-made dressing.', 'tossed', [{ k: 'size', n: 'Size', one: true, ch: [{ n: 'Small', p: 6.49 }, { n: 'Large', p: 8.49 }] }, dress, saladAdd]),
    S('dip', 'wings', 'Extras', 'Dip Cup (2 oz)', 'Ranch, marinara, Alfredo, Greek vinaigrette or garlic butter.', 'dip', [{ k: 'flav', n: 'Dip', one: true, ch: ['Ranch', 'Marinara', 'Alfredo', 'Greek vinaigrette', 'Garlic butter'].map(n => ({ n, p: .75 })) }], { small: true }),
    // pasta, calzones, subs
    S('spaghetti', 'pasta', 'Pastas', 'Spaghetti', 'Classic Italian, served with fresh-from-the-oven buttery garlic bread.', 'pasta', [{ k: 'size', n: 'Size', one: true, ch: [{ n: 'Regular', p: 10.99 }] }, pastaAdd, pastaBread]),
    S('alfredo-pasta', 'pasta', 'Pastas', 'Fettuccine Alfredo', 'Creamy Alfredo, served with buttery garlic bread.', 'fettuccine', [{ k: 'size', n: 'Size', one: true, ch: [{ n: 'Regular', p: 10.99 }] }, pastaAdd, pastaBread]),
    S('lasagna', 'pasta', 'Pastas', 'Lasagna', 'Layered and baked, served with buttery garlic bread.', 'lasagna', [{ k: 'size', n: 'Size', one: true, ch: [{ n: 'Regular', p: 11.99 }] }, pastaAdd, pastaBread]),
    S('ziti', 'pasta', 'Pastas', 'Ziti', 'Baked ziti, served with buttery garlic bread.', 'ziti', [{ k: 'size', n: 'Size', one: true, ch: [{ n: 'Regular', p: 10.99 }] }, pastaAdd, pastaBread]),
    S('kids', 'pasta', 'Pastas', 'Kid’s Spaghetti', 'A smaller plate for smaller people.', 'pasta', [...one(6.99), pastaBread]),
    S('cal-supreme', 'pasta', 'Calzones', 'Super Supreme Calzone', 'Folded pizza crust stuffed with cheese and toppings, with homemade sauce to dip.', 'calzone', [...one(11.99), calSauce]),
    S('cal-veggie', 'pasta', 'Calzones', 'Veggie Calzone', 'Stuffed with cheese and veggies, with homemade sauce to dip.', 'cal-veggie', [...one(9.99), calSauce]),
    S('cal-byo', 'pasta', 'Calzones', 'Build Your Own Calzone', 'Cheese inside; add toppings at $1.50 each.', 'calzone', [{ k: 'size', n: 'Size', one: true, ch: [{ n: 'Cheese', p: 7.99 }] }, { k: 'add', n: 'Toppings, $1.50 each', ch: tops.filter(t => t.byo).map(t => ({ n: t.n, p: 1.50 })) }, calSauce]),
    S('sub-italian', 'pasta', 'Subs', 'Italian Sub', 'Fresh bread topped with meats, cheese and veggies.', 'sub', [{ k: 'size', n: 'Size', one: true, ch: [{ n: 'Regular', p: 10.99 }] }, subAdd]),
    S('sub-chicken', 'pasta', 'Subs', 'Chicken Sub', 'Fresh bread, chicken, cheese and veggies.', 'sub-chicken', [{ k: 'size', n: 'Size', one: true, ch: [{ n: 'Regular', p: 10.99 }] }, subAdd]),
    S('sub-meatball', 'pasta', 'Subs', 'Meatball Sub', 'Meatballs, sauce and melted cheese.', 'sub-meatball', [{ k: 'size', n: 'Size', one: true, ch: [{ n: 'Regular', p: 10.99 }] }, subAdd]),
    S('sub-ham', 'pasta', 'Subs', 'Ham & Cheese Sub', 'Fresh bread, ham, cheese and veggies.', 'sub-ham', [{ k: 'size', n: 'Size', one: true, ch: [{ n: 'Regular', p: 10.99 }] }, subAdd]),
    S('sub-veggie', 'pasta', 'Subs', 'Veggie Sub', 'Fresh bread, cheese and crisp veggies.', 'sub-veggie', [{ k: 'size', n: 'Size', one: true, ch: [{ n: 'Regular', p: 8.99 }] }, subAdd]),
    // sweets & drinks
    S('cookie', 'sweets', 'Desserts', '8” Chocolate Chip Cookie', 'Warm, gooey and big enough to share.', 'desserts', one(10.99)),
    S('tiramisu', 'sweets', 'Desserts', 'Tiramisu', 'The Italian classic.', 'tiramisu', one(6.99)),
    S('limoncello', 'sweets', 'Desserts', 'Limoncello Mascarpone Cake', 'Bright lemon and creamy mascarpone.', 'limoncello', one(6.99)),
    S('two-litre', 'sweets', 'Beverages', '2 Litres Soda', 'For the whole table.', 'drinks', [{ k: 'size', n: 'Size', one: true, ch: [{ n: '2 litres', p: 4.79 }] }, soda]),
    S('bottle', 'sweets', 'Beverages', '20oz Drink', 'Ice-cold.', 'drinks', [{ k: 'size', n: 'Size', one: true, ch: [{ n: '20 oz', p: 3.29 }] }, soda]),
    S('tea', 'sweets', 'Beverages', 'Gold Peak Extra Sweet Tea', '18.5 oz bottle.', 'tea', one(3.29)),
    S('fountain', 'sweets', 'Beverages', 'Fountain Drink 16oz', 'At select locations.', 'drinks', one(3.49)),
  ];

  // the offers running on sanpeggiopizza.com/offers (22 Nov 2026), with the ad pictures from that page (/assets/img/ads)
  const deals: any[] = [
    { id: 'family', ad: 'family', img: 'superduper', price: 34.99, was: 54, title: 'Family night', tag: 'Save $19', line: '1 large specialty + 1 large 1-topping pizza + breadsticks + 2-litre soda. Feeds 4 to 6.',
      parts: [{ n: 'Large specialty pizza', kind: 'spec' }, { n: 'Large pizza', kind: 'top1' }, { n: '2-litre soda', kind: 'soda' }, { n: 'Breadsticks', kind: 'bread' }] },
    { id: 'duo', ad: 'duo', img: 'pepperoni', price: 24.00, title: '2 large 2-topping pizzas', tag: '$12 each', line: 'Get 2 large 2-topping pizzas at just $12 each. Website orders only.',
      parts: [{ n: 'Large pizza 1', kind: 'top2' }, { n: 'Large pizza 2', kind: 'top2' }] },
    { id: 'bogopasta', ad: 'bogo-pasta', img: 'fettuccine', code: 'BOGOPASTA', title: '2nd Alfredo pasta 50% off', tag: 'Code BOGOPASTA', line: 'Buy 1 Alfredo pasta, get the 2nd at 50% off. Website orders only.', adds: [['alfredo-pasta', 2]] },
    { id: 'bogowings', ad: 'bogo-wings', img: 'wings', code: 'BOGOWINGS', title: '2nd 12 pc wings 50% off', tag: 'Code BOGOWINGS', line: 'Buy 12 pc traditional wings, get the 2nd at 50% off. Website orders only.', adds: [['wings', 2, { size: 1 }]] },
    { id: 'bogopizza', ad: 'bogo-pizza', img: 'cheese', code: 'BOGOPIZZA', title: '2nd large pizza 50% off', tag: 'Code BOGOPIZZA', line: 'Buy 1 14” large cheese pizza, get the 2nd at 50% off. Toppings at extra. Website orders only.', adds: [['cheese', 2]] },
    { id: 'freedel', ad: 'free-delivery', img: null, code: 'FREEDEL40', title: 'Free delivery over $40', tag: 'Code FREEDEL40', line: 'Free delivery on all orders above $40. Website orders only; cannot be combined with other offers.' },
    { id: 'breadsticks', ad: 'free-breadsticks', img: 'breads', code: 'FREEBRDSTKS', title: 'Free breadsticks', tag: 'Code FREEBRDSTKS', line: 'Free breadsticks on your first website order.', adds: [['breadsticks', 1]] },
    { id: 'lunch', ad: 'lunch', img: 'pepperoni', dine: true, title: 'Lunch under $7, in under 7 minutes', tag: 'Dine-in', line: '2 slices + a 16 oz fountain drink for $6.99, or it’s free. Add a salad for $2.99. Monday to Thursday, 11 AM to 2 PM, dine-in at Valleydale, Hoover, Highway 280 and Chelsea.' },
  ];
  (deals as any[]).forEach(d => { if (d.code) d.promo = true; });
  const base = (key, code, title, o) => ({ key, kind: 'code', code, title, ...o });
  // every discount as a rule, by deal id (promos) and by the code a customer can type (codes)
  const promos: Record<string, any> = {}, codes: Record<string, any> = {};
  for (const d of [
    base('bogopizza', 'BOGOPIZZA', '2nd large pizza 50% off', { rule: 'bogo', dish: '_large', percent: 50, needs: 'a second large pizza' }),
    base('bogowings', 'BOGOWINGS', '2nd 12 pc traditional wings 50% off', { rule: 'bogo', dish: 'wings', dishSize: 2, percent: 50, needs: 'a second 12 pc traditional wings' }),
    base('bogopasta', 'BOGOPASTA', '2nd Fettuccine Alfredo 50% off', { rule: 'bogo', dish: 'alfredo-pasta', percent: 50, needs: 'a second Fettuccine Alfredo' }),
    base('freedel', 'FREEDEL40', 'Free delivery on orders over $40', { rule: 'delivery', minimum: 40 }),
    base('breadsticks', 'FREEBRDSTKS', 'Free breadsticks on your first website order', { rule: 'free', dish: 'breadsticks' }),
  ]) { const r = makeRule(d); if (r) { promos[d.key] = r; codes[d.code] = r; } }

  const stores: any[] = [
    ['valleydale', 'Valleydale', '2657 Valleydale Rd', 'Hoover, AL 35244', '(205) 437-8300', 33.392, -86.763, 18],
    ['trussville', 'Trussville', '7270 Gadsden Hwy #100', 'Trussville, AL 35173', '(205) 655-3399', 33.612, -86.6, 20],
    ['chelsea', 'Chelsea', '50 Chelsea Rd', 'Chelsea, AL 35043', '(205) 678-6710', 33.34, -86.63, 15],
    ['five-points', 'Five Points South', '1024 20th St S #102', 'Birmingham, AL 35205', '(205) 623-2777', 33.5, -86.795, 22],
    ['hwy-150', 'Highway 150', '5250 Medford Dr', 'Hoover, AL 35244', '(205) 701-7920', 33.367, -86.836, 18],
    ['hwy-280', 'Highway 280', '1401 Doug Baker Blvd', 'Birmingham, AL 35242', '(205) 709-8585', 33.424, -86.68, 15],
    ['pelham', 'Pelham', '1948 Montgomery Hwy', 'Pelham, AL 35244', '(205) 354-6661', 33.33, -86.8, 17],
  ].map(([id, n, a, c, ph, lat, lon, prep]) => ({ id, n, a, c, ph, lat, lon, prep }));

  // the sections of the sanpeggiopizza.com menu, in its order, with its own lines
  const cats: any[] = [
    { k: 'build', n: 'Build Your Own', img: 'byo' },
    { k: 'homestyle', n: 'Homestyle Pizza', img: 'pepperoni', d: 'Hand-tossed, authentic New York-style crust, topped with homemade tomato sauce, high-quality meats, a medley of melty cheeses, and locally sourced veggies.' },
    { k: 'favorites', n: 'Neighborhood Favorites', img: 'superduper', d: 'Can’t decide? Try one of our most popular pies.' },
    { k: 'pastas', n: 'Pastas', img: 'pasta', d: 'Classic Italian dishes served with fresh-from-the-oven buttery garlic bread.' },
    { k: 'calzones', n: 'Calzones', img: 'calzone', d: 'Folded pizza crust stuffed with cheese, toppings & served with homemade sauce dip.' },
    { k: 'salads', n: 'Salads', img: 'salad', d: 'Crisp greens topped with fresh veggies and meats, plus house-made dressing.' },
    { k: 'subs', n: 'Subs', img: 'sub', d: 'Fresh bread topped with meats, cheese and veggies.' },
    { k: 'wings', n: 'Wings', img: 'wings', d: 'Mild or hot? Either way, get enough to share! Served with Ranch.' },
    { k: 'breads', n: 'Breads', img: 'breads', d: 'Baked fresh in our ovens.' },
    { k: 'desserts', n: 'Desserts', img: 'desserts', d: 'Delectable sweet treats.' },
    { k: 'extras', n: 'Extras', img: 'dip', d: 'Ranch, Marinara, Alfredo, Greek Vinaigrette or Garlic Butter.' },
    { k: 'beverages', n: 'Beverages', img: 'drinks', d: 'Ice-cold favorites.' },
  ];
  // the catering menu's three pizza tiers (catering.html has the whole menu); price is per 14” pizza
  const catering: any[] = [{ n: 'For the ‘Fam’', r: '5–10 people', p: '$11.99' }, { n: 'For the Gang', r: '11–20 people', p: '$10.99' }, { n: 'For the Clan', r: '21+ people', p: '$9.99' }];
  // which section an item belongs to
  const mcat = i => i.mc || (i.id === 'byo' ? 'build' : ({ 'Homestyle Pizza': 'homestyle', 'Specialty Pizzas': 'favorites', 'Gourmet Pizzas': 'favorites' })[i.sec] || i.sec.toLowerCase());

  const byo = { base: [8.49, 12.49, 14.49, 16.49], top: [1.50, 1.75, 2.25, 2.75], xcheese: [1.75, 2.00, 2.50, 3.00] };
  // crust names always say "crust" (Cauliflower crust, not Cauliflower, which reads like a topping), whatever the CMS calls them
  const crustN = (n: string) => /crust/i.test(n) ? n : n + ' crust';
  const crusts: any[] = [{ k: 'ny', n: crustN('New York style'), add: 0 }, { k: 'thin', n: crustN('Thin & crispy'), add: 2, only: [2, 3], note: '14” & 16”' }, { k: 'cauli', n: crustN('Cauliflower'), add: 3, only: [1], note: '12”, gluten-free', not: ['tikka', 'meatballs', 'nashville', 'paneer'], per: { superduper: 3.75 } }];

  // pricing, shared by the app and the brand pages (one bag everywhere)
  const ITEM = Object.fromEntries(items.map(i => [i.id, i])), DEAL = Object.fromEntries(deals.map(d => [d.id, d]));
  const r2 = n => Math.round(n * 100) / 100;
  const choiceP = (c, si) => c && c.p != null ? (Array.isArray(c.p) ? (c.p[si] ?? c.p[0]) : c.p) : 0;
  // an answer offered only in some sizes (thin crust on the large vegan pizza): c.only = the size places it comes in
  const choiceOK = (c, si) => !c || !c.only || !c.only.length || c.only.includes(si);
  // the sizes a pizza is made in (a house pizza priced 0 in a size is not made in it: Nashville Hot is large and X-large only)
  const sizesOf = it => [0, 1, 2, 3].filter(i => !it || it.kind !== 'pizza' || it.prices[i] > 0);
  const sizeOK = (it, i) => sizesOf(it).includes(i);
  // a crust in this size, on this dish; and what it adds on this dish
  const crustOK = (cr, it, size) => !!cr && (!cr.only || size == null || cr.only.includes(size)) && !(it && (cr.not || []).includes(it.id));
  const crustAdd = (cr, it) => cr ? (it && cr.per && cr.per[it.id] != null ? cr.per[it.id] : cr.add) : 0;
  function pizzaCfg(it, size = 2) {
    if (!sizeOK(it, size)) { const ok = sizesOf(it); size = ok.reduce((b, x) => Math.abs(x - size) < Math.abs(b - size) ? x : b, ok[0] ?? 2); }
    const t = {}; (it.kind === 'pizza' ? it.tops : it.preset || []).forEach(k => { t[k] = { w: 'whole', x: 1 }; });
    return { size, crust: 'ny', sauce: it.sauce || 'Homemade red', cheese: 'Regular', tops: t };
  }
  // a topping on the whole pizza costs the size's topping price; on one half, half of it, the half cent dropped (as on Toast)
  // a topping's price on a size: its own price there, or the standard price for that size; half a pizza pays half (rounded down)
  const topAt = (sz, k?) => { const t = k && SP.TOP[k], o = t && t.prices ? t.prices[sz] : null; return o != null && o >= 0 ? +o : byo.top[sz]; };
  const topP = (sz, w = 'whole', k?) => w === 'whole' ? topAt(sz, k) : Math.floor(topAt(sz, k) * 50 + 1e-9) / 100;
  // made in this size? (a topping can be left out of some sizes)
  const topOK = (k, sz) => { const t = SP.TOP[k]; return !t || !t.sizes || !t.sizes.length || sz == null || t.sizes.includes(sz); };
  // a deal's extra toppings (cfg.x: the pizza's place in the deal -> "topping" for the whole pizza, "topping|left" or
  // "topping|right" for one half), at the deal's pizza size: a half costs half, as in the builder
  const xPart = (e: string) => { const [k, w] = String(e).split('|'); return [k, w === 'left' || w === 'right' ? w : 'whole']; };
  const dealExtras = l => Object.values<any>((l.cfg && l.cfg.x) || {}).reduce((a, v) => a + (Array.isArray(v) ? v.length : 0), 0);
  const extrasP = (l, sz) => Object.values<any>((l.cfg && l.cfg.x) || {}).reduce((a, v) => a + (Array.isArray(v) ? v.reduce((b, e) => b + topP(sz, xPart(e)[1], xPart(e)[0]), 0) : 0), 0);
  // the side in a combo: breadsticks come with it, wings cost more; an extra dip cup is 75¢ (as on the stores' Toast site)
  const SIDES = [{ k: 'breadsticks', n: 'Breadsticks', add: 0, dip: 'Extra marinara (2 oz)' }, { k: 'b6', n: 'Boneless wings, 6 pcs', add: 3.49, wings: true, dip: 'Ranch' },
    { k: 't6', n: 'Traditional wings, 6 pcs', add: 4.99, wings: true, dip: 'Ranch' }, { k: 'b12', n: 'Boneless wings, 12 pcs', add: 6.49, wings: true, dip: 'Ranch' }, { k: 't12', n: 'Traditional wings, 12 pcs', add: 10, wings: true, dip: 'Ranch' }];
  const DIP = .75;
  const dealSize = d => d && d.size != null ? d.size : 2;
  function dealPrice(l) {
    const d = DEAL[l.id]; if (!d) return 0; const c = l.cfg || {}, sz = dealSize(d); let p = d.price + extrasP(l, sz);
    Object.values<any>(c.c || {}).forEach(k => { const cr = crusts.find(x => x.k === k); if (cr && crustOK(cr, null, sz)) p += crustAdd(cr, null); });
    Object.values<any>(c.xc || {}).forEach(v => { if (v) p += byo.xcheese[sz]; });
    // the side (none chosen yet, or "no side, thanks", costs nothing) and the deal's own lists of choices
    (d.parts || []).forEach((pt, i) => {
      const v = (c.p || [])[i] || {};
      if (pt.kind === 'side') { const sd = SIDES.find(x => x.k === v.k); if (sd) p += sd.add + (+v.dip > 0 ? Math.min(+v.dip, 9) * DIP : 0); }
      if (pt.kind === 'own') { const ch = (pt.ch || [])[v.c]; if (ch) p += ch.add || 0; }
    });
    return r2(p);
  }
  const simpleCfg = it => ({ sel: Object.fromEntries(it.groups.map(g => [g.k, g.one ? 0 : []])) });
  function unit(l) {
    if (l.free) return 0;
    if (l.kind === 'fixed') return l.unit;
    if (l.kind === 'deal') return dealPrice(l);
    const it = ITEM[l.id]; if (!it) return 0;
    if (l.kind === 'simple') {
      const sel = l.cfg.sel || {}, si = sel.size || 0; let p = 0;
      it.groups.forEach(g => { const v = sel[g.k]; if (g.one) { const c = g.ch[v || 0]; if (choiceOK(c, si)) p += choiceP(c, si); } else (v || []).forEach(i => { if (choiceOK(g.ch[i], si)) p += choiceP(g.ch[i], si); }); });
      return r2(p);
    }
    const c = l.cfg, sz = c.size, house = it.kind === 'pizza';
    let p = house ? it.prices[sz] || 0 : (it.bp || byo.base)[sz];
    const cr = crusts.find(x => x.k === c.crust); if (cr) p += crustAdd(cr, it);
    if (c.cheese === 'Extra') p += byo.xcheese[sz];
    const pre = new Set(house ? it.tops : []);
    for (const [k, v] of Object.entries<any>(c.tops || {})) p += (pre.has(k) ? v.x - 1 : v.x) * topP(sz, v.w, k);
    return r2(p);
  }

  const SP: any = {
    items, tops, sizes, house, deals, codes, promos, stores, cats, mcat, catering, byo, crusts, ITEM, DEAL, r2, choiceP, choiceOK, sizesOf, sizeOK, crustOK, crustAdd, SIDES, DIP, dealSize, pizzaCfg, simpleCfg, unit, topP, topAt, topOK, dealExtras, xPart, crustN,
    sauces: ['Homemade red', 'Alfredo', 'BBQ', 'Pesto', 'Mild Buffalo', 'Tikka masala'],
    cheeses: ['Regular', 'Light', 'Extra', 'None'],
    addons: ['cheesebread', 'wings', 'two-litre', 'cookie', 'breadsticks', 'greek'],
    // add-ons offered with each choice (dish id, deal id, or _group); the first one is what the chef suggests
    pairs: {
      _pizza: ['breadsticks', 'wings', 'two-litre'], _deal: ['dip', 'cookie', 'two-litre'],
      tikka: ['cheesebread', 'dip', 'tea'], buffalo: ['dip', 'cheesebread', 'tea'], fajita: ['cheesebread', 'dip', 'tea'], bbq: ['wings', 'breadsticks', 'two-litre'],
      veggie: ['greek', 'breadsticks', 'tea'], white: ['tossed', 'breadsticks', 'tea'], alfredo: ['tossed', 'breadsticks', 'tea'], pesto: ['greek', 'cheesebread', 'tea'],
      wings: ['dip', 'cheesebread', 'two-litre'], boneless: ['dip', 'breadsticks', 'two-litre'],
      cheesebread: ['dip', 'wings', 'two-litre'], breadsticks: ['dip', 'wings', 'two-litre'], dip: ['breadsticks', 'cheesebread', 'wings'],
      greek: ['breadsticks', 'tea', 'cookie'], tossed: ['breadsticks', 'tea', 'cookie'],
      _pasta: ['tossed', 'tiramisu', 'tea'], kids: ['cookie', 'fountain', 'breadsticks'],
      _calzone: ['dip', 'tossed', 'bottle'], _sub: ['bottle', 'cookie', 'tossed'],
      _dessert: ['tea', 'bottle', 'fountain'], cookie: ['two-litre', 'tiramisu', 'tea'],
      _drink: ['cookie', 'tiramisu', 'breadsticks'],
      family: ['wings', 'cookie', 'dip'], duo: ['breadsticks', 'two-litre', 'dip'], lunch: ['bottle', 'cookie', 'tossed'],
    },
    // a photo per wing flavour (keys of assets/img/app/<key>.webp), used in the sheet and the bag as soon as they exist
    flavImg: { wings: { 'Mild Buffalo': 'wings-mild', 'Hot Buffalo': 'wings-hot', 'Parmesan Garlic': 'wings-garlic', 'Lemon Pepper': 'wings-lemon', 'Mango Habanero': 'wings-mango' }, boneless: { 'Mild Buffalo': 'boneless-mild', 'Hot Buffalo': 'boneless-hot', 'Parmesan Garlic': 'boneless-garlic', 'Lemon Pepper': 'boneless-lemon', 'Mango Habanero': 'boneless-mango' } },
    // how the chefs name each add-on: "Add breadsticks? Great combo!"
    side: { breadsticks: 'breadsticks', cheesebread: 'cheese bread', wings: 'wings', boneless: 'boneless wings', dip: 'a dip cup', 'two-litre': 'a 2-litre soda', greek: 'a Greek salad', tossed: 'a tossed salad', cookie: 'the giant cookie', tiramisu: 'tiramisu', limoncello: 'limoncello cake', tea: 'sweet tea', bottle: 'a cold drink', fountain: 'a fountain drink' },
    rules: { tax: .10, service: .03, fee: 3.99, freeOver: 40, deliveryExtra: 20, open: 10.75, close: 20.75, reward: 80, rewardOff: 5, rewardItem: '', deliveryMiles: 5 },
    // switches and wording that the owner can change in the CMS (the values here are the ones the site starts with)
    hiddenPages: [],
    set: { ordering: true, pausedText: '', noticeOn: false, notice: '', noticeLink: '', popDeal: true, popCatering: true, noteCatering: true, dotCatering: true, checkoutCombo: true, chefs: true, heroTitle: '', heroLine: '', heroPhoto: null, live: false },
    cater: { kicker: 'Birthdays, game days, office lunches', line: 'Feed 5 to 50+. 14” pizzas, wings by the 50, pans of pasta and salad.', popTitle: 'Party coming up?', note: 'Per 14” pizza. 24-hour notice preferred, pick up only.', photo: null },
  };

  // ---------- pictures: a built-in key (/assets/img/app/<key>.webp) or a photo the owner uploaded ("u:" + its address)
  const W = { '': 480, '-l': 1100, '-xl': 2000 };
  SP.pic = (k, size = '', dir = 'app') => typeof k === 'string' && k.startsWith('u:') ? `${k.slice(2)}?w=${W[size]}&fit=max&auto=format` : `/assets/img/${dir}/${k}${size}.webp`;

  // ---------- what day it is in Birmingham, for sold-out, deal dates and closed days
  const ct = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Chicago', year: 'numeric', month: '2-digit', day: '2-digit' });
  SP.today = (t = Date.now()) => ct.format(new Date(t));
  SP.wday = (t = Date.now()) => new Date(SP.today(t) + 'T12:00:00Z').getUTCDay();
  // each store's own stock (lib/cms/stock.ts): sold out until a day, how many are left today, sold there or not, its own prices
  SP.stock = {} as StockMap;
  const row = (x, store) => (store && SP.stock[store] ? SP.stock[store][refOf(x)] : undefined);
  SP.soldOut = (x, store) => !!x && ((x.out || []).some(o => o.day >= SP.today() && (o.store === 'all' || o.store === store)) || isOut(row(x, store), SP.today()));
  SP.left = (x, store) => (x ? leftOf(row(x, store), SP.today()) : null);
  // made only at some stores (x.only: store keys, or the store's own list); with no store chosen yet it is shown, with the stores named
  SP.here = (x, store) => !x || !store || soldAt(row(x, store), x.only, store);
  SP.where = () => null;   // the store the customer picked (the engine answers this)
  // the prices at one store: each dish starts from its usual prices, and the store's own price wins where it has one
  SP.at = undefined;
  SP.atStore = (store) => {
    SP.at = store || null;
    const st = (store && SP.stock[store]) || {};
    items.forEach(it => {
      const r = st[refOf(it)], b = it.base || (it.base = { prices: it.prices ? [...it.prices] : null, size: it.groups && it.groups[0] && it.groups[0].k === 'size' ? it.groups[0].ch.map(c => c.p) : null });
      if (b.prices) it.prices = b.prices.map((p, i) => priceAt(r, i) ?? p);
      if (it.kind === 'byo') { const own = byo.base.map((p, i) => priceAt(r, i) ?? p); if (own.some((p, i) => p !== byo.base[i])) it.bp = own; else delete it.bp; }
      if (b.size) it.groups[0].ch.forEach((c, i) => { c.p = priceAt(r, i) ?? b.size[i]; });
    });
  };
  // opening hours of a store on a day, in hours (11, 22), or null when it is closed that day
  SP.hours = (store, t = Date.now()) => {
    const st = STORES[store] || null, d = { open: SP.rules.open, close: SP.rules.close }; if (!st) return d;
    if ((st.closed || []).includes(SP.today(t))) return null;
    const h = (st.hours || []).find(x => x.day === SP.wday(t)); if (!h) return d; if (h.closed) return null;
    const n = v => { const [a, b] = String(v).split(':'); return +a + (+b || 0) / 60; };
    const open = n(h.open), close = n(h.close); return { open, close: close <= open ? close + 24 : close };
  };
  let STORES = Object.fromEntries(stores.map(x => [x.id, x]));

  // ---------- the CMS: createMenu() is given the CMS content. Everything is read into new lists first and
  // only then swapped in, so a half-filled or broken answer can never leave the menu half changed.
  const fill = (a, list) => { a.length = 0; a.push(...list); };
  const same = (o, n) => { Object.keys(o).forEach(k => delete o[k]); Object.assign(o, n); };
  // the dish a deal's picture and "add it for me" button use: the first single dish, or a cheese pizza for "any large pizza"
  const dishOf = k => k === '_pizza' || k[0] === '_' ? 'cheese' : k.startsWith('cat:') ? '' : k.split('@')[0];
  const firstDish = d => d.dish && d.dish[0] !== '_' ? d.dish : dishOf((d.buyItems || [])[0] || (d.items || [])[0] || 'cat:');
  // what the deal's button puts in the bag: [dish, how many, its size]; nothing when the customer has a whole section to choose from
  const bagAdds = (d, IT) => {
    const one = (k, n) => { const id = dishOf(k || 'cat:'), it = IT[id]; if (!it || it.off) return null; const sz = k.includes('@') ? +k.split('@')[1] : PIZZA_KEYS.indexOf(k); return [id, n, ...(sz >= 0 && !(it.kind !== 'simple' && sz === 2) ? [{ size: sz }] : [])]; };
    const same = !d.getItems.length, a = one(d.buyItems[0], d.buyCount + (same ? d.getCount : 0)), b = same ? null : one(d.getItems[0], d.getCount);
    return a && (same || b) ? [a, b].filter(Boolean) : null;
  };
  SP.apply = c => {
    const num = (v, d) => v != null && isFinite(v) ? +v : d, by = (a, b) => (a.order ?? 999) - (b.order ?? 999);
    const photo = (x, k) => x.photo && x.photo.url ? 'u:' + x.photo.url : k;
    const cs = [...c.categories].sort(by).map(x => ({ k: x.key, n: x.name, img: photo(x, x.image || 'cheese'), ...(x.line || x.key !== 'build' ? { d: x.line || '' } : {}), off: !!x.hidden }));
    const CAT = Object.fromEntries(cs.map(x => [x.k, x]));
    const GRP = Object.fromEntries((c.groups || []).filter(g => g && g.key).map(g => [g.key, g]));
    // a shared answer's prices: an empty box (-1) is the first price there is; all the same = one price for every size
    const fillP = (p) => { const a = (p || []).map(Number), f = a.find(x => x >= 0); if (f == null) return []; const o = a.map(x => (x >= 0 ? x : f)); return o.every(x => x === o[0]) ? [o[0]] : o; };
    const LEG = { wings: 'wings', breads: 'wings', salads: 'wings', extras: 'wings', pastas: 'pasta', calzones: 'pasta', subs: 'pasta', desserts: 'sweets', beverages: 'sweets' };
    const its = [...c.dishes].sort(by).filter(d => CAT[d.section]).map(d => {
      const i: any = { ref: 'dish:' + d.key, id: d.key, cat: d.kind === 'simple' ? LEG[d.section] || 'wings' : d.key === 'byo' ? 'build' : 'pizza', mc: d.section, sec: d.group || CAT[d.section].n, kind: d.kind, n: d.name, d: d.description || '', img: photo(d, d.image || 'cheese'), off: !!d.hidden || CAT[d.section].off, out: d.soldOut || [] };
      if (d.photo && d.photo.opaque) i.flat = true; if (d.badge) i.tag = d.badge; if (d.offerTag === 'on' || d.offerTag === 'off') i.offer = d.offerTag; if (d.small) i.small = true; if (d.stores && d.stores.length) i.only = d.stores; if (d.suggest && d.suggest !== d.key) i.alt = d.suggest; if (d.fan) i.fan = true;
      if (d.kind === 'pizza') { i.tops = d.toppings || []; i.prices = (d.prices || []).map(Number); if (d.sauce && d.sauce !== 'Homemade red') i.sauce = d.sauce; const pf = (d.prefs || []).map(x => x && typeof x === 'object' ? x.name : x).filter(Boolean); if (pf.length) i.prefs = pf; if (i.prices.length !== 4 || !i.prices.some(p => p > 0) || !i.prices.every(p => p >= 0)) return null; }
      else if (d.kind === 'byo') i.preset = d.toppings || [];
      else {
        const sz = (d.sizes || []).filter(x => x.name); i.groups = [];
        if (sz.length) i.groups.push({ k: 'size', n: 'Size', one: true, ch: sz.map(x => ({ n: x.name, p: num(x.price, 0) })) });
        (d.choices || []).forEach((g, gi) => {
          // a shared group (Additional toppings, Dips …): its answers, less the ones this dish leaves out; its own price for this dish where set
          const sh = g.group && GRP[g.group], leave = new Set(g.leave || []);
          const src = sh ? (sh.options || []).filter(o => o && o.name && !leave.has(o.key)).map(o => ({ ...o, prices: fillP(o.prices), ref: 'opt:' + sh.key + ':' + o.key })) : (g.options || []);
          const ch = src.filter(o => o.name).map(o => ({ n: o.name, ...(o.ref ? { ref: o.ref } : {}), ...(o.prices && o.prices.length ? { p: o.prices.length === 1 ? +o.prices[0] : o.prices.map(Number) } : {}), ...(o.sizes && o.sizes.length ? { only: o.sizes.map(Number) } : {}) }));
          const pick = g.pick || (sh && sh.pick) || 'many', max = num(g.max ?? (sh && sh.max), 0);
          if (ch.length) i.groups.push({ k: g.key || 'c' + gi, n: g.title || (sh && sh.name) || 'Choices', ...(pick === 'one' ? { one: true } : pick === 'upto1' ? { max: 1 } : max > 1 ? { max } : {}), ch });
        });
        if (!i.groups.length || !i.groups[0].one || !i.groups[0].ch.some(x => choiceP(x, 0) > 0)) return null;
      }
      return i;
    }).filter(Boolean);
    const IT = Object.fromEntries(its.map(i => [i.id, i])); if (its.filter(i => !i.off).length < 5 || !IT.byo) throw new Error('menu too short');
    const tp = [...c.toppings].sort(by).map(t => ({ ref: 'top:' + t.key, k: t.key, n: t.name, byo: t.inBuilder !== false, off: !!t.hidden, out: t.soldOut || [], ...(t.photo && t.photo.url ? { img: 'u:' + t.photo.url } : {}),
      ...(Array.isArray(t.prices) && t.prices.some(p => p != null && p >= 0) ? { prices: [0, 1, 2, 3].map(i => (t.prices[i] != null && t.prices[i] >= 0 ? +t.prices[i] : -1)) } : {}),
      ...(Array.isArray(t.sizes) && t.sizes.length && t.sizes.length < 4 ? { sizes: t.sizes.map(Number) } : {}) }));
    const b = c.builder; if (b.sizes.length !== 4) throw new Error('sizes');
    const sz = b.sizes.map(x => ({ in: x.inches, n: x.name }));
    const cr = b.crusts.filter((x, n) => !n || !x.hidden).map(x => ({ k: x.key, n: crustN(x.name), add: num(x.add, 0), ...(x.only && x.only.length ? { only: x.only.map(Number) } : {}), ...(x.note ? { note: x.note } : {}),
      ...(x.notFor && x.notFor.length ? { not: x.notFor } : {}), ...(x.dishAdds && x.dishAdds.some(y => y && y.dish) ? { per: Object.fromEntries(x.dishAdds.filter(y => y && y.dish).map(y => [y.dish, num(y.add, 0)])) } : {}) }));
    const PICK = Object.fromEntries(((c.dealSetup && c.dealSetup.picks) || []).filter(x => x && x.key).map(x => [x.key, x]));
    const day = SP.today(), wd = SP.wday();
    const cd = {}, pm = {};
    const ds = [...c.deals].sort(by).map(d0 => {
      const d = normalDeal(d0), ended = d.hidden || (d.starts && d.starts > day) || (d.ends && d.ends < day), today = !d.days.length || d.days.map(Number).includes(wd), live = !ended && (d.kind === 'dine' || today);
      const x: any = { id: d.key, ad: d.photo && d.photo.url ? 'u:' + d.photo.url : d.ad || null, img: d.image || (d.kind === 'code' ? (IT[firstDish(d)] || {}).img || null : 'pepperoni'), title: d.title, tag: d.tag || '', line: d.line || '', off: !live, days: d.days.map(Number), from: d.from || '', until: d.until || '', modes: d.modes };
      if (d.price != null && d.kind !== 'code') x.price = +d.price; if (d.was) x.was = +d.was;
      if (d.stores.length) x.only = d.stores;
      if (d.kind === 'bundle') {
        // a pick of the deal's own ("Your own list of choices"): its answers, each with an extra price, and a flavour to ask after it
        // a pick saved under Deal types and picks ("p.<key>") is a list of choices like the deal's own
        x.parts = (d.parts || []).map(p0 => { const sv = String(p0.kind || '').startsWith('p.') ? PICK[p0.kind.slice(2)] : null; if (String(p0.kind || '').startsWith('p.') && !sv) return null; const p = sv ? { ...p0, kind: 'own', optional: sv.optional, choices: sv.choices } : p0; return p.kind !== 'own' ? { n: p.name, kind: p.kind }
          : { n: p.name, kind: 'own', opt: !!p.optional, ch: (p.choices || []).filter(o => o && o.name).map(o => ({ n: o.name, add: num(o.add, 0), ...(o.then === 'flav' || o.then === 'soda' ? { then: o.then } : {}) })) }; }).filter(Boolean)
          .filter(p => p.kind !== 'own' || p.ch.length);
        // Family night's ad promises breadsticks: with no side or breadsticks pick of its own, the customer still says yes or no
        if (d.key === 'family' && !x.parts.some(p => p.kind === 'side' || p.kind === 'bread')) x.parts.push({ n: 'Breadsticks', kind: 'bread' });
        x.size = d.pizzaSize >= 1 && d.pizzaSize <= 4 ? d.pizzaSize - 1 : 2; if (!(x.price > 0)) x.off = true;
      }
      if (d.modes.length === 1 && d.modes[0] === 'dinein') x.dine = true;   // at the counter only: shown, never ordered online
      if (d.kind === 'code') {
        x.promo = true; x.code = String(d.code || '').toUpperCase();
        const r = makeRule(d, { freeOver: num(c.settings.freeDeliveryOver, 40) });
        x.adds = d.rule === 'bogo' ? bagAdds(d, IT) : d.rule === 'free' && IT[d.dish] ? [[d.dish, 1]] : null; if (!x.adds) delete x.adds;
        if (!r || (d.rule === 'free' && !IT[d.dish])) x.off = true;
        // a rule keeps its day and hours with it, so an order for Wednesday made on Tuesday gets Wednesday's deal
        else if (!ended) { pm[d.key] = r; if (x.code) cd[x.code] = r; }
        if (!x.code && !d.auto) x.quiet = true;   // only codes given out one by one: no card on the menu
      }
      return x;
    });
    const st = [...c.stores].sort(by).map(x => ({ id: x.key, n: x.name, a: x.address, c: x.city, ph: x.phone, lat: +x.lat, lon: +x.lon, prep: num(x.minutes, 20), off: !!x.hidden, hours: x.hours || [], closed: (x.closedDates || []).map(y => y.date || y), paused: !!x.paused, pausedText: x.pausedText || '', delivery: x.delivery !== false, cardOnly: !!x.cardOnly, payMax: num(x.payAtPickupMax, 0), busy: !!x.busy, busyMin: num(x.busyMinutes, 0) }));
    if (!st.some(x => !x.off)) throw new Error('no stores');
    const s = c.settings, k = c.catering, pr = {}, sd = {}, fi = {};
    c.dishes.forEach(d => { if (d.pairs && d.pairs.length) pr[d.key] = d.pairs.filter(p => IT[p]); if (d.sayAs) sd[d.key] = d.sayAs; const fl = (d.choices || []).find(g => g.key === 'flav'); if (fl && fl.options.some(o => o.image)) fi[d.key] = Object.fromEntries(fl.options.filter(o => o.image).map(o => [o.name, o.image])); });
    const dp = Object.fromEntries(Object.entries(SP.pairs).filter(([q]) => q[0] === '_' || !IT[q]));
    // everything read: swap it in
    fill(items, its.filter(i => !i.off)); same(ITEM, IT); fill(cats, cs.filter(x => !x.off && (x.k === 'build' || its.some(i => i.mc === x.k && !i.off)))); SP.CATS = CAT;
    fill(tops, tp.filter(t => !t.off)); same(SP.TOP, Object.fromEntries(tp.map(t => [t.k, t]))); fill(sizes, sz); fill(crusts, cr);
    byo.base = b.sizes.map(x => +x.price); byo.top = b.sizes.map(x => +x.topping); byo.xcheese = b.sizes.map(x => +x.extraCheese); fill(SP.sauces, b.sauces.filter(x => !x.hidden).map(x => x.name));
    fill(deals, ds.filter(d => !d.off && !d.quiet)); same(DEAL, Object.fromEntries(ds.map(d => [d.id, d]))); same(codes, cd); same(promos, pm);
    fill(stores, st.filter(x => !x.off)); same(SP.STORE, Object.fromEntries(st.map(x => [x.id, x]))); STORES = SP.STORE;
    same(SP.pairs, { ...dp, ...pr }); same(SP.side, sd); same(SP.flavImg, fi);
    fill(catering, k.tiers.map(x => ({ n: x.name, r: x.people + ' people', p: '$' + (+x.price).toFixed(2) }))); Object.assign(SP.cater, { kicker: k.kicker || '', line: k.line || '', popTitle: k.popTitle || 'Catering', note: k.note || '', photo: k.photo && k.photo.url || null });
    Object.assign(SP.rules, { tax: num(s.taxPercent, 10) / 100, service: num(s.serviceFeePercent, 3) / 100, fee: num(s.deliveryFee, 3.99), freeOver: num(s.freeDeliveryOver, 40), deliveryExtra: num(s.deliveryExtraMinutes, 20), deliveryMiles: num(s.deliveryMiles, 5), reward: num(s.rewardPoints, 80), rewardOff: num(s.rewardOff, 0), rewardItem: IT[s.rewardDish] ? s.rewardDish : '' }); if (!(SP.rules.rewardOff > 0) && !SP.rules.rewardItem) SP.rules.rewardOff = 5;
    ['ordering', 'popDeal', 'popCatering', 'noteCatering', 'dotCatering', 'checkoutCombo', 'chefs'].forEach(q => { SP.set[q] = s[q] !== false; });
    ['pausedText', 'notice', 'noticeLink', 'heroTitle', 'heroLine'].forEach(q => { SP.set[q] = s[q] || ''; }); SP.set.noticeOn = !!s.noticeOn; SP.set.live = s.live === true; SP.set.heroPhoto = s.heroPhoto && s.heroPhoto.url || null;
    same(SP.stock, stockMap(c.stock)); SP.atStore(SP.where());
    SP.hiddenPages = Object.entries<any>(c.pages || {}).filter(([, p]) => p && p.hidden).map(([q]) => q); SP.version = c.version || '';
  };
  SP.TOP = Object.fromEntries(tops.map(x => [x.k, x])); SP.STORE = STORES;
  if (cms) try { SP.apply(cms); } catch (e: any) { console.warn('menu: using the built-in copy', e && e.message); }
  return SP;
}

// ZIP code centre points around Birmingham (US Census 2023 ZCTA gazetteer), for "nearest store by ZIP"
export const ZIPS: Record<string, [number, number]> = {"35004":[33.603,-86.494],"35005":[33.606,-86.994],"35006":[33.423,-87.21],"35007":[33.221,-86.788],"35010":[32.917,-85.941],"35013":[33.902,-86.518],"35014":[33.356,-86.262],"35016":[34.325,-86.504],"35019":[34.302,-86.634],"35020":[33.405,-86.954],"35022":[33.332,-86.959],"35023":[33.468,-87.088],"35031":[34.098,-86.555],"35032":[33.263,-86.334],"35033":[33.922,-87.011],"35034":[32.898,-87.282],"35035":[33.044,-86.968],"35036":[33.641,-86.916],"35040":[33.103,-86.729],"35042":[32.931,-87.128],"35043":[33.311,-86.663],"35044":[33.267,-86.367],"35045":[32.812,-86.673],"35046":[32.921,-86.53],"35049":[33.962,-86.612],"35051":[33.219,-86.601],"35052":[33.591,-86.41],"35053":[34.066,-87.066],"35054":[33.502,-86.338],"35055":[34.151,-86.759],"35057":[34.18,-86.934],"35058":[34.237,-86.73],"35060":[33.558,-86.928],"35061":[33.475,-86.947],"35062":[33.719,-87.018],"35063":[33.818,-87.021],"35064":[33.475,-86.92],"35068":[33.609,-86.832],"35070":[34.014,-86.743],"35071":[33.695,-86.849],"35072":[33.094,-86.067],"35073":[33.651,-86.987],"35074":[33.222,-87.124],"35077":[34.021,-86.833],"35078":[33.324,-86.445],"35079":[33.938,-86.757],"35080":[33.249,-86.915],"35082":[33.158,-86.154],"35083":[34.204,-86.595],"35085":[32.976,-86.739],"35087":[34.306,-86.584],"35089":[32.946,-86.082],"35091":[33.783,-86.789],"35094":[33.514,-86.571],"35096":[33.62,-86.108],"35097":[33.892,-86.627],"35098":[34.139,-87.039],"35111":[33.281,-87.09],"35112":[33.694,-86.475],"35114":[33.223,-86.867],"35115":[33.143,-86.892],"35116":[33.731,-86.77],"35117":[33.668,-86.893],"35118":[33.527,-87.035],"35119":[33.638,-86.779],"35120":[33.669,-86.422],"35121":[33.941,-86.451],"35124":[33.322,-86.742],"35125":[33.633,-86.289],"35126":[33.731,-86.655],"35127":[33.491,-86.976],"35128":[33.552,-86.338],"35130":[33.633,-87.137],"35131":[33.714,-86.193],"35133":[33.829,-86.595],"35135":[33.628,-86.196],"35136":[32.879,-86.287],"35143":[33.09,-86.556],"35146":[33.795,-86.453],"35147":[33.416,-86.531],"35148":[33.756,-87.046],"35149":[33.24,-86.21],"35150":[33.19,-86.245],"35151":[33.12,-86.339],"35160":[33.363,-86.111],"35171":[32.871,-86.746],"35172":[33.845,-86.695],"35173":[33.655,-86.563],"35176":[33.482,-86.502],"35178":[33.416,-86.412],"35179":[34.273,-86.969],"35180":[33.833,-86.849],"35181":[33.626,-86.88],"35183":[33.006,-86.358],"35184":[33.114,-87.137],"35185":[33.349,-86.539],"35186":[33.257,-86.51],"35188":[33.17,-87.173],"35203":[33.518,-86.81],"35204":[33.522,-86.841],"35205":[33.495,-86.808],"35206":[33.57,-86.713],"35207":[33.568,-86.825],"35208":[33.497,-86.879],"35209":[33.465,-86.811],"35210":[33.542,-86.669],"35211":[33.456,-86.868],"35212":[33.548,-86.753],"35213":[33.507,-86.744],"35214":[33.571,-86.892],"35215":[33.65,-86.704],"35216":[33.419,-86.789],"35217":[33.607,-86.763],"35218":[33.508,-86.894],"35221":[33.45,-86.899],"35222":[33.524,-86.77],"35223":[33.488,-86.735],"35224":[33.528,-86.945],"35226":[33.399,-86.842],"35228":[33.456,-86.922],"35229":[33.464,-86.794],"35233":[33.509,-86.801],"35234":[33.54,-86.804],"35235":[33.615,-86.645],"35242":[33.425,-86.671],"35243":[33.441,-86.742],"35244":[33.353,-86.825],"35249":[33.507,-86.803],"35254":[33.514,-86.853],"35401":[33.179,-87.615],"35404":[33.215,-87.483],"35405":[33.12,-87.54],"35406":[33.339,-87.468],"35441":[32.857,-87.731],"35444":[33.329,-87.293],"35446":[33.209,-87.75],"35452":[33.281,-87.689],"35453":[33.162,-87.374],"35456":[33.064,-87.415],"35457":[33.304,-87.773],"35458":[33.402,-87.81],"35463":[33.054,-87.682],"35466":[33.249,-87.919],"35469":[33.004,-87.799],"35473":[33.269,-87.585],"35474":[32.941,-87.591],"35475":[33.439,-87.562],"35476":[33.238,-87.58],"35480":[33.098,-87.799],"35487":[33.214,-87.548],"35490":[33.218,-87.238],"35501":[33.821,-87.297],"35503":[33.937,-87.305],"35504":[33.894,-87.171],"35540":[34.219,-87.193],"35541":[34.081,-87.174],"35542":[33.704,-87.681],"35545":[33.642,-87.931],"35546":[33.605,-87.545],"35548":[34.056,-87.75],"35549":[33.823,-87.563],"35550":[33.745,-87.16],"35553":[34.127,-87.383],"35554":[33.886,-87.672],"35555":[33.671,-87.823],"35559":[33.912,-87.735],"35565":[34.237,-87.563],"35572":[34.201,-87.283],"35573":[33.901,-87.55],"35574":[33.555,-87.969],"35575":[34.036,-87.588],"35577":[34.092,-87.599],"35578":[33.98,-87.466],"35579":[33.625,-87.331],"35580":[33.701,-87.271],"35584":[33.819,-87.088],"35587":[33.796,-87.457],"35594":[33.92,-87.779],"35619":[34.383,-87.152],"35621":[34.335,-86.727],"35622":[34.347,-86.899],"35640":[34.441,-86.944],"35901":[34.048,-85.933],"35903":[34.026,-85.845],"35904":[34.071,-85.99],"35905":[33.961,-85.922],"35906":[33.927,-86.095],"35907":[33.891,-86.018],"35950":[34.25,-86.261],"35952":[34.052,-86.311],"35953":[33.809,-86.173],"35954":[34.09,-86.057],"35956":[34.146,-86.147],"35957":[34.196,-86.197],"35972":[33.991,-86.224],"35976":[34.341,-86.322],"35980":[34.172,-86.39],"35987":[33.913,-86.242],"35990":[34.067,-86.305]};
