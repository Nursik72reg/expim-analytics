/**
 * Расчёт одной продажи: из чего сложились её выручка, себестоимость и прибыль.
 * Чистые функции, суммы — в копейках.
 */
import { ExpenseType, Marketplace } from '../../../shared/types';
import { Metrics, calcMetrics } from './report';

export interface SaleView {
  id: number;
  productId: number;
  productName: string;
  marketplace: Marketplace;
  externalId: string;
  source: 'manual' | 'import';
  soldAt: string;
  quantity: number;
  unitPrice: number;
  /** Себестоимость списанного продажей, без учёта возвратов. */
  cogs: number;
  expenses: number;
  /** Продано больше, чем удалось списать с партий. */
  shortageQty: number;
  returnedQty: number;
}

export interface SaleAllocation {
  purchaseId: number;
  purchasedAt: string;
  returnId: number | null;
  quantity: number;
  unitCost: number;
}

export interface SaleDetails {
  sale: SaleView;
  /** Партии, с которых списан товар. */
  lots: { purchaseId: number; purchasedAt: string; quantity: number; unitCost: number; total: number }[];
  expenses: { type: ExpenseType; amount: number }[];
  returns: { id: number; returnedAt: string; quantity: number; refund: number; cogsRestored: number }[];
  /** Итог по продаже с учётом возвратов — по тем же формулам, что и отчёт. */
  totals: Metrics;
}

/** Показатели продажи без учёта возвратов (так она показана в списке продаж). */
export function saleMetrics(sale: SaleView): Metrics {
  return calcMetrics({
    units: sale.quantity,
    revenue: sale.quantity * sale.unitPrice,
    cogs: sale.cogs,
    expenses: sale.expenses,
    shortageQty: sale.shortageQty,
  });
}

export function buildSaleDetails(
  sale: SaleView,
  allocations: SaleAllocation[],
  expenses: { type: ExpenseType; amount: number }[],
  returns: { id: number; returnedAt: string; quantity: number }[],
): SaleDetails {
  const restoredBy = (returnId: number) =>
    allocations.filter((a) => a.returnId === returnId).reduce((sum, a) => sum + a.quantity * a.unitCost, 0);

  const returnLines = returns.map((r) => ({
    id: r.id,
    returnedAt: r.returnedAt,
    quantity: r.quantity,
    refund: r.quantity * sale.unitPrice,
    cogsRestored: restoredBy(r.id),
  }));

  return {
    sale,
    lots: allocations
      .filter((a) => a.returnId === null)
      .map((a) => ({
        purchaseId: a.purchaseId,
        purchasedAt: a.purchasedAt,
        quantity: a.quantity,
        unitCost: a.unitCost,
        total: a.quantity * a.unitCost,
      })),
    expenses,
    returns: returnLines,
    totals: calcMetrics({
      units: sale.quantity - sale.returnedQty,
      revenue: sale.quantity * sale.unitPrice - returnLines.reduce((s, r) => s + r.refund, 0),
      cogs: sale.cogs - returnLines.reduce((s, r) => s + r.cogsRestored, 0),
      expenses: sale.expenses,
      shortageQty: sale.shortageQty,
    }),
  };
}
