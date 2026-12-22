import { allocateFifo, saleCogs } from '../src/modules/inventory/domain/fifo';
import { summarizeStock } from '../src/modules/inventory/domain/stock';
import { ReportRow, buildExpenseBreakdown, buildReport } from '../src/modules/reporting/domain/report';
import { PURCHASES_A, PURCHASES_B, SALES_A, SALES_B, rub } from './fixtures';

describe('Итоговые показатели отчёта на тестовых данных', () => {
  const a = allocateFifo(PURCHASES_A, SALES_A);
  const b = allocateFifo(PURCHASES_B, SALES_B);

  const rows: ReportRow[] = [
    {
      productId: 1,
      productName: 'Товар А',
      marketplace: 'ozon',
      units: 2,
      revenue: rub(2 * 1500),
      cogs: saleCogs(a.allocations, 1),
      expenses: rub(300 + 100 + 150),
      shortageQty: 0,
    },
    {
      productId: 1,
      productName: 'Товар А',
      marketplace: 'wb',
      units: 1,
      revenue: rub(1500),
      cogs: saleCogs(a.allocations, 2),
      expenses: rub(150 + 50 + 100),
      shortageQty: 0,
    },
    {
      productId: 2,
      productName: 'Товар Б',
      marketplace: 'ozon',
      units: 2,
      revenue: rub(2 * 1200),
      cogs: saleCogs(b.allocations, 3),
      expenses: rub(240 + 120 + 80),
      shortageQty: 0,
    },
  ];
  const report = buildReport(rows);

  it('выручка 6 900, себестоимость 4 000, расходы 1 290, прибыль 1 610, маржа ≈ 23,3 %', () => {
    expect(report.totals.revenue).toBe(rub(6900));
    expect(report.totals.cogs).toBe(rub(4000));
    expect(report.totals.expenses).toBe(rub(1290));
    expect(report.totals.profit).toBe(rub(1610));
    expect(report.totals.marginPct).toBeCloseTo(23.33, 2);
  });

  it('по товарам: А — 850, Б — 760; сумма равна общей прибыли', () => {
    expect(report.byProduct.map((p) => [p.productName, p.profit])).toEqual([
      ['Товар А', rub(850)],
      ['Товар Б', rub(760)],
    ]);
    expect(report.byProduct.reduce((s, p) => s + p.profit, 0)).toBe(report.totals.profit);
  });

  it('по площадкам: Ozon — 1 410, WB — 200; сумма равна общей прибыли', () => {
    expect(report.byMarketplace.map((m) => [m.marketplace, m.profit])).toEqual([
      ['ozon', rub(1410)],
      ['wb', rub(200)],
    ]);
    expect(report.byMarketplace.reduce((s, m) => s + m.profit, 0)).toBe(report.totals.profit);
  });

  it('остатки: 2 800', () => {
    const stock = summarizeStock([
      {
        purchaseId: 1,
        productId: 1,
        productName: 'Товар А',
        purchasedAt: '2026-12-01',
        quantity: 1,
        unitCost: rub(800),
        remaining: a.remaining[1],
      },
      {
        purchaseId: 2,
        productId: 1,
        productName: 'Товар А',
        purchasedAt: '2026-12-03',
        quantity: 3,
        unitCost: rub(1000),
        remaining: a.remaining[2],
      },
      {
        purchaseId: 3,
        productId: 2,
        productName: 'Товар Б',
        purchasedAt: '2026-12-04',
        quantity: 5,
        unitCost: rub(600),
        remaining: b.remaining[3],
      },
    ]);
    expect(stock.totalValue).toBe(rub(2800));
    expect(stock.products.map((p) => [p.productName, p.quantity, p.value])).toEqual([
      ['Товар А', 1, rub(1000)],
      ['Товар Б', 3, rub(1800)],
    ]);
  });

  it('без выручки маржа не определена, а не равна нулю или бесконечности', () => {
    expect(buildReport([]).totals.marginPct).toBeNull();
  });

  it('расходы: самая большая статья — комиссия, самая дорогая площадка — Ozon', () => {
    const breakdown = buildExpenseBreakdown([
      { marketplace: 'ozon', type: 'commission', amount: rub(540) },
      { marketplace: 'ozon', type: 'logistics', amount: rub(220) },
      { marketplace: 'ozon', type: 'advertising', amount: rub(230) },
      { marketplace: 'wb', type: 'commission', amount: rub(150) },
      { marketplace: 'wb', type: 'logistics', amount: rub(50) },
      { marketplace: 'wb', type: 'advertising', amount: rub(100) },
    ]);
    expect(breakdown.total).toBe(rub(1290));
    expect(breakdown.byType[0]).toEqual({ type: 'commission', amount: rub(690) });
    expect(breakdown.byMarketplace[0]).toMatchObject({ marketplace: 'ozon', total: rub(990) });
  });
});
