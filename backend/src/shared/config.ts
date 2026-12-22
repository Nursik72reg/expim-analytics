import { z } from 'zod';

export const APP_CONFIG = Symbol('APP_CONFIG');

export interface AppConfig {
  port: number;
  /** Путь к файлу SQLite или ':memory:'. */
  dbPath: string;
  /** Заполнять ли пустую базу тестовыми данными при старте. */
  seed: boolean;
  /** Разрешённые источники CORS; null — любой (для локального запуска). */
  corsOrigins: string[] | null;
  /** Источник данных площадок. В прототипе — только имитация. */
  marketplaceSource: 'mock';
}

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(3001),
  DB_PATH: z.string().min(1).default('./data/app.db'),
  SEED: z.enum(['true', 'false']).default('true'),
  CORS_ORIGIN: z.string().optional(),
  MARKETPLACE_SOURCE: z.enum(['mock']).default('mock'),
});

/** Все настройки читаются и проверяются в одном месте; с неверными приложение не стартует. */
export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const parsed = envSchema.safeParse(env);
  if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ');
    throw new Error(`Некорректные переменные окружения — ${issues}`);
  }
  const e = parsed.data;
  return {
    port: e.PORT,
    dbPath: e.DB_PATH,
    seed: e.SEED === 'true',
    corsOrigins: e.CORS_ORIGIN ? e.CORS_ORIGIN.split(',').map((s) => s.trim()) : null,
    marketplaceSource: e.MARKETPLACE_SOURCE,
  };
}
