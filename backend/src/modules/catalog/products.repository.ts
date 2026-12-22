import { Inject, Injectable } from '@nestjs/common';
import { DB, Db } from '../../shared/database';
import { Marketplace } from '../../shared/types';

export interface Sku {
  marketplace: Marketplace;
  externalSku: string;
}

export interface Product {
  id: number;
  name: string;
  skus: Sku[];
}

interface ProductRow {
  id: number;
  name: string;
}

interface SkuRow {
  product_id: number;
  marketplace: Marketplace;
  external_sku: string;
}

@Injectable()
export class ProductsRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  list(): Product[] {
    const products = this.db.prepare('SELECT id, name FROM products ORDER BY name').all() as ProductRow[];
    const skus = this.db
      .prepare('SELECT product_id, marketplace, external_sku FROM marketplace_skus ORDER BY marketplace')
      .all() as SkuRow[];
    return products.map((p) => ({
      id: p.id,
      name: p.name,
      skus: skus
        .filter((s) => s.product_id === p.id)
        .map((s) => ({ marketplace: s.marketplace, externalSku: s.external_sku })),
    }));
  }

  exists(id: number): boolean {
    return !!this.db.prepare('SELECT 1 FROM products WHERE id = ?').get(id);
  }

  names(): string[] {
    return (this.db.prepare('SELECT name FROM products').all() as { name: string }[]).map((r) => r.name);
  }

  findIdBySku(marketplace: Marketplace, externalSku: string): number | undefined {
    const row = this.db
      .prepare('SELECT product_id FROM marketplace_skus WHERE marketplace = ? AND external_sku = ?')
      .get(marketplace, externalSku) as { product_id: number } | undefined;
    return row?.product_id;
  }

  count(): number {
    return (this.db.prepare('SELECT COUNT(*) AS n FROM products').get() as { n: number }).n;
  }

  insert(name: string, skus: Sku[]): number {
    return this.db.transaction(() => {
      const id = Number(this.db.prepare('INSERT INTO products (name) VALUES (?)').run(name).lastInsertRowid);
      const insertSku = this.db.prepare(
        'INSERT INTO marketplace_skus (product_id, marketplace, external_sku) VALUES (?, ?, ?)',
      );
      for (const sku of skus) insertSku.run(id, sku.marketplace, sku.externalSku);
      return id;
    })();
  }
}
