import { PurchaseLot, SaleLine } from '../src/modules/inventory/domain/fifo';

/** Тестовые данные из задания. Суммы в копейках. */
export const rub = (n: number) => n * 100;

export const PURCHASES_A: PurchaseLot[] = [
  { id: 1, date: '2026-12-01', quantity: 1, unitCost: rub(800) },
  { id: 2, date: '2026-12-03', quantity: 3, unitCost: rub(1000) },
];
export const PURCHASES_B: PurchaseLot[] = [{ id: 3, date: '2026-12-04', quantity: 5, unitCost: rub(600) }];

/** id 1 — Ozon, Товар А; id 2 — WB, Товар А; id 3 — Ozon, Товар Б. */
export const SALES_A: SaleLine[] = [
  { id: 1, date: '2026-12-05', quantity: 2 },
  { id: 2, date: '2026-12-06', quantity: 1 },
];
export const SALES_B: SaleLine[] = [{ id: 3, date: '2026-12-07', quantity: 2 }];
