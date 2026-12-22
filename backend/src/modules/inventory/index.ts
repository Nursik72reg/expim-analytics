/** Публичный интерфейс модуля inventory. Другие модули импортируют только отсюда. */
export { InventoryModule } from './inventory.module';
export { InventoryService } from './inventory.service';
export { CostingService } from './costing.service';
export type { StockSummary } from './domain/stock';
