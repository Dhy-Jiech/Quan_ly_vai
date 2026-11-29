/** Khách hàng (FR-KH-01..03). */
import { boDau } from '../../domain/formatters';
import { LoiDuLieu } from '../errors';
import type { Db } from '../sql';

export interface KhachDong {
  id: number;
  ten: string;
  soDon: number;
}

interface KhachRow {
  id: number;
  ten: string;
  so_don: number;
}

const SELECT_KHACH = `SELECT k.id, k.ten, (SELECT COUNT(*) FROM don_hang d WHERE d.khach_hang_id = k.id) AS so_don FROM khach_hang k`;

const mapKhach = (r: KhachRow): KhachDong => ({ id: r.id, ten: r.ten, soDon: r.so_don });

export async function listKhach(db: Db, tuKhoa = ''): Promise<KhachDong[]> {
  const rows = await db.getAllAsync<KhachRow>(`${SELECT_KHACH} ORDER BY k.ten COLLATE NOCASE`);
  const k = boDau(tuKhoa).trim();
  return rows.map(mapKhach).filter((x) => k === '' || boDau(x.ten).includes(k));
}

export async function getKhach(db: Db, id: number): Promise<KhachDong | null> {
  const r = await db.getFirstAsync<KhachRow>(`${SELECT_KHACH} WHERE k.id = ?`, [id]);
  return r ? mapKhach(r) : null;
}

function chuanTen(ten: string): string {
  const t = ten.trim();
  if (t === '') throw new LoiDuLieu('Tên khách không được để trống');
  return t;
}

export async function themKhach(db: Db, ten: string): Promise<number> {
  const r = await db.runAsync('INSERT INTO khach_hang(ten,tao_luc) VALUES (?,?)', [chuanTen(ten), new Date().toISOString()]);
  return r.lastInsertRowId;
}

export async function suaKhach(db: Db, id: number, ten: string): Promise<void> {
  const r = await db.runAsync('UPDATE khach_hang SET ten=? WHERE id=?', [chuanTen(ten), id]);
  if (r.changes === 0) throw new LoiDuLieu('Không tìm thấy khách');
}

/** Chỉ xóa được khi khách chưa có đơn. */
export async function xoaKhach(db: Db, id: number): Promise<void> {
  const k = await getKhach(db, id);
  if (!k) throw new LoiDuLieu('Không tìm thấy khách');
  if (k.soDon > 0) throw new LoiDuLieu('Khách đã có đơn hàng, không xóa được');
  await db.runAsync('DELETE FROM khach_hang WHERE id=?', [id]);
}
