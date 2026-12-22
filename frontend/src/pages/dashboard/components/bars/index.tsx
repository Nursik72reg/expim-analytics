import { rub } from '@/shared/format/money';
import styles from './styles.module.css';

export interface BarRow {
  label: string;
  amount: number;
  note?: string;
}

type TProps = { title: string; rows: BarRow[]; total: number };

/** Горизонтальные столбцы одной меры: длина — сумма, подпись — сумма и доля в итоге. */
export function Bars({ title, rows, total }: TProps) {
  const max = Math.max(...rows.map((r) => r.amount), 1);
  return (
    <div className={styles.bars}>
      <h3 className={styles.title}>{title}</h3>
      {rows.map((r) => (
        <div
          className={styles.row}
          key={r.label}
          title={`${r.label}: ${rub(r.amount)}${r.note ? ` — ${r.note}` : ''}`}
        >
          <span>{r.label}</span>
          <div className={styles.track}>
            <div className={styles.fill} style={{ width: `${(r.amount / max) * 100}%` }} />
          </div>
          <span className={styles.value}>
            {rub(r.amount)}{' '}
            <span className="muted">· {total > 0 ? Math.round((r.amount / total) * 100) : 0} %</span>
          </span>
        </div>
      ))}
    </div>
  );
}
