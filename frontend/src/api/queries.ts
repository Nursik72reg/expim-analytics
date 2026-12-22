import { query, request } from './client';
import type { Consistency, Product, Purchase, Report, Sale, SaleDetails, Stock } from './types';

export const fetchReport = (from?: string, to?: string) => request<Report>(`/report${query({ from, to })}`);
export const fetchStock = (asOf?: string) => request<Stock>(`/stock${query({ asOf })}`);
export const fetchSales = (from?: string, to?: string) => request<Sale[]>(`/sales${query({ from, to })}`);
export const fetchPurchases = (from?: string, to?: string) =>
  request<Purchase[]>(`/purchases${query({ from, to })}`);
export const fetchProducts = () => request<Product[]>('/products');
export const fetchConsistency = () => request<Consistency>('/health/consistency');
export const fetchSaleDetails = (id: number) => request<SaleDetails>(`/sales/${id}/details`);
