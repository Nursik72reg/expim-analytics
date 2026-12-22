import type { Consistency, Product, Purchase, Report, Sale, SaleDetails, Stock } from '@/api/types';

/** Данные из условия задания: три продажи, три поступления. */
const metrics = (units: number, revenue: number, cogs: number, expenses: number) => ({
  units,
  revenue,
  cogs,
  expenses,
  profit: revenue - cogs - expenses,
  marginPct: Math.round(((revenue - cogs - expenses) / revenue) * 10000) / 100,
  shortageQty: 0,
});

export const products: Product[] = [
  { id: 1, name: 'Товар А', skus: [] },
  { id: 2, name: 'Товар Б', skus: [] },
];

export const sales: Sale[] = [
  {
    id: 1,
    productId: 1,
    productName: 'Товар А',
    marketplace: 'ozon',
    externalId: 'OZ-0001',
    source: 'import',
    date: '2026-12-05',
    quantity: 2,
    unitPrice: 1500,
    revenue: 3000,
    cogs: 1800,
    expenses: 550,
    profit: 650,
    shortageQty: 0,
    returnedQty: 0,
  },
  {
    id: 2,
    productId: 1,
    productName: 'Товар А',
    marketplace: 'wb',
    externalId: 'WB-0001',
    source: 'import',
    date: '2026-12-06',
    quantity: 1,
    unitPrice: 1500,
    revenue: 1500,
    cogs: 1000,
    expenses: 300,
    profit: 200,
    shortageQty: 0,
    returnedQty: 0,
  },
  {
    id: 3,
    productId: 2,
    productName: 'Товар Б',
    marketplace: 'ozon',
    externalId: 'OZ-0002',
    source: 'import',
    date: '2026-12-07',
    quantity: 2,
    unitPrice: 1200,
    revenue: 2400,
    cogs: 1200,
    expenses: 440,
    profit: 760,
    shortageQty: 0,
    returnedQty: 0,
  },
];

export const purchases: Purchase[] = [
  { id: 1, productId: 1, productName: 'Товар А', date: '2026-12-01', quantity: 1, unitCost: 800, total: 800 },
  {
    id: 2,
    productId: 1,
    productName: 'Товар А',
    date: '2026-12-03',
    quantity: 3,
    unitCost: 1000,
    total: 3000,
  },
  {
    id: 3,
    productId: 2,
    productName: 'Товар Б',
    date: '2026-12-04',
    quantity: 5,
    unitCost: 600,
    total: 3000,
  },
];

export const report: Report = {
  period: { from: null, to: null },
  totals: { ...metrics(5, 6900, 4000, 1290), stockValue: 2800, stockQuantity: 4 },
  byProduct: [
    { ...metrics(3, 4500, 2800, 850), productId: 1, productName: 'Товар А' },
    { ...metrics(2, 2400, 1200, 440), productId: 2, productName: 'Товар Б' },
  ],
  byMarketplace: [
    { ...metrics(4, 5400, 3000, 990), marketplace: 'ozon' },
    { ...metrics(1, 1500, 1000, 300), marketplace: 'wb' },
  ],
  rows: [
    { ...metrics(2, 3000, 1800, 550), productId: 1, productName: 'Товар А', marketplace: 'ozon' },
    { ...metrics(1, 1500, 1000, 300), productId: 1, productName: 'Товар А', marketplace: 'wb' },
    { ...metrics(2, 2400, 1200, 440), productId: 2, productName: 'Товар Б', marketplace: 'ozon' },
  ],
  expenses: {
    total: 1290,
    byType: [
      { type: 'commission', amount: 690 },
      { type: 'advertising', amount: 330 },
      { type: 'logistics', amount: 270 },
    ],
    byMarketplace: [
      { marketplace: 'ozon', total: 990, commission: 540, logistics: 220, advertising: 230 },
      { marketplace: 'wb', total: 300, commission: 150, logistics: 50, advertising: 100 },
    ],
  },
  operations: sales.map((s) => ({
    kind: 'sale' as const,
    saleId: s.id,
    returnId: null,
    date: s.date,
    productId: s.productId,
    productName: s.productName,
    marketplace: s.marketplace,
    quantity: s.quantity,
    revenue: s.revenue,
    cogs: s.cogs,
    expenses: s.expenses,
    profit: s.profit,
    shortageQty: 0,
  })),
  warnings: [],
};

export const stock: Stock = {
  asOf: null,
  totalQuantity: 4,
  totalValue: 2800,
  products: [
    {
      productId: 1,
      productName: 'Товар А',
      quantity: 1,
      value: 1000,
      lots: [
        {
          purchaseId: 1,
          purchasedAt: '2026-12-01',
          purchasedQuantity: 1,
          remaining: 0,
          unitCost: 800,
          value: 0,
        },
        {
          purchaseId: 2,
          purchasedAt: '2026-12-03',
          purchasedQuantity: 3,
          remaining: 1,
          unitCost: 1000,
          value: 1000,
        },
      ],
    },
    {
      productId: 2,
      productName: 'Товар Б',
      quantity: 3,
      value: 1800,
      lots: [
        {
          purchaseId: 3,
          purchasedAt: '2026-12-04',
          purchasedQuantity: 5,
          remaining: 3,
          unitCost: 600,
          value: 1800,
        },
      ],
    },
  ],
};

export const consistency: Consistency = { ok: true, violations: [] };

export const saleDetails: SaleDetails = {
  sale: sales[0],
  allocations: [
    { purchaseId: 1, purchasedAt: '2026-12-01', quantity: 1, unitCost: 800, total: 800 },
    { purchaseId: 2, purchasedAt: '2026-12-03', quantity: 1, unitCost: 1000, total: 1000 },
  ],
  expenses: [
    { type: 'commission', amount: 300 },
    { type: 'logistics', amount: 100 },
    { type: 'advertising', amount: 150 },
  ],
  returns: [],
  totals: { revenue: 3000, cogs: 1800, expenses: 550, profit: 650, marginPct: 21.67 },
};
