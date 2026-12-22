/**
 * Доля суммы в выручке, в процентах. Без выручки доля не определена (null),
 * а не равна нулю. Сами показатели считает бэкенд — здесь только их соотношение.
 */
export const shareOfRevenue = (amount: number, revenue: number): number | null =>
  revenue > 0 ? (amount / revenue) * 100 : null;
