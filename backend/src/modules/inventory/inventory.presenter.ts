import { toRubles } from '../../shared/money';
import { StockSummary } from './domain/stock';
import { PurchaseRecord } from './purchases.repository';

/** Ответы API модуля: копейки → рубли. */
export const presentPurchase = (p: PurchaseRecord) => ({
  id: p.id,
  productId: p.productId,
  productName: p.productName,
  date: p.purchasedAt,
  quantity: p.quantity,
  unitCost: toRubles(p.unitCost),
  total: toRubles(p.quantity * p.unitCost),
});

export const presentStock = (summary: StockSummary, asOf?: string) => ({
  asOf: asOf ?? null,
  totalQuantity: summary.totalQuantity,
  totalValue: toRubles(summary.totalValue),
  products: summary.products.map((p) => ({
    productId: p.productId,
    productName: p.productName,
    quantity: p.quantity,
    value: toRubles(p.value),
    lots: p.lots.map((l) => ({
      purchaseId: l.purchaseId,
      purchasedAt: l.purchasedAt,
      purchasedQuantity: l.quantity,
      remaining: l.remaining,
      unitCost: toRubles(l.unitCost),
      value: toRubles(l.value),
    })),
  })),
});
