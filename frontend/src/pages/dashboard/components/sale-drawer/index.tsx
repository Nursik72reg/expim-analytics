import { useCallback, useEffect, useState } from 'react';
import { EXPENSE_LABEL, MARKETPLACE_LABEL } from '@/shared/labels';
import { fetchSaleDetails } from '@/api/queries';
import type { SaleDetails } from '@/api/types';
import { formatDate } from '@/shared/format/date';
import { pct, rub } from '@/shared/format/money';
import { Overlay } from '@/shared/ui/overlay';
import { ReturnForm } from '../return-form';
import styles from './styles.module.css';

type TProps = { saleId: number; onChanged: () => void; onClose: () => void };

/**
 * Расчёт одной продажи: из каких партий списан товар, какие расходы, что осталось.
 * Сама загружает свои данные; о возврате сообщает странице через onChanged.
 */
export function SaleDrawer({ saleId, onChanged, onClose }: TProps) {
  const [details, setDetails] = useState<SaleDetails | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    fetchSaleDetails(saleId)
      .then(setDetails)
      .catch((e: Error) => setError(e.message));
  }, [saleId]);
  useEffect(load, [load]);

  if (error)
    return (
      <Overlay kind="drawer" marker="sale_drawer" title="Продажа" onClose={onClose}>
        <div className="alert error">{error}</div>
      </Overlay>
    );
  if (!details)
    return (
      <Overlay kind="drawer" marker="sale_drawer" title="Продажа" onClose={onClose}>
        <div className="skeleton">Загрузка…</div>
      </Overlay>
    );

  const { sale, allocations, expenses, returns, totals } = details;
  const refund = returns.reduce((s, r) => s + r.refund, 0);
  const restored = returns.reduce((s, r) => s + r.cogsRestored, 0);
  const returnable = sale.quantity - sale.returnedQty;

  return (
    <Overlay
      kind="drawer"
      marker="sale_drawer"
      title={`${sale.productName} · ${MARKETPLACE_LABEL[sale.marketplace]}`}
      subtitle={`Продажа от ${formatDate(sale.date)} · ${sale.source === 'import' ? `импорт, № ${sale.externalId}` : 'добавлена вручную'}`}
      onClose={onClose}
    >
      <div className={styles.body}>
        {sale.shortageQty > 0 && (
          <div className="alert warn">
            Недостача {sale.shortageQty} шт.: на дату продажи товара на складе не хватало. Себестоимость
            посчитана только по {sale.quantity - sale.shortageQty} шт., прибыль завышена. Добавьте поступление
            с датой не позже {formatDate(sale.date)}.
          </div>
        )}

        <div className="section">
          <h3>1. Выручка</h3>
          <div className="calc">
            <div className="line">
              <span>
                {sale.quantity} шт. × {rub(sale.unitPrice)}
              </span>
              <span>{rub(sale.revenue)}</span>
            </div>
            {returns.map((r) => (
              <div className="line" key={r.id}>
                <span>
                  Возврат {formatDate(r.date)}: {r.quantity} шт.
                </span>
                <span className="neg">−{rub(r.refund)}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="section">
          <h3>2. Себестоимость по FIFO</h3>
          {allocations.length === 0 ? (
            <p className="muted">Партий на дату продажи не было.</p>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Партия</th>
                  <th className="num">Списано</th>
                  <th className="num">Цена закупки</th>
                  <th className="num">Сумма</th>
                </tr>
              </thead>
              <tbody>
                {allocations.map((a) => (
                  <tr key={a.purchaseId}>
                    <td>от {formatDate(a.purchasedAt)}</td>
                    <td className="num">{a.quantity} шт.</td>
                    <td className="num">{rub(a.unitCost)}</td>
                    <td className="num">{rub(a.total)}</td>
                  </tr>
                ))}
                {restored > 0 && (
                  <tr>
                    <td colSpan={3}>Вернулось на склад по возвратам</td>
                    <td className="num neg">−{rub(restored)}</td>
                  </tr>
                )}
              </tbody>
              <tfoot>
                <tr>
                  <td colSpan={3}>Себестоимость</td>
                  <td className="num">{rub(totals.cogs)}</td>
                </tr>
              </tfoot>
            </table>
          )}
        </div>

        <div className="section">
          <h3>3. Расходы площадки</h3>
          {expenses.length === 0 ? (
            <p className="muted">Расходов нет.</p>
          ) : (
            <div className="calc">
              {expenses.map((e) => (
                <div className="line" key={e.type}>
                  <span>{EXPENSE_LABEL[e.type]}</span>
                  <span>{rub(e.amount)}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="section">
          <h3>Итог по продаже</h3>
          <div className="calc">
            <div className="line">
              <span>Выручка{refund > 0 ? ' за вычетом возвратов' : ''}</span>
              <span>{rub(totals.revenue)}</span>
            </div>
            <div className="line">
              <span>− Себестоимость</span>
              <span>{rub(totals.cogs)}</span>
            </div>
            <div className="line">
              <span>− Расходы</span>
              <span>{rub(totals.expenses)}</span>
            </div>
            <div className="line total">
              <span>Прибыль · маржа {pct(totals.marginPct)}</span>
              <span className={totals.profit < 0 ? 'neg' : ''}>{rub(totals.profit)}</span>
            </div>
          </div>
        </div>

        {returnable > 0 && (
          <ReturnForm
            saleId={sale.id}
            minDate={sale.date}
            max={returnable}
            onDone={() => {
              load();
              onChanged();
            }}
          />
        )}
      </div>
    </Overlay>
  );
}
