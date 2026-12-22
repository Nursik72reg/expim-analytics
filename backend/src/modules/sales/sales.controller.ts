import { Body, Controller, Param, ParseIntPipe, Post } from '@nestjs/common';
import { z } from 'zod';
import { toKopecks } from '../../shared/money';
import {
  ZodPipe,
  dateSchema,
  idSchema,
  marketplaceSchema,
  moneySchema,
  quantitySchema,
} from '../../shared/validation';
import { SalesService } from './sales.service';

const createSaleSchema = z.object({
  productId: idSchema,
  marketplace: marketplaceSchema,
  date: dateSchema,
  quantity: quantitySchema,
  unitPrice: moneySchema,
  expenses: z
    .object({
      commission: moneySchema.optional(),
      logistics: moneySchema.optional(),
      advertising: moneySchema.optional(),
    })
    .optional(),
});

const createReturnSchema = z.object({ date: dateSchema, quantity: quantitySchema });

/** Запись продаж и возвратов. Чтение с себестоимостью и прибылью — в модуле reporting. */
@Controller('sales')
export class SalesController {
  constructor(private readonly sales: SalesService) {}

  @Post()
  create(@Body(new ZodPipe(createSaleSchema)) dto: z.infer<typeof createSaleSchema>) {
    // граница API: рубли → копейки
    return this.sales.createManual({
      productId: dto.productId,
      marketplace: dto.marketplace,
      soldAt: dto.date,
      quantity: dto.quantity,
      unitPrice: toKopecks(dto.unitPrice),
      expenses: {
        commission: toKopecks(dto.expenses?.commission ?? 0),
        logistics: toKopecks(dto.expenses?.logistics ?? 0),
        advertising: toKopecks(dto.expenses?.advertising ?? 0),
      },
    });
  }

  @Post(':id/returns')
  addReturn(
    @Param('id', ParseIntPipe) id: number,
    @Body(new ZodPipe(createReturnSchema)) dto: z.infer<typeof createReturnSchema>,
  ) {
    return this.sales.addReturn(id, dto);
  }
}
