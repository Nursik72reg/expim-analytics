import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { Consistency, ImportRun } from '@/api/types';
import { ImportPanel } from '.';
import { consistency } from '../../tests/fixtures';
import { mockApi } from '../../tests/mock-api';

const run = (patch: Partial<ImportRun> = {}): ImportRun => ({
  id: 1,
  marketplace: 'ozon',
  status: 'success',
  expectedTotal: 2,
  received: 2,
  created: 0,
  updated: 0,
  unchanged: 2,
  errors: [],
  ...patch,
});

const setup = (state: Consistency = consistency) => {
  const onDone = vi.fn();
  render(<ImportPanel consistency={state} onDone={onDone} />);
  return { user: userEvent.setup(), onDone };
};

describe('Импорт данных площадок', () => {
  it('повторная загрузка показывает, что новых операций нет, и просит страницу обновить цифры', async () => {
    const calls = mockApi({ 'POST /import/ozon': { status: 201, body: run() } });
    const { user, onDone } = setup();

    await user.click(screen.getByTestId('marketplace_import/load_ozon'));

    expect(await screen.findByTestId('marketplace_import/result')).toHaveTextContent(
      'Ozon: получено 2 из 2 · новых 0 · обновлено 0 · без изменений 2',
    );
    expect(calls.map((c) => `${c.method} ${c.path}`)).toEqual(['POST /import/ozon']);
    expect(onDone).toHaveBeenCalledOnce();
  });

  it('«изменения задним числом»: сначала переключает имитацию площадки, затем запускает обычный импорт', async () => {
    const calls = mockApi({
      'PUT /mock-marketplaces/ozon/scenario': { body: { marketplace: 'ozon', scenario: 'backdated' } },
      'POST /import/ozon': {
        status: 201,
        body: run({ expectedTotal: 3, received: 3, created: 1, updated: 1, unchanged: 1 }),
      },
    });
    const { user } = setup();

    await user.click(screen.getByTestId('marketplace_import/load_ozon_backdated'));

    expect(await screen.findByTestId('marketplace_import/result')).toHaveTextContent(
      'получено 3 из 3 · новых 1 · обновлено 1 · без изменений 1',
    );
    expect(calls.map((c) => `${c.method} ${c.path}`)).toEqual([
      'PUT /mock-marketplaces/ozon/scenario',
      'POST /import/ozon',
    ]);
    expect(calls[0].body).toEqual({ scenario: 'backdated' });
  });

  it('у Wildberries нет заявленного количества — «из N» не показывается', async () => {
    mockApi({
      'POST /import/wb': {
        status: 201,
        body: run({ marketplace: 'wb', expectedTotal: null, received: 1, unchanged: 1 }),
      },
    });
    const { user } = setup();

    await user.click(screen.getByTestId('marketplace_import/load_wb'));

    const result = await screen.findByTestId('marketplace_import/result');
    expect(result).toHaveTextContent('Wildberries: получено 1 · новых 0');
    expect(result).not.toHaveTextContent(/получено \d+ из/);
  });

  it('частично разобранная загрузка показывает, какие операции не прошли', async () => {
    mockApi({
      'POST /import/ozon': {
        status: 201,
        body: run({
          status: 'partial',
          received: 2,
          unchanged: 1,
          errors: [{ externalId: 'OZ-0009', message: 'Артикул OZ-X-999 не сопоставлен с товаром' }],
        }),
      },
    });
    const { user } = setup();

    await user.click(screen.getByTestId('marketplace_import/load_ozon'));

    const result = await screen.findByTestId('marketplace_import/result');
    expect(result).toHaveTextContent('ошибок 1: OZ-0009 — Артикул OZ-X-999 не сопоставлен с товаром');
    expect(result).toHaveClass('warn');
  });

  it('сбой импорта показывает ошибку и не просит обновлять цифры', async () => {
    mockApi({
      'POST /import/ozon': {
        status: 500,
        body: { error: { code: 'INTERNAL_ERROR', message: 'Площадка недоступна' } },
      },
    });
    const { user, onDone } = setup();

    await user.click(screen.getByTestId('marketplace_import/load_ozon'));

    expect(await screen.findByText('Площадка недоступна')).toBeInTheDocument();
    expect(screen.queryByTestId('marketplace_import/result')).not.toBeInTheDocument();
    expect(onDone).not.toHaveBeenCalled();
    expect(screen.getByTestId('marketplace_import/load_ozon')).toBeEnabled();
  });

  it('расхождение сверки видно сразу, с перечнем нарушений', () => {
    setup({
      ok: false,
      violations: [
        { check: 'sale_not_overallocated', entity: 'sale', id: 3, message: 'продано 2, а списано 3' },
      ],
    });

    expect(screen.getByTestId('marketplace_import/consistency')).toHaveTextContent('Сверка: расхождений — 1');
    expect(screen.getByText('sale #3: продано 2, а списано 3')).toBeInTheDocument();
  });
});
