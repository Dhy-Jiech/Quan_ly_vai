import { LAN_TINH_EXTRA_COLUMNS, MIGRATION_V2, SCHEMA_V1, SCHEMA_VERSION } from './schema';

/** Giao diện SQLite tối thiểu để test được bằng adapter ngoài expo-sqlite. */
export interface SqlExecutor {
  execAsync(sql: string): Promise<void>;
  getAllAsync<T>(sql: string): Promise<T[]>;
  getFirstAsync<T>(sql: string): Promise<T | null>;
}

async function layCotHienCo(db: SqlExecutor, bang: string): Promise<Set<string>> {
  const rows = await db.getAllAsync<{ name: string }>(`PRAGMA table_info(${bang})`);
  return new Set(rows.map((r) => r.name));
}

/** Mỗi migration chuyển từ version (index) lên version (index+1). Không được làm mất dữ liệu. */
const MIGRATIONS: ((db: SqlExecutor) => Promise<void>)[] = [
  // v0 → v1
  async (db) => {
    for (const stmt of SCHEMA_V1) await db.execAsync(stmt);
  },
  // v1 → v2
  async (db) => {
    const donCols = await layCotHienCo(db, 'don_hang');
    if (!donCols.has('ten_don')) await db.execAsync(MIGRATION_V2[0]);
    await db.execAsync(MIGRATION_V2[1]);
    const vaiCols = await layCotHienCo(db, 'vai');
    if (!vaiCols.has('anh_uri')) await db.execAsync(MIGRATION_V2[2]);
  },
  // v2 → v3: bổ sung các cột bản chụp còn thiếu trên bảng lan_tinh (nếu DB cũ tạo từ bản 4 cột)
  async (db) => {
    const lanTinhCols = await layCotHienCo(db, 'lan_tinh');
    for (const col of LAN_TINH_EXTRA_COLUMNS) {
      if (!lanTinhCols.has(col.name)) {
        await db.execAsync(col.ddl);
      }
    }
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
    const next = current + 1;
    await db.execAsync('BEGIN;');
    try {
      await MIGRATIONS[current](db);
      await db.execAsync(`PRAGMA user_version = ${next};`);
      await db.execAsync('COMMIT;');
    } catch (e) {
      await db.execAsync('ROLLBACK;');
      throw e;
    }
    current = next;
  }
}
