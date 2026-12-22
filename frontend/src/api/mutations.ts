import { send } from './client';
import type { ImportRun, Marketplace, Product, Purchase } from './types';

export const createProduct = (name: string) => send<Product>('POST', '/products', { name });

export const createPurchase = (dto: {
  productId: number;
  date: string;
  quantity: number;
  unitCost: number;
}) => send<Purchase>('POST', '/purchases', dto);

export const createSale = (dto: {
  productId: number;
  marketplace: Marketplace;
  date: string;
  quantity: number;
  unitPrice: number;
  expenses: { commission: number; logistics: number; advertising: number };
}) => send<{ id: number }>('POST', '/sales', dto);

export const createReturn = (saleId: number, dto: { date: string; quantity: number }) =>
  send<{ id: number }>('POST', `/sales/${saleId}/returns`, dto);

export const runImport = (marketplace: Marketplace) => send<ImportRun>('POST', `/import/${marketplace}`);

/** Имитация площадки: переключить, какие данные она сейчас отдаёт. */
export const setMockScenario = (marketplace: Marketplace, scenario: string | null) =>
  send<unknown>('PUT', `/mock-marketplaces/${marketplace}/scenario`, { scenario });
