/** Cài đặt dạng khoá–giá trị (bảng cai_dat). */
import type { Db } from '../sql';

export const KHOA_LAST_BACKUP = 'last_backup_at';

export async function getCaiDat(db: Db, khoa: string): Promise<string | null> {
  const r = await db.getFirstAsync<{ gia_tri: string }>('SELECT gia_tri FROM cai_dat WHERE khoa=?', [khoa]);
  return r ? r.gia_tri : null;
}

export async function setCaiDat(db: Db, khoa: string, giaTri: string): Promise<void> {
  await db.runAsync(
    'INSERT INTO cai_dat(khoa,gia_tri) VALUES (?,?) ON CONFLICT(khoa) DO UPDATE SET gia_tri=excluded.gia_tri',
    [khoa, giaTri],
  );
}
