/**
 * Правила продаж и возвратов. Чистые функции: без NestJS и базы. Суммы — в копейках.
 */
import { EXPENSE_TYPES, ExpenseAmounts } from '../../../shared/types';

export interface SaleFacts {
  productId: number;
  soldAt: string;
  quantity: number;
  unitPrice: number;
  expenses: ExpenseAmounts;
}

/** Убирает нулевые и пустые расходы: «0 ₽ рекламы» и «рекламы нет» — одно и то же. */
export function normalizeExpenses(expenses: ExpenseAmounts): ExpenseAmounts {
  const result: ExpenseAmounts = {};
  for (const type of EXPENSE_TYPES) {
    const amount = expenses[type];
    if (amount && amount > 0) result[type] = amount;
  }
  return result;
}

export interface SaleDiff {
  /** Изменились товар, дата или количество — нужно пересчитать FIFO. */
  movement: boolean;
  price: boolean;
  expenses: boolean;
  any: boolean;
}

/** Чем пришедшая версия продажи отличается от сохранённой. */
export function diffSale(current: SaleFacts, incoming: SaleFacts): SaleDiff {
  const movement =
    current.productId !== incoming.productId ||
    current.soldAt !== incoming.soldAt ||
    current.quantity !== incoming.quantity;
  const price = current.unitPrice !== incoming.unitPrice;
  const a = normalizeExpenses(current.expenses);
  const b = normalizeExpenses(incoming.expenses);
  const expenses = EXPENSE_TYPES.some((type) => (a[type] ?? 0) !== (b[type] ?? 0));
  return { movement, price, expenses, any: movement || price || expenses };
}

export interface ReturnRejection {
  code: 'RETURN_BEFORE_SALE' | 'RETURN_EXCEEDS_SALE';
  message: string;
}

/** Можно ли оформить возврат. null — можно. */
export function checkReturn(
  sale: { soldAt: string; quantity: number; returnedQty: number },
  request: { date: string; quantity: number },
): ReturnRejection | null {
  if (request.date < sale.soldAt) {
    return { code: 'RETURN_BEFORE_SALE', message: 'Дата возврата не может быть раньше даты продажи' };
  }
  const returnable = sale.quantity - sale.returnedQty;
  if (request.quantity > returnable) {
    return {
      code: 'RETURN_EXCEEDS_SALE',
      message:
        returnable > 0 ? `Можно вернуть не больше ${returnable} шт.` : 'Продажа уже возвращена полностью',
    };
  }
  return null;
}
