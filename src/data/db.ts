import * as SQLite from 'expo-sqlite';
import { applyPragmas, migrate } from './migrations';
import type { Db } from './sql';

let dbPromise: Promise<Db> | null = null;

function wrap(sq: SQLite.SQLiteDatabase): Db {
  return {
    execAsync: (sql) => sq.execAsync(sql),
    runAsync: async (sql, params = []) => {
      const r = await sq.runAsync(sql, params);
      return { lastInsertRowId: r.lastInsertRowId, changes: r.changes };
    },
    getAllAsync: <T>(sql: string, params: (string | number | null)[] = []) =>
      sq.getAllAsync<T>(sql, params),
    getFirstAsync: <T>(sql: string, params: (string | number | null)[] = []) =>
      sq.getFirstAsync<T>(sql, params),
    withTransactionAsync: (task) => sq.withTransactionAsync(task),
  };
}

/** Mở CSDL (singleton): bật foreign_keys + WAL rồi chạy migration. */
export function getDb(): Promise<Db> {
  if (!dbPromise) {
    dbPromise = (async () => {
      const sq = await SQLite.openDatabaseAsync('quan_ly_vai.db');
      const db = wrap(sq);
      await applyPragmas(db);
      await migrate(db);
      return db;
    })().catch((err) => {
      dbPromise = null; // cho phép thử mở lại nếu lỗi
      throw err;
    });
  }
  return dbPromise;
}
