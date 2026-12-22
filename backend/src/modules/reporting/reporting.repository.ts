import { Inject, Injectable } from '@nestjs/common';
import { DB, Db, readSql } from '../../shared/database';
import { ExpenseType, MAX_DATE, MIN_DATE, Marketplace } from '../../shared/types';
import { ExpenseRow, ReportRow } from './domain/report';
import { SaleAllocation, SaleView } from './domain/sale-details';

export interface OperationRow {
  kind: 'sale' | 'return';
  saleId: number;
  returnId: number | null;
  date: string;
  productId: number;
  productName: string;
  marketplace: Marketplace;
  quantity: number;
  revenue: number;
  cogs: number;
  expenses: number;
  shortageQty: number;
}

/** Строки запросов sql/report.sql и sql/operations.sql — имена колонок как в SQL. */
interface ReportDbRow {
  product_id: number;
  product_name: string;
  marketplace: Marketplace;
  units: number;
  revenue: number;
  cogs: number;
  expenses: number;
  shortage_qty: number;
}

interface OperationDbRow extends Omit<ReportDbRow, 'units'> {
  kind: 'sale' | 'return';
  sale_id: number;
  return_id: number | null;
  date: string;
  quantity: number;
}

/** Строка проверки сверки: id нарушителя и числа для сообщения. */
type CheckRow = { id: number } & Record<string, number>;

export interface Violation {
  check: string;
  entity: string;
  id: number;
  message: string;
}

const SALE_VIEW = `
  SELECT s.id, s.product_id AS productId, p.name AS productName, s.marketplace,
         s.external_id AS externalId, s.source, s.sold_at AS soldAt, s.quantity,
         s.unit_price AS unitPrice,
         COALESCE((SELECT SUM(a.quantity * a.unit_cost) FROM cogs_allocations a
                   WHERE a.sale_id = s.id AND a.return_id IS NULL), 0) AS cogs,
         COALESCE((SELECT SUM(e.amount) FROM sale_expenses e WHERE e.sale_id = s.id), 0) AS expenses,
         s.quantity - COALESCE((SELECT SUM(a.quantity) FROM cogs_allocations a
                                WHERE a.sale_id = s.id AND a.return_id IS NULL), 0) AS shortageQty,
         COALESCE((SELECT SUM(r.quantity) FROM returns r WHERE r.sale_id = s.id), 0) AS returnedQty
  FROM sales s JOIN products p ON p.id = s.product_id`;

/**
 * Модель чтения: единственное место, где запросы соединяют таблицы разных модулей.
 * Только SELECT — reporting ничего не записывает.
 */
@Injectable()
export class ReportingRepository {
  private readonly reportSql = readSql('report.sql');
  private readonly operationsSql = readSql('operations.sql');

  constructor(@Inject(DB) private readonly db: Db) {}

  reportRows(from: string, to: string): ReportRow[] {
    return (this.db.prepare(this.reportSql).all({ from, to }) as ReportDbRow[]).map((r) => ({
      productId: r.product_id,
      productName: r.product_name,
      marketplace: r.marketplace,
      units: r.units,
      revenue: r.revenue,
      cogs: r.cogs,
      expenses: r.expenses,
      shortageQty: r.shortage_qty,
    }));
  }

  operations(from: string, to: string): OperationRow[] {
    return (this.db.prepare(this.operationsSql).all({ from, to }) as OperationDbRow[]).map((r) => ({
      kind: r.kind,
      saleId: r.sale_id,
      returnId: r.return_id,
      date: r.date,
      productId: r.product_id,
      productName: r.product_name,
      marketplace: r.marketplace,
      quantity: r.quantity,
      revenue: r.revenue,
      cogs: r.cogs,
      expenses: r.expenses,
      shortageQty: r.shortage_qty,
    }));
  }

  expenseRows(from: string, to: string): ExpenseRow[] {
    return this.db
      .prepare(
        `SELECT s.marketplace, e.type, SUM(e.amount) AS amount
         FROM sale_expenses e JOIN sales s ON s.id = e.sale_id
         WHERE s.sold_at BETWEEN :from AND :to
         GROUP BY s.marketplace, e.type`,
      )
      .all({ from, to }) as ExpenseRow[];
  }

  sales(from = MIN_DATE, to = MAX_DATE): SaleView[] {
    return this.db
      .prepare(`${SALE_VIEW} WHERE s.sold_at BETWEEN ? AND ? ORDER BY s.sold_at, s.id`)
      .all(from, to) as SaleView[];
  }

  sale(id: number): SaleView | undefined {
    return this.db.prepare(`${SALE_VIEW} WHERE s.id = ?`).get(id) as SaleView | undefined;
  }

  saleAllocations(saleId: number): SaleAllocation[] {
    return this.db
      .prepare(
        `SELECT a.purchase_id AS purchaseId, pu.purchased_at AS purchasedAt, a.return_id AS returnId,
                a.quantity, a.unit_cost AS unitCost
         FROM cogs_allocations a JOIN purchases pu ON pu.id = a.purchase_id
         WHERE a.sale_id = ? ORDER BY a.id`,
      )
      .all(saleId) as SaleAllocation[];
  }

  saleExpenses(saleId: number): { type: ExpenseType; amount: number }[] {
    return this.db
      .prepare(
        `SELECT type, amount FROM sale_expenses WHERE sale_id = ?
         ORDER BY CASE type WHEN 'commission' THEN 1 WHEN 'logistics' THEN 2 ELSE 3 END`,
      )
      .all(saleId) as { type: ExpenseType; amount: number }[];
  }

  saleReturns(saleId: number): { id: number; returnedAt: string; quantity: number }[] {
    return this.db
      .prepare(
        `SELECT id, returned_at AS returnedAt, quantity FROM returns
         WHERE sale_id = ? ORDER BY returned_at, id`,
      )
      .all(saleId) as { id: number; returnedAt: string; quantity: number }[];
  }

  /** Сверка сохранённых списаний с первичными данными. Пустой список — всё сходится. */
  violations(): Violation[] {
    const found: Violation[] = [];
    const run = (check: string, entity: string, sql: string, message: (row: CheckRow) => string) => {
      for (const row of this.db.prepare(sql).all() as CheckRow[]) {
        found.push({ check, entity, id: row.id, message: message(row) });
      }
    };

    run(
      'sale_not_overallocated',
      'sale',
      `SELECT * FROM (
         SELECT s.id, s.quantity,
                COALESCE((SELECT SUM(a.quantity) FROM cogs_allocations a
                          WHERE a.sale_id = s.id AND a.return_id IS NULL), 0) AS allocated
         FROM sales s)
       WHERE allocated > quantity`,
      (r) => `продано ${r.quantity}, а списано ${r.allocated}`,
    );
    run(
      'lot_remaining_in_range',
      'purchase',
      `SELECT * FROM (
         SELECT pu.id, pu.quantity,
                pu.quantity - COALESCE((SELECT SUM(CASE WHEN a.return_id IS NULL THEN a.quantity ELSE -a.quantity END)
                                        FROM cogs_allocations a WHERE a.purchase_id = pu.id), 0) AS remaining
         FROM purchases pu)
       WHERE remaining < 0 OR remaining > quantity`,
      (r) => `остаток партии ${r.remaining} при поступлении ${r.quantity}`,
    );
    run(
      'allocation_matches_lot',
      'allocation',
      `SELECT a.id FROM cogs_allocations a
       JOIN purchases pu ON pu.id = a.purchase_id
       JOIN sales s ON s.id = a.sale_id
       WHERE a.unit_cost <> pu.unit_cost OR pu.product_id <> s.product_id OR pu.purchased_at > s.sold_at`,
      () => 'цена, товар или дата списания не соответствуют партии',
    );
    run(
      'allocation_date_matches_movement',
      'allocation',
      `SELECT a.id FROM cogs_allocations a
       JOIN sales s ON s.id = a.sale_id
       LEFT JOIN returns r ON r.id = a.return_id
       WHERE a.occurred_at <> CASE WHEN a.return_id IS NULL THEN s.sold_at
                                   ELSE MAX(r.returned_at, s.sold_at) END`,
      () => 'дата списания расходится с датой продажи или возврата',
    );
    run(
      'return_within_limits',
      'return',
      `SELECT r.id FROM returns r
       WHERE COALESCE((SELECT SUM(a.quantity) FROM cogs_allocations a WHERE a.return_id = r.id), 0) > r.quantity`,
      () => 'возвращено в партии больше, чем в возврате',
    );
    return found;
  }
}
