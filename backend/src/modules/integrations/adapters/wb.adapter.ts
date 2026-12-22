import { Injectable } from '@nestjs/common';
import { z } from 'zod';
import { toKopecks } from '../../../shared/money';
import { moneySchema, quantitySchema } from '../../../shared/validation';
import { MockMarketplaceApi } from '../mock/mock-marketplace-api';
import { FetchResult, MarketplaceAdapter, NormalizedSale } from './marketplace-adapter';

/** Формат строки отчёта Wildberries (упрощённо по мотивам reportDetailByPeriod). */
const rowSchema = z.object({
  srid: z.string(),
  date: z.string(),
  nmId: z.number(),
  quantity: quantitySchema,
  retail_price: moneySchema,
  ppvz_sales_commission: moneySchema,
  delivery_rub: moneySchema,
  adv_rub: moneySchema,
});

@Injectable()
export class WbAdapter implements MarketplaceAdapter {
  readonly marketplace = 'wb' as const;

  constructor(private readonly api: MockMarketplaceApi) {}

  fetch(): FetchResult {
    const rows = z.array(z.unknown()).parse(this.api.request(this.marketplace));
    return {
      expectedTotal: null, // WB отдаёт плоский список без счётчика
      operations: rows.map((payload) => ({
        externalId: String((payload as { srid?: unknown })?.srid ?? 'unknown'),
        payload,
      })),
    };
  }

  normalize(payload: unknown): NormalizedSale {
    const r = rowSchema.parse(payload);
    return {
      externalId: r.srid,
      sku: String(r.nmId),
      soldAt: r.date.slice(0, 10),
      quantity: r.quantity,
      unitPrice: toKopecks(r.retail_price),
      expenses: {
        commission: toKopecks(r.ppvz_sales_commission),
        logistics: toKopecks(r.delivery_rub),
        advertising: toKopecks(r.adv_rub),
      },
    };
  }
}
