/** Период отчёта дашборда. Пустая граница — «без ограничения». */
export interface Period {
  from?: string;
  to?: string;
}

/** Показатели, по которым дашборд умеет показать детализацию. */
export type KpiKey = 'revenue' | 'cogs' | 'expenses' | 'profit' | 'margin' | 'stock';
export type OperationsMetric = Exclude<KpiKey, 'stock'>;
