import type { Metrics } from '@/api/types';
import { pct, rub } from '@/shared/format/money';

type TProps = { m: Metrics };

/** Ячейки показателей одной строки таблицы прибыли. */
export function MetricCells({ m }: TProps) {
  return (
    <>
      <td className="num">{m.units}</td>
      <td className="num">{rub(m.revenue)}</td>
      <td className="num">{rub(m.cogs)}</td>
      <td className="num">{rub(m.expenses)}</td>
      <td className={`num strong${m.profit < 0 ? ' neg' : ''}`}>{rub(m.profit)}</td>
      <td className={`num${(m.marginPct ?? 0) < 0 ? ' neg' : ''}`}>{pct(m.marginPct)}</td>
    </>
  );
}
