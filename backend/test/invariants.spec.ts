import { PurchaseLot, ReturnLine, SaleLine, allocateFifo } from '../src/modules/inventory/domain/fifo';

/** Детерминированный генератор случайных чисел — тест воспроизводим. */
function prng(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

describe('FIFO: инварианты на случайных данных', () => {
  it('товар не появляется и не исчезает; каждая единица списана по цене своей партии', () => {
    for (let seed = 1; seed <= 300; seed++) {
      const rnd = prng(seed);
      const int = (min: number, max: number) => min + Math.floor(rnd() * (max - min + 1));
      const day = () => `2026-12-${String(int(1, 28)).padStart(2, '0')}`;

      const purchases: PurchaseLot[] = Array.from({ length: int(0, 6) }, (_, i) => ({
        id: i + 1,
        date: day(),
        quantity: int(1, 10),
        unitCost: int(1, 50) * 1000,
      }));
      const sales: SaleLine[] = Array.from({ length: int(0, 8) }, (_, i) => ({
        id: i + 1,
        date: day(),
        quantity: int(1, 8),
      }));
      const returns: ReturnLine[] = sales
        .filter(() => rnd() < 0.3)
        .map((s, i) => ({ id: i + 1, saleId: s.id, date: day(), quantity: int(1, s.quantity) }));

      const { allocations, shortages, remaining } = allocateFifo(purchases, sales, returns);
      const out = allocations.filter((a) => a.returnId === null);
      const back = allocations.filter((a) => a.returnId !== null);
      const qty = (list: typeof allocations) => list.reduce((s, a) => s + a.quantity, 0);

      // 1. каждая продажа учтена полностью: списано + недостача = продано
      for (const s of sales) {
        expect(qty(out.filter((a) => a.saleId === s.id)) + shortages[s.id]).toBe(s.quantity);
      }
      for (const p of purchases) {
        const lotOut = qty(out.filter((a) => a.purchaseId === p.id));
        const lotBack = qty(back.filter((a) => a.purchaseId === p.id));
        // 2. остаток партии = поступило − списано + возвращено и не выходит за границы
        expect(remaining[p.id]).toBe(p.quantity - lotOut + lotBack);
        expect(remaining[p.id]).toBeGreaterThanOrEqual(0);
        expect(remaining[p.id]).toBeLessThanOrEqual(p.quantity);
      }
      for (const a of allocations) {
        const lot = purchases.find((p) => p.id === a.purchaseId)!;
        const sale = sales.find((s) => s.id === a.saleId)!;
        // 3. цена списания — цена партии; партия поступила не позже продажи
        expect(a.unitCost).toBe(lot.unitCost);
        expect(lot.date <= sale.date).toBe(true);
      }
      // 4. возврат не возвращает больше, чем в нём указано и чем было списано
      for (const r of returns) {
        const returned = qty(back.filter((a) => a.returnId === r.id));
        expect(returned).toBeLessThanOrEqual(r.quantity);
      }
      for (const s of sales) {
        expect(qty(back.filter((a) => a.saleId === s.id))).toBeLessThanOrEqual(
          qty(out.filter((a) => a.saleId === s.id)),
        );
      }
    }
  });
});
