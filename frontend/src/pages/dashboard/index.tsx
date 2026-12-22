import { useCallback, useState } from 'react';
import { formatDate } from '@/shared/format/date';
import { toLocalIsoDate } from '@/shared/lib/to-local-iso-date';
import { OperationsSection } from './components/operations-section';
import { ExpensesBreakdown } from './components/expenses-breakdown';
import { KpiCards } from './components/kpi-cards';
import { ImportPanel } from './components/import-panel';
import { MetricDrawer } from './components/metric-drawer';
import { PeriodFilter } from './components/period-filter';
import { ProfitTables } from './components/profit-tables';
import { RevenueStructure } from './components/revenue-structure';
import { SaleDrawer } from './components/sale-drawer';
import { StockDrawer } from './components/stock-drawer';
import { StockPanel } from './components/stock-panel';
import type { KpiKey } from './types';
import styles from './styles.module.css';
import { useDashboardData } from './use-dashboard-data';
import { usePeriod } from './use-period';

/** Что открыто в боковой панели. back — показатель, к которому вернуться из продажи. */
type TPanel = { type: 'metric'; metric: KpiKey } | { type: 'sale'; id: number; back?: KpiKey } | null;

/**
 * Дашборд собственника. Страница владеет периодом, данными экрана и тем, какая
 * детализация открыта, и связывает блоки: клик по показателю открывает его
 * операции, клик по операции — расчёт продажи, любое изменение перезагружает цифры.
 */
export function DashboardPage() {
  const [period, setPeriod] = usePeriod();
  const { from, to } = period;
  const { data, error, loading, reload } = useDashboardData(period);
  const [panel, setPanel] = useState<TPanel>(null);
  const closePanel = useCallback(() => setPanel(null), []);

  return (
    <main className={styles.page} data-marker="dashboard">
      <header className={styles.header}>
        <div>
          <h1 className={styles.title}>Управленческая аналитика</h1>
          <div className={styles.subtitle}>
            {from || to
              ? `Период: ${from ? formatDate(from) : 'с начала'} — ${to ? formatDate(to) : 'по сегодня'}`
              : 'За всё время'}
            {loading && data ? ' · обновляю…' : ''}
          </div>
        </div>
        <PeriodFilter period={period} onChange={setPeriod} />
      </header>

      {error && (
        <div className="alert error">
          {error}{' '}
          <button className="link" onClick={reload}>
            Повторить
          </button>
        </div>
      )}
      {!data && !error && <div className="skeleton">Загрузка…</div>}

      {data && (
        <>
          {data.report.warnings.map((w) => (
            <div key={w} className="alert warn">
              {w}
            </div>
          ))}

          <KpiCards report={data.report} onOpen={(metric) => setPanel({ type: 'metric', metric })} />
          <ProfitTables report={data.report} />
          <div className={styles.columns}>
            <ExpensesBreakdown report={data.report} />
            <div className={styles.column}>
              <RevenueStructure report={data.report} />
              <StockPanel stock={data.stock} asOf={to} />
            </div>
          </div>
          <OperationsSection
            sales={data.sales}
            purchases={data.purchases}
            products={data.products}
            defaultDate={to ?? toLocalIsoDate(new Date())}
            onOpenSale={(id) => setPanel({ type: 'sale', id })}
            onChanged={reload}
          />
          <ImportPanel consistency={data.consistency} onDone={reload} />

          {panel?.type === 'metric' && panel.metric === 'stock' && (
            <StockDrawer stock={data.stock} onClose={closePanel} />
          )}
          {panel?.type === 'metric' && panel.metric !== 'stock' && (
            <MetricDrawer
              metric={panel.metric}
              report={data.report}
              onOpenSale={(id) => setPanel({ type: 'sale', id, back: panel.metric })}
              onClose={closePanel}
            />
          )}
          {panel?.type === 'sale' && (
            <SaleDrawer
              key={panel.id}
              saleId={panel.id}
              onChanged={reload}
              onClose={() => setPanel(panel.back ? { type: 'metric', metric: panel.back } : null)}
            />
          )}
        </>
      )}
    </main>
  );
}
