import { EXPENSE_LABEL, MARKETPLACE_LABEL } from '@/shared/labels';
import type { Report } from '@/api/types';
import { rub } from '@/shared/format/money';
import { Bars } from '../bars';

type TProps = { report: Report };

/** Где самые большие расходы: по видам и по площадкам, от больших к меньшим. */
export function ExpensesBreakdown({ report }: TProps) {
  const e = report.expenses;
  return (
    <section className="card">
      <h2>Где самые большие расходы</h2>
      <p className="hint">Всего {rub(e.total)} за период, от больших к меньшим</p>
      {e.total === 0 ? (
        <div className="empty">За период нет расходов</div>
      ) : (
        <>
          <Bars
            title="По видам"
            total={e.total}
            rows={e.byType.map((t) => ({ label: EXPENSE_LABEL[t.type], amount: t.amount }))}
          />
          <Bars
            title="По площадкам"
            total={e.total}
            rows={e.byMarketplace.map((m) => ({
              label: MARKETPLACE_LABEL[m.marketplace],
              amount: m.total,
              note: `комиссия ${rub(m.commission)}, логистика ${rub(m.logistics)}, реклама ${rub(m.advertising)}`,
            }))}
          />
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Площадка</th>
                  <th className="num">{EXPENSE_LABEL.commission}</th>
                  <th className="num">{EXPENSE_LABEL.logistics}</th>
                  <th className="num">{EXPENSE_LABEL.advertising}</th>
                  <th className="num">Итого</th>
                </tr>
              </thead>
              <tbody>
                {e.byMarketplace.map((m) => (
                  <tr key={m.marketplace}>
                    <td>{MARKETPLACE_LABEL[m.marketplace]}</td>
                    <td className="num">{rub(m.commission)}</td>
                    <td className="num">{rub(m.logistics)}</td>
                    <td className="num">{rub(m.advertising)}</td>
                    <td className="num strong">{rub(m.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}
