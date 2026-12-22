import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { CatalogService } from '../catalog';
import { SalesService } from '../sales';
import { MARKETPLACE_ADAPTERS, MarketplaceAdapter } from './adapters/marketplace-adapter';
import { ImportError, ImportRepository, ImportRun } from './import.repository';

/** Публичный интерфейс модуля интеграций. */
@Injectable()
export class ImportService {
  constructor(
    @Inject(MARKETPLACE_ADAPTERS) private readonly adapters: MarketplaceAdapter[],
    private readonly runs: ImportRepository,
    private readonly catalog: CatalogService,
    private readonly sales: SalesService,
  ) {}

  /**
   * Один запуск импорта: получить операции, сохранить сырой ответ, привести к единому
   * формату и записать через идемпотентный upsert. Ошибка в одной операции не останавливает
   * остальные — она попадает в журнал запуска.
   */
  run(marketplace: string): ImportRun {
    const adapter = this.adapters.find((a) => a.marketplace === marketplace);
    if (!adapter) {
      throw new NotFoundException({
        code: 'UNKNOWN_MARKETPLACE',
        message: `Площадка «${marketplace}» не подключена`,
      });
    }

    const { operations, expectedTotal } = adapter.fetch();
    const runId = this.runs.startRun(adapter.marketplace);
    const counts = { created: 0, updated: 0, unchanged: 0 };
    const errors: ImportError[] = [];

    for (const op of operations) {
      try {
        this.runs.saveRaw(runId, adapter.marketplace, op.externalId, op.payload);
        const sale = adapter.normalize(op.payload);
        const productId = this.catalog.findIdBySku(adapter.marketplace, sale.sku);
        if (!productId) throw new Error(`Артикул «${sale.sku}» не сопоставлен ни с одним товаром`);
        const { status } = this.sales.upsert({
          productId,
          marketplace: adapter.marketplace,
          externalId: sale.externalId,
          soldAt: sale.soldAt,
          quantity: sale.quantity,
          unitPrice: sale.unitPrice,
          expenses: sale.expenses,
          source: 'import',
        });
        counts[status]++;
      } catch (e) {
        errors.push({ externalId: op.externalId, message: e instanceof Error ? e.message : String(e) });
      }
    }

    const incomplete = expectedTotal !== null && expectedTotal !== operations.length;
    this.runs.finishRun(runId, {
      status: incomplete ? 'incomplete' : errors.length ? 'partial' : 'success',
      expectedTotal,
      received: operations.length,
      ...counts,
      errors,
    });
    return this.runs.findRun(runId);
  }

  listRuns(): ImportRun[] {
    return this.runs.listRuns();
  }
}
