import 'reflect-metadata';
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import * as fs from 'fs';
import * as path from 'path';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { setupApp } from '../src/app.setup';

/** Каждый тест получает чистую базу в памяти с тестовыми данными из задания. */
async function createApp(): Promise<INestApplication> {
  process.env.DB_PATH = ':memory:';
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  const app = moduleRef.createNestApplication({ logger: false });
  setupApp(app);
  await app.init();
  return app;
}

type StockProduct = { productName: string; quantity: number; value: number };
type Allocation = { purchasedAt: string; quantity: number; unitCost: number };

describe('API (e2e, чистая база)', () => {
  let app: INestApplication;
  const api = () => request(app.getHttpServer());
  const expectConsistent = async () => {
    const res = await api().get('/health/consistency').expect(200);
    expect(res.body).toEqual({ ok: true, violations: [] });
  };

  beforeEach(async () => {
    app = await createApp();
  });
  afterEach(async () => {
    await app.close();
  });

  it('GET /report — итоги из задания', async () => {
    const { body } = await api().get('/report').expect(200);
    expect(body.totals).toMatchObject({
      revenue: 6900,
      cogs: 4000,
      expenses: 1290,
      profit: 1610,
      stockValue: 2800,
    });
    expect(body.totals.marginPct).toBeCloseTo(23.3, 1);
    expect(body.warnings).toEqual([]);
  });

  it('сумма операций детализации равна итогам отчёта', async () => {
    const { body } = await api().get('/report').expect(200);
    for (const metric of ['revenue', 'cogs', 'expenses', 'profit'] as const) {
      const sum = body.operations.reduce((s: number, o: Record<string, number>) => s + o[metric], 0);
      expect(sum).toBe(body.totals[metric]);
    }
  });

  it('GET /stock — А: 1 шт × 1000, Б: 3 шт × 600, итого 2 800', async () => {
    const { body } = await api().get('/stock').expect(200);
    expect(body.totalValue).toBe(2800);
    expect(body.products.map((p: StockProduct) => [p.productName, p.quantity, p.value])).toEqual([
      ['Товар А', 1, 1000],
      ['Товар Б', 3, 1800],
    ]);
  });

  it('GET /sales/:id/details — партии FIFO и расходы продажи Ozon, Товар А', async () => {
    const { body } = await api().get('/sales/1/details').expect(200);
    expect(body.allocations.map((a: Allocation) => [a.purchasedAt, a.quantity, a.unitCost])).toEqual([
      ['2026-12-01', 1, 800],
      ['2026-12-03', 1, 1000],
    ]);
    expect(body.expenses).toEqual([
      { type: 'commission', amount: 300 },
      { type: 'logistics', amount: 100 },
      { type: 'advertising', amount: 150 },
    ]);
    expect(body.totals).toMatchObject({ revenue: 3000, cogs: 1800, expenses: 550, profit: 650 });
  });

  it('фильтр по периоду: за 05–06.12 только продажи Товара А, остатки — на 06.12', async () => {
    const { body } = await api().get('/report?from=2026-12-05&to=2026-12-06').expect(200);
    expect(body.totals).toMatchObject({ revenue: 4500, cogs: 2800, expenses: 850, profit: 850 });
    expect(body.totals.stockValue).toBe(1000 + 5 * 600); // Товар Б ещё не продавался
  });

  it('повторный импорт не создаёт дублей и не меняет показатели', async () => {
    const before = (await api().get('/report')).body;
    for (const marketplace of ['ozon', 'wb', 'ozon']) {
      const { body } = await api().post(`/import/${marketplace}`).expect(200);
      expect(body).toMatchObject({ status: 'success', created: 0, updated: 0, errors: [] });
      expect(body.unchanged).toBe(body.received);
    }
    expect((await api().get('/sales')).body).toHaveLength(3);
    expect((await api().get('/report')).body.totals).toEqual(before.totals);
    await expectConsistent();
  });

  it('импорт с изменениями задним числом: новая продажа пересчитывает FIFO, расход обновляется', async () => {
    // площадка изменила прошлые данные; сам импорт запускается как обычно
    await api().put('/mock-marketplaces/ozon/scenario').send({ scenario: 'backdated' }).expect(200);
    const { body: run } = await api().post('/import/ozon').expect(200);
    expect(run).toMatchObject({ status: 'success', received: 3, created: 1, updated: 1, unchanged: 1 });

    const { body: sales } = await api().get('/sales');
    expect(sales).toHaveLength(4);
    const bySale = Object.fromEntries(sales.map((s: { externalId: string }) => [s.externalId, s]));
    expect(bySale['OZ-0003'].cogs).toBe(800); // продажа 02.12 забрала раннюю партию
    expect(bySale['OZ-0001'].cogs).toBe(2000); // было 1 800
    expect(bySale['OZ-0001'].expenses).toBe(570); // комиссия 300 → 320
    expect(bySale['WB-0001'].cogs).toBe(1000);

    // повтор того же ответа ничего не меняет
    const { body: again } = await api().post('/import/ozon').expect(200);
    expect(again).toMatchObject({ created: 0, updated: 0, unchanged: 3 });
    await expectConsistent();
  });

  it('POST /sales задним числом корректно пересчитывает FIFO', async () => {
    await api()
      .post('/sales')
      .send({ productId: 1, marketplace: 'wb', date: '2026-12-02', quantity: 1, unitPrice: 1400 })
      .expect(201);

    const ozonA = (await api().get('/sales/1/details')).body;
    expect(ozonA.allocations.map((a: Allocation) => [a.purchasedAt, a.quantity, a.unitCost])).toEqual([
      ['2026-12-03', 2, 1000],
    ]);

    const { body } = await api().get('/report');
    expect(body.totals).toMatchObject({
      revenue: 8300,
      cogs: 5000,
      expenses: 1290,
      profit: 2010,
      stockValue: 1800,
    });
    await expectConsistent();
  });

  it('POST /purchases задним числом меняет себестоимость уже проведённых продаж', async () => {
    await api()
      .post('/purchases')
      .send({ productId: 1, date: '2026-11-30', quantity: 2, unitCost: 500 })
      .expect(201);

    const { body } = await api().get('/report');
    // Ozon А: 2 × 500; WB А: 1 × 800; Ozon Б: 2 × 600
    expect(body.totals.cogs).toBe(1000 + 800 + 1200);
    expect(body.totals.stockValue).toBe(3 * 1000 + 3 * 600);
    await expectConsistent();
  });

  it('продажа больше остатка помечается недостачей, а не считается с нулевой себестоимостью', async () => {
    const { body: created } = await api()
      .post('/sales')
      .send({ productId: 1, marketplace: 'ozon', date: '2026-12-10', quantity: 3, unitPrice: 1500 })
      .expect(201);
    const { sale } = (await api().get(`/sales/${created.id}/details`).expect(200)).body;
    expect(sale.shortageQty).toBe(2);
    expect(sale.cogs).toBe(1000); // только покрытая единица

    const { body: report } = await api().get('/report');
    expect(report.totals.shortageQty).toBe(2);
    expect(report.warnings).toHaveLength(1);

    // поступление задним числом закрывает недостачу
    await api()
      .post('/purchases')
      .send({ productId: 1, date: '2026-12-09', quantity: 2, unitCost: 1100 })
      .expect(201);
    const after = (await api().get('/report')).body;
    expect(after.totals.shortageQty).toBe(0);
    expect(after.warnings).toEqual([]);
    await expectConsistent();
  });

  it('возврат уменьшает выручку и себестоимость и возвращает товар в остатки', async () => {
    await api().post('/sales/1/returns').send({ date: '2026-12-08', quantity: 1 }).expect(201);

    const { body } = await api().get('/report');
    expect(body.totals).toMatchObject({
      revenue: 6900 - 1500,
      cogs: 4000 - 1000,
      expenses: 1290,
      stockValue: 2800 + 1000,
    });
    // отчёт до даты возврата его ещё не видит
    const early = (await api().get('/report?to=2026-12-07')).body;
    expect(early.totals).toMatchObject({ revenue: 6900, cogs: 4000, stockValue: 2800 });

    await api().post('/sales/1/returns').send({ date: '2026-12-09', quantity: 2 }).expect(400);
    await expectConsistent();
  });

  it('некорректные данные отклоняются с понятной ошибкой и ничего не меняют', async () => {
    const { body } = await api()
      .post('/sales')
      .send({ productId: 1, marketplace: 'amazon', date: '2026-13-45', quantity: -1, unitPrice: 100 })
      .expect(400);
    expect(body.error.code).toBe('VALIDATION_ERROR');
    expect(body.error.details.map((d: { field: string }) => d.field)).toEqual(
      expect.arrayContaining(['marketplace', 'date', 'quantity']),
    );
    await api()
      .post('/purchases')
      .send({ productId: 999, date: '2026-12-01', quantity: 1, unitCost: 1 })
      .expect(404);
    await api().post('/import/amazon').expect(404);
    await api().put('/mock-marketplaces/ozon/scenario').send({ scenario: '../secrets' }).expect(400);
    await api().get('/sales/999/details').expect(404);
    expect((await api().get('/sales')).body).toHaveLength(3);
  });

  it('несуществующая дата, запредельные количество и сумма отклоняются', async () => {
    const purchase = { productId: 1, date: '2026-12-01', quantity: 1, unitCost: 100 };
    const field = async (patch: object) =>
      (
        await api()
          .post('/purchases')
          .send({ ...purchase, ...patch })
          .expect(400)
      ).body.error.details[0].field;

    expect(await field({ date: '2026-02-30' })).toBe('date');
    expect(await field({ date: '2026-04-31' })).toBe('date');
    expect(await field({ quantity: 1_000_001 })).toBe('quantity');
    expect(await field({ unitCost: 10_000_000.01 })).toBe('unitCost');
    await api()
      .post('/purchases')
      .send({ ...purchase, date: '2028-02-29', quantity: 1_000_000, unitCost: 10_000_000 })
      .expect(201);
    const { body } = await api().get('/stock');
    expect(Number.isSafeInteger(body.totalValue * 100)).toBe(true);
    await expectConsistent();
  });

  it('товар с тем же названием в другом регистре или с лишними пробелами не создаётся', async () => {
    await api().post('/products').send({ name: 'товар а' }).expect(409);
    await api().post('/products').send({ name: '  ТОВАР   А ' }).expect(409);
    const { body } = await api().post('/products').send({ name: '  Товар   В ' }).expect(201);
    expect(body.name).toBe('Товар В');
  });
});

describe('Документация соответствует коду', () => {
  const root = path.resolve(__dirname, '..');
  const read = (...p: string[]) => fs.readFileSync(path.join(root, ...p), 'utf8');

  it('docs/report.sql — тот же запрос, который выполняет приложение', () => {
    expect(read('..', 'docs', 'report.sql')).toBe(read('sql', 'report.sql'));
  });

  it('docs/schema.sql — те же миграции, которые применяет приложение', () => {
    const migrations = fs
      .readdirSync(path.join(root, 'migrations'))
      .sort()
      .map((f) => read('migrations', f))
      .join('');
    expect(read('..', 'docs', 'schema.sql')).toBe(migrations);
  });
});
