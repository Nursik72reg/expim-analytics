import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { SaleDetails } from '@/api/types';
import { SaleDrawer } from '.';
import { saleDetails } from '../../tests/fixtures';
import { mockApi } from '../../tests/mock-api';

/** Та же продажа после возврата 1 шт. 09.12: выручка и себестоимость уменьшились. */
const afterReturn: SaleDetails = {
  ...saleDetails,
  sale: { ...saleDetails.sale, returnedQty: 1 },
  returns: [{ id: 1, date: '2026-12-09', quantity: 1, refund: 1500, cogsRestored: 1000 }],
  totals: { revenue: 1500, cogs: 800, expenses: 550, profit: 150, marginPct: 10 },
};

const setup = async () => {
  const onChanged = vi.fn();
  render(<SaleDrawer saleId={1} onChanged={onChanged} onClose={vi.fn()} />);
  const drawer = await screen.findByTestId('sale_drawer');
  await within(drawer).findByText('Итог по продаже');
  return { user: userEvent.setup(), onChanged, drawer };
};

describe('Карточка продажи: возврат', () => {
  it('оформляет возврат, перечитывает расчёт и сообщает странице об изменении', async () => {
    let returned = false;
    const calls = mockApi({
      'GET /sales/1/details': { body: () => (returned ? afterReturn : saleDetails) },
      'POST /sales/1/returns': {
        status: 201,
        body: () => {
          returned = true;
          return { id: 1 };
        },
      },
    });
    const { user, onChanged, drawer } = await setup();

    await user.click(screen.getByTestId('return_form/open'));
    const date = within(drawer).getByLabelText('Дата возврата');
    await user.clear(date);
    await user.type(date, '2026-12-09');
    await user.click(screen.getByTestId('return_form/submit'));

    await within(drawer).findByText('Возврат 09.12.2026: 1 шт.');
    expect(calls.find((c) => c.method === 'POST')?.body).toEqual({ date: '2026-12-09', quantity: 1 });
    expect(drawer).toHaveTextContent('Возврат 09.12.2026: 1 шт.−1 500 ₽');
    expect(drawer).toHaveTextContent('Вернулось на склад по возвратам−1 000 ₽');
    expect(drawer).toHaveTextContent('Выручка за вычетом возвратов1 500 ₽');
    expect(drawer).toHaveTextContent('Прибыль · маржа 10,0 %150 ₽');
    expect(screen.queryByTestId('return_form/submit')).not.toBeInTheDocument();
    expect(onChanged).toHaveBeenCalledOnce();
  });

  it('по умолчанию предлагает дату продажи и не даёт вернуть больше проданного', async () => {
    mockApi();
    const { user, drawer } = await setup();

    await user.click(screen.getByTestId('return_form/open'));

    const date = within(drawer).getByLabelText('Дата возврата');
    const quantity = within(drawer).getByLabelText('Количество (до 2)');
    expect(date).toHaveValue('2026-12-05');
    expect(date).toHaveAttribute('min', '2026-12-05');
    expect(quantity).toHaveAttribute('max', '2');
  });

  it('отказ бэкенда показывается в форме, расчёт не меняется', async () => {
    mockApi({
      'POST /sales/1/returns': {
        status: 400,
        body: { error: { code: 'RETURN_EXCEEDS_SALE', message: 'Можно вернуть не больше 2 шт.' } },
      },
    });
    const { user, onChanged, drawer } = await setup();

    await user.click(screen.getByTestId('return_form/open'));
    await user.click(screen.getByTestId('return_form/submit'));

    expect(await within(drawer).findByText('Можно вернуть не больше 2 шт.')).toBeInTheDocument();
    expect(screen.getByTestId('return_form/submit')).toBeEnabled();
    expect(drawer).toHaveTextContent('Прибыль · маржа 21,7 %650 ₽');
    expect(onChanged).not.toHaveBeenCalled();
  });

  it('полностью возвращённую продажу вернуть ещё раз нельзя', async () => {
    mockApi({
      'GET /sales/1/details': { body: { ...afterReturn, sale: { ...saleDetails.sale, returnedQty: 2 } } },
    });
    await setup();

    expect(screen.queryByTestId('return_form/open')).not.toBeInTheDocument();
  });

  it('продажа с недостачей предупреждает, что прибыль завышена', async () => {
    mockApi({
      'GET /sales/1/details': { body: { ...saleDetails, sale: { ...saleDetails.sale, shortageQty: 1 } } },
    });
    const { drawer } = await setup();

    expect(drawer).toHaveTextContent('Недостача 1 шт.');
    expect(drawer).toHaveTextContent('Себестоимость посчитана только по 1 шт., прибыль завышена');
  });
});
