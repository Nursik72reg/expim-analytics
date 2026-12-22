/** Публичный интерфейс модуля catalog. Другие модули импортируют только отсюда. */
export { CatalogModule } from './catalog.module';
export { CatalogService } from './catalog.service';
export type { Product, Sku } from './products.repository';
