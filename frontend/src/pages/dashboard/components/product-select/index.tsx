import type { Product } from '@/api/types';

export const NEW_PRODUCT = 'new';

type TProps = {
  products: Product[];
  value: string;
  onChange: (value: string) => void;
  newOption?: boolean;
};

/** Выбор товара в формах дашборда; с newOption — ещё и пункт «новый товар». */
export function ProductSelect({ products, value, onChange, newOption }: TProps) {
  return (
    <select required value={value} onChange={(e) => onChange(e.target.value)}>
      {products.map((p) => (
        <option key={p.id} value={p.id}>
          {p.name}
        </option>
      ))}
      {newOption && <option value={NEW_PRODUCT}>+ Новый товар…</option>}
    </select>
  );
}
