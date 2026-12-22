/** Публичный интерфейс модуля sales. Другие модули импортируют только отсюда. */
export { SalesModule } from './sales.module';
export { SalesService } from './sales.service';
export type { SaleInput, UpsertStatus } from './sales.service';
export type { ProductMovements } from './sales.repository';
