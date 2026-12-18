// Every sheet, by kind: openSheet('item', { id }) shows ItemSheet with those props (lib/order/ui.ts).
import type { ComponentType } from 'react';
import ItemSheet from './ItemSheet';
import SimpleSheet from './SimpleSheet';
import DealSheet from './DealSheet';
import StoreSheet from './StoreSheet';
import BagSheet from './BagSheet';
import ReviewSheet from './ReviewSheet';
import AccountSheet from './AccountSheet';
import UpsellSheet from './UpsellSheet';
import CaterSheet from './CaterSheet';
import ZoomSheet from './ZoomSheet';
import SoldSheet from './SoldSheet';
import { DetailsSheet, AddrSheet, DeleteSheet } from './AccountEdit';

export const SHEETS: Record<string, ComponentType<any>> = { item: ItemSheet, simple: SimpleSheet, deal: DealSheet, store: StoreSheet, bag: BagSheet, review: ReviewSheet, account: AccountSheet, up: UpsellSheet, cater: CaterSheet, zoom: ZoomSheet, sold: SoldSheet, 'acct-details': DetailsSheet, 'acct-addr': AddrSheet, 'acct-del': DeleteSheet };
