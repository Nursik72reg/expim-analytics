import { Module } from '@nestjs/common';
import { CatalogModule } from './modules/catalog';
import { IntegrationsModule } from './modules/integrations';
import { InventoryModule } from './modules/inventory';
import { ReportingModule } from './modules/reporting';
import { SalesModule } from './modules/sales';
import { SeedService } from './seed/seed.service';
import { SharedModule } from './shared/shared.module';

@Module({
  imports: [SharedModule, CatalogModule, SalesModule, InventoryModule, ReportingModule, IntegrationsModule],
  providers: [SeedService],
})
export class AppModule {}
