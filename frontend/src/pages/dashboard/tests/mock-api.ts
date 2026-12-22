import { vi } from 'vitest';
import { consistency, products, purchases, report, sales, saleDetails, stock } from './fixtures';

/** body-функция вызывается на каждый запрос: так ответ может меняться от вызова к вызову. */
type TRoute = { status?: number; body: unknown | (() => unknown) };
type TCall = { method: string; path: string; body: unknown };

const DEFAULT_ROUTES: Record<string, TRoute> = {
  'GET /report': { body: report },
  'GET /stock': { body: stock },
  'GET /sales': { body: sales },
  'GET /purchases': { body: purchases },
  'GET /products': { body: products },
  'GET /health/consistency': { body: consistency },
  'GET /sales/1/details': { body: saleDetails },
};

/**
 * Подменяет fetch ответами бэкенда. Ключ маршрута — «МЕТОД /путь» без строки запроса.
 * Возвращает журнал вызовов, чтобы тест проверил, что именно ушло на сервер.
 */
export function mockApi(overrides: Record<string, TRoute> = {}) {
  const routes = { ...DEFAULT_ROUTES, ...overrides };
  const calls: TCall[] = [];

  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: string, init?: RequestInit) => {
      const url = new URL(input);
      const method = init?.method ?? 'GET';
      const route = routes[`${method} ${url.pathname}`];
      calls.push({
        method,
        path: url.pathname + url.search,
        body: init?.body ? JSON.parse(String(init.body)) : undefined,
      });
      if (!route)
        return new Response(JSON.stringify({ error: { message: 'Нет такого маршрута' } }), { status: 404 });
      const body = typeof route.body === 'function' ? route.body() : route.body;
      return new Response(JSON.stringify(body), { status: route.status ?? 200 });
    }),
  );

  return calls;
}
