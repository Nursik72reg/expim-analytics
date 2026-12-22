import { Module } from '@nestjs/common';
import { CatalogModule } from '../catalog';
import { SalesModule } from '../sales';
import { AllocationsRepository } from './allocations.repository';
import { CostingService } from './costing.service';
import { InventoryController } from './inventory.controller';
import { InventoryService } from './inventory.service';
import { PurchasesRepository } from './purchases.repository';

@Module({
  imports: [CatalogModule, SalesModule],
  controllers: [InventoryController],
  providers: [PurchasesRepository, AllocationsRepository, CostingService, InventoryService],
  exports: [InventoryService, CostingService],
})
export class InventoryModule {}
