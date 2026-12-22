type TProps = { quantity: number };

/** Отметка о том, что часть продажи возвращена покупателем. */
export function ReturnedBadge({ quantity }: TProps) {
  if (quantity <= 0) return null;
  return <span className="badge">возврат {quantity} шт.</span>;
}
