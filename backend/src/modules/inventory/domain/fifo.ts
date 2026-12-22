/**
 * Расчёт себестоимости методом FIFO для одного товара.
 * Чистая функция: не знает ни про базу, ни про NestJS. Суммы — в копейках.
 */

export interface PurchaseLot {
  id: number;
  date: string; // 'YYYY-MM-DD'
  quantity: number;
  unitCost: number;
}

export interface SaleLine {
  id: number;
  date: string;
  quantity: number;
}

export interface ReturnLine {
  id: number;
  saleId: number;
  date: string;
  quantity: number;
}

/** Списание из партии. С returnId — обратная запись: возврат вернул единицы в партию. */
export interface Allocation {
  saleId: number;
  purchaseId: number;
  returnId: number | null;
  quantity: number;
  unitCost: number;
  /** Дата движения: продажи или возврата. */
  date: string;
}

export interface FifoResult {
  allocations: Allocation[];
  /** saleId → сколько единиц не покрыто партиями (недостача). */
  shortages: Record<number, number>;
  /** purchaseId → остаток партии после всех операций. */
  remaining: Record<number, number>;
}

/**
 * Проигрывает все операции товара в хронологическом порядке:
 * в пределах одного дня сначала поступления, потом продажи, потом возвраты.
 *
 * - Продажа списывает самые старые партии, поступившие не позже даты продажи.
 * - Если товара не хватает, непокрытая часть — недостача: себестоимость за неё
 *   не начисляется (и не считается нулевой — продажа помечается).
 * - Возврат возвращает единицы в те партии, из которых их списала продажа,
 *   начиная с последней списанной, по той же цене.
 */
export function allocateFifo(
  purchases: PurchaseLot[],
  sales: SaleLine[],
  returns: ReturnLine[] = [],
): FifoResult {
  const saleDates = new Map(sales.map((s) => [s.id, s.date]));
  const lots: { id: number; unitCost: number; remaining: number }[] = [];
  const lotById = new Map<number, (typeof lots)[number]>();
  /** Что каждая продажа списала и ещё не вернула. */
  const consumed = new Map<number, { purchaseId: number; unitCost: number; quantity: number }[]>();

  const allocations: Allocation[] = [];
  const shortages: Record<number, number> = {};

  type Event = { date: string; order: number; id: number; apply: () => void };
  const events: Event[] = [];

  for (const p of purchases) {
    events.push({
      date: p.date,
      order: 0,
      id: p.id,
      apply: () => {
        const lot = { id: p.id, unitCost: p.unitCost, remaining: p.quantity };
        lots.push(lot);
        lotById.set(p.id, lot);
      },
    });
  }

  for (const s of sales) {
    events.push({
      date: s.date,
      order: 1,
      id: s.id,
      apply: () => {
        let left = s.quantity;
        const parts: { purchaseId: number; unitCost: number; quantity: number }[] = [];
        for (const lot of lots) {
          if (left === 0) break;
          if (lot.remaining === 0) continue;
          const take = Math.min(lot.remaining, left);
          lot.remaining -= take;
          left -= take;
          parts.push({ purchaseId: lot.id, unitCost: lot.unitCost, quantity: take });
          allocations.push({
            saleId: s.id,
            purchaseId: lot.id,
            returnId: null,
            quantity: take,
            unitCost: lot.unitCost,
            date: s.date,
          });
        }
        consumed.set(s.id, parts);
        shortages[s.id] = left;
      },
    });
  }

  for (const r of returns) {
    const saleDate = saleDates.get(r.saleId);
    if (saleDate === undefined) continue; // возврат без продажи этого товара — нечего восстанавливать
    // возврат не может сработать раньше своей продажи
    const date = r.date > saleDate ? r.date : saleDate;
    events.push({
      date,
      order: 2,
      id: r.id,
      apply: () => {
        let left = r.quantity;
        const parts = consumed.get(r.saleId) ?? [];
        for (let i = parts.length - 1; i >= 0 && left > 0; i--) {
          const part = parts[i];
          const give = Math.min(part.quantity, left);
          if (give === 0) continue;
          part.quantity -= give;
          left -= give;
          lotById.get(part.purchaseId)!.remaining += give;
          allocations.push({
            saleId: r.saleId,
            purchaseId: part.purchaseId,
            returnId: r.id,
            quantity: give,
            unitCost: part.unitCost,
            date,
          });
        }
      },
    });
  }

  events.sort((a, b) => a.date.localeCompare(b.date) || a.order - b.order || a.id - b.id);
  for (const event of events) event.apply();

  const remaining: Record<number, number> = {};
  for (const lot of lots) remaining[lot.id] = lot.remaining;
  return { allocations, shortages, remaining };
}

/** Себестоимость продажи: списано минус возвращено. */
export function saleCogs(allocations: Allocation[], saleId: number): number {
  return allocations
    .filter((a) => a.saleId === saleId)
    .reduce((sum, a) => sum + (a.returnId === null ? 1 : -1) * a.quantity * a.unitCost, 0);
}
