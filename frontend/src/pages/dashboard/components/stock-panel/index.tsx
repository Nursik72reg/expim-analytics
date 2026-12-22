import type { Stock } from '@/api/types';
import { formatDate } from '@/shared/format/date';
import { StockTable } from '../stock-table';

type TProps = { stock: Stock; asOf?: string };

/** Блок дашборда «Деньги в остатках». */
export function StockPanel({ stock, asOf }: TProps) {
  return (
    <section className="card">
      <h2>Деньги в остатках</h2>
      <p className="hint">
        {asOf ? `На конец ${formatDate(asOf)}` : 'На текущий момент'}, по цене закупки каждой партии
      </p>
      <StockTable stock={stock} />
    </section>
  );
}
