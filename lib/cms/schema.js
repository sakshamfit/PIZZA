// @ts-nocheck
// Everything the CMS can hold. The admin page draws its forms from this, the server checks every save against it,
// and the Sanity Studio schemas are generated from it (cms/schemas.js), so the three can never disagree.
const t = (label, o = {}) => ({ type: 'text', label, max: 80, ...o });
const long = (label, o = {}) => ({ type: 'long', label, max: 400, ...o });
const bool = (label, o = {}) => ({ type: 'bool', label, ...o });
const num = (label, o = {}) => ({ type: 'num', label, min: 0, max: 9999, ...o });
const money = (label, o = {}) => ({ type: 'num', label, min: 0, max: 999.99, dp: 2, money: true, ...o });
const pickOne = (label, from, o = {}) => ({ type: 'select', label, from, ...o });
const many = (label, from, o = {}) => ({ type: 'many', label, from, max: 30, ...o });
const photo = (label, o = {}) => ({ type: 'image', label, ...o });
const list = (label, of, o = {}) => ({ type: 'list', label, of, max: 40, ...o });
const DEAL_TYPES = [['bundle', 'Meal deal with one price'], ['code', 'Discount or promo code'], ['dine', 'Dine-in offer']];
const DEAL_PICKS = [['spec', 'Any house pizza (every large pizza on the menu)'], ['top1', 'Pizza with one topping'], ['top2', 'Pizza with two toppings'], ['side', 'Side: breadsticks, wings for more, or none'], ['bread', 'Breadsticks, or none'], ['soda', '2-litre soda'], ['flav', 'Wing flavour'], ['own', 'Your own list of choices']];
const DAYS = [[1, 'Monday'], [2, 'Tuesday'], [3, 'Wednesday'], [4, 'Thursday'], [5, 'Friday'], [6, 'Saturday'], [0, 'Sunday']];

const types = {
  settings: { title: 'Settings', single: true, sections: [
    ['Ordering', ['ordering', 'live', 'pausedText', 'taxPercent', 'serviceFeePercent', 'deliveryFee', 'freeDeliveryOver', 'deliveryExtraMinutes', 'deliveryMiles']],
    ['Announcement', ['noticeOn', 'notice', 'noticeLink']],
    ['Pop-ups', ['popDeal', 'popCatering', 'noteCatering', 'dotCatering', 'checkoutCombo', 'chefs']],
    ['Home screen', ['heroTitle', 'heroLine', 'heroPhoto']],
    ['Rewards', ['rewardPoints', 'rewardOff', 'rewardDish']],
    ['Contact and social', ['instagram', 'hrEmail', 'franchiseEmail', 'cateringLink']],
    ['Footer', ['footerLine', 'copyright']],
  ], fields: {
    ordering: bool('Take online orders', { help: 'Off = people can look at the menu but not check out.' }),
    pausedText: t('Message when orders are off', { max: 140 }),
    live: bool('Orders are live', { help: 'Turn on only when orders reach the stores and cards are charged. Off = the app says it is a preview and accepts test cards.' }),
    taxPercent: num('Sales tax %', { max: 25, dp: 2 }),
    serviceFeePercent: num('Service fee % (on the order, before tax)', { max: 10, dp: 2, help: 'Shown as “Merchant service fee” on the bill, like the Toast ordering site. 0 = none.' }),
    deliveryFee: money('Delivery fee'),
    freeDeliveryOver: money('Free delivery code works over'),
    deliveryExtraMinutes: num('Extra minutes for delivery', { max: 120, int: true }),
    deliveryMiles: num('Delivery distance, miles', { min: 1, max: 30, dp: 1, help: 'Addresses further than this from every kitchen are offered pickup.' }),
    noticeOn: bool('Show a message at the top of the app'),
    notice: t('Message', { max: 120 }), noticeLink: t('Link when tapped', { max: 200, help: 'Optional. For example catering or #deals' }),
    popDeal: bool('Deal pop-up when the app opens'), popCatering: bool('Catering pop-up when the app opens'), noteCatering: bool('Catering notification'),
    dotCatering: bool('Red dot on More'), checkoutCombo: bool('Combo offer before checkout'), chefs: bool('Chefs that pop up'),
    heroTitle: t('Big headline', { max: 60, help: 'Put each line on its own row with Enter.', rows: 2 }), heroLine: t('Line under it', { max: 120 }), heroPhoto: photo('Picture', { builtIn: 'assets/img/app/hero.webp' }),
    rewardPoints: num('Points for a reward', { min: 1, max: 5000, int: true }), rewardOff: money('Money off for the reward', { max: 99, help: 'For example 5 for $5 off. Leave it at 0 to give the dish below instead.' }), rewardDish: pickOne('Or a free dish', 'dish', { help: 'Only used when the money off is 0.' }),
    instagram: t('Instagram link', { max: 200 }), hrEmail: t('Jobs email', { max: 120 }), franchiseEmail: t('Franchise email', { max: 120 }), cateringLink: t('Order catering online link', { max: 300 }),
    footerLine: t('Footer line', { max: 120 }), copyright: t('Copyright line', { max: 200 }),
  } },

  category: { title: 'Menu section', titles: 'Menu sections', label: 'name', sort: true, add: true, fields: {
    name: t('Name', { max: 40, required: true }), line: long('Line under the name', { max: 240 }), photo: photo('Picture', { builtInFrom: 'image' }),
    note: long('Note on the full menu page', { max: 300 }), feature: pickOne('Dish on the menu wheel', 'dish'), extras: list('Also listed on the full menu page', { name: t('Name', { max: 60, required: true }), price: t('Price', { max: 12, required: true, help: 'For example $1.00' }) }, { max: 10, addLabel: 'Add a line', help: 'Things sold in the stores but not online.' }), hidden: bool('Hide this section'),
  }, keep: ['image'] },

  dish: { title: 'Dish', titles: 'Dishes', label: 'name', sort: 'section', add: true, soldOut: true, sections: [
    ['Dish', ['name', 'kind', 'description', 'photo', 'section', 'group', 'badge', 'offerTag']],
    ['Price', ['prices', 'sizes']],
    ['Pizza', ['toppings', 'sauce']],
    ['Choices', ['choices', 'prefs']],
    ['Combo', ['pairs', 'sayAs']],
    ['On the menu', ['stores', 'hidden']],
    ['When sold out', ['suggest', 'fan']],
  ], fields: {
    name: t('Name', { max: 60, required: true }), description: long('Description', { max: 240 }), photo: photo('Photo', { builtInFrom: 'image' }),
    kind: pickOne('Item type', [['pizza', 'Pizza: size, crust, sauce, cheese and toppings, drawn as you build it'], ['simple', 'Other dish: its own sizes and choices']], { required: true, notKinds: ['byo'], help: 'Pizza = the same pizza picture and builder as every pizza on the menu.' }),
    section: pickOne('Menu section', 'category', { required: true, not: ['build'] }), group: t('Small heading in the section', { max: 40, help: 'Optional. For example Specialty Pizzas' }), badge: t('Green badge', { max: 16, help: 'Optional. For example Spicy' }),
    offerTag: pickOne('Red OFFER tag on its picture', [['auto', 'By itself'], ['on', 'Always'], ['off', 'Never']], { def: 'auto', help: 'By itself = while a running deal names this dish, or when its menu section has Offer, Deal or Combo in its name. Always also puts it with the offers at the top of the menu.' }),
    prices: { type: 'nums', label: 'Price for each size', labels: 'pizzaSizes', only: ['pizza'], money: true, help: '0 = not made in that size.' },
    sizes: list('Sizes and prices', { name: t('Size', { max: 24, required: true }), price: money('Price', { required: true }) }, { only: ['simple'], max: 6, addLabel: 'Add a size', help: 'One size only? Call it Regular.' }),
    toppings: many('Toppings on it', 'topping', { only: ['pizza', 'byo'] }), sauce: pickOne('Sauce', 'sauce', { only: ['pizza'], help: 'Empty = Homemade red' }),
    choices: list('Choices the customer makes', { group: pickOne('Use a shared group', 'group', { help: 'Its answers and prices come from Option groups, so a change there (or sold out at a store) applies to every dish that uses it. None = this dish’s own answers below.' }), title: t('Question', { max: 40, help: 'For example Flavour or Dressing. Empty = the group’s name.' }), pick: pickOne('How many', [['one', 'Pick one'], ['upto1', 'Pick one or none'], ['many', 'Pick any']], { help: 'With a shared group, None = as the group says.' }), max: num('Most they can pick', { min: 2, max: 30, int: true, optional: true, when: ['pick', ['many']], help: 'Empty = no limit.' }), leave: { type: 'many', label: 'Leave out of this dish', from: 'groupOptions', if: 'group', max: 40 }, options: list('Answers', { name: t('Answer', { max: 40, required: true }), prices: { type: 'nums', label: 'Extra price', labels: 'dishSizes', money: true }, sizes: { type: 'many', label: 'Only in these sizes', from: 'dishSizeIndex', help: 'None chosen = every size.' } }, { max: 40, unless: 'group', addLabel: 'Add an answer' }) }, { only: ['simple'], max: 8, presets: true, addLabel: 'Add a question' }),
    prefs: list('Ways to have it (free)', { name: t('Option', { max: 40, required: true }) }, { only: ['pizza'], max: 8, addLabel: 'Add an option', help: 'For example No ranch or No pickles. Toppings are taken off in the builder.' }),
    pairs: many('Make it a combo with', 'dish', { max: 4, help: 'Empty = the usual three for its section.' }), sayAs: t('How the chef says it', { max: 40, help: 'Add …? Great combo!  For example a dip cup' }),
    stores: many('Only at these stores', 'store', { help: 'None chosen = every store.' }),
    hidden: bool('Off the menu', { help: 'For good, in every store. For today only, use Sold out.' }),
    suggest: pickOne('Suggest instead', 'dish', { help: 'Shown to the customer while this dish is sold out. None = the closest match on the menu (same kind, shared toppings, near the price).' }),
    fan: bool('Fan favorite', { help: 'Suggested as the fan favorite when another dish in its part of the menu is sold out.' }),
  }, keep: ['kind', 'image', 'small', 'soldOut'] },

  topping: { title: 'Topping', titles: 'Toppings', label: 'name', sort: true, add: true, soldOut: true, fields: {
    name: t('Name', { max: 40, required: true }), photo: photo('Close-up photo', { builtInFrom: 'image', help: 'Best as a cut-out with a clear background.' }), inBuilder: bool('Show in Build Your Own'), hidden: bool('Hide it everywhere'),
    sizes: many('Made in these sizes', 'pizzaSizeIndex', { help: 'None chosen = every size.' }),
    prices: { type: 'nums', label: 'Its price on each size', labels: 'pizzaSizes', money: true, blanks: true, help: 'Empty = the standard topping price for that size (Pizza prices).' },
  }, keep: ['image', 'soldOut'] },

  // a list of answers many dishes share (Additional toppings, Dips, Sauces …): a change here, or sold out at a store, reaches every dish using it
  group: { title: 'Option group', titles: 'Option groups', label: 'name', sort: true, add: true, fields: {
    name: t('Name', { max: 40, required: true, help: 'The customer sees it as the question, for example Additional toppings or Dips.' }),
    pick: pickOne('How many', [['many', 'Pick any'], ['upto1', 'Pick one or none'], ['one', 'Pick one']], { def: 'many' }),
    max: num('Most they can pick', { min: 2, max: 30, int: true, optional: true, when: ['pick', ['many']], help: 'Empty = no limit.' }),
    options: list('Answers', { name: t('Answer', { max: 40, required: true }), prices: { type: 'nums', label: 'Extra price', labels: 'pizzaSizes', money: true, blanks: true, help: 'On a dish with its own sizes: the first price is for its first size, and so on. Only the first filled = the same price on every size.' }, sizes: { type: 'many', label: 'Only in these sizes', from: 'pizzaSizeIndex', help: 'None chosen = every size.' } }, { max: 40, keyed: true, addLabel: 'Add an answer' }),
  } },

  // the lists under Type and What when making a deal: rename or hide the built-in ones, add your own
  dealSetup: { title: 'Deal types and picks', single: true, sections: [['Type', ['types']], ['What the customer picks', ['picks']]], fields: {
    types: list('Types', { name: t('Name in the list', { max: 50, required: true }), as: pickOne('Works like', [['bundle', 'Meal deal with one price'], ['code', 'Discount or promo code'], ['dine', 'Dine-in offer']], { required: true, hide: [['key', 'bundle|code|dine']] }), hidden: bool('Hide from the list') }, { max: 20, keyed: true, addLabel: 'Add a type', help: 'The three built-in types can be renamed or hidden. A type you add works like one of them, under its own name.' }),
    picks: list('Picks', { name: t('Name in the list', { max: 60, required: true }), choices: list('Choices', { name: t('Choice', { max: 40, required: true }), add: money('Extra price', { max: 99.99, help: '0 = included' }), then: pickOne('Then ask for', [['flav', 'A wing flavour'], ['soda', 'A soda flavour']], { help: 'None = nothing more.' }) }, { max: 12, hide: [['key', 'spec|top1|top2|side|bread|soda|flav|own']], addLabel: 'Add a choice' }), optional: bool('The customer can say no, thanks', { hide: [['key', 'spec|top1|top2|side|bread|soda|flav|own']] }), hidden: bool('Hide from the list') }, { max: 30, keyed: true, addLabel: 'Add a pick', help: 'The built-in picks can be renamed or hidden. A pick you add is a list of choices you can use in any meal deal.' }),
  } },

  builder: { title: 'Pizza prices', single: true, fields: {
    sizes: list('Pizza sizes', { inches: t('Size', { max: 8, required: true }), name: t('Name', { max: 16, required: true }), price: money('Cheese pizza'), topping: money('Each topping'), extraCheese: money('Extra cheese') }, { fixed: true }),
    crusts: list('Crusts', { name: t('Crust', { max: 24, required: true }), add: money('Adds'), note: t('Note', { max: 40 }), only: { type: 'many', label: 'Only in', from: 'pizzaSizeIndex' }, notFor: many('Not on', 'dish'), dishAdds: list('A different price on', { dish: pickOne('Dish', 'dish', { required: true }), add: money('Adds') }, { max: 10, addLabel: 'Add a dish' }), hidden: bool('Hide') }, { fixed: true }),
    sauces: list('Sauces', { name: t('Sauce', { max: 24, required: true }), hidden: bool('Hide') }, { max: 12, addLabel: 'Add a sauce' }),
  } },

  deal: { title: 'Deal', titles: 'Deals', label: 'title', sort: true, add: true, words: true, sections: [
    ['Deal', ['title', 'tag', 'line', 'photo']],
    ['What it does', ['kind', 'type', 'price', 'was', 'pizzaSize', 'parts', 'rule', 'buyCount', 'buyItems', 'getCount', 'getItems', 'getKind', 'percent', 'which', 'scope', 'items', 'dish', 'maxItems', 'needs']],
    ['Promo codes', ['auto', 'code', 'codes']],
    ['Rules', ['minimum', 'maximum', 'include', 'combine', 'newOnly', 'limitCustomer', 'limitTotal']],
    ['When and where', ['starts', 'ends', 'days', 'from', 'until', 'modes', 'stores', 'hidden']],
  ], fields: {
    title: t('Title', { max: 60, required: true }), tag: t('Short tag', { max: 24, help: 'For example Save $19' }), line: long('Small print', { max: 240 }), photo: photo('Ad picture', { builtInFrom: 'ad', help: 'Portrait, 4 wide by 5 high.' }),
    kind: pickOne('Type', [['bundle', 'Meal deal with one price'], ['code', 'Discount or promo code'], ['dine', 'Dine-in offer']], { required: true, named: 'dealType' }),
    type: pickOne('Type', 'dealTypeKey', { inner: true }),
    price: money('Price', { when: ['kind', ['bundle', 'dine']] }), was: money('Was', { when: ['kind', ['bundle']] }),
    pizzaSize: num('Pizza size number', { min: 1, max: 4, int: true, optional: true, when: ['kind', ['bundle']], help: '1 = Small, 2 = Medium, 3 = Large, 4 = X-Large. Empty = Large.' }),
    parts: list('What the customer picks', {
      name: t('Label', { max: 40, required: true }),
      kind: pickOne('What', 'dealPick', { required: true }),
      choices: list('Choices', { name: t('Choice', { max: 40, required: true, help: 'For example Boneless wings, 6 pcs' }), add: money('Extra price', { max: 99.99, help: '0 = included' }), then: pickOne('Then ask for', [['flav', 'A wing flavour'], ['soda', 'A soda flavour']], { help: 'None = nothing more.' }) }, { max: 12, when: ['kind', ['own']], addLabel: 'Add a choice', help: 'One choice only = it comes with the deal, nothing to pick.' }),
      optional: bool('The customer can say no, thanks', { when: ['kind', ['own']], help: 'Adds “No, thanks” to the choices.' }),
    }, { max: 8, when: ['kind', ['bundle']], addLabel: 'Add a pick', help: 'Nothing is picked for the customer: they choose the pizza, the soda, the flavour and the side themselves.' }),
    rule: pickOne('What the deal does', [['bogo', 'Buy some, get some cheaper or free'], ['percent', '% off'], ['amount', '$ off'], ['delivery', 'Free delivery'], ['free', 'A free dish on the first order']], { when: ['kind', ['code']] }),
    // buy some, get some
    buyCount: num('How many to buy', { min: 1, max: 20, int: true, half: true, def: 1, when: ['rule', ['bogo']] }),
    buyItems: many('Buy from these', 'dishOrGroup', { when: ['rule', ['bogo']], help: 'Any mix of dishes, sizes and whole menu sections.' }),
    getCount: num('How many they get cheaper', { min: 1, max: 20, int: true, half: true, def: 1, when: ['rule', ['bogo']] }),
    getItems: many('Get from these', 'dishOrGroup', { when: ['rule', ['bogo']], help: 'None chosen = the same items as above.' }),
    getKind: pickOne('The discount', [['free', 'Free'], ['percent', '% off'], ['amount', '$ off'], ['price', 'A fixed price']], { def: 'percent', half: true, when: ['rule', ['bogo']] }),
    percent: num('How much', { max: 999.99, dp: 2, half: true, when: ['rule', ['bogo', 'percent', 'amount']], hide: [['rule', 'bogo'], ['getKind', 'free']], help: 'The % off, the $ off, or the fixed price.' }),
    which: pickOne('Which one gets cheaper', [['cheapest', 'The cheapest item'], ['first', 'The first item added'], ['priciest', 'The most expensive item']], { def: 'cheapest', when: ['rule', ['bogo']] }),
    // % or $ off
    scope: pickOne('What it is taken off', [['order', 'The whole order'], ['items', 'Chosen items only'], ['except', 'All items except some']], { def: 'order', when: ['rule', ['percent', 'amount']], help: 'With $ off, chosen items get the amount off each one.' }),
    items: many('Items', 'dishOrGroup', { max: 60, when: ['scope', ['items', 'except']], help: 'The items it is for, or the ones left out.' }),
    dish: pickOne('On which dish', 'dish', { when: ['rule', ['free']] }),
    maxItems: num('Most items discounted on one order', { min: 1, max: 99, int: true, optional: true, when: ['rule', ['bogo', 'percent', 'amount']], hide: [['scope', 'order'], ['rule', 'percent|amount']], help: 'Empty = no maximum.' }),
    needs: t('Message until it works', { max: 60, help: 'Optional, for example a second large pizza. Empty = written by itself.', when: ['rule', ['bogo']] }),
    // codes
    auto: bool('Apply by itself', { def: true, help: 'On = the customer gets it without typing a code. Off = only with a code.', when: ['kind', ['code']] }),   // a deal saved before this switch existed has none, and the site counts that as On
    code: t('Main code', { max: 20, upper: true, when: ['kind', ['code']], help: 'Everyone can see and use this one. It can stay empty when the deal applies by itself or has its own codes below.' }),
    codes: list('More codes for this deal', { code: t('Code', { max: 20, upper: true, required: true }), note: t('What it is for', { max: 60, help: 'Only you see this.' }), starts: { type: 'date', label: 'Starts' }, ends: { type: 'date', label: 'Ends' }, single: bool('Single use', { help: 'Works for one order only.' }), off: bool('Switched off') }, { max: 300, codes: true, when: ['kind', ['code']], addLabel: 'Add a code', help: 'These codes are never shown on the website: only people you give them to can use them.' }),
    // rules
    minimum: money('Order has to be at least', { half: true, when: ['kind', ['code']], help: 'Before tax. Empty = any.' }), maximum: money('Order can be at most', { half: true, when: ['kind', ['code']], help: 'Before tax. Empty = any.' }),
    include: many('The bag must also have one of', 'dishOrGroup', { when: ['kind', ['code']], help: 'None chosen = no such rule.' }),
    combine: bool('Can be used with other deals', { when: ['kind', ['code']], help: 'Off = it is the only deal on the order: no second code and no meal deal with it.' }),
    newOnly: bool('First website order only', { when: ['rule', ['bogo', 'percent', 'amount', 'delivery']] }),
    limitCustomer: num('Uses per customer', { min: 1, max: 999, int: true, optional: true, half: true, when: ['kind', ['code']], help: 'Counted by phone number. Empty = no limit.' }),
    limitTotal: num('Uses in total', { min: 1, max: 999999, int: true, optional: true, half: true, when: ['kind', ['code']], help: 'All customers and codes together. Empty = no limit.' }),
    starts: { type: 'date', label: 'Starts', half: true }, ends: { type: 'date', label: 'Ends', half: true }, days: { type: 'many', label: 'Only on these days', from: 'day' },
    from: { type: 'time', label: 'From this hour', optional: true, half: true, help: 'Central time. Empty = all day.' }, until: { type: 'time', label: 'Until this hour', optional: true, half: true, help: 'An order for later counts by its pickup or delivery time.' },
    modes: many('Only for these orders', [['pickup', 'Pickup'], ['delivery', 'Delivery'], ['dinein', 'Dine-in']], { chips: true, when: ['kind', ['bundle', 'code']], none: 'None chosen = every kind of order.', help: 'Dine-in alone = shown as an offer at the counter, not ordered online.' }),
    stores: many('Only at these stores', 'store', { help: 'None chosen = every store.' }), hidden: bool('Switched off'),
  }, keep: ['ad', 'image', 'adds', 'dishSize', 'deliveryOnly', 'codeName'] },

  store: { title: 'Store', titles: 'Stores', label: 'name', sort: true, add: true, sections: [
    ['Store', ['name', 'address', 'city', 'phone', 'map', 'catering']],
    ['Online ordering hours', ['hours', 'closedDates']],
    ['Today', ['paused', 'pausedText', 'minutes', 'busy', 'busyMinutes', 'delivery']],
    ['On the map', ['lat', 'lon']],
  ], fields: {
    name: t('Name', { max: 40, required: true }), address: t('Street', { max: 80, required: true }), city: t('City, state, ZIP', { max: 60, required: true }), phone: t('Phone', { max: 24, required: true }),
    map: t('Directions link', { max: 300 }), catering: t('Catering order link', { max: 300 }),
    hours: list('Online ordering hours', { day: { type: 'select', label: 'Day', from: DAYS, fixed: true }, open: { type: 'time', label: 'Orders from' }, close: { type: 'time', label: 'Last order' }, closed: bool('Closed') }, { fixed: true, help: 'The times orders are taken, as on the Toast ordering site (for example 10:45 to 20:45).' }),
    closedDates: list('Closed on these dates', { date: { type: 'date', label: 'Date', required: true } }, { max: 60, addLabel: 'Add a date' }),
    paused: bool('Not taking online orders right now'), pausedText: t('Message', { max: 100 }), minutes: num('Minutes until an order is ready', { min: 5, max: 120, int: true, help: 'Customers see this to 5 minutes more, for example 20 to 25 min.' }), delivery: bool('Delivers'),
    busy: bool('Busy right now', { help: 'Shows “Busy right now” and uses the longer time below.' }), busyMinutes: num('Minutes until ready when busy', { min: 5, max: 180, int: true }),
    lat: num('Latitude', { min: -90, max: 90, dp: 5 }), lon: num('Longitude', { min: -180, max: 180, dp: 5 }), hidden: bool('Hide this store'),
  } },

  catering: { title: 'Catering', single: true, sections: [
    ['Card and pop-up in the app', ['kicker', 'line', 'popTitle', 'note', 'photo']],
    ['Pizza prices', ['tiers', 'pizzaNote', 'adds']],
    ['Everything else', ['blocks']],
  ], fields: {
    kicker: t('Small line on the card', { max: 60 }), line: long('What you feed', { max: 160 }), popTitle: t('Pop-up headline', { max: 40 }), note: t('Small print', { max: 120 }), photo: photo('Picture', { builtIn: 'assets/img/app/spread.webp', help: 'Best as a cut-out with a clear background.' }),
    tiers: list('Pizza prices by group size', { name: t('Name', { max: 24, required: true }), people: t('People', { max: 24, required: true }), from: num('From how many', { max: 1000, int: true }), price: money('Per 14” pizza', { required: true }) }, { fixed: true }),
    pizzaNote: long('Line above the prices', { max: 200 }), adds: list('Pizza extras', { name: t('Extra', { max: 60, required: true }), price: t('Price', { max: 24, required: true }) }, { max: 8, addLabel: 'Add an extra' }),
    blocks: list('Catering menu', { name: t('Tab', { max: 24, required: true }), title: t('Headline', { max: 40 }), note: long('Note', { max: 400 }), photo: photo('Picture', { builtInFrom: 'image' }), rows: list('Items', { name: t('Item', { max: 60, required: true }), detail: t('Detail', { max: 60 }), price: t('Price', { max: 24, required: true }) }, { max: 20, addLabel: 'Add an item' }) }, { max: 10, addLabel: 'Add a tab', keep: ['key', 'image'] }),
  } },

  page: { title: 'Page', titles: 'Pages', label: 'title', pages: true, fields: {
    title: t('Name in Google and the browser tab', { max: 120 }), description: long('Text in Google', { max: 240 }), hidden: bool('Hide this page'),
  }, keep: ['texts', 'images'] },
};

export { types, DAYS, DEAL_TYPES, DEAL_PICKS };
