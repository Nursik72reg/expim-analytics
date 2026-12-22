const BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:3001';

/** Ошибка API в едином формате бэкенда; fields — сообщения по полям формы. */
export class ApiError extends Error {
  constructor(
    message: string,
    public readonly code: string,
    public readonly fields: Record<string, string> = {},
  ) {
    super(message);
  }
}

export async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${BASE}${path}`, {
      ...init,
      headers: init?.body ? { 'Content-Type': 'application/json' } : undefined,
      cache: 'no-store',
    });
  } catch {
    throw new ApiError(`Сервер недоступен (${BASE}). Проверьте, что бэкенд запущен.`, 'NETWORK');
  }
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    const fields: Record<string, string> = {};
    for (const d of body?.error?.details ?? []) fields[d.field] ??= d.message;
    throw new ApiError(
      body?.error?.message ?? `Ошибка ${res.status}`,
      body?.error?.code ?? 'UNKNOWN',
      fields,
    );
  }
  return body as T;
}

export const send = <T>(method: 'POST' | 'PUT', path: string, body?: unknown) =>
  request<T>(path, { method, body: body === undefined ? undefined : JSON.stringify(body) });

/** Строка запроса из заданных параметров; пустые пропускаются. */
export const query = (params: Record<string, string | undefined>) => {
  const q = new URLSearchParams(Object.entries(params).filter(([, v]) => v) as [string, string][]).toString();
  return q ? `?${q}` : '';
};
