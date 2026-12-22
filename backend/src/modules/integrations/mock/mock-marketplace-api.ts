import { BadRequestException, Injectable } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';
import { MOCKS_DIR } from '../../../shared/database';
import { Marketplace } from '../../../shared/types';

/**
 * Имитация API площадок: отдаёт ответы из backend/mocks/<площадка>[.<сценарий>].json.
 * Стоит на месте HTTP-клиента: в проде адаптеры получают вместо неё настоящий клиент,
 * а код импорта не меняется.
 *
 * Сценарий — это состояние «на стороне площадки»: например, площадка исправила
 * прошлые данные. Он переключается отдельно и не является параметром импорта.
 */
@Injectable()
export class MockMarketplaceApi {
  private readonly scenarios = new Map<Marketplace, string>();

  setScenario(marketplace: Marketplace, scenario: string | null): void {
    if (scenario === null) {
      this.scenarios.delete(marketplace);
      return;
    }
    if (!/^[a-z0-9-]+$/.test(scenario) || !fs.existsSync(this.file(marketplace, scenario))) {
      throw new BadRequestException({
        code: 'UNKNOWN_SCENARIO',
        message: `Сценарий «${scenario}» не найден`,
      });
    }
    this.scenarios.set(marketplace, scenario);
  }

  /** Ответ площадки в её собственном формате. */
  request(marketplace: Marketplace): unknown {
    return JSON.parse(fs.readFileSync(this.file(marketplace, this.scenarios.get(marketplace)), 'utf8'));
  }

  private file(marketplace: Marketplace, scenario?: string): string {
    return path.join(MOCKS_DIR, scenario ? `${marketplace}.${scenario}.json` : `${marketplace}.json`);
  }
}
