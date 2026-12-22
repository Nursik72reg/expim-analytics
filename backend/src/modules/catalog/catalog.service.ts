import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Marketplace } from '../../shared/types';
import { Product, ProductsRepository, Sku } from './products.repository';

/** «Товар А», «товар  а» и « ТОВАР А» — одно и то же название. */
const nameKey = (name: string) => name.trim().replace(/\s+/g, ' ').toLocaleLowerCase('ru');

/** Публичный интерфейс каталога: остальные модули работают с товарами только через него. */
@Injectable()
export class CatalogService {
  constructor(private readonly products: ProductsRepository) {}

  list(): Product[] {
    return this.products.list();
  }

  isEmpty(): boolean {
    return this.products.count() === 0;
  }

  create(name: string, skus: Sku[] = []): Product {
    // lower() в SQLite не понимает кириллицу, поэтому названия сравниваем в коде
    const key = nameKey(name);
    if (this.products.names().some((existing) => nameKey(existing) === key)) {
      throw new ConflictException({ code: 'PRODUCT_EXISTS', message: 'Товар с таким названием уже есть' });
    }
    const id = this.products.insert(name.trim().replace(/\s+/g, ' '), skus);
    return this.products.list().find((p) => p.id === id)!;
  }

  /** Бросает 404, если товара нет. */
  requireProduct(id: number): void {
    if (!this.products.exists(id)) {
      throw new NotFoundException({ code: 'PRODUCT_NOT_FOUND', message: 'Товар не найден' });
    }
  }

  /** Сопоставление артикула площадки с товаром. */
  findIdBySku(marketplace: Marketplace, externalSku: string): number | undefined {
    return this.products.findIdBySku(marketplace, externalSku);
  }
}
