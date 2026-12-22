import { Module } from '@nestjs/common';
import { CatalogModule } from '../catalog';
import { SalesModule } from '../sales';
import { MARKETPLACE_ADAPTERS } from './adapters/marketplace-adapter';
import { OzonAdapter } from './adapters/ozon.adapter';
import { WbAdapter } from './adapters/wb.adapter';
import { ImportController } from './import.controller';
import { ImportRepository } from './import.repository';
import { ImportService } from './import.service';
import { MockMarketplaceApi } from './mock/mock-marketplace-api';
import { MockMarketplaceController } from './mock/mock-marketplace.controller';

@Module({
  imports: [CatalogModule, SalesModule],
  // MockMarketplace* — имитация внешних API; в проде заменяется HTTP-клиентами площадок
  controllers: [ImportController, MockMarketplaceController],
  providers: [
    MockMarketplaceApi,
    OzonAdapter,
    WbAdapter,
    {
      provide: MARKETPLACE_ADAPTERS,
      useFactory: (ozon: OzonAdapter, wb: WbAdapter) => [ozon, wb],
      inject: [OzonAdapter, WbAdapter],
    },
    ImportRepository,
    ImportService,
  ],
  exports: [ImportService],
})
export class IntegrationsModule {}
