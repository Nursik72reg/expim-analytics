import { Inject, Injectable } from '@nestjs/common';
import { DB, Db, readSql } from '../../shared/database';
import { Allocation } from './domain/fifo';
import { StockLot } from './domain/stock';

interface StockRow {
  purchase_id: number;
  product_id: number;
  product_name: string;
  purchased_at: string;
  quantity: number;
  unit_cost: number;
  remaining: number;
}

/** Результат FIFO: таблица cogs_allocations принадлежит модулю inventory. */
@Injectable()
export class AllocationsRepository {
  private readonly stockSql = readSql('stock.sql');

  constructor(@Inject(DB) private readonly db: Db) {}

  /** Полностью заменяет списания по партиям товара. */
  replaceForProduct(productId: number, allocations: Allocation[]): void {
    this.db
      .prepare(
        'DELETE FROM cogs_allocations WHERE purchase_id IN (SELECT id FROM purchases WHERE product_id = ?)',
      )
      .run(productId);
    const insert = this.db.prepare(
      `INSERT INTO cogs_allocations (sale_id, purchase_id, return_id, quantity, unit_cost, occurred_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
    );
    for (const a of allocations) {
      insert.run(a.saleId, a.purchaseId, a.returnId, a.quantity, a.unitCost, a.date);
    }
  }

  stockLots(asOf: string): StockLot[] {
    return (this.db.prepare(this.stockSql).all({ as_of: asOf }) as StockRow[]).map((r) => ({
      purchaseId: r.purchase_id,
      productId: r.product_id,
      productName: r.product_name,
      purchasedAt: r.purchased_at,
      quantity: r.quantity,
      unitCost: r.unit_cost,
      remaining: r.remaining,
    }));
  }
}
