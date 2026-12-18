// Every screen of the ordering app, by the name in its address (/order = menu, /order/bag = bag, /order/track/1042 = order …)
import type { ComponentType } from 'react';
import Menu from './Menu';
import Deals from './Deals';
import Bag from './Bag';
import Checkout from './Checkout';
import Confirmed from './Confirmed';
import Tracker from './Tracker';
import Orders from './Orders';
import More from './More';
import Build from './Build';
import Search from './Search';
import Account from './Account';

export const VIEW: Record<string, ComponentType<{ arg?: string }>> = { menu: Menu, deals: Deals, bag: Bag, checkout: Checkout, confirmed: Confirmed, order: Tracker, orders: Orders, more: More, build: Build, search: Search, account: Account };
