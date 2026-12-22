import { Injectable, NotFoundException } from '@nestjs/common';
import { MAX_DATE, MIN_DATE } from '../../shared/types';
import { InventoryService } from '../inventory';
import { buildExpenseBreakdown, buildReport } from './domain/report';
import { SaleDetails, SaleView, buildSaleDetails } from './domain/sale-details';
import { ReportingRepository } from './reporting.repository';

/** Отчёты и детализация. Суммы — в копейках; перевод в рубли — в presenter. */
@Injectable()
export class ReportingService {
  constructor(
    private readonly repo: ReportingRepository,
    private readonly inventory: InventoryService,
  ) {}

  /**
   * Отчёт за период. Продажи и расходы попадают в период по дате продажи,
   * возвраты — по дате возврата, остатки считаются на конец периода.
   */
  report(from?: string, to?: string) {
    const range: [string, string] = [from ?? MIN_DATE, to ?? MAX_DATE];
    const report = buildReport(this.repo.reportRows(...range));

    const warnings: string[] = [];
    if (report.totals.shortageQty > 0) {
      warnings.push(
        `Недостача: ${report.totals.shortageQty} шт. продано без поступления. ` +
          'Себестоимость за них не начислена — прибыль завышена. Добавьте поступление.',
      );
    }

    return {
      period: { from: from ?? null, to: to ?? null },
      report,
      expenses: buildExpenseBreakdown(this.repo.expenseRows(...range)),
      stock: this.inventory.stock(to ?? MAX_DATE),
      operations: this.repo.operations(...range),
      warnings,
    };
  }

  sales(from?: string, to?: string): SaleView[] {
    return this.repo.sales(from, to);
  }

  /** Из чего сложились цифры продажи: партии FIFO, расходы, возвраты. */
  saleDetails(saleId: number): SaleDetails {
    const sale = this.repo.sale(saleId);
    if (!sale) throw new NotFoundException({ code: 'SALE_NOT_FOUND', message: 'Продажа не найдена' });
    return buildSaleDetails(
      sale,
      this.repo.saleAllocations(saleId),
      this.repo.saleExpenses(saleId),
      this.repo.saleReturns(saleId),
    );
  }

  consistency() {
    const violations = this.repo.violations();
    return { ok: violations.length === 0, violations };
  }
}

export type ReportResult = ReturnType<ReportingService['report']>;
