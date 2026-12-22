import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { SaleForm } from '.';
import { products } from '../../tests/fixtures';
import { mockApi } from '../../tests/mock-api';

const setup = (onDone = vi.fn()) => {
  render(<SaleForm products={products} defaultDate="2026-12-02" onDone={onDone} onClose={vi.fn()} />);
  return { user: userEvent.setup(), onDone };
};

describe('Форма продажи', () => {
  it('отправляет продажу с расходами и сообщает о сохранении', async () => {
    const calls = mockApi({ 'POST /sales': { status: 201, body: { id: 10 } } });
    const { user, onDone } = setup();

    await user.selectOptions(screen.getByLabelText('Площадка'), 'Wildberries');
    await user.type(screen.getByLabelText('Цена за единицу, ₽'), '1400');
    await user.type(screen.getByLabelText('Комиссия, ₽'), '120');
    await user.click(screen.getByRole('button', { name: 'Добавить продажу' }));

    await vi.waitFor(() => expect(onDone).toHaveBeenCalledOnce());
    expect(calls[0].body).toEqual({
      productId: 1,
      marketplace: 'wb',
      date: '2026-12-02',
      quantity: 1,
      unitPrice: 1400,
      expenses: { commission: 120, logistics: 0, advertising: 0 },
    });
  });

  it('показывает ошибку бэкенда под нужным полем и не закрывается', async () => {
    mockApi({
      'POST /sales': {
        status: 400,
        body: {
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Проверьте поля формы',
            details: [{ field: 'unitPrice', message: 'Цена должна быть больше нуля' }],
          },
        },
      },
    });
    const { user, onDone } = setup();

    await user.type(screen.getByLabelText(/Цена за единицу/), '0');
    await user.click(screen.getByRole('button', { name: 'Добавить продажу' }));

    expect(await screen.findByText('Цена должна быть больше нуля')).toBeInTheDocument();
    expect(screen.getByText('Проверьте поля формы')).toBeInTheDocument();
    expect(onDone).not.toHaveBeenCalled();
  });

  it('без товаров предлагает сначала добавить поступление', () => {
    render(<SaleForm products={[]} defaultDate="2026-12-02" onDone={vi.fn()} onClose={vi.fn()} />);

    expect(screen.getByText(/Сначала добавьте поступление/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Добавить продажу' })).not.toBeInTheDocument();
  });
});
