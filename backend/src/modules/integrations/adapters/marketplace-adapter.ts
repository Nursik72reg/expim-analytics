import { ExpenseAmounts, Marketplace } from '../../../shared/types';

export const MARKETPLACE_ADAPTERS = Symbol('MARKETPLACE_ADAPTERS');

/** Одна операция площадки в исходном виде. */
export interface RawOperation {
  externalId: string;
  payload: unknown;
}

/** Продажа в едином формате системы. Суммы — в копейках. */
export interface NormalizedSale {
  externalId: string;
  sku: string;
  soldAt: string; // 'YYYY-MM-DD'
  quantity: number;
  unitPrice: number;
  expenses: ExpenseAmounts;
}

export interface FetchResult {
  operations: RawOperation[];
  /** Сколько операций площадка заявила в ответе (null — не сообщает). Нужен для контроля полноты. */
  expectedTotal: number | null;
}

/**
 * Порт интеграции. Чтобы подключить новую площадку, достаточно реализовать этот
 * интерфейс и зарегистрировать адаптер — остальная система о площадке не знает.
 */
export interface MarketplaceAdapter {
  readonly marketplace: Marketplace;
  /** Получить операции у площадки. */
  fetch(): FetchResult;
  /** Привести операцию площадки к единому формату. Бросает ошибку, если формат не распознан. */
  normalize(payload: unknown): NormalizedSale;
}
