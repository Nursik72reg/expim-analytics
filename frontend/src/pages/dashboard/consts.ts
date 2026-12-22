import type { MetricKey } from '@/api/types';
import type { OperationsMetric, Period } from './types';

/** Быстрые периоды дашборда. */
export const PRESETS: { id: string; label: string; period: Period }[] = [
  { id: 'all', label: 'Всё время', period: {} },
  { id: 'december', label: 'Декабрь 2026', period: { from: '2026-12-01', to: '2026-12-31' } },
  { id: 'first_week', label: '1–6 декабря', period: { from: '2026-12-01', to: '2026-12-06' } },
];

export const TITLES: Record<OperationsMetric, string> = {
  revenue: 'Выручка',
  cogs: 'Себестоимость (FIFO)',
  expenses: 'Расходы площадок',
  profit: 'Прибыль',
  margin: 'Маржинальность',
};

export const EXPLANATIONS: Record<OperationsMetric, string> = {
  revenue: 'Количество × цена по каждой продаже; возврат уменьшает выручку датой возврата.',
  cogs: 'Закупочная стоимость проданного товара: самые ранние партии списываются первыми.',
  expenses: 'Комиссия, логистика и реклама, привязанные к продажам периода.',
  profit: 'Выручка − себестоимость − расходы по каждой операции.',
  margin: 'Прибыль ÷ выручка. Ниже — из каких операций сложились обе цифры.',
};

/** Какие колонки операций объясняют показатель. */
export const COLUMNS: Record<OperationsMetric, MetricKey[]> = {
  revenue: ['revenue'],
  cogs: ['cogs'],
  expenses: ['expenses'],
  profit: ['revenue', 'cogs', 'expenses', 'profit'],
  margin: ['revenue', 'profit'],
};
