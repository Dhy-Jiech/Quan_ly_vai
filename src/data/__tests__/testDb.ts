import Database from 'better-sqlite3';
import { migrate } from '../migrations';
import type { Db, SqlParam } from '../sql';

export function adapterDb(raw: Database.Database): Db {
  return {
    execAsync: async (sql) => {
      raw.exec(sql);
    },
    runAsync: async (sql, params: SqlParam[] = []) => {
      const r = raw.prepare(sql).run(...params);
      return { lastInsertRowId: Number(r.lastInsertRowid), changes: r.changes };
    },
    getAllAsync: async <T>(sql: string, params: SqlParam[] = []) => raw.prepare(sql).all(...params) as T[],
    getFirstAsync: async <T>(sql: string, params: SqlParam[] = []) =>
      (raw.prepare(sql).get(...params) as T | undefined) ?? null,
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

export async function taoDbTest(): Promise<{ db: Db; raw: Database.Database }> {
  const raw = new Database(':memory:');
  const db = adapterDb(raw);
  await migrate(db);
  return { db, raw };
}

