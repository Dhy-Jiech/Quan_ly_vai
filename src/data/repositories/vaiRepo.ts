/** Danh mục vải (FR-VAI-01..04). */
import { boDau } from '../../domain/formatters';
import type { Vai } from '../../domain/types';
import { kiemTraVai, type VaiInput } from '../../domain/validators';
import { LoiDuLieu } from '../errors';
import type { Db } from '../sql';

export interface VaiRow {
  id: number;
  ten: string;
  mau: string;
  loai: 'VAI' | 'DA';
  co_chieu: number;
  kho_mac_dinh_cm: number;
  don_gia: number;
  hao_hut_pct: number;
  du_phong_cm: number;
  an: number;
  anh_uri: string;
  so_don: number;
}

export interface VaiDong extends Vai {
  soDon: number;
}

export interface LocVai {
  tuKhoa?: string;
  hienDaAn?: boolean;
}

const SELECT_VAI = `SELECT v.*, (SELECT COUNT(*) FROM don_hang d WHERE d.vai_id = v.id) AS so_don FROM vai v`;

function mapVai(r: VaiRow): VaiDong {
  return {
    id: r.id,
    ten: r.ten,
    mau: r.mau,
    loai: r.loai,
    coChieu: r.co_chieu === 1,
    khoMacDinhCm: r.kho_mac_dinh_cm,
    donGia: r.don_gia,
    haoHutPct: r.hao_hut_pct,
    duPhongCm: r.du_phong_cm,
    an: r.an === 1,
    anhUri: r.anh_uri ?? '',
    soDon: r.so_don,
  };
}

/** Tìm theo tên vải, không phân biệt hoa thường/dấu. Vải đã ẩn chỉ hiện khi `hienDaAn`. */
export async function listVai(db: Db, loc: LocVai = {}): Promise<VaiDong[]> {
  const rows = await db.getAllAsync<VaiRow>(
    `${SELECT_VAI} ${loc.hienDaAn ? '' : 'WHERE v.an = 0'} ORDER BY v.ten COLLATE NOCASE`,
  );
  const k = boDau(loc.tuKhoa ?? '').trim();
  return rows.map(mapVai).filter((v) => k === '' || boDau(v.ten).includes(k));
}

export async function getVai(db: Db, id: number): Promise<VaiDong | null> {
  const r = await db.getFirstAsync<VaiRow>(`${SELECT_VAI} WHERE v.id = ?`, [id]);
  return r ? mapVai(r) : null;
}

function kiemTraHopLe(input: VaiInput): {
  ten: string;
  loai: 'VAI' | 'DA';
  coChieu: boolean;
  khoMacDinhCm: number;
  donGia: number;
  anhUri: string;
} {
  const loi = kiemTraVai(input);
  if (loi.length > 0) throw new LoiDuLieu(loi.join('; '));
  return {
    ten: input.ten.trim(),
    loai: input.loai,
    coChieu: input.coChieu,
    khoMacDinhCm: input.khoMacDinhCm,
    donGia: input.donGia,
    anhUri: (input.anhUri ?? '').trim(),
  };
}

export async function themVai(db: Db, input: VaiInput): Promise<number> {
  const v = kiemTraHopLe(input);
  const now = new Date().toISOString();
  const r = await db.runAsync(
    `INSERT INTO vai(ten,mau,loai,co_chieu,kho_mac_dinh_cm,don_gia,hao_hut_pct,du_phong_cm,an,anh_uri,tao_luc,sua_luc)
     VALUES (?,'',?,?,?,?,0,0,0,?,?,?)`,
    [v.ten, v.loai, v.coChieu ? 1 : 0, v.khoMacDinhCm, v.donGia, v.anhUri, now, now],
  );
  return r.lastInsertRowId;
}

/** Sửa vải không ảnh hưởng đơn cũ: lịch sử tính (`lan_tinh`) là bản chụp bất biến. */
export async function suaVai(db: Db, id: number, input: VaiInput): Promise<void> {
  const v = kiemTraHopLe(input);
  const r = await db.runAsync(
    `UPDATE vai SET ten=?, mau='', loai=?, co_chieu=?, kho_mac_dinh_cm=?, don_gia=?, hao_hut_pct=0, du_phong_cm=0, anh_uri=?, sua_luc=?
     WHERE id=?`,
    [v.ten, v.loai, v.coChieu ? 1 : 0, v.khoMacDinhCm, v.donGia, v.anhUri, new Date().toISOString(), id],
  );
  if (r.changes === 0) throw new LoiDuLieu('Không tìm thấy vải');
}

export async function datAnVai(db: Db, id: number, an: boolean): Promise<void> {
  const r = await db.runAsync('UPDATE vai SET an=?, sua_luc=? WHERE id=?', [an ? 1 : 0, new Date().toISOString(), id]);
  if (r.changes === 0) throw new LoiDuLieu('Không tìm thấy vải');
}

/** Chỉ xóa được vải chưa dùng trong đơn nào. */
export async function xoaVai(db: Db, id: number): Promise<void> {
  const v = await getVai(db, id);
  if (!v) throw new LoiDuLieu('Không tìm thấy vải');
  if (v.soDon > 0) throw new LoiDuLieu('Vải đã dùng trong đơn, chỉ có thể ẩn, không xóa được');
  await db.runAsync('DELETE FROM vai WHERE id=?', [id]);
}
