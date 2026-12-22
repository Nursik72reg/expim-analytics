type TProps = { quantity: number; short?: boolean };

/**
 * Отметка недостачи: продано больше, чем было на складе на дату продажи.
 * Себестоимость за эти единицы не начислена, прибыль завышена.
 */
export function ShortageBadge({ quantity, short }: TProps) {
  if (quantity <= 0) return null;
  return (
    <span
      className="badge warn"
      title="Товара на складе не хватало: себестоимость посчитана не по всем единицам"
    >
      {short ? 'недостача' : `недостача ${quantity} шт.`}
    </span>
  );
}
