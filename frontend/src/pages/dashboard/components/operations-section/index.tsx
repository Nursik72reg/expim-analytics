import { useState } from 'react';
import type { Product, Purchase, Sale } from '@/api/types';
import { PurchaseForm } from '../purchase-form';
import { SaleForm } from '../sale-form';
import { OperationsTables } from '../operations-tables';

type TProps = {
  sales: Sale[];
  purchases: Purchase[];
  products: Product[];
  /** Дата, подставляемая в формы. */
  defaultDate: string;
  onOpenSale: (id: number) => void;
  onChanged: () => void;
};

/**
 * Блок «Операции»: список продаж и поступлений и точка входа в их добавление.
 * Связывает список с формами: список сообщает, какую операцию хотят добавить, блок
 * открывает нужную форму, а после сохранения сообщает странице, что данные изменились.
 */
export function OperationsSection({
  sales,
  purchases,
  products,
  defaultDate,
  onOpenSale,
  onChanged,
}: TProps) {
  const [form, setForm] = useState<'sale' | 'purchase' | null>(null);
  const close = () => setForm(null);
  const saved = () => {
    close();
    onChanged();
  };

  return (
    <>
      <OperationsTables
        sales={sales}
        purchases={purchases}
        onOpenSale={onOpenSale}
        onAddSale={() => setForm('sale')}
        onAddPurchase={() => setForm('purchase')}
      />
      {form === 'sale' && (
        <SaleForm products={products} defaultDate={defaultDate} onDone={saved} onClose={close} />
      )}
      {form === 'purchase' && (
        <PurchaseForm products={products} defaultDate={defaultDate} onDone={saved} onClose={close} />
      )}
    </>
  );
}
