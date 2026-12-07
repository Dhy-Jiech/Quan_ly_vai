/**
 * Sao lưu / phục hồi JSON (FR-SL-01..03).
 * Không import expo: ghi/đọc file nằm ở `backupFiles.ts` để test được trên Node.
 * Khoá `last_backup_at` không nằm trong file và không bị phục hồi ghi đè.
 */
import { LoiDuLieu } from './errors';
import { KHOA_LAST_BACKUP } from './repositories/caiDatRepo';
import { BACKUP_TABLES, SCHEMA_VERSION } from './schema';
import type { Db } from './sql';

export const BACKUP_APP = 'quan-ly-vai';
export const BACKUP_FORMAT_VERSION = 1;

type Cell = string | number | null;
type Row = Record<string, Cell>;

export interface BackupFile {
  app: string;
  formatVersion: number;
  schemaVersion: number;
  exportedAt: string;
  tables: Record<string, Row[]>;
}

export interface TomTatBackup {
  soDon: number;
  soVai: number;
  soKhach: number;
  exportedAt: string;
}

export interface ParsedBackup {
  file: BackupFile;
  tomTat: TomTatBackup;
}

const SQL_BO_QUA_LAST_BACKUP = `WHERE khoa <> '${KHOA_LAST_BACKUP}'`;

export async function exportBackupData(db: Db, now = new Date()): Promise<BackupFile> {
  const tables: Record<string, Row[]> = {};
  for (const t of BACKUP_TABLES) {
    const loc = t.ten === 'cai_dat' ? SQL_BO_QUA_LAST_BACKUP : '';
    tables[t.ten] = await db.getAllAsync<Row>(`SELECT ${t.cot.join(',')} FROM ${t.ten} ${loc}`);
  }
  return {
    app: BACKUP_APP,
    formatVersion: BACKUP_FORMAT_VERSION,
    schemaVersion: SCHEMA_VERSION,
    exportedAt: now.toISOString(),
    tables,
  };
}

export function backupFileName(now: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `sao-luu-vai-${now.getFullYear()}${p(now.getMonth() + 1)}${p(now.getDate())}-${p(now.getHours())}${p(now.getMinutes())}.json`;
}

/** Xuất JSON và ghi mốc `last_backup_at` (chuỗi ISO). Trả về nội dung để ghi/chia sẻ file. */
export async function exportBackupJson(
  db: Db,
  now = new Date(),
): Promise<{ json: string; fileName: string; exportedAt: string }> {
  const data = await exportBackupData(db, now);
  await db.runAsync(
    'INSERT INTO cai_dat(khoa,gia_tri) VALUES (?,?) ON CONFLICT(khoa) DO UPDATE SET gia_tri=excluded.gia_tri',
    [KHOA_LAST_BACKUP, data.exportedAt],
  );
  return { json: JSON.stringify(data), fileName: backupFileName(now), exportedAt: data.exportedAt };
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const isCell = (v: unknown): v is Cell => v === null || typeof v === 'string' || typeof v === 'number';

/** Cột bổ sung từ schema v2: khi nhập file sao lưu v1 sẽ tự điền giá trị mặc định. */
const V1_DEFAULT_COLUMNS: Record<string, Record<string, Cell>> = {
  don_hang: { ten_don: '' },
  vai: { anh_uri: '' },
};

/** Kiểm tra cấu trúc file; ném LoiDuLieu (tiếng Việt) nếu không hợp lệ. Chưa đụng tới CSDL. */
export function parseBackup(text: string): ParsedBackup {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new LoiDuLieu('File không phải JSON hợp lệ');
  }
  if (!isObj(raw) || raw.app !== BACKUP_APP) throw new LoiDuLieu('Đây không phải file sao lưu của ứng dụng này');
  if (typeof raw.formatVersion !== 'number' || raw.formatVersion > BACKUP_FORMAT_VERSION) {
    throw new LoiDuLieu('File sao lưu có định dạng mới hơn, hãy cập nhật ứng dụng');
  }
  if (typeof raw.schemaVersion !== 'number' || raw.schemaVersion < 1 || raw.schemaVersion > SCHEMA_VERSION) {
    throw new LoiDuLieu('File sao lưu từ phiên bản ứng dụng mới hơn, hãy cập nhật ứng dụng');
  }
  if (!isObj(raw.tables)) throw new LoiDuLieu('File sao lưu thiếu dữ liệu bảng');

  const isV1 = raw.schemaVersion === 1;
  const tables: Record<string, Row[]> = {};
  for (const t of BACKUP_TABLES) {
    const rows = raw.tables[t.ten];
    if (!Array.isArray(rows)) throw new LoiDuLieu(`File sao lưu thiếu bảng "${t.ten}"`);
    const v1Defaults = isV1 ? V1_DEFAULT_COLUMNS[t.ten] : undefined;
    tables[t.ten] = rows.map((r, i) => {
      if (!isObj(r)) throw new LoiDuLieu(`Bảng "${t.ten}" dòng ${i + 1} sai cấu trúc`);
      const normalized: Row = {};
      for (const c of t.cot) {
        if (!(c in r)) {
          if (v1Defaults && c in v1Defaults) {
            normalized[c] = v1Defaults[c];
            continue;
          }
          throw new LoiDuLieu(`Bảng "${t.ten}" dòng ${i + 1} thiếu cột "${c}"`);
        }
        if (!isCell(r[c])) throw new LoiDuLieu(`Bảng "${t.ten}" dòng ${i + 1} cột "${c}" sai kiểu`);
        normalized[c] = r[c];
      }
      return normalized;
    });
  }

  const exportedAt = typeof raw.exportedAt === 'string' ? raw.exportedAt : '';
  const file: BackupFile = {
    app: BACKUP_APP,
    formatVersion: raw.formatVersion,
    schemaVersion: raw.schemaVersion,
    exportedAt,
    tables,
  };
  return {
    file,
    tomTat: {
      soDon: tables.don_hang.length,
      soVai: tables.vai.length,
      soKhach: tables.khach_hang.length,
      exportedAt,
    },
  };
}

/**
 * Ghi đè toàn bộ dữ liệu bằng file sao lưu trong 1 transaction.
 * Lỗi bất kỳ (CHECK, khoá ngoại...) → rollback, dữ liệu cũ giữ nguyên, ném LoiDuLieu.
 */
export async function restoreBackup(db: Db, parsed: ParsedBackup): Promise<void> {
  try {
    await db.withTransactionAsync(async () => {
      for (const t of [...BACKUP_TABLES].reverse()) {
        const loc = t.ten === 'cai_dat' ? SQL_BO_QUA_LAST_BACKUP : '';
        await db.runAsync(`DELETE FROM ${t.ten} ${loc}`);
      }
      for (const t of BACKUP_TABLES) {
        const sql = `INSERT INTO ${t.ten}(${t.cot.join(',')}) VALUES (${t.cot.map(() => '?').join(',')})`;
        for (const row of parsed.file.tables[t.ten]) {
          if (t.ten === 'cai_dat' && row.khoa === KHOA_LAST_BACKUP) continue;
          await db.runAsync(sql, t.cot.map((c) => row[c]));
        }
      }
    });
  } catch (err) {
    const chiTiet = err instanceof Error ? err.message : String(err);
    throw new LoiDuLieu(`Không nhập được file sao lưu, dữ liệu cũ được giữ nguyên (${chiTiet})`);
  }
}
