import { MARKETPLACE_LABEL } from '@/shared/labels';
import { ReturnedBadge } from '../returned-badge';
import { ShortageBadge } from '../shortage-badge';
import type { Sale } from '@/api/types';
import { formatDate } from '@/shared/format/date';
import { rub } from '@/shared/format/money';

type TProps = { sales: Sale[]; onOpenSale: (id: number) => void };

export function SalesTable({ sales, onOpenSale }: TProps) {
  if (sales.length === 0) return <div className="empty">За период нет продаж</div>;
  return (
    <table>
      <thead>
        <tr>
          <th>Дата</th>
          <th>Площадка</th>
          <th>Товар</th>
          <th className="num">Шт.</th>
          <th className="num">Цена</th>
          <th className="num">Выручка</th>
          <th className="num">Себестоимость</th>
          <th className="num">Расходы</th>
          <th className="num">Прибыль</th>
        </tr>
      </thead>
      <tbody>
        {sales.map((s) => (
          <tr
            key={s.id}
            className="clickable"
            data-marker={`operations/sale_row_${s.id}`}
            onClick={() => onOpenSale(s.id)}
          >
            <td>{formatDate(s.date)}</td>
            <td>{MARKETPLACE_LABEL[s.marketplace]}</td>
            <td>
              {s.productName} <ShortageBadge quantity={s.shortageQty} />{' '}
              <ReturnedBadge quantity={s.returnedQty} />
            </td>
            <td className="num">{s.quantity}</td>
            <td className="num">{rub(s.unitPrice)}</td>
            <td className="num">{rub(s.revenue)}</td>
            <td className="num">{rub(s.cogs)}</td>
            <td className="num">{rub(s.expenses)}</td>
            <td className={`num strong${s.profit < 0 ? ' neg' : ''}`}>{rub(s.profit)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
