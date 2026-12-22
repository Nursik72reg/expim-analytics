import { Injectable } from '@nestjs/common';
import { z } from 'zod';
import { toKopecks } from '../../../shared/money';
import { moneySchema, quantitySchema } from '../../../shared/validation';
import { MockMarketplaceApi } from '../mock/mock-marketplace-api';
import { FetchResult, MarketplaceAdapter, NormalizedSale } from './marketplace-adapter';

/** Формат отправления Ozon (упрощённо по мотивам /v3/posting/fbo/list). */
const postingSchema = z.object({
  posting_number: z.string(),
  in_process_at: z.string(),
  products: z
    .array(
      z.object({
        offer_id: z.string(),
        quantity: quantitySchema,
        price: z.string().transform(Number).pipe(moneySchema),
      }),
    )
    .length(1),
  financial_data: z.object({
    commission_amount: moneySchema,
    delivery_amount: moneySchema,
    advertising_amount: moneySchema,
  }),
});

const responseSchema = z.object({
  result: z.object({ total: z.number(), postings: z.array(z.unknown()) }),
});

@Injectable()
export class OzonAdapter implements MarketplaceAdapter {
  readonly marketplace = 'ozon' as const;

  constructor(private readonly api: MockMarketplaceApi) {}

  fetch(): FetchResult {
    const { result } = responseSchema.parse(this.api.request(this.marketplace));
    return {
      expectedTotal: result.total,
      operations: result.postings.map((payload) => ({
        externalId: String((payload as { posting_number?: unknown })?.posting_number ?? 'unknown'),
        payload,
      })),
    };
  }

  normalize(payload: unknown): NormalizedSale {
    const p = postingSchema.parse(payload);
    const item = p.products[0];
    return {
      externalId: p.posting_number,
      sku: item.offer_id,
      soldAt: p.in_process_at.slice(0, 10),
      quantity: item.quantity,
      unitPrice: toKopecks(item.price),
      expenses: {
        commission: toKopecks(p.financial_data.commission_amount),
        logistics: toKopecks(p.financial_data.delivery_amount),
        advertising: toKopecks(p.financial_data.advertising_amount),
      },
    };
  }
}
