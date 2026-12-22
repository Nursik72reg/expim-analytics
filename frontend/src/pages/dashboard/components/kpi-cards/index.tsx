import { shareOfRevenue } from '@/shared/lib/share-of-revenue';
import type { Report } from '@/api/types';
import { pcs, pct, rub } from '@/shared/format/money';
import type { KpiKey } from '../../types';
import styles from './styles.module.css';

type TProps = { report: Report; onOpen: (key: KpiKey) => void };

/** Главные цифры периода. Клик по карточке сообщает странице, какой показатель раскрыть. */
export function KpiCards({ report, onOpen }: TProps) {
  const t = report.totals;
  const share = (amount: number) => {
    const value = shareOfRevenue(amount, t.revenue);
    return value === null ? '' : `${pct(value)} выручки`;
  };
  const cards: {
    key: KpiKey;
    label: string;
    value: string;
    note: string;
    primary?: boolean;
    neg?: boolean;
  }[] = [
    { key: 'revenue', label: 'Выручка', value: rub(t.revenue), note: `продано ${pcs(t.units)}` },
    { key: 'cogs', label: 'Себестоимость (FIFO)', value: rub(t.cogs), note: share(t.cogs) },
    { key: 'expenses', label: 'Расходы площадок', value: rub(t.expenses), note: share(t.expenses) },
    {
      key: 'profit',
      label: 'Прибыль',
      value: rub(t.profit),
      note: 'выручка − все затраты',
      primary: true,
      neg: t.profit < 0,
    },
    {
      key: 'margin',
      label: 'Маржинальность',
      value: pct(t.marginPct),
      note: 'прибыль ÷ выручка',
      neg: (t.marginPct ?? 0) < 0,
    },
    {
      key: 'stock',
      label: 'Деньги в остатках',
      value: rub(t.stockValue),
      note: `${pcs(t.stockQuantity)} на складе`,
    },
  ];
  return (
    <div className={styles.cards}>
      {cards.map((c) => (
        <button
          key={c.key}
          className={c.primary ? `${styles.card} ${styles.primary}` : styles.card}
          data-marker={`kpi_cards/${c.key}`}
          onClick={() => onOpen(c.key)}
          aria-description="Показать, из чего сложилась цифра"
        >
          <div className={styles.label}>{c.label}</div>
          <div className={c.neg ? `${styles.value} neg` : styles.value}>{c.value}</div>
          <div className={styles.note}>{c.note || ' '}</div>
        </button>
      ))}
    </div>
  );
}
