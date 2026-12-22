import type { Stock } from '@/api/types';
import { rub } from '@/shared/format/money';
import { Overlay } from '@/shared/ui/overlay';
import { StockTable } from '../stock-table';

type TProps = { stock: Stock; onClose: () => void };

/** Детализация показателя «Деньги в остатках»: из каких партий сложилась сумма. */
export function StockDrawer({ stock, onClose }: TProps) {
  return (
    <Overlay
      kind="drawer"
      marker="stock_drawer"
      title={`Деньги в остатках: ${rub(stock.totalValue)}`}
      subtitle="Остаток каждой партии × её цена закупки. Проданное списано с самых ранних партий."
      onClose={onClose}
    >
      <StockTable stock={stock} />
    </Overlay>
  );
}
