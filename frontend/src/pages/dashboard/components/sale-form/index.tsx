import { useState } from 'react';
import { EXPENSE_LABEL, MARKETPLACE_LABEL } from '@/shared/labels';
import { createSale } from '@/api/mutations';
import type { Marketplace, Product } from '@/api/types';
import { Field } from '@/shared/ui/field';
import { Overlay } from '@/shared/ui/overlay';
import { ProductSelect } from '../product-select';
import { useSubmit } from '../../use-submit';

const MARKETPLACES = Object.keys(MARKETPLACE_LABEL) as Marketplace[];

type TProps = { products: Product[]; defaultDate: string; onDone: () => void; onClose: () => void };

/** Добавление продажи с расходами площадки; дату можно указать задним числом. */
export function SaleForm({ products, defaultDate, onDone, onClose }: TProps) {
  const [product, setProduct] = useState(products[0] ? String(products[0].id) : '');
  const [marketplace, setMarketplace] = useState<Marketplace>('ozon');
  const [date, setDate] = useState(defaultDate);
  const [quantity, setQuantity] = useState('1');
  const [unitPrice, setUnitPrice] = useState('');
  const [commission, setCommission] = useState('');
  const [logistics, setLogistics] = useState('');
  const [advertising, setAdvertising] = useState('');
  const { busy, error, fields, run } = useSubmit(onDone);

  if (products.length === 0) {
    return (
      <Overlay kind="modal" marker="sale_form" title="Новая продажа" onClose={onClose}>
        <p>Сначала добавьте поступление — в системе пока нет товаров.</p>
      </Overlay>
    );
  }

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    void run(() =>
      createSale({
        productId: Number(product),
        marketplace,
        date,
        quantity: Number(quantity),
        unitPrice: Number(unitPrice),
        expenses: {
          commission: Number(commission || 0),
          logistics: Number(logistics || 0),
          advertising: Number(advertising || 0),
        },
      }),
    );
  };

  return (
    <Overlay
      kind="modal"
      marker="sale_form"
      title="Новая продажа"
      subtitle="Себестоимость посчитается по FIFO на дату продажи; можно вносить задним числом"
      onClose={onClose}
    >
      <form className="form" onSubmit={submit}>
        <div className="row">
          <Field label="Товар" error={fields.productId} marker="sale_form/field_product_id">
            <ProductSelect products={products} value={product} onChange={setProduct} />
          </Field>
          <Field label="Площадка" error={fields.marketplace} marker="sale_form/field_marketplace">
            <select value={marketplace} onChange={(e) => setMarketplace(e.target.value as Marketplace)}>
              {MARKETPLACES.map((m) => (
                <option key={m} value={m}>
                  {MARKETPLACE_LABEL[m]}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <div className="row">
          <Field label="Дата продажи" error={fields.date} marker="sale_form/field_date">
            <input type="date" required value={date} onChange={(e) => setDate(e.target.value)} />
          </Field>
          <Field label="Количество, шт." error={fields.quantity} marker="sale_form/field_quantity">
            <input
              type="number"
              required
              min={1}
              step={1}
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
            />
          </Field>
          <Field label="Цена за единицу, ₽" error={fields.unitPrice} marker="sale_form/field_unit_price">
            <input
              type="number"
              required
              min={0}
              step="0.01"
              value={unitPrice}
              onChange={(e) => setUnitPrice(e.target.value)}
              placeholder="1500"
            />
          </Field>
        </div>
        <div className="row">
          <Field
            label={`${EXPENSE_LABEL.commission}, ₽`}
            error={fields['expenses.commission']}
            marker="sale_form/field_expenses_commission"
          >
            <input
              type="number"
              min={0}
              step="0.01"
              value={commission}
              onChange={(e) => setCommission(e.target.value)}
              placeholder="0"
            />
          </Field>
          <Field
            label={`${EXPENSE_LABEL.logistics}, ₽`}
            error={fields['expenses.logistics']}
            marker="sale_form/field_expenses_logistics"
          >
            <input
              type="number"
              min={0}
              step="0.01"
              value={logistics}
              onChange={(e) => setLogistics(e.target.value)}
              placeholder="0"
            />
          </Field>
          <Field
            label={`${EXPENSE_LABEL.advertising}, ₽`}
            error={fields['expenses.advertising']}
            marker="sale_form/field_expenses_advertising"
          >
            <input
              type="number"
              min={0}
              step="0.01"
              value={advertising}
              onChange={(e) => setAdvertising(e.target.value)}
              placeholder="0"
            />
          </Field>
        </div>
        {error && <div className="alert error">{error}</div>}
        <div className="actions">
          <button type="button" className="btn" onClick={onClose}>
            Отмена
          </button>
          <button className="btn primary" data-marker="sale_form/submit" disabled={busy}>
            {busy ? 'Сохраняю…' : 'Добавить продажу'}
          </button>
        </div>
      </form>
    </Overlay>
  );
}
