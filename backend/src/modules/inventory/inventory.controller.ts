import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { z } from 'zod';
import { toKopecks } from '../../shared/money';
import {
  PeriodQuery,
  ZodPipe,
  dateSchema,
  idSchema,
  moneySchema,
  periodSchema,
  quantitySchema,
} from '../../shared/validation';
import { presentPurchase, presentStock } from './inventory.presenter';
import { InventoryService } from './inventory.service';

const createPurchaseSchema = z.object({
  productId: idSchema,
  date: dateSchema,
  quantity: quantitySchema,
  unitCost: moneySchema,
});

const stockQuerySchema = z.object({ asOf: dateSchema.optional() });

@Controller()
export class InventoryController {
  constructor(private readonly inventory: InventoryService) {}

  @Get('purchases')
  listPurchases(@Query(new ZodPipe(periodSchema)) q: PeriodQuery) {
    return this.inventory.listPurchases(q.from, q.to).map(presentPurchase);
  }

  @Post('purchases')
  createPurchase(@Body(new ZodPipe(createPurchaseSchema)) dto: z.infer<typeof createPurchaseSchema>) {
    const purchase = this.inventory.createPurchase({
      productId: dto.productId,
      purchasedAt: dto.date,
      quantity: dto.quantity,
      unitCost: toKopecks(dto.unitCost), // граница API: рубли → копейки
    });
    return presentPurchase(purchase);
  }

  @Get('stock')
  stock(@Query(new ZodPipe(stockQuerySchema)) q: z.infer<typeof stockQuerySchema>) {
    return presentStock(this.inventory.stock(q.asOf), q.asOf);
  }
}
