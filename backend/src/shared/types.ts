export const MARKETPLACES = ['ozon', 'wb'] as const;
export type Marketplace = (typeof MARKETPLACES)[number];

export const EXPENSE_TYPES = ['commission', 'logistics', 'advertising'] as const;
export type ExpenseType = (typeof EXPENSE_TYPES)[number];

export const MIN_DATE = '0000-01-01';
export const MAX_DATE = '9999-12-31';

/** Суммы расходов по видам. */
export type ExpenseAmounts = Partial<Record<ExpenseType, number>>;
