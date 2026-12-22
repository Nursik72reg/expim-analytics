import { useState } from 'react';
import { MARKETPLACE_LABEL } from '@/shared/labels';
import { runImport, setMockScenario } from '@/api/mutations';
import type { Consistency, ImportRun, Marketplace } from '@/api/types';
import styles from './styles.module.css';

type TProps = { consistency: Consistency; onDone: () => void };

/** Загрузка данных площадок (имитация API) и результат сверки расчётов. */
export function ImportPanel({ consistency, onDone }: TProps) {
  const [busy, setBusy] = useState(false);
  const [run, setRun] = useState<ImportRun | null>(null);
  const [error, setError] = useState<string | null>(null);

  /** scenario — что «изменилось на стороне площадки» перед загрузкой; сам импорт всегда один и тот же. */
  const start = async (marketplace: Marketplace, scenario?: string) => {
    setBusy(true);
    setError(null);
    try {
      if (scenario) await setMockScenario(marketplace, scenario);
      setRun(await runImport(marketplace));
      onDone();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Импорт не удался');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="card">
      <div className="card-head">
        <div>
          <h2>Данные маркетплейсов</h2>
          <p className="hint">
            Имитация API. Повторная загрузка не создаёт дублей; изменения задним числом пересчитывают FIFO
          </p>
        </div>
        <span
          className={`badge ${consistency.ok ? 'ok' : 'bad'}`}
          data-marker="marketplace_import/consistency"
          title="Списано не больше проданного; остаток партии в пределах поступления; цена списания равна цене партии"
        >
          {consistency.ok
            ? '✓ Сверка: расчёты сходятся'
            : `✕ Сверка: расхождений — ${consistency.violations.length}`}
        </span>
      </div>
      <div className={styles.body}>
        <div className="toolbar">
          <button
            className="btn small"
            disabled={busy}
            onClick={() => start('ozon')}
            data-marker="marketplace_import/load_ozon"
          >
            Загрузить Ozon
          </button>
          <button
            className="btn small"
            disabled={busy}
            onClick={() => start('wb')}
            data-marker="marketplace_import/load_wb"
          >
            Загрузить Wildberries
          </button>
          <button
            className="btn small"
            disabled={busy}
            onClick={() => start('ozon', 'backdated')}
            data-marker="marketplace_import/load_ozon_backdated"
            title="Ozon присылает продажу от 02.12 и исправленную комиссию по старой продаже"
          >
            Ozon: изменения задним числом
          </button>
        </div>
        {error && <div className="alert error">{error}</div>}
        {run && (
          <div
            className={`alert ${run.status === 'success' ? 'info' : 'warn'}`}
            data-marker="marketplace_import/result"
          >
            {MARKETPLACE_LABEL[run.marketplace]}: получено {run.received}
            {run.expectedTotal !== null && ` из ${run.expectedTotal}`} · новых {run.created} · обновлено{' '}
            {run.updated} · без изменений {run.unchanged}
            {run.errors.length > 0 &&
              ` · ошибок ${run.errors.length}: ${run.errors.map((e) => `${e.externalId} — ${e.message}`).join('; ')}`}
          </div>
        )}
        {!consistency.ok && (
          <div className="alert error">
            {consistency.violations.map((v) => `${v.entity} #${v.id}: ${v.message}`).join('; ')}
          </div>
        )}
      </div>
    </section>
  );
}
