/** Сводка остатков. Чистые функции, суммы — в копейках. */

export interface StockLot {
  purchaseId: number;
  productId: number;
  productName: string;
  purchasedAt: string;
  quantity: number;
  unitCost: number;
  remaining: number;
}

export interface ProductStock {
  productId: number;
  productName: string;
  quantity: number;
  value: number;
  lots: (StockLot & { value: number })[];
}

export interface StockSummary {
  totalQuantity: number;
  totalValue: number;
  products: ProductStock[];
}

export function summarizeStock(lots: StockLot[]): StockSummary {
  const byProduct = new Map<number, ProductStock>();
  for (const lot of lots) {
    const value = lot.remaining * lot.unitCost;
    let product = byProduct.get(lot.productId);
    if (!product) {
      product = { productId: lot.productId, productName: lot.productName, quantity: 0, value: 0, lots: [] };
      byProduct.set(lot.productId, product);
    }
    product.quantity += lot.remaining;
    product.value += value;
    product.lots.push({ ...lot, value });
  }
  const products = [...byProduct.values()];
  return {
    totalQuantity: products.reduce((s, p) => s + p.quantity, 0),
    totalValue: products.reduce((s, p) => s + p.value, 0),
    products,
  };
}
