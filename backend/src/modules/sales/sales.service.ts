import { BadRequestException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { DB, Db } from '../../shared/database';
import { DomainEvents } from '../../shared/events';
import { ExpenseAmounts, Marketplace } from '../../shared/types';
import { CatalogService } from '../catalog';
import { checkReturn, diffSale, normalizeExpenses } from './domain/sale';
import { ProductMovements, SaleSource, SalesRepository } from './sales.repository';

/** Продажа на входе в модуль. Суммы — в копейках. */
export interface SaleInput {
  productId: number;
  marketplace: Marketplace;
  externalId: string;
  soldAt: string;
  quantity: number;
  unitPrice: number;
  expenses: ExpenseAmounts;
  source: SaleSource;
}

export type UpsertStatus = 'created' | 'updated' | 'unchanged';

/** Публичный интерфейс модуля продаж. */
@Injectable()
export class SalesService {
  constructor(
    @Inject(DB) private readonly db: Db,
    private readonly sales: SalesRepository,
    private readonly catalog: CatalogService,
    private readonly events: DomainEvents,
  ) {}

  /**
   * Идемпотентная запись продажи по ключу (marketplace, externalId):
   * новая — создаётся, изменившаяся — обновляется, та же самая — не трогается.
   * Об изменении движений товара модуль сообщает событием в той же транзакции.
   */
  upsert(input: SaleInput): { id: number; status: UpsertStatus } {
    const expenses = normalizeExpenses(input.expenses);
    return this.db.transaction(() => {
      const existing = this.sales.findByExternalId(input.marketplace, input.externalId);
      if (!existing) {
        const id = this.sales.insert(input);
        this.sales.replaceExpenses(id, expenses);
        this.events.emit('product.movements-changed', { productId: input.productId });
        return { id, status: 'created' as const };
      }

      const diff = diffSale(
        { ...existing, expenses: this.sales.expenses(existing.id) },
        { ...input, expenses },
      );
      if (!diff.any) return { id: existing.id, status: 'unchanged' as const };

      if (diff.movement || diff.price) this.sales.update(existing.id, input);
      if (diff.expenses) this.sales.replaceExpenses(existing.id, expenses);
      if (diff.movement) {
        this.events.emit('product.movements-changed', { productId: input.productId });
        if (existing.productId !== input.productId) {
          this.events.emit('product.movements-changed', { productId: existing.productId });
        }
      }
      return { id: existing.id, status: 'updated' as const };
    })();
  }

  /** Продажа, внесённая вручную. Суммы — в копейках. */
  createManual(dto: Omit<SaleInput, 'externalId' | 'source'>): { id: number } {
    this.catalog.requireProduct(dto.productId);
    const { id } = this.upsert({ ...dto, externalId: `manual-${randomUUID()}`, source: 'manual' });
    return { id };
  }

  /** Возврат: правила — в domain, пересчёт себестоимости — по событию. */
  addReturn(saleId: number, request: { date: string; quantity: number }): { id: number } {
    const sale = this.sales.findById(saleId);
    if (!sale) throw new NotFoundException({ code: 'SALE_NOT_FOUND', message: 'Продажа не найдена' });

    const rejection = checkReturn(sale, request);
    if (rejection) throw new BadRequestException(rejection);

    const id = this.db.transaction(() => {
      const returnId = this.sales.insertReturn({
        saleId,
        externalId: `manual-${randomUUID()}`,
        returnedAt: request.date,
        quantity: request.quantity,
      });
      this.events.emit('product.movements-changed', { productId: sale.productId });
      return returnId;
    })();
    return { id };
  }

  /** Продажи и возвраты товара для расчёта себестоимости. */
  movements(productId: number): ProductMovements {
    return this.sales.movements(productId);
  }
}
