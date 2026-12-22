import { toRubles } from '../../shared/money';
import { Metrics } from './domain/report';
import { SaleDetails, SaleView, saleMetrics } from './domain/sale-details';
import { ReportResult } from './reporting.service';

/** Ответы API модуля: копейки → рубли. */
const presentMetrics = (m: Metrics) => ({
  units: m.units,
  revenue: toRubles(m.revenue),
  cogs: toRubles(m.cogs),
  expenses: toRubles(m.expenses),
  profit: toRubles(m.profit),
  marginPct: m.marginPct,
  shortageQty: m.shortageQty,
});

export const presentReport = ({ period, report, expenses, stock, operations, warnings }: ReportResult) => ({
  period,
  totals: {
    ...presentMetrics(report.totals),
    stockValue: toRubles(stock.totalValue),
    stockQuantity: stock.totalQuantity,
  },
  byProduct: report.byProduct.map((p) => ({
    productId: p.productId,
    productName: p.productName,
    ...presentMetrics(p),
  })),
  byMarketplace: report.byMarketplace.map((m) => ({ marketplace: m.marketplace, ...presentMetrics(m) })),
  rows: report.rows.map((r) => ({
    productId: r.productId,
    productName: r.productName,
    marketplace: r.marketplace,
    ...presentMetrics(r),
  })),
  expenses: {
    total: toRubles(expenses.total),
    byType: expenses.byType.map((e) => ({ type: e.type, amount: toRubles(e.amount) })),
    byMarketplace: expenses.byMarketplace.map((m) => ({
      marketplace: m.marketplace,
      total: toRubles(m.total),
      commission: toRubles(m.byType.commission ?? 0),
      logistics: toRubles(m.byType.logistics ?? 0),
      advertising: toRubles(m.byType.advertising ?? 0),
    })),
  },
  operations: operations.map((o) => ({
    kind: o.kind,
    saleId: o.saleId,
    returnId: o.returnId,
    date: o.date,
    productId: o.productId,
    productName: o.productName,
    marketplace: o.marketplace,
    quantity: o.quantity,
    revenue: toRubles(o.revenue),
    cogs: toRubles(o.cogs),
    expenses: toRubles(o.expenses),
    profit: toRubles(o.revenue - o.cogs - o.expenses),
    shortageQty: o.shortageQty,
  })),
  warnings,
});

/** Продажа в списке: показатели без учёта возвратов, возвраты — отдельным полем. */
export const presentSale = (s: SaleView) => {
  const m = saleMetrics(s);
  return {
    id: s.id,
    productId: s.productId,
    productName: s.productName,
    marketplace: s.marketplace,
    externalId: s.externalId,
    source: s.source,
    date: s.soldAt,
    quantity: s.quantity,
    unitPrice: toRubles(s.unitPrice),
    revenue: toRubles(m.revenue),
    cogs: toRubles(m.cogs),
    expenses: toRubles(m.expenses),
    profit: toRubles(m.profit),
    shortageQty: s.shortageQty,
    returnedQty: s.returnedQty,
  };
};

export const presentSaleDetails = (d: SaleDetails) => ({
  sale: presentSale(d.sale),
  allocations: d.lots.map((l) => ({
    purchaseId: l.purchaseId,
    purchasedAt: l.purchasedAt,
    quantity: l.quantity,
    unitCost: toRubles(l.unitCost),
    total: toRubles(l.total),
  })),
  expenses: d.expenses.map((e) => ({ type: e.type, amount: toRubles(e.amount) })),
  returns: d.returns.map((r) => ({
    id: r.id,
    date: r.returnedAt,
    quantity: r.quantity,
    refund: toRubles(r.refund),
    cogsRestored: toRubles(r.cogsRestored),
  })),
  totals: {
    revenue: toRubles(d.totals.revenue),
    cogs: toRubles(d.totals.cogs),
    expenses: toRubles(d.totals.expenses),
    profit: toRubles(d.totals.profit),
    marginPct: d.totals.marginPct,
  },
});
