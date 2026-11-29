import Database from 'better-sqlite3';
import { mkdtempSync, rmSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import { applyPragmas, migrate, SqlExecutor } from './migrations';
import { SCHEMA_VERSION } from './schema';

function adapter(db: Database.Database): SqlExecutor {
  return {
    execAsync: async (sql) => {
      db.exec(sql);
    },
    getFirstAsync: async <T>(sql: string) => (db.prepare(sql).get() as T | undefined) ?? null,
  };
}

describe('migrations', () => {
  it('tạo đủ bảng và đặt user_version', async () => {
    const raw = new Database(':memory:');
    await migrate(adapter(raw));
    const tables = raw
      .prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'")
      .all()
      .map((r) => (r as { name: string }).name)
      .sort();
    expect(tables).toEqual(['cai_dat', 'don_hang', 'hang_muc', 'khach_hang', 'lan_tinh', 'vai']);
    expect(raw.pragma('user_version', { simple: true })).toBe(SCHEMA_VERSION);
  });

  it('chạy lại không lỗi và không mất dữ liệu', async () => {
    const raw = new Database(':memory:');
    const db = adapter(raw);
    await migrate(db);
    raw.prepare("INSERT INTO khach_hang(ten,tao_luc) VALUES ('A','2026-01-01')").run();
    await migrate(db);
    expect(raw.prepare('SELECT COUNT(*) c FROM khach_hang').get()).toEqual({ c: 1 });
  });
});

describe('PRAGMA khi mở kết nối', () => {
  let dir: string;
  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'qlv-'));
  });
  afterEach(() => {
    rmSync(dir, { recursive: true, force: true });
  });

  it('bật foreign_keys và journal_mode = WAL', async () => {
    const raw = new Database(join(dir, 't.db')); // WAL cần DB file, in-memory luôn là "memory"
    await migrate(adapter(raw));
    expect(raw.pragma('foreign_keys', { simple: true })).toBe(1);
    expect(raw.pragma('journal_mode', { simple: true })).toBe('wal');
    raw.close();
  });

  it('applyPragmas idempotent', async () => {
    const raw = new Database(join(dir, 't.db'));
    const db = adapter(raw);
    await applyPragmas(db);
    await applyPragmas(db);
    expect(raw.pragma('foreign_keys', { simple: true })).toBe(1);
    raw.close();
  });

  it('foreign_keys thực sự chặn khoá ngoại sai', async () => {
    const raw = new Database(join(dir, 't.db'));
    await migrate(adapter(raw));
    expect(() =>
      raw
        .prepare(
          `INSERT INTO don_hang(khach_hang_id,vai_id,kho_cm,tao_luc,sua_luc) VALUES (999,999,145,'x','x')`,
        )
        .run(),
    ).toThrow(/FOREIGN KEY/);
    raw.close();
  });
});
