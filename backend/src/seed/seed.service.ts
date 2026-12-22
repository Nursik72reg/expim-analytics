import { Inject, Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { CatalogService } from '../modules/catalog';
import { ImportService } from '../modules/integrations';
import { InventoryService } from '../modules/inventory';
import { APP_CONFIG, AppConfig } from '../shared/config';
import { toKopecks } from '../shared/money';

/**
 * Тестовые данные из задания. Заполняет только пустую базу и только если это
 * включено в настройках (SEED). Продажи приходят тем же путём, что и в жизни, —
 * через импорт площадок.
 */
@Injectable()
export class SeedService implements OnApplicationBootstrap {
  private readonly logger = new Logger('Seed');

  constructor(
    @Inject(APP_CONFIG) private readonly config: AppConfig,
    private readonly catalog: CatalogService,
    private readonly inventory: InventoryService,
    private readonly imports: ImportService,
  ) {}

  onApplicationBootstrap(): void {
    if (!this.config.seed || !this.catalog.isEmpty()) return;

    const a = this.catalog.create('Товар А', [
      { marketplace: 'ozon', externalSku: 'OZ-A-001' },
      { marketplace: 'wb', externalSku: '10001' },
    ]);
    const b = this.catalog.create('Товар Б', [
      { marketplace: 'ozon', externalSku: 'OZ-B-001' },
      { marketplace: 'wb', externalSku: '10002' },
    ]);

    const purchase = (productId: number, purchasedAt: string, quantity: number, rubles: number) =>
      this.inventory.createPurchase({ productId, purchasedAt, quantity, unitCost: toKopecks(rubles) });
    purchase(a.id, '2026-12-01', 1, 800);
    purchase(a.id, '2026-12-03', 3, 1000);
    purchase(b.id, '2026-12-04', 5, 600);

    this.imports.run('ozon');
    this.imports.run('wb');
    this.logger.log('Тестовые данные загружены');
  }
}
