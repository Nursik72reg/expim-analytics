import { BadRequestException, Controller, Get, Param, ParseIntPipe, Query } from '@nestjs/common';
import { PeriodQuery, ZodPipe, periodSchema } from '../../shared/validation';
import { presentReport, presentSale, presentSaleDetails } from './reporting.presenter';
import { ReportingService } from './reporting.service';

/** Все чтения, где нужны данные нескольких модулей сразу. */
@Controller()
export class ReportingController {
  constructor(private readonly reporting: ReportingService) {}

  @Get('report')
  report(@Query(new ZodPipe(periodSchema)) q: PeriodQuery) {
    if (q.from && q.to && q.from > q.to) {
      throw new BadRequestException({ code: 'INVALID_PERIOD', message: 'Начало периода позже его конца' });
    }
    return presentReport(this.reporting.report(q.from, q.to));
  }

  @Get('sales')
  sales(@Query(new ZodPipe(periodSchema)) q: PeriodQuery) {
    return this.reporting.sales(q.from, q.to).map(presentSale);
  }

  @Get('sales/:id/details')
  saleDetails(@Param('id', ParseIntPipe) id: number) {
    return presentSaleDetails(this.reporting.saleDetails(id));
  }

  /** Сверка: сходятся ли списания FIFO с поступлениями, продажами и возвратами. */
  @Get('health/consistency')
  consistency() {
    return this.reporting.consistency();
  }
}
