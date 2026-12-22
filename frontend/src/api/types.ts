/** Типы ответов API. Все суммы — в рублях. */
export type Marketplace = 'ozon' | 'wb';
export type ExpenseType = 'commission' | 'logistics' | 'advertising';
export type MetricKey = 'revenue' | 'cogs' | 'expenses' | 'profit';

export interface Metrics {
  units: number;
  revenue: number;
  cogs: number;
  expenses: number;
  profit: number;
  marginPct: number | null;
  shortageQty: number;
}

export interface Operation {
  kind: 'sale' | 'return';
  saleId: number;
  returnId: number | null;
  date: string;
  productId: number;
  productName: string;
  marketplace: Marketplace;
  quantity: number;
  revenue: number;
  cogs: number;
  expenses: number;
  profit: number;
  shortageQty: number;
}

export interface Report {
  period: { from: string | null; to: string | null };
  totals: Metrics & { stockValue: number; stockQuantity: number };
  byProduct: (Metrics & { productId: number; productName: string })[];
  byMarketplace: (Metrics & { marketplace: Marketplace })[];
  rows: (Metrics & { productId: number; productName: string; marketplace: Marketplace })[];
  expenses: {
    total: number;
    byType: { type: ExpenseType; amount: number }[];
    byMarketplace: ({ marketplace: Marketplace; total: number } & Record<ExpenseType, number>)[];
  };
  operations: Operation[];
  warnings: string[];
}

export interface Stock {
  asOf: string | null;
  totalQuantity: number;
  totalValue: number;
  products: {
    productId: number;
    productName: string;
    quantity: number;
    value: number;
    lots: {
      purchaseId: number;
      purchasedAt: string;
      purchasedQuantity: number;
      remaining: number;
      unitCost: number;
      value: number;
    }[];
  }[];
}

export interface Sale {
  id: number;
  productId: number;
  productName: string;
  marketplace: Marketplace;
  externalId: string;
  source: 'manual' | 'import';
  date: string;
  quantity: number;
  unitPrice: number;
  revenue: number;
  cogs: number;
  expenses: number;
  profit: number;
  shortageQty: number;
  returnedQty: number;
}

export interface SaleDetails {
  sale: Sale;
  allocations: {
    purchaseId: number;
    purchasedAt: string;
    quantity: number;
    unitCost: number;
    total: number;
  }[];
  expenses: { type: ExpenseType; amount: number }[];
  returns: { id: number; date: string; quantity: number; refund: number; cogsRestored: number }[];
  totals: { revenue: number; cogs: number; expenses: number; profit: number; marginPct: number | null };
}

export interface Purchase {
  id: number;
  productId: number;
  productName: string;
  date: string;
  quantity: number;
  unitCost: number;
  total: number;
}

export interface Product {
  id: number;
  name: string;
  skus: { marketplace: Marketplace; externalSku: string }[];
}

export interface ImportRun {
  id: number;
  marketplace: Marketplace;
  status: 'running' | 'success' | 'partial' | 'incomplete';
  expectedTotal: number | null;
  received: number;
  created: number;
  updated: number;
  unchanged: number;
  errors: { externalId: string; message: string }[];
}

export interface Consistency {
  ok: boolean;
  violations: { check: string; entity: string; id: number; message: string }[];
}
