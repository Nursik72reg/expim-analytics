import { useState } from 'react';
import { ApiError } from '@/api/client';

/** Отправка формы дашборда: состояние загрузки, общая ошибка и ошибки по полям. */
export function useSubmit(onDone: () => void) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});

  const run = async (action: () => Promise<unknown>) => {
    setBusy(true);
    setError(null);
    setFields({});
    try {
      await action();
      onDone();
    } catch (e) {
      setFields(e instanceof ApiError ? e.fields : {});
      setError(e instanceof Error ? e.message : 'Не удалось сохранить');
    } finally {
      setBusy(false);
    }
  };

  return { busy, error, fields, run };
}
