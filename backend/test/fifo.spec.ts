import { allocateFifo, saleCogs } from '../src/modules/inventory/domain/fifo';
import { PURCHASES_A, PURCHASES_B, SALES_A, SALES_B, rub } from './fixtures';

describe('FIFO на тестовых данных из задания', () => {
  const a = allocateFifo(PURCHASES_A, SALES_A);
  const b = allocateFifo(PURCHASES_B, SALES_B);

  it('Ozon, Товар А: 1 шт × 800 + 1 шт × 1000 = 1 800', () => {
    expect(a.allocations.filter((x) => x.saleId === 1)).toEqual([
      { saleId: 1, purchaseId: 1, returnId: null, quantity: 1, unitCost: rub(800), date: '2026-12-05' },
      { saleId: 1, purchaseId: 2, returnId: null, quantity: 1, unitCost: rub(1000), date: '2026-12-05' },
    ]);
    expect(saleCogs(a.allocations, 1)).toBe(rub(1800));
  });

  it('WB, Товар А: 1 шт × 1000 = 1 000', () => {
    expect(saleCogs(a.allocations, 2)).toBe(rub(1000));
  });

  it('Ozon, Товар Б: 2 шт × 600 = 1 200', () => {
    expect(saleCogs(b.allocations, 3)).toBe(rub(1200));
  });

  it('общая себестоимость 4 000, недостач нет', () => {
    const total = saleCogs(a.allocations, 1) + saleCogs(a.allocations, 2) + saleCogs(b.allocations, 3);
    expect(total).toBe(rub(4000));
    expect(a.shortages).toEqual({ 1: 0, 2: 0 });
    expect(b.shortages).toEqual({ 3: 0 });
  });

  it('остатки: А — 1 шт по 1000, Б — 3 шт по 600', () => {
    expect(a.remaining).toEqual({ 1: 0, 2: 1 });
    expect(b.remaining).toEqual({ 3: 3 });
    expect(a.remaining[2] * rub(1000) + b.remaining[3] * rub(600)).toBe(rub(2800));
  });
});

describe('FIFO: операции задним числом', () => {
  it('продажа, добавленная задним числом, забирает раннюю партию и сдвигает остальные', () => {
    // 02.12 продана 1 шт — раньше, чем пришла вторая партия
    const backdated = { id: 10, date: '2026-12-02', quantity: 1 };
    const result = allocateFifo(PURCHASES_A, [...SALES_A, backdated]);

    expect(saleCogs(result.allocations, 10)).toBe(rub(800)); // забрала партию по 800
    expect(saleCogs(result.allocations, 1)).toBe(rub(2000)); // было 1 800
    expect(saleCogs(result.allocations, 2)).toBe(rub(1000));
    expect(result.remaining).toEqual({ 1: 0, 2: 0 });
  });

  it('результат не зависит от порядка, в котором операции внесены в систему', () => {
    const backdated = { id: 10, date: '2026-12-02', quantity: 1 };
    const forward = allocateFifo(PURCHASES_A, [backdated, ...SALES_A]);
    const reversed = allocateFifo([...PURCHASES_A].reverse(), [...SALES_A, backdated].reverse());
    expect(reversed).toEqual(forward);
  });

  it('поступление задним числом закрывает недостачу', () => {
    const sale = [{ id: 1, date: '2026-12-05', quantity: 2 }];
    const before = allocateFifo([{ id: 1, date: '2026-12-01', quantity: 1, unitCost: rub(800) }], sale);
    expect(before.shortages[1]).toBe(1);

    const after = allocateFifo(
      [
        { id: 1, date: '2026-12-01', quantity: 1, unitCost: rub(800) },
        { id: 2, date: '2026-12-04', quantity: 1, unitCost: rub(900) },
      ],
      sale,
    );
    expect(after.shortages[1]).toBe(0);
    expect(saleCogs(after.allocations, 1)).toBe(rub(1700));
  });
});

describe('FIFO: недостача', () => {
  it('продажа больше остатка: покрытая часть по цене партии, остальное — недостача', () => {
    const result = allocateFifo(
      [{ id: 1, date: '2026-12-01', quantity: 2, unitCost: rub(500) }],
      [{ id: 1, date: '2026-12-02', quantity: 5 }],
    );
    expect(result.shortages[1]).toBe(3);
    expect(saleCogs(result.allocations, 1)).toBe(rub(1000));
  });

  it('партия, пришедшая позже продажи, под неё не списывается', () => {
    const result = allocateFifo(
      [{ id: 1, date: '2026-12-10', quantity: 5, unitCost: rub(500) }],
      [{ id: 1, date: '2026-12-02', quantity: 1 }],
    );
    expect(result.shortages[1]).toBe(1);
    expect(result.allocations).toEqual([]);
    expect(result.remaining[1]).toBe(5);
  });
});

describe('FIFO: возвраты', () => {
  it('возврат возвращает товар в ту партию, из которой он был списан последним', () => {
    const result = allocateFifo(PURCHASES_A, SALES_A, [
      { id: 1, saleId: 1, date: '2026-12-08', quantity: 1 },
    ]);
    // продажа 1 списала 800 + 1000; вернулась единица по 1000
    expect(saleCogs(result.allocations, 1)).toBe(rub(800));
    expect(result.remaining).toEqual({ 1: 0, 2: 2 });
    // обратная запись датирована возвратом: остаток «на 07.12» его ещё не видит
    expect(result.allocations.find((a) => a.returnId === 1)).toMatchObject({
      purchaseId: 2,
      date: '2026-12-08',
    });
  });

  it('возвращённый товар снова продаётся по своей исходной цене', () => {
    const result = allocateFifo(
      [
        { id: 1, date: '2026-12-01', quantity: 1, unitCost: rub(800) },
        { id: 2, date: '2026-12-03', quantity: 1, unitCost: rub(1000) },
      ],
      [
        { id: 1, date: '2026-12-04', quantity: 1 },
        { id: 2, date: '2026-12-10', quantity: 1 },
      ],
      [{ id: 1, saleId: 1, date: '2026-12-05', quantity: 1 }],
    );
    expect(saleCogs(result.allocations, 1)).toBe(0); // продали и вернули
    expect(saleCogs(result.allocations, 2)).toBe(rub(800)); // вернувшаяся единица старшей партии
    expect(result.remaining).toEqual({ 1: 0, 2: 1 });
  });
});
