import { isIsoDate } from '@/shared/lib/is-iso-date';
import { useQueryParams } from '@/shared/lib/use-query-params';
import type { Period } from '../types';

const KEYS = ['from', 'to'] as const;

/** Период отчёта живёт в адресе страницы (?from=&to=); некорректные даты отбрасываются. */
export function usePeriod(): [Period, (period: Period) => void] {
  const [params, setParams] = useQueryParams(KEYS);
  const period: Period = {
    from: isIsoDate(params.from) ? params.from : undefined,
    to: isIsoDate(params.to) ? params.to : undefined,
  };
  return [period, (next) => setParams({ from: next.from, to: next.to })];
}
