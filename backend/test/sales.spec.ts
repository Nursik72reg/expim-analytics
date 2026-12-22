import { calcMetrics } from '../src/modules/reporting/domain/report';
import { SaleView, buildSaleDetails, saleMetrics } from '../src/modules/reporting/domain/sale-details';
import { checkReturn, diffSale, normalizeExpenses } from '../src/modules/sales/domain/sale';
import { rub } from './fixtures';

describe('Правила продаж', () => {
  const stored = {
    productId: 1,
    soldAt: '2026-12-05',
    quantity: 2,
    unitPrice: rub(1500),
    expenses: { commission: rub(300), logistics: rub(100), advertising: rub(150) },
  };

  it('та же продажа при повторном импорте не считается изменённой', () => {
    expect(diffSale(stored, { ...stored, expenses: { ...stored.expenses } }).any).toBe(false);
  });

  it('нулевой расход и отсутствующий расход — одно и то же', () => {
    expect(normalizeExpenses({ commission: rub(300), advertising: 0 })).toEqual({ commission: rub(300) });
    const noAds = { ...stored, expenses: { commission: rub(300), logistics: rub(100) } };
    expect(diffSale(noAds, { ...noAds, expenses: { ...noAds.expenses, advertising: 0 } }).any).toBe(false);
  });

  it('изменение расхода не требует пересчёта FIFO, изменение даты или количества — требует', () => {
    const commission = diffSale(stored, {
      ...stored,
      expenses: { ...stored.expenses, commission: rub(320) },
    });
    expect(commission).toMatchObject({ any: true, expenses: true, movement: false });
    expect(diffSale(stored, { ...stored, soldAt: '2026-12-02' }).movement).toBe(true);
    expect(diffSale(stored, { ...stored, quantity: 3 }).movement).toBe(true);
    expect(diffSale(stored, { ...stored, unitPrice: rub(1400) })).toMatchObject({
      price: true,
      movement: false,
    });
  });

  it('возврат нельзя оформить раньше продажи и больше, чем продано', () => {
    const sale = { soldAt: '2026-12-05', quantity: 2, returnedQty: 1 };
    expect(checkReturn(sale, { date: '2026-12-08', quantity: 1 })).toBeNull();
    expect(checkReturn(sale, { date: '2026-12-04', quantity: 1 })?.code).toBe('RETURN_BEFORE_SALE');
    expect(checkReturn(sale, { date: '2026-12-08', quantity: 2 })?.code).toBe('RETURN_EXCEEDS_SALE');
    expect(checkReturn({ ...sale, returnedQty: 2 }, { date: '2026-12-08', quantity: 1 })?.code).toBe(
      'RETURN_EXCEEDS_SALE',
    );
  });
});

describe('Расчёт одной продажи', () => {
  // Ozon, Товар А из задания: 2 шт. × 1500, списано 800 + 1000, расходы 550
  const sale: SaleView = {
    id: 1,
    productId: 1,
    productName: 'Товар А',
    marketplace: 'ozon',
    externalId: 'OZ-0001',
    source: 'import',
    soldAt: '2026-12-05',
    quantity: 2,
    unitPrice: rub(1500),
    cogs: rub(1800),
    expenses: rub(550),
    shortageQty: 0,
    returnedQty: 0,
  };
  const lots = [
    { purchaseId: 1, purchasedAt: '2026-12-01', returnId: null, quantity: 1, unitCost: rub(800) },
    { purchaseId: 2, purchasedAt: '2026-12-03', returnId: null, quantity: 1, unitCost: rub(1000) },
  ];
  const expenses = [{ type: 'commission' as const, amount: rub(550) }];

  it('без возвратов: выручка 3 000, себестоимость 1 800, прибыль 650', () => {
    const details = buildSaleDetails(sale, lots, expenses, []);
    expect(details.totals).toMatchObject({
      revenue: rub(3000),
      cogs: rub(1800),
      expenses: rub(550),
      profit: rub(650),
    });
    expect(details.lots.map((l) => l.total)).toEqual([rub(800), rub(1000)]);
    expect(details.totals).toEqual(saleMetrics(sale));
  });

  it('с возвратом 1 шт.: выручка и себестоимость уменьшаются, расходы остаются', () => {
    const returned = [
      ...lots,
      { purchaseId: 2, purchasedAt: '2026-12-03', returnId: 7, quantity: 1, unitCost: rub(1000) },
    ];
    const details = buildSaleDetails({ ...sale, returnedQty: 1 }, returned, expenses, [
      { id: 7, returnedAt: '2026-12-08', quantity: 1 },
    ]);
    expect(details.returns).toEqual([
      { id: 7, returnedAt: '2026-12-08', quantity: 1, refund: rub(1500), cogsRestored: rub(1000) },
    ]);
    expect(details.totals).toMatchObject({ revenue: rub(1500), cogs: rub(800), profit: rub(150) });
    expect(details.lots).toHaveLength(2); // обратная запись — не партия списания
  });

  it('маржа продажи считается той же формулой, что и в отчёте', () => {
    const fromReport = calcMetrics({
      units: 2,
      revenue: rub(3000),
      cogs: rub(1800),
      expenses: rub(550),
      shortageQty: 0,
    });
    expect(saleMetrics(sale).marginPct).toBe(fromReport.marginPct);
  });
});
