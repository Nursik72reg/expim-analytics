import { Body, Controller, Get, Post } from '@nestjs/common';
import { z } from 'zod';
import { ZodPipe, marketplaceSchema } from '../../shared/validation';
import { CatalogService } from './catalog.service';

const createProductSchema = z.object({
  name: z.string().trim().min(1, 'Укажите название').max(200),
  skus: z
    .array(z.object({ marketplace: marketplaceSchema, externalSku: z.string().trim().min(1) }))
    .optional(),
});

@Controller('products')
export class CatalogController {
  constructor(private readonly catalog: CatalogService) {}

  @Get()
  list() {
    return this.catalog.list();
  }

  @Post()
  create(@Body(new ZodPipe(createProductSchema)) dto: z.infer<typeof createProductSchema>) {
    return this.catalog.create(dto.name, dto.skus);
  }
}
