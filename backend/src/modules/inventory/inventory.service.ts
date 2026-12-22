import { Inject, Injectable } from '@nestjs/common';
import { DB, Db } from '../../shared/database';
import { DomainEvents } from '../../shared/events';
import { MAX_DATE } from '../../shared/types';
import { CatalogService } from '../catalog';
import { AllocationsRepository } from './allocations.repository';
import { StockSummary, summarizeStock } from './domain/stock';
import { PurchaseRecord, PurchasesRepository } from './purchases.repository';

/** Публичный интерфейс модуля склада. Суммы — в копейках. */
@Injectable()
export class InventoryService {
  constructor(
    @Inject(DB) private readonly db: Db,
    private readonly purchases: PurchasesRepository,
    private readonly allocations: AllocationsRepository,
    private readonly catalog: CatalogService,
    private readonly events: DomainEvents,
  ) {}

  listPurchases(from?: string, to?: string): PurchaseRecord[] {
    return this.purchases.list(from, to);
  }

  /** Добавляет партию и в той же транзакции пересчитывает FIFO по товару. */
  createPurchase(dto: {
    productId: number;
    purchasedAt: string;
    quantity: number;
    unitCost: number;
  }): PurchaseRecord {
    this.catalog.requireProduct(dto.productId);
    const id = this.db.transaction(() => {
      const newId = this.purchases.insert(dto);
      this.events.emit('product.movements-changed', { productId: dto.productId });
      return newId;
    })();
    return this.purchases.findById(id);
  }

  /** Остатки по партиям на дату (по умолчанию — на текущий момент). */
  stock(asOf: string = MAX_DATE): StockSummary {
    return summarizeStock(this.allocations.stockLots(asOf));
  }
}
