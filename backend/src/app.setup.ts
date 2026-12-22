import { INestApplication } from '@nestjs/common';
import { APP_CONFIG, AppConfig } from './shared/config';
import { AllExceptionsFilter } from './shared/http-exception.filter';

/** Общая настройка приложения — одна и та же в проде и в e2e-тестах. */
export function setupApp(app: INestApplication): AppConfig {
  const config = app.get<AppConfig>(APP_CONFIG);
  app.enableCors({ origin: config.corsOrigins ?? true });
  app.useGlobalFilters(new AllExceptionsFilter());
  app.enableShutdownHooks();
  return config;
}
