import { useState } from 'react';
import { createProduct, createPurchase } from '@/api/mutations';
import type { Product } from '@/api/types';
import { Field } from '@/shared/ui/field';
import { Overlay } from '@/shared/ui/overlay';
import { NEW_PRODUCT, ProductSelect } from '../product-select';
import { useSubmit } from '../../use-submit';

type TProps = { products: Product[]; defaultDate: string; onDone: () => void; onClose: () => void };

/** Добавление поступления; при необходимости сначала создаёт новый товар. */
export function PurchaseForm({ products, defaultDate, onDone, onClose }: TProps) {
  const [product, setProduct] = useState(products[0] ? String(products[0].id) : NEW_PRODUCT);
  const [name, setName] = useState('');
  const [date, setDate] = useState(defaultDate);
  const [quantity, setQuantity] = useState('1');
  const [unitCost, setUnitCost] = useState('');
  const { busy, error, fields, run } = useSubmit(onDone);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    void run(async () => {
      const productId = product === NEW_PRODUCT ? (await createProduct(name)).id : Number(product);
      await createPurchase({ productId, date, quantity: Number(quantity), unitCost: Number(unitCost) });
    });
  };

  return (
    <Overlay
      kind="modal"
      marker="purchase_form"
      title="Новое поступление"
      subtitle="Партия встанет в очередь FIFO по своей дате; себестоимость продаж пересчитается"
      onClose={onClose}
    >
      <form className="form" onSubmit={submit}>
        <div className="row">
          <Field label="Товар" error={fields.productId} marker="purchase_form/field_product_id">
            <ProductSelect products={products} value={product} onChange={setProduct} newOption />
          </Field>
          {product === NEW_PRODUCT && (
            <Field label="Название нового товара" error={fields.name} marker="purchase_form/field_name">
              <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Товар В" />
            </Field>
          )}
        </div>
        <div className="row">
          <Field label="Дата поступления" error={fields.date} marker="purchase_form/field_date">
            <input type="date" required value={date} onChange={(e) => setDate(e.target.value)} />
          </Field>
          <Field label="Количество, шт." error={fields.quantity} marker="purchase_form/field_quantity">
            <input
              type="number"
              required
              min={1}
              step={1}
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
            />
          </Field>
          <Field label="Цена закупки, ₽" error={fields.unitCost} marker="purchase_form/field_unit_cost">
            <input
              type="number"
              required
              min={0}
              step="0.01"
              value={unitCost}
              onChange={(e) => setUnitCost(e.target.value)}
              placeholder="1000"
            />
          </Field>
        </div>
        {error && <div className="alert error">{error}</div>}
        <div className="actions">
          <button type="button" className="btn" onClick={onClose}>
            Отмена
          </button>
          <button className="btn primary" data-marker="purchase_form/submit" disabled={busy}>
            {busy ? 'Сохраняю…' : 'Добавить поступление'}
          </button>
        </div>
      </form>
    </Overlay>
  );
}
