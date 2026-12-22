import { Inject, Injectable } from '@nestjs/common';
import { createHash } from 'crypto';
import { DB, Db } from '../../shared/database';
import { Marketplace } from '../../shared/types';

export interface ImportError {
  externalId: string;
  message: string;
}

export interface ImportRun {
  id: number;
  marketplace: Marketplace;
  startedAt: string;
  finishedAt: string | null;
  status: 'running' | 'success' | 'partial' | 'incomplete';
  expectedTotal: number | null;
  received: number;
  created: number;
  updated: number;
  unchanged: number;
  errors: ImportError[];
}

interface ImportRunRow {
  id: number;
  marketplace: Marketplace;
  started_at: string;
  finished_at: string | null;
  status: ImportRun['status'];
  expected_total: number | null;
  received: number;
  created: number;
  updated: number;
  unchanged: number;
  errors: string;
}

/** Журнал запусков и сырые ответы площадок: таблицы import_runs и raw_events. */
@Injectable()
export class ImportRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  startRun(marketplace: Marketplace): number {
    return Number(
      this.db.prepare('INSERT INTO import_runs (marketplace) VALUES (?)').run(marketplace).lastInsertRowid,
    );
  }

  /** Сохраняет ответ площадки как есть. Та же версия операции повторно не записывается. */
  saveRaw(runId: number, marketplace: Marketplace, externalId: string, payload: unknown): void {
    const json = JSON.stringify(payload);
    const hash = createHash('sha256').update(json).digest('hex');
    this.db
      .prepare(
        `INSERT OR IGNORE INTO raw_events (marketplace, external_id, payload, payload_hash, import_run_id)
         VALUES (?, ?, ?, ?, ?)`,
      )
      .run(marketplace, externalId, json, hash, runId);
  }

  finishRun(id: number, run: Omit<ImportRun, 'id' | 'marketplace' | 'startedAt' | 'finishedAt'>): void {
    this.db
      .prepare(
        `UPDATE import_runs SET finished_at = datetime('now'), status = ?, expected_total = ?,
                received = ?, created = ?, updated = ?, unchanged = ?, errors = ? WHERE id = ?`,
      )
      .run(
        run.status,
        run.expectedTotal,
        run.received,
        run.created,
        run.updated,
        run.unchanged,
        JSON.stringify(run.errors),
        id,
      );
  }

  findRun(id: number): ImportRun {
    return toRun(this.db.prepare('SELECT * FROM import_runs WHERE id = ?').get(id) as ImportRunRow);
  }

  listRuns(limit = 20): ImportRun[] {
    return (
      this.db.prepare('SELECT * FROM import_runs ORDER BY id DESC LIMIT ?').all(limit) as ImportRunRow[]
    ).map(toRun);
  }
}

const toRun = (r: ImportRunRow): ImportRun => ({
  id: r.id,
  marketplace: r.marketplace,
  startedAt: r.started_at,
  finishedAt: r.finished_at,
  status: r.status,
  expectedTotal: r.expected_total,
  received: r.received,
  created: r.created,
  updated: r.updated,
  unchanged: r.unchanged,
  errors: JSON.parse(r.errors) as ImportError[],
});
