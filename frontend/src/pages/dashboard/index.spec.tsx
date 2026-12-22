import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { DashboardPage } from '.';
import { mockApi } from './tests/mock-api';

// Суммы форматируются с неразрывными пробелами, поэтому элементы ищем по маркерам,
// а текст сверяем через toHaveTextContent: он приводит пробелы к обычным.
const kpi = (key: string) => screen.findByTestId(`kpi_cards/${key}`);

describe('Дашборд', () => {
  it('показывает итоги периода из отчёта бэкенда', async () => {
    mockApi();
    render(<DashboardPage />);

    expect(await kpi('revenue')).toHaveTextContent('6 900 ₽');
    expect(await kpi('cogs')).toHaveTextContent('4 000 ₽');
    expect(await kpi('expenses')).toHaveTextContent('1 290 ₽');
    expect(await kpi('profit')).toHaveTextContent('1 610 ₽');
    expect(await kpi('margin')).toHaveTextContent('23,3 %');
    expect(await kpi('stock')).toHaveTextContent('2 800 ₽');
    expect(await kpi('stock')).toHaveTextContent('4 шт. на складе');
  });

  it('раскрывает прибыль до операций, а операцию — до партий FIFO, и возвращает назад', async () => {
    mockApi();
    const user = userEvent.setup();
    render(<DashboardPage />);

    await user.click(await kpi('profit'));
    expect(screen.getByTestId('metric_drawer')).toHaveTextContent('Прибыль: 1 610 ₽');
    await user.click(screen.getByTestId('metric_drawer/operation_row_1'));

    const saleDrawer = await screen.findByTestId('sale_drawer');
    expect(await within(saleDrawer).findByText('от 01.12.2026')).toBeInTheDocument();
    expect(within(saleDrawer).getByText('от 03.12.2026')).toBeInTheDocument();
    expect(saleDrawer).toHaveTextContent('Себестоимость1 800 ₽');
    expect(saleDrawer).toHaveTextContent('Прибыль · маржа 21,7 %650 ₽');

    await user.click(screen.getByTestId('sale_drawer/close'));
    expect(screen.getByTestId('metric_drawer')).toBeInTheDocument();
    expect(screen.queryByTestId('sale_drawer')).not.toBeInTheDocument();
  });

  it('запрашивает отчёт за выбранный период, а остатки — на его конец', async () => {
    const calls = mockApi();
    const user = userEvent.setup();
    render(<DashboardPage />);

    await user.click(await screen.findByRole('button', { name: '1–6 декабря' }));

    await screen.findByText('Период: 01.12.2026 — 06.12.2026');
    const paths = calls.map((c) => c.path);
    expect(paths).toContain('/report?from=2026-12-01&to=2026-12-06');
    expect(paths).toContain('/stock?asOf=2026-12-06');
    expect(window.location.search).toBe('?from=2026-12-01&to=2026-12-06');
  });

  it('перезагружает цифры после добавления поступления', async () => {
    const calls = mockApi({ 'POST /purchases': { status: 201, body: { id: 4 } } });
    const user = userEvent.setup();
    render(<DashboardPage />);

    await user.click(await screen.findByRole('button', { name: /Поступления · 3/ }));
    await user.click(screen.getByRole('button', { name: '+ Поступление' }));
    const form = screen.getByRole('dialog', { name: 'Новое поступление' });
    await user.type(within(form).getByLabelText('Цена закупки, ₽'), '900');
    const reportCallsBefore = calls.filter((c) => c.path === '/report').length;
    await user.click(within(form).getByRole('button', { name: 'Добавить поступление' }));

    await screen.findByRole('button', { name: '+ Поступление' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(calls.find((c) => c.method === 'POST')?.body).toMatchObject({
      productId: 1,
      quantity: 1,
      unitCost: 900,
    });
    expect(calls.filter((c) => c.path === '/report').length).toBe(reportCallsBefore + 1);
  });

  it('показывает ошибку загрузки и повторяет запрос по кнопке', async () => {
    mockApi({
      'GET /report': { status: 500, body: { error: { code: 'INTERNAL', message: 'Сервер не отвечает' } } },
    });
    const user = userEvent.setup();
    render(<DashboardPage />);

    expect(await screen.findByText(/Сервер не отвечает/)).toBeInTheDocument();

    mockApi();
    await user.click(screen.getByRole('button', { name: 'Повторить' }));
    expect(await kpi('profit')).toHaveTextContent('1 610 ₽');
  });
});
