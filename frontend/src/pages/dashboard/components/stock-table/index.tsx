import type { Stock } from '@/api/types';
import { formatDate } from '@/shared/format/date';
import { rub } from '@/shared/format/money';

type TProps = { stock: Stock };

/** Остатки по товарам и партиям, по цене закупки. */
export function StockTable({ stock }: TProps) {
  if (stock.products.length === 0) return <div className="empty">Поступлений нет</div>;
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Товар / партия</th>
            <th className="num">Поступило</th>
            <th className="num">Осталось</th>
            <th className="num">Цена закупки</th>
            <th className="num">Стоимость</th>
          </tr>
        </thead>
        <tbody>
          {stock.products.flatMap((p) => [
            <tr key={`p${p.productId}`}>
              <td className="strong">{p.productName}</td>
              <td />
              <td className="num strong">{p.quantity}</td>
              <td />
              <td className="num strong">{rub(p.value)}</td>
            </tr>,
            ...p.lots.map((l) => (
              <tr key={l.purchaseId} className="muted">
                <td className="indent">партия от {formatDate(l.purchasedAt)}</td>
                <td className="num">{l.purchasedQuantity}</td>
                <td className="num">{l.remaining === 0 ? 'продана' : l.remaining}</td>
                <td className="num">{rub(l.unitCost)}</td>
                <td className="num">{rub(l.value)}</td>
              </tr>
            )),
          ])}
        </tbody>
        <tfoot>
          <tr>
            <td>Итого</td>
            <td />
            <td className="num">{stock.totalQuantity}</td>
            <td />
            <td className="num">{rub(stock.totalValue)}</td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}
