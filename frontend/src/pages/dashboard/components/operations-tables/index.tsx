import { useState } from 'react';
import type { Purchase, Sale } from '@/api/types';
import { PurchasesTable } from '../purchases-table';
import { SalesTable } from '../sales-table';

type TProps = {
  sales: Sale[];
  purchases: Purchase[];
  onOpenSale: (id: number) => void;
  onAddSale: () => void;
  onAddPurchase: () => void;
};

/**
 * Продажи и поступления периода. О клике по продаже и о желании добавить
 * операцию сообщает наружу: формы и детали продажи открывает тот, кто его использует.
 */
export function OperationsTables({ sales, purchases, onOpenSale, onAddSale, onAddPurchase }: TProps) {
  const [tab, setTab] = useState<'sales' | 'purchases'>('sales');
  return (
    <section className="card">
      <div className="card-head">
        <div>
          <h2>Операции</h2>
          <p className="hint">
            {tab === 'sales'
              ? 'Нажмите на продажу, чтобы увидеть партии FIFO и расходы'
              : 'Каждое поступление — отдельная партия со своей ценой'}
          </p>
        </div>
        <div className="toolbar">
          <button
            className={`btn small${tab === 'sales' ? ' active' : ''}`}
            onClick={() => setTab('sales')}
            data-marker="operations/tab_sales"
          >
            Продажи · {sales.length}
          </button>
          <button
            className={`btn small${tab === 'purchases' ? ' active' : ''}`}
            onClick={() => setTab('purchases')}
            data-marker="operations/tab_purchases"
          >
            Поступления · {purchases.length}
          </button>
          <button
            className="btn small primary"
            data-marker="operations/add"
            onClick={tab === 'sales' ? onAddSale : onAddPurchase}
          >
            {tab === 'sales' ? '+ Продажа' : '+ Поступление'}
          </button>
        </div>
      </div>
      <div className="table-wrap">
        {tab === 'sales' ? (
          <SalesTable sales={sales} onOpenSale={onOpenSale} />
        ) : (
          <PurchasesTable purchases={purchases} />
        )}
      </div>
    </section>
  );
}
