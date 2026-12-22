import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import { DB, Db } from '../../shared/database';
import { DomainEvents } from '../../shared/events';
import { CatalogService } from '../catalog';
import { SalesService } from '../sales';
import { AllocationsRepository } from './allocations.repository';
import { allocateFifo } from './domain/fifo';
import { PurchasesRepository } from './purchases.repository';

/**
 * Держит списания FIFO в согласии с первичными данными.
 * При любом изменении движений товара FIFO по нему пересчитывается целиком:
 * так операции, добавленные задним числом, корректно сдвигают все последующие списания.
 */
@Injectable()
export class CostingService implements OnModuleInit {
  constructor(
    @Inject(DB) private readonly db: Db,
    private readonly purchases: PurchasesRepository,
    private readonly allocations: AllocationsRepository,
    private readonly sales: SalesService,
    private readonly catalog: CatalogService,
    private readonly events: DomainEvents,
  ) {}

  onModuleInit(): void {
    this.events.on('product.movements-changed', ({ productId }) => this.recalculateProduct(productId));
  }

  recalculateProduct(productId: number): void {
    this.db.transaction(() => {
      const { sales, returns } = this.sales.movements(productId);
      const result = allocateFifo(this.purchases.lots(productId), sales, returns);
      this.allocations.replaceForProduct(productId, result.allocations);
    })();
  }

  /** Перестроить все списания из первичных данных — после изменения правил расчёта или сбоя. */
  recalculateAll(): void {
    this.db.transaction(() => {
      for (const product of this.catalog.list()) this.recalculateProduct(product.id);
    })();
  }
}
