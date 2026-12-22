import type { Purchase } from '@/api/types';
import { formatDate } from '@/shared/format/date';
import { rub } from '@/shared/format/money';

type TProps = { purchases: Purchase[] };

export function PurchasesTable({ purchases }: TProps) {
  if (purchases.length === 0) return <div className="empty">За период нет поступлений</div>;
  return (
    <table>
      <thead>
        <tr>
          <th>Дата</th>
          <th>Товар</th>
          <th className="num">Шт.</th>
          <th className="num">Цена закупки</th>
          <th className="num">Сумма</th>
        </tr>
      </thead>
      <tbody>
        {purchases.map((p) => (
          <tr key={p.id}>
            <td>{formatDate(p.date)}</td>
            <td>{p.productName}</td>
            <td className="num">{p.quantity}</td>
            <td className="num">{rub(p.unitCost)}</td>
            <td className="num">{rub(p.total)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
