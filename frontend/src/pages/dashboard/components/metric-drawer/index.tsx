import { MARKETPLACE_LABEL, METRIC_LABEL } from '@/shared/labels';
import { ShortageBadge } from '../shortage-badge';
import type { Report } from '@/api/types';
import { formatDate } from '@/shared/format/date';
import { pct, rub } from '@/shared/format/money';
import { Overlay } from '@/shared/ui/overlay';
import type { OperationsMetric } from '../../types';
import { COLUMNS, EXPLANATIONS, TITLES } from '../../consts';

type TProps = {
  metric: OperationsMetric;
  report: Report;
  onOpenSale: (id: number) => void;
  onClose: () => void;
};

/** Из каких операций сложился показатель. Клик по строке сообщает странице id продажи. */
export function MetricDrawer({ metric, report, onOpenSale, onClose }: TProps) {
  const columns = COLUMNS[metric];
  const t = report.totals;

  return (
    <Overlay
      kind="drawer"
      marker="metric_drawer"
      title={`${TITLES[metric]}: ${metric === 'margin' ? pct(t.marginPct) : rub(t[metric])}`}
      subtitle={EXPLANATIONS[metric]}
      onClose={onClose}
    >
      {report.operations.length === 0 ? (
        <div className="empty">За период нет операций</div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Дата</th>
                <th>Операция</th>
                <th className="num">Шт.</th>
                {columns.map((c) => (
                  <th key={c} className="num">
                    {METRIC_LABEL[c]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {report.operations.map((o) => (
                <tr
                  key={`${o.kind}-${o.saleId}-${o.returnId}`}
                  className="clickable"
                  data-marker={`metric_drawer/operation_row_${o.saleId}`}
                  onClick={() => onOpenSale(o.saleId)}
                  title="Открыть расчёт продажи"
                >
                  <td>{formatDate(o.date)}</td>
                  <td>
                    {o.kind === 'return' ? 'Возврат' : 'Продажа'} · {o.productName} ·{' '}
                    {MARKETPLACE_LABEL[o.marketplace]} <ShortageBadge quantity={o.shortageQty} short />
                  </td>
                  <td className="num">{o.quantity}</td>
                  {columns.map((c) => (
                    <td key={c} className={`num${o[c] < 0 ? ' neg' : ''}`}>
                      {rub(o[c])}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td colSpan={2}>Итого</td>
                <td className="num">{t.units}</td>
                {columns.map((c) => (
                  <td key={c} className="num">
                    {rub(t[c])}
                  </td>
                ))}
              </tr>
            </tfoot>
          </table>
        </div>
      )}
      {metric === 'margin' && (
        <div className="section calc">
          <div className="line total">
            <span>
              {rub(t.profit)} ÷ {rub(t.revenue)}
            </span>
            <span>{pct(t.marginPct)}</span>
          </div>
        </div>
      )}
      <p className="hint muted section">Нажмите на строку, чтобы увидеть партии и расходы этой продажи.</p>
    </Overlay>
  );
}
