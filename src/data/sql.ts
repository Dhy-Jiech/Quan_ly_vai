/** Giao diện SQLite tối thiểu; expo-sqlite và better-sqlite3 (test) đều có adapter. */
export type SqlParam = string | number | null;

export interface RunResult {
  lastInsertRowId: number;
  changes: number;
}

export interface Db {
  execAsync(sql: string): Promise<void>;
  runAsync(sql: string, params?: SqlParam[]): Promise<RunResult>;
  getAllAsync<T>(sql: string, params?: SqlParam[]): Promise<T[]>;
  getFirstAsync<T>(sql: string, params?: SqlParam[]): Promise<T | null>;
  /** Chạy `task` trong 1 transaction; ném lỗi thì rollback toàn bộ. */
  withTransactionAsync(task: () => Promise<void>): Promise<void>;
}

