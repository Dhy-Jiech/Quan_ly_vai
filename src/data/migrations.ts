import { SCHEMA_V1, SCHEMA_VERSION } from './schema';

/** Giao diện SQLite tối thiểu để test được bằng adapter ngoài expo-sqlite. */
export interface SqlExecutor {
  execAsync(sql: string): Promise<void>;
  getFirstAsync<T>(sql: string): Promise<T | null>;
}

/** Mỗi migration chuyển từ version (index) lên version (index+1). Không được làm mất dữ liệu. */
const MIGRATIONS: ((db: SqlExecutor) => Promise<void>)[] = [
  async (db) => {
    for (const stmt of SCHEMA_V1) await db.execAsync(stmt);
  },
];

/** PRAGMA bắt buộc mỗi lần mở kết nối (foreign_keys là theo từng kết nối). */
export async function applyPragmas(db: SqlExecutor): Promise<void> {
  await db.execAsync('PRAGMA foreign_keys = ON;');
  await db.execAsync('PRAGMA journal_mode = WAL;');
}

export async function migrate(db: SqlExecutor): Promise<void> {
  await applyPragmas(db);
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  let current = row?.user_version ?? 0;
  while (current < SCHEMA_VERSION) {
    await MIGRATIONS[current](db);
    current += 1;
    await db.execAsync(`PRAGMA user_version = ${current};`);
  }
}
