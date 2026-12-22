import { shareOfRevenue } from '@/shared/lib/share-of-revenue';
import type { Report } from '@/api/types';
import { pct, rub } from '@/shared/format/money';
import styles from './styles.module.css';

type TProps = { report: Report };

/** На что ушла выручка: себестоимость, расходы площадок и то, что осталось, — прибыль. */
export function RevenueStructure({ report }: TProps) {
  const t = report.totals;
  const parts = [
    { label: 'Себестоимость', value: t.cogs, tone: styles.cogs },
    { label: 'Расходы площадок', value: t.expenses, tone: styles.expenses },
    { label: 'Прибыль', value: t.profit, tone: styles.profit },
  ];
  const drawable = t.revenue > 0 && t.profit >= 0;
  const share = (value: number) => pct(shareOfRevenue(value, t.revenue));

  return (
    <section className="card">
      <h2>На что ушла выручка</h2>
      <p className="hint">
        Каждый рубль выручки: сколько стоил товар, сколько забрали площадки и сколько осталось
      </p>
      {t.revenue <= 0 ? (
        <div className="empty">За период нет продаж</div>
      ) : (
        <>
          {drawable ? (
            <div className={styles.stack} role="img" aria-label="Структура выручки">
              {parts
                .filter((p) => p.value > 0)
                .map((p) => (
                  <div
                    key={p.label}
                    className={`${styles.segment} ${p.tone}`}
                    style={{ flexGrow: p.value }}
                    title={`${p.label}: ${rub(p.value)} (${share(p.value)})`}
                  />
                ))}
            </div>
          ) : (
            <p className="hint">Период убыточный: затраты больше выручки, диаграмма долей не строится.</p>
          )}
          <div className={styles.legend}>
            {parts.map((p) => (
              <div className={styles.item} key={p.label}>
                <span className={`${styles.swatch} ${p.tone}`} />
                <span>{p.label}</span>
                <span className={styles.share}>{share(p.value)}</span>
                <span className={p.value < 0 ? `${styles.amount} neg` : styles.amount}>{rub(p.value)}</span>
              </div>
            ))}
            <div className={`${styles.item} strong`}>
              <span />
              <span>Выручка</span>
              <span className={styles.share}>100 %</span>
              <span className={styles.amount}>{rub(t.revenue)}</span>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
