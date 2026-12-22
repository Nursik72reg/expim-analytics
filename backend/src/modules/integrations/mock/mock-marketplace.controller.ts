import { Body, Controller, HttpCode, Param, Put } from '@nestjs/common';
import { z } from 'zod';
import { ZodPipe, marketplaceSchema } from '../../../shared/validation';
import { Marketplace } from '../../../shared/types';
import { MockMarketplaceApi } from './mock-marketplace-api';

const scenarioSchema = z.object({ scenario: z.string().min(1).nullable() });

/**
 * Управление имитацией площадок — «что сейчас отдаёт Ozon». Существует только
 * вместе с имитацией: с настоящими API этот контроллер не подключается.
 */
@Controller('mock-marketplaces')
export class MockMarketplaceController {
  constructor(private readonly api: MockMarketplaceApi) {}

  @Put(':marketplace/scenario')
  @HttpCode(200)
  setScenario(
    @Param('marketplace', new ZodPipe(marketplaceSchema)) marketplace: Marketplace,
    @Body(new ZodPipe(scenarioSchema)) dto: z.infer<typeof scenarioSchema>,
  ) {
    this.api.setScenario(marketplace, dto.scenario);
    return { marketplace, scenario: dto.scenario };
  }
}
