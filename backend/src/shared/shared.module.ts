import { Global, Inject, Module, OnModuleDestroy } from '@nestjs/common';
import { APP_CONFIG, AppConfig, loadConfig } from './config';
import { DB, Db, openDatabase } from './database';
import { DomainEvents } from './events';

@Global()
@Module({
  providers: [
    { provide: APP_CONFIG, useFactory: () => loadConfig() },
    { provide: DB, useFactory: (config: AppConfig) => openDatabase(config.dbPath), inject: [APP_CONFIG] },
    DomainEvents,
  ],
  exports: [APP_CONFIG, DB, DomainEvents],
})
export class SharedModule implements OnModuleDestroy {
  constructor(@Inject(DB) private readonly db: Db) {}

  onModuleDestroy(): void {
    this.db.close();
  }
}
