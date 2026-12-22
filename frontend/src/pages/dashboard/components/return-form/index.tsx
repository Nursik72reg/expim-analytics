import { useState } from 'react';
import { createReturn } from '@/api/mutations';
import { Field } from '@/shared/ui/field';
import { useSubmit } from '../../use-submit';

type TProps = { saleId: number; minDate: string; max: number; onDone: () => void };

/** Оформление возврата по продаже. Свёрнута в кнопку, пока не понадобится. */
export function ReturnForm({ saleId, minDate, max, onDone }: TProps) {
  const [open, setOpen] = useState(false);
  const [date, setDate] = useState(minDate);
  const [quantity, setQuantity] = useState('1');
  const { busy, error, fields, run } = useSubmit(() => {
    setOpen(false);
    onDone();
  });

  if (!open) {
    return (
      <div className="section">
        <button className="btn small" data-marker="return_form/open" onClick={() => setOpen(true)}>
          Оформить возврат
        </button>
      </div>
    );
  }

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    void run(() => createReturn(saleId, { date, quantity: Number(quantity) }));
  };

  return (
    <form className="section form" onSubmit={submit}>
      <h3>Возврат</h3>
      <p className="muted">
        Товар вернётся в свою партию, выручка и себестоимость уменьшатся датой возврата.
      </p>
      <div className="row">
        <Field label="Дата возврата" error={fields.date} marker="return_form/field_date">
          <input type="date" required min={minDate} value={date} onChange={(e) => setDate(e.target.value)} />
        </Field>
        <Field label={`Количество (до ${max})`} error={fields.quantity} marker="return_form/field_quantity">
          <input
            type="number"
            required
            min={1}
            max={max}
            step={1}
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
          />
        </Field>
      </div>
      {error && <div className="alert error">{error}</div>}
      <div className="actions">
        <button type="button" className="btn" onClick={() => setOpen(false)}>
          Отмена
        </button>
        <button className="btn primary" data-marker="return_form/submit" disabled={busy}>
          {busy ? 'Сохраняю…' : 'Оформить возврат'}
        </button>
      </div>
    </form>
  );
}
