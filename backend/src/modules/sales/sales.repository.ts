import { Inject, Injectable } from '@nestjs/common';
import { DB, Db } from '../../shared/database';
import { ExpenseAmounts, ExpenseType, Marketplace } from '../../shared/types';

export type SaleSource = 'manual' | 'import';

export interface SaleRecord {
  id: number;
  productId: number;
  marketplace: Marketplace;
  externalId: string;
  soldAt: string;
  quantity: number;
  unitPrice: number;
  source: SaleSource;
  returnedQty: number;
}

const SALE_SELECT = `
  SELECT s.id, s.product_id AS productId, s.marketplace, s.external_id AS externalId,
         s.sold_at AS soldAt, s.quantity, s.unit_price AS unitPrice, s.source,
         COALESCE((SELECT SUM(r.quantity) FROM returns r WHERE r.sale_id = s.id), 0) AS returnedQty
  FROM sales s`;

/** Работает только с таблицами модуля: sales, sale_expenses, returns. */
@Injectable()
export class SalesRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  findById(id: number): SaleRecord | undefined {
    return this.db.prepare(`${SALE_SELECT} WHERE s.id = ?`).get(id) as SaleRecord | undefined;
  }

  findByExternalId(marketplace: Marketplace, externalId: string): SaleRecord | undefined {
    return this.db
      .prepare(`${SALE_SELECT} WHERE s.marketplace = ? AND s.external_id = ?`)
      .get(marketplace, externalId) as SaleRecord | undefined;
  }

  insert(s: {
    productId: number;
    marketplace: Marketplace;
    externalId: string;
    soldAt: string;
    quantity: number;
    unitPrice: number;
    source: SaleSource;
  }): number {
    const result = this.db
      .prepare(
        `INSERT INTO sales (product_id, marketplace, external_id, sold_at, quantity, unit_price, source)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(s.productId, s.marketplace, s.externalId, s.soldAt, s.quantity, s.unitPrice, s.source);
    return Number(result.lastInsertRowid);
  }

  update(id: number, s: { productId: number; soldAt: string; quantity: number; unitPrice: number }): void {
    this.db
      .prepare(
        `UPDATE sales SET product_id = ?, sold_at = ?, quantity = ?, unit_price = ?,
                          updated_at = datetime('now') WHERE id = ?`,
      )
      .run(s.productId, s.soldAt, s.quantity, s.unitPrice, id);
  }

  expenses(saleId: number): ExpenseAmounts {
    const rows = this.db.prepare('SELECT type, amount FROM sale_expenses WHERE sale_id = ?').all(saleId) as {
      type: ExpenseType;
      amount: number;
    }[];
    return Object.fromEntries(rows.map((r) => [r.type, r.amount]));
  }

  replaceExpenses(saleId: number, expenses: ExpenseAmounts): void {
    this.db.prepare('DELETE FROM sale_expenses WHERE sale_id = ?').run(saleId);
    const insert = this.db.prepare('INSERT INTO sale_expenses (sale_id, type, amount) VALUES (?, ?, ?)');
    for (const [type, amount] of Object.entries(expenses)) insert.run(saleId, type, amount);
  }

  insertReturn(r: { saleId: number; externalId: string; returnedAt: string; quantity: number }): number {
    const result = this.db
      .prepare('INSERT INTO returns (sale_id, external_id, returned_at, quantity) VALUES (?, ?, ?, ?)')
      .run(r.saleId, r.externalId, r.returnedAt, r.quantity);
    return Number(result.lastInsertRowid);
  }

  /** Продажи и возвраты товара — входные данные для расчёта FIFO. */
  movements(productId: number): ProductMovements {
    const sales = this.db
      .prepare('SELECT id, sold_at AS date, quantity FROM sales WHERE product_id = ?')
      .all(productId) as ProductMovements['sales'];
    const returns = this.db
      .prepare(
        `SELECT r.id, r.sale_id AS saleId, r.returned_at AS date, r.quantity
         FROM returns r JOIN sales s ON s.id = r.sale_id WHERE s.product_id = ?`,
      )
      .all(productId) as ProductMovements['returns'];
    return { sales, returns };
  }
}

export interface ProductMovements {
  sales: { id: number; date: string; quantity: number }[];
  returns: { id: number; saleId: number; date: string; quantity: number }[];
}
