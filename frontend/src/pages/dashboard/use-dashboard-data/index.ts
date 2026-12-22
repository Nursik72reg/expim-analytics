import { useCallback, useEffect, useState } from 'react';
import {
  fetchConsistency,
  fetchProducts,
  fetchPurchases,
  fetchReport,
  fetchSales,
  fetchStock,
} from '@/api/queries';
import type { Consistency, Product, Purchase, Report, Sale, Stock } from '@/api/types';
import type { Period } from '../types';

export type DashboardData = {
  report: Report;
  stock: Stock;
  sales: Sale[];
  purchases: Purchase[];
  products: Product[];
  consistency: Consistency;
};

type TState = {
  data: DashboardData | null;
  error: string | null;
  /** Какой запрос уже завершился; пока он отстаёт от текущего — идёт загрузка. */
  settledKey: string | null;
};

/**
 * Данные экрана за период. Ими владеет страница, потому что одни и те же цифры
 * нужны сразу нескольким блокам и должны обновляться вместе после любого изменения.
 */
export function useDashboardData({ from, to }: Period) {
  const [version, setVersion] = useState(0);
  const [state, setState] = useState<TState>({ data: null, error: null, settledKey: null });
  const requestKey = `${from ?? ''}|${to ?? ''}|${version}`;

  useEffect(() => {
    // ответ устаревшего запроса не должен перезаписать более свежие данные
    let stale = false;
    Promise.all([
      fetchReport(from, to),
      fetchStock(to), // остатки — на конец периода
      fetchSales(from, to),
      fetchPurchases(from, to),
      fetchProducts(),
      fetchConsistency(),
    ])
      .then(([report, stock, sales, purchases, products, consistency]) => {
        if (stale) return;
        setState({
          data: { report, stock, sales, purchases, products, consistency },
          error: null,
          settledKey: requestKey,
        });
      })
      .catch((e: unknown) => {
        if (stale) return;
        const error = e instanceof Error ? e.message : 'Не удалось загрузить данные';
        setState((prev) => ({ ...prev, error, settledKey: requestKey }));
      });
    return () => {
      stale = true;
    };
  }, [from, to, requestKey]);

  const reload = useCallback(() => setVersion((v) => v + 1), []);

  return { data: state.data, error: state.error, loading: state.settledKey !== requestKey, reload };
}
