import { useCallback, useEffect, useState } from 'react';

type TParams = Record<string, string | undefined>;

function read(keys: readonly string[]): TParams {
  const search = new URLSearchParams(window.location.search);
  return Object.fromEntries(keys.map((key) => [key, search.get(key) ?? undefined]));
}

/**
 * Состояние в строке запроса адреса: значение переживает перезагрузку, ссылку
 * можно переслать, а кнопки «назад/вперёд» браузера возвращают прежнее значение.
 * Список ключей должен быть одним и тем же между рендерами (константа модуля).
 */
export function useQueryParams<K extends string>(
  keys: readonly K[],
): [Record<K, string | undefined>, (next: Partial<Record<K, string | undefined>>) => void] {
  const [params, setParams] = useState(() => read(keys));

  useEffect(() => {
    const onPopState = () => setParams(read(keys));
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [keys]);

  const update = useCallback(
    (next: Partial<Record<K, string | undefined>>) => {
      const search = new URLSearchParams(window.location.search);
      for (const [key, value] of Object.entries(next) as [string, string | undefined][]) {
        if (value) search.set(key, value);
        else search.delete(key);
      }
      const qs = search.toString();
      window.history.pushState(null, '', qs ? `?${qs}` : window.location.pathname);
      setParams(read(keys));
    },
    [keys],
  );

  return [params as Record<K, string | undefined>, update];
}
