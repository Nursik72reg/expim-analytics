/**
 * Сборка управленческого отчёта из строк «товар × площадка».
 * Чистые функции, суммы — в копейках.
 */
import { ExpenseType, Marketplace } from '../../../shared/types';

export interface ReportRow {
  productId: number;
  productName: string;
  marketplace: Marketplace;
  units: number;
  revenue: number;
  cogs: number;
  expenses: number;
  shortageQty: number;
}

export interface Metrics {
  units: number;
  revenue: number;
  cogs: number;
  expenses: number;
  profit: number;
  /** Маржинальность в процентах; null, если выручки нет. */
  marginPct: number | null;
  shortageQty: number;
}

export interface Report {
  totals: Metrics;
  byProduct: (Metrics & { productId: number; productName: string })[];
  byMarketplace: (Metrics & { marketplace: Marketplace })[];
  rows: (Metrics & { productId: number; productName: string; marketplace: Marketplace })[];
}

type Sums = Pick<Metrics, 'units' | 'revenue' | 'cogs' | 'expenses' | 'shortageQty'>;

/** Прибыль = выручка − себестоимость − расходы; маржа = прибыль / выручка. */
export function calcMetrics(s: Sums): Metrics {
  const profit = s.revenue - s.cogs - s.expenses;
  return {
    ...s,
    profit,
    marginPct: s.revenue > 0 ? Math.round((profit / s.revenue) * 10000) / 100 : null,
  };
}

function sum(rows: Sums[]): Sums {
  const acc: Sums = { units: 0, revenue: 0, cogs: 0, expenses: 0, shortageQty: 0 };
  for (const r of rows) {
    acc.units += r.units;
    acc.revenue += r.revenue;
    acc.cogs += r.cogs;
    acc.expenses += r.expenses;
    acc.shortageQty += r.shortageQty;
  }
  return acc;
}

function groupBy<K>(rows: ReportRow[], key: (r: ReportRow) => K): Map<K, ReportRow[]> {
  const groups = new Map<K, ReportRow[]>();
  for (const row of rows) groups.set(key(row), [...(groups.get(key(row)) ?? []), row]);
  return groups;
}

export function buildReport(rows: ReportRow[]): Report {
  return {
    totals: calcMetrics(sum(rows)),
    byProduct: [...groupBy(rows, (r) => r.productId).values()]
      .map((group) => ({
        productId: group[0].productId,
        productName: group[0].productName,
        ...calcMetrics(sum(group)),
      }))
      .sort((a, b) => b.profit - a.profit),
    byMarketplace: [...groupBy(rows, (r) => r.marketplace).values()]
      .map((group) => ({ marketplace: group[0].marketplace, ...calcMetrics(sum(group)) }))
      .sort((a, b) => b.profit - a.profit),
    rows: rows.map((r) => ({
      productId: r.productId,
      productName: r.productName,
      marketplace: r.marketplace,
      ...calcMetrics(r),
    })),
  };
}

export interface ExpenseRow {
  marketplace: Marketplace;
  type: ExpenseType;
  amount: number;
}

/** Расходы по видам и по площадкам, от больших к меньшим. */
export function buildExpenseBreakdown(rows: ExpenseRow[]) {
  const byType = new Map<ExpenseType, number>();
  const byMarketplace = new Map<
    Marketplace,
    { total: number; byType: Partial<Record<ExpenseType, number>> }
  >();
  for (const r of rows) {
    byType.set(r.type, (byType.get(r.type) ?? 0) + r.amount);
    const m = byMarketplace.get(r.marketplace) ?? { total: 0, byType: {} };
    m.total += r.amount;
    m.byType[r.type] = (m.byType[r.type] ?? 0) + r.amount;
    byMarketplace.set(r.marketplace, m);
  }
  return {
    total: rows.reduce((s, r) => s + r.amount, 0),
    byType: [...byType.entries()]
      .map(([type, amount]) => ({ type, amount }))
      .sort((a, b) => b.amount - a.amount),
    byMarketplace: [...byMarketplace.entries()]
      .map(([marketplace, v]) => ({ marketplace, ...v }))
      .sort((a, b) => b.total - a.total),
  };
}
