import { DatabaseSync } from 'node:sqlite';
import { migrate } from '../migrations';
import type { Db, SqlParam } from '../sql';

/** Chuẩn hoá object null-prototype từ node:sqlite thành plain object. */
const toPlain = <T>(row: unknown): T => ({ ...(row as Record<string, unknown>) }) as T;

export function adapterDb(raw: DatabaseSync): Db {
  return {
    execAsync: async (sql) => {
      raw.exec(sql);
    },
    runAsync: async (sql, params: SqlParam[] = []) => {
      const r = raw.prepare(sql).run(...params);
      return { lastInsertRowId: Number(r.lastInsertRowid), changes: Number(r.changes) };
    },
    getAllAsync: async <T>(sql: string, params: SqlParam[] = []) =>
      raw
        .prepare(sql)
        .all(...params)
        .map((row) => toPlain<T>(row)),
    getFirstAsync: async <T>(sql: string, params: SqlParam[] = []) => {
      const row = raw.prepare(sql).get(...params);
      return row ? toPlain<T>(row) : null;
    },
    withTransactionAsync: async (task) => {
      raw.exec('BEGIN');
      try {
        await task();
        raw.exec('COMMIT');
      } catch (e) {
        raw.exec('ROLLBACK');
        throw e;
      }
    },
  };
}

export async function taoDbTest(): Promise<{ db: Db; raw: DatabaseSync }> {
  const raw = new DatabaseSync(':memory:');
  const db = adapterDb(raw);
  await migrate(db);
  return { db, raw };
}
