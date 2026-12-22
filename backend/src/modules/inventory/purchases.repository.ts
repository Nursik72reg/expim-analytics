import { Inject, Injectable } from '@nestjs/common';
import { DB, Db } from '../../shared/database';
import { MAX_DATE, MIN_DATE } from '../../shared/types';
import { PurchaseLot } from './domain/fifo';

export interface PurchaseRecord {
  id: number;
  productId: number;
  productName: string;
  purchasedAt: string;
  quantity: number;
  unitCost: number;
}

const PURCHASE_SELECT = `
  SELECT pu.id, pu.product_id AS productId, p.name AS productName,
         pu.purchased_at AS purchasedAt, pu.quantity, pu.unit_cost AS unitCost
  FROM purchases pu JOIN products p ON p.id = pu.product_id`;

@Injectable()
export class PurchasesRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  list(from = MIN_DATE, to = MAX_DATE): PurchaseRecord[] {
    return this.db
      .prepare(`${PURCHASE_SELECT} WHERE pu.purchased_at BETWEEN ? AND ? ORDER BY pu.purchased_at, pu.id`)
      .all(from, to) as PurchaseRecord[];
  }

  findById(id: number): PurchaseRecord {
    return this.db.prepare(`${PURCHASE_SELECT} WHERE pu.id = ?`).get(id) as PurchaseRecord;
  }

  insert(p: { productId: number; purchasedAt: string; quantity: number; unitCost: number }): number {
    const result = this.db
      .prepare('INSERT INTO purchases (product_id, purchased_at, quantity, unit_cost) VALUES (?, ?, ?, ?)')
      .run(p.productId, p.purchasedAt, p.quantity, p.unitCost);
    return Number(result.lastInsertRowid);
  }

  /** Партии товара — входные данные для расчёта FIFO. */
  lots(productId: number): PurchaseLot[] {
    return this.db
      .prepare(
        `SELECT id, purchased_at AS date, quantity, unit_cost AS unitCost
         FROM purchases WHERE product_id = ?`,
      )
      .all(productId) as PurchaseLot[];
  }
}
