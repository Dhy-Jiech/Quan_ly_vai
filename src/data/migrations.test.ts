import { DatabaseSync } from 'node:sqlite';
import { mkdtempSync, rmSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import { adapterDb } from './__tests__/testDb';
import { applyPragmas, migrate, SqlExecutor } from './migrations';
import { listLanTinh, saveSnapshot } from './repositories/lanTinhRepo';
import { SCHEMA_V1, SCHEMA_VERSION } from './schema';

function adapter(db: DatabaseSync): SqlExecutor {
  return {
    execAsync: async (sql) => {
      db.exec(sql);
    },
    getAllAsync: async <T>(sql: string) =>
      db
        .prepare(sql)
        .all()
        .map((row) => ({ ...(row as Record<string, unknown>) }) as T),
    getFirstAsync: async <T>(sql: string) => {
      const row = db.prepare(sql).get();
      return row ? ({ ...(row as Record<string, unknown>) } as T) : null;
    },
  };
}

function pragmaVal<T>(db: DatabaseSync, name: string): T {
  const row = db.prepare(`PRAGMA ${name}`).get() as Record<string, T>;
  return row[name];
}

describe('migrations', () => {
  it('tạo đủ bảng và đặt user_version', async () => {
    const raw = new DatabaseSync(':memory:');
    await migrate(adapter(raw));
    const tables = raw
      .prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'")
      .all()
      .map((r) => (r as { name: string }).name)
      .sort();
    expect(tables).toEqual(['cai_dat', 'don_hang', 'hang_muc', 'khach_hang', 'lan_tinh', 'vai']);
    expect(pragmaVal<number>(raw, 'user_version')).toBe(SCHEMA_VERSION);
  });

  it('chạy lại không lỗi và không mất dữ liệu', async () => {
    const raw = new DatabaseSync(':memory:');
    const db = adapter(raw);
    await migrate(db);
    raw.prepare("INSERT INTO khach_hang(ten,tao_luc) VALUES ('A','2026-01-01')").run();
    await migrate(db);
    expect({ ...(raw.prepare('SELECT COUNT(*) c FROM khach_hang').get() as Record<string, unknown>) }).toEqual({
      c: 1,
    });
  });

  it('nâng cấp từ v1 lên v2 giữ nguyên dữ liệu cũ và thêm ten_don, anh_uri', async () => {
    const raw = new DatabaseSync(':memory:');
    for (const stmt of SCHEMA_V1) raw.exec(stmt);
    raw.exec('PRAGMA user_version = 1;');
    raw.exec(`
      INSERT INTO khach_hang(id,ten,tao_luc) VALUES (1,'Anh Ba','2026-01-01');
      INSERT INTO vai(id,ten,mau,loai,kho_mac_dinh_cm,don_gia,tao_luc,sua_luc) VALUES (1,'Nhung','Xám','VAI',145,120000,'t','t');
      INSERT INTO don_hang(id,khach_hang_id,vai_id,kho_cm,tao_luc,sua_luc) VALUES (1,1,1,145,'t','t');
    `);

    await migrate(adapter(raw));

    expect(pragmaVal<number>(raw, 'user_version')).toBe(SCHEMA_VERSION);
    const vai = { ...(raw.prepare('SELECT ten, anh_uri FROM vai WHERE id = 1').get() as Record<string, unknown>) };
    const don = { ...(raw.prepare('SELECT kho_cm, ten_don FROM don_hang WHERE id = 1').get() as Record<string, unknown>) };
    expect(vai).toEqual({ ten: 'Nhung', anh_uri: '' });
    expect(don).toEqual({ kho_cm: 145, ten_don: '' });
  });

  it('vá bảng lan_tinh 4 cột từ bản cũ lên v3 và saveSnapshot hoạt động bình thường', async () => {
    const raw = new DatabaseSync(':memory:');
    for (const stmt of SCHEMA_V1) {
      if (stmt.includes('CREATE TABLE IF NOT EXISTS lan_tinh')) {
        raw.exec(`CREATE TABLE IF NOT EXISTS lan_tinh (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          don_hang_id INTEGER NOT NULL REFERENCES don_hang(id) ON DELETE CASCADE,
          tinh_luc TEXT NOT NULL,
          chi_tiet_json TEXT NOT NULL
        )`);
      } else {
        raw.exec(stmt);
      }
    }
    raw.exec(`ALTER TABLE don_hang ADD COLUMN ten_don TEXT NOT NULL DEFAULT ''`);
    raw.exec(`ALTER TABLE vai ADD COLUMN anh_uri TEXT NOT NULL DEFAULT ''`);
    raw.exec('PRAGMA user_version = 2;');
    raw.exec(`
      INSERT INTO khach_hang(id,ten,tao_luc) VALUES (1,'Anh Nam','t');
      INSERT INTO vai(id,ten,mau,loai,kho_mac_dinh_cm,don_gia,anh_uri,tao_luc,sua_luc) VALUES (1,'Nhung','','VAI',145,120000,'','t','t');
      INSERT INTO don_hang(id,khach_hang_id,vai_id,ten_don,kho_cm,k_cm,hao_hut_pct,du_phong_cm,tao_luc,sua_luc) VALUES (1,1,1,'Bộ góc',145,2,0,0,'t','t');
      INSERT INTO hang_muc(id,don_hang_id,loai,ten,so_luong,dai,rong,cao) VALUES (1,1,'HOP','Văng',1,180,60,15);
    `);

    const db = adapterDb(raw);
    await migrate(db);
    expect(pragmaVal<number>(raw, 'user_version')).toBe(3);

    const snapId = await saveSnapshot(db, 1);
    expect(snapId).toBeGreaterThan(0);
    const ds = await listLanTinh(db);
    expect(ds).toHaveLength(1);
    expect(ds[0].vaiTen).toBe('Nhung');
    expect(ds[0].metCanMua).toBe(2.2);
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
    const raw = new DatabaseSync(join(dir, 't.db')); // WAL cần DB file, in-memory luôn là "memory"
    await migrate(adapter(raw));
    expect(pragmaVal<number>(raw, 'foreign_keys')).toBe(1);
    expect(pragmaVal<string>(raw, 'journal_mode')).toBe('wal');
    raw.close();
  });

  it('applyPragmas idempotent', async () => {
    const raw = new DatabaseSync(join(dir, 't.db'));
    const db = adapter(raw);
    await applyPragmas(db);
    await applyPragmas(db);
    expect(pragmaVal<number>(raw, 'foreign_keys')).toBe(1);
    raw.close();
  });

  it('foreign_keys thực sự chặn khoá ngoại sai', async () => {
    const raw = new DatabaseSync(join(dir, 't.db'));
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
