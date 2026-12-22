import type { ExpenseType, Marketplace, MetricKey } from '@/api/types';

/** Названия сущностей в интерфейсе — одинаковые на любом экране. */
export const MARKETPLACE_LABEL: Record<Marketplace, string> = { ozon: 'Ozon', wb: 'Wildberries' };

export const EXPENSE_LABEL: Record<ExpenseType, string> = {
  commission: 'Комиссия',
  logistics: 'Логистика',
  advertising: 'Реклама',
};

export const METRIC_LABEL: Record<MetricKey, string> = {
  revenue: 'Выручка',
  cogs: 'Себестоимость',
  expenses: 'Расходы',
  profit: 'Прибыль',
};
