import { useState } from 'react';
import { MARKETPLACE_LABEL } from '@/shared/labels';
import { ShortageBadge } from '../shortage-badge';
import type { Report } from '@/api/types';
import { MetricCells } from '../metric-cells';

type TProps = { report: Report };

/** Какие товары и площадки приносят прибыль. Отсортировано по прибыли. */
export function ProfitTables({ report }: TProps) {
  const [view, setView] = useState<'product' | 'marketplace'>('product');
  const rows =
    view === 'product'
      ? report.byProduct.map((p) => ({
          key: `p${p.productId}`,
          label: p.productName,
          metrics: p,
          children: report.rows
            .filter((r) => r.productId === p.productId)
            .map((r) => ({ key: r.marketplace, label: MARKETPLACE_LABEL[r.marketplace], metrics: r })),
        }))
      : report.byMarketplace.map((m) => ({
          key: m.marketplace,
          label: MARKETPLACE_LABEL[m.marketplace],
          metrics: m,
          children: report.rows
            .filter((r) => r.marketplace === m.marketplace)
            .map((r) => ({ key: String(r.productId), label: r.productName, metrics: r })),
        }));

  return (
    <section className="card">
      <div className="card-head">
        <div>
          <h2>Что приносит прибыль</h2>
          <p className="hint">Отсортировано по прибыли; под каждой строкой — её разбивка</p>
        </div>
        <div className="toolbar">
          <button
            className={`btn small${view === 'product' ? ' active' : ''}`}
            onClick={() => setView('product')}
            data-marker="profit_tables/view_product"
          >
            По товарам
          </button>
          <button
            className={`btn small${view === 'marketplace' ? ' active' : ''}`}
            onClick={() => setView('marketplace')}
            data-marker="profit_tables/view_marketplace"
          >
            По площадкам
          </button>
        </div>
      </div>
      {rows.length === 0 ? (
        <div className="empty">За период нет продаж</div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>{view === 'product' ? 'Товар' : 'Площадка'}</th>
                <th className="num">Продано, шт.</th>
                <th className="num">Выручка</th>
                <th className="num">Себестоимость</th>
                <th className="num">Расходы</th>
                <th className="num">Прибыль</th>
                <th className="num">Маржа</th>
              </tr>
            </thead>
            <tbody>
              {rows.flatMap((row) => [
                <tr key={row.key}>
                  <td className="strong">
                    {row.label} <ShortageBadge quantity={row.metrics.shortageQty} />
                  </td>
                  <MetricCells m={row.metrics} />
                </tr>,
                ...row.children.map((c) => (
                  <tr key={`${row.key}-${c.key}`} className="muted">
                    <td className="indent">{c.label}</td>
                    <MetricCells m={c.metrics} />
                  </tr>
                )),
              ])}
            </tbody>
            <tfoot>
              <tr>
                <td>Итого</td>
                <MetricCells m={report.totals} />
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </section>
  );
}
