import type { Period } from '../../types';
import { PRESETS } from '../../consts';

type TProps = { period: Period; onChange: (p: Period) => void };

/** Выбор периода отчёта: быстрые периоды и произвольные даты. */
export function PeriodFilter({ period, onChange }: TProps) {
  const same = (p: Period) => (p.from ?? '') === (period.from ?? '') && (p.to ?? '') === (period.to ?? '');
  return (
    <div className="toolbar" aria-label="Период отчёта">
      {PRESETS.map((p) => (
        <button
          key={p.id}
          data-marker={`period_filter/preset_${p.id}`}
          className={`btn small${same(p.period) ? ' active' : ''}`}
          onClick={() => onChange(p.period)}
        >
          {p.label}
        </button>
      ))}
      <input
        type="date"
        aria-label="Начало периода"
        data-marker="period_filter/from"
        value={period.from ?? ''}
        max={period.to}
        onChange={(e) => onChange({ ...period, from: e.target.value || undefined })}
      />
      <span className="muted">—</span>
      <input
        type="date"
        aria-label="Конец периода"
        data-marker="period_filter/to"
        value={period.to ?? ''}
        min={period.from}
        onChange={(e) => onChange({ ...period, to: e.target.value || undefined })}
      />
    </div>
  );
}
