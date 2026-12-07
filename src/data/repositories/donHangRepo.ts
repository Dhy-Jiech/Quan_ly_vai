/** Đơn hàng và hạng mục (FR-DON-01..05, FR-HM-01..06). */
import { tinhDon } from '../../domain/calculator';
import { boDau } from '../../domain/formatters';
import type { HangMuc, LoaiHangMuc, LoaiVai, TrangThaiDon } from '../../domain/types';
import { kiemTraHangMuc } from '../../domain/validators';
import { LoiDuLieu } from '../errors';
import type { Db } from '../sql';

export interface DonHangInput {
  khachHangId: number;
  vaiId: number;
  tenDon?: string;
  khoCm: number;
  kCm: number;
  haoHutPct: number;
  duPhongCm: number;
  ghiChu?: string;
}

export interface DonHangTomTat {
  id: number;
  khachHangId: number;
  tenKhach: string;
  vaiId: number;
  tenVai: string;
  mauVai: string;
  loaiVai: LoaiVai;
  tenDon: string;
  khoCm: number;
  kCm: number;
  haoHutPct: number;
  duPhongCm: number;
  donGia: number;
  trangThai: TrangThaiDon;
  ghiChu: string;
  taoLuc: string;
  suaLuc: string;
  soHangMuc: number;
  /** null khi đơn chưa có hạng mục hợp lệ nào. */
  metCanMua: number | null;
}

export type HangMucRecord = HangMuc & { id?: number; thuTu: number };

export interface DonHangChiTiet {
  id: number;
  khachHangId: number;
  tenKhach: string;
  vaiId: number;
  tenVai: string;
  mauVai: string;
  loaiVai: LoaiVai;
  coChieu: boolean;
  donGia: number;
  vaiAn: boolean;
  tenDon: string;
  khoCm: number;
  kCm: number;
  haoHutPct: number;
  duPhongCm: number;
  trangThai: TrangThaiDon;
  ghiChu: string;
  taoLuc: string;
  suaLuc: string;
  hangMuc: HangMucRecord[];
}

export interface LocDonHang {
  tuKhoa?: string;
  trangThai?: TrangThaiDon;
}

interface DonHangRow {
  id: number;
  khach_hang_id: number;
  ten_khach: string;
  vai_id: number;
  ten_vai: string;
  mau_vai: string;
  loai_vai: LoaiVai;
  co_chieu: number;
  don_gia: number;
  vai_an: number;
  ten_don: string;
  kho_cm: number;
  k_cm: number;
  hao_hut_pct: number;
  du_phong_cm: number;
  trang_thai: TrangThaiDon;
  ghi_chu: string;
  tao_luc: string;
  sua_luc: string;
}

interface HangMucRow {
  id: number;
  don_hang_id: number;
  loai: LoaiHangMuc;
  ten: string;
  so_luong: number;
  dai: number | null;
  rong: number | null;
  cao: number | null;
  l_a: number | null;
  l_b: number | null;
  l_c: number | null;
  l_f: number | null;
  thu_tu: number;
}

const SELECT_DON = `
  SELECT
    d.id, d.khach_hang_id, k.ten AS ten_khach,
    d.vai_id, v.ten AS ten_vai, v.mau AS mau_vai, v.loai AS loai_vai,
    v.co_chieu, v.don_gia, v.an AS vai_an,
    d.ten_don, d.kho_cm, d.k_cm, d.hao_hut_pct, d.du_phong_cm,
    d.trang_thai, d.ghi_chu, d.tao_luc, d.sua_luc
  FROM don_hang d
  JOIN khach_hang k ON k.id = d.khach_hang_id
  JOIN vai v ON v.id = d.vai_id
`;

function mapHangMucRow(r: HangMucRow): HangMucRecord {
  if (r.loai === 'HOP') {
    return {
      id: r.id,
      loai: 'HOP',
      ten: r.ten,
      soLuong: r.so_luong,
      dai: r.dai ?? 0,
      rong: r.rong ?? 0,
      cao: r.cao ?? 0,
      thuTu: r.thu_tu,
    };
  }
  if (r.loai === 'L') {
    return {
      id: r.id,
      loai: 'L',
      ten: r.ten,
      soLuong: r.so_luong,
      a: r.l_a ?? 0,
      b: r.l_b ?? 0,
      c: r.l_c ?? 0,
      f: r.l_f ?? 0,
      cao: r.cao ?? 0,
      thuTu: r.thu_tu,
    };
  }
  return {
    id: r.id,
    loai: 'GOI',
    ten: r.ten,
    soLuong: r.so_luong,
    dai: r.dai ?? 0,
    rong: r.rong ?? 0,
    thuTu: r.thu_tu,
  };
}

function kiemTraDonInput(input: DonHangInput): void {
  if (!Number.isInteger(input.khachHangId) || input.khachHangId <= 0) {
    throw new LoiDuLieu('Vui lòng chọn khách hàng');
  }
  if (!Number.isInteger(input.vaiId) || input.vaiId <= 0) {
    throw new LoiDuLieu('Vui lòng chọn vải hoặc da');
  }
  if (!(Number.isFinite(input.khoCm) && input.khoCm > 0)) {
    throw new LoiDuLieu('Khổ lô phải lớn hơn 0');
  }
  if (!(Number.isFinite(input.kCm) && input.kCm >= 0)) {
    throw new LoiDuLieu('Khớp nối k không được âm');
  }
  if (!(Number.isFinite(input.haoHutPct) && input.haoHutPct >= 0 && input.haoHutPct <= 100)) {
    throw new LoiDuLieu('Hao hụt phải từ 0 đến 100%');
  }
  if (!(Number.isFinite(input.duPhongCm) && input.duPhongCm >= 0)) {
    throw new LoiDuLieu('Dự phòng không được âm');
  }
}

/** Danh sách đơn mới nhất trước; tìm theo tên đơn hàng HOẶC tên khách hàng (không phân biệt hoa thường/dấu). */
export async function listDonHang(db: Db, loc: LocDonHang = {}): Promise<DonHangTomTat[]> {
  const where = loc.trangThai ? 'WHERE d.trang_thai = ?' : '';
  const params = loc.trangThai ? [loc.trangThai] : [];
  const rows = await db.getAllAsync<DonHangRow>(
    `${SELECT_DON} ${where} ORDER BY d.tao_luc DESC, d.id DESC`,
    params,
  );

  const kw = boDau(loc.tuKhoa ?? '').trim();
  const filtered = rows.filter(
    (r) => kw === '' || boDau(r.ten_don ?? '').includes(kw) || boDau(r.ten_khach).includes(kw),
  );
  if (filtered.length === 0) return [];

  const allItems = await db.getAllAsync<HangMucRow>('SELECT * FROM hang_muc ORDER BY don_hang_id ASC, thu_tu ASC, id ASC');
  const byOrder = new Map<number, HangMucRecord[]>();
  for (const item of allItems) {
    const list = byOrder.get(item.don_hang_id);
    const mapped = mapHangMucRow(item);
    if (list) list.push(mapped);
    else byOrder.set(item.don_hang_id, [mapped]);
  }

  return filtered.map((r) => {
    const items = byOrder.get(r.id) ?? [];
    let metCanMua: number | null = null;
    if (items.length > 0) {
      const kq = tinhDon({
        hangMuc: items,
        khoCm: r.kho_cm,
        kCm: r.k_cm,
        haoHutPct: r.hao_hut_pct,
        duPhongCm: r.du_phong_cm,
        donGia: r.don_gia,
      });
      metCanMua = kq.hangMuc.length > 0 ? kq.metCanMua : null;
    }
    return {
      id: r.id,
      khachHangId: r.khach_hang_id,
      tenKhach: r.ten_khach,
      vaiId: r.vai_id,
      tenVai: r.ten_vai,
      mauVai: r.mau_vai,
      loaiVai: r.loai_vai,
      tenDon: r.ten_don ?? '',
      khoCm: r.kho_cm,
      kCm: r.k_cm,
      haoHutPct: r.hao_hut_pct,
      duPhongCm: r.du_phong_cm,
      donGia: r.don_gia,
      trangThai: r.trang_thai,
      ghiChu: r.ghi_chu,
      taoLuc: r.tao_luc,
      suaLuc: r.sua_luc,
      soHangMuc: items.length,
      metCanMua,
    };
  });
}

export async function getDonHang(db: Db, id: number): Promise<DonHangChiTiet | null> {
  const r = await db.getFirstAsync<DonHangRow>(`${SELECT_DON} WHERE d.id = ?`, [id]);
  if (!r) return null;
  const itemRows = await db.getAllAsync<HangMucRow>(
    'SELECT * FROM hang_muc WHERE don_hang_id = ? ORDER BY thu_tu ASC, id ASC',
    [id],
  );
  return {
    id: r.id,
    khachHangId: r.khach_hang_id,
    tenKhach: r.ten_khach,
    vaiId: r.vai_id,
    tenVai: r.ten_vai,
    mauVai: r.mau_vai,
    loaiVai: r.loai_vai,
    coChieu: r.co_chieu === 1,
    donGia: r.don_gia,
    vaiAn: r.vai_an === 1,
    tenDon: r.ten_don ?? '',
    khoCm: r.kho_cm,
    kCm: r.k_cm,
    haoHutPct: r.hao_hut_pct,
    duPhongCm: r.du_phong_cm,
    trangThai: r.trang_thai,
    ghiChu: r.ghi_chu,
    taoLuc: r.tao_luc,
    suaLuc: r.sua_luc,
    hangMuc: itemRows.map(mapHangMucRow),
  };
}

export async function taoDonHang(db: Db, input: DonHangInput): Promise<number> {
  kiemTraDonInput(input);
  const now = new Date().toISOString();
  const r = await db.runAsync(
    `INSERT INTO don_hang(khach_hang_id,vai_id,ten_don,kho_cm,k_cm,hao_hut_pct,du_phong_cm,trang_thai,ghi_chu,tao_luc,sua_luc)
     VALUES (?,?,?,?,?,?,?,'CHUA_CAT',?,?,?)`,
    [
      input.khachHangId,
      input.vaiId,
      (input.tenDon ?? '').trim(),
      input.khoCm,
      input.kCm,
      input.haoHutPct,
      input.duPhongCm,
      (input.ghiChu ?? '').trim(),
      now,
      now,
    ],
  );
  return r.lastInsertRowId;
}

/**
 * Tạo một đơn hàng MỚI (CHUA_CAT) kèm toàn bộ danh sách hạng mục trong cùng 1 SQLite transaction.
 * Dùng cho luồng Dùng lại kích thước từ lịch sử mà không ảnh hưởng đơn cũ / bản chụp cũ.
 */
export async function taoDonHangKemHangMuc(
  db: Db,
  input: DonHangInput,
  hangMucList: HangMuc[],
): Promise<number> {
  kiemTraDonInput(input);
  for (const h of hangMucList) {
    const errs = kiemTraHangMuc(h);
    if (errs.length > 0) {
      throw new LoiDuLieu(`Hạng mục "${h.ten || '(chưa đặt tên)'}": ${errs.join('; ')}`);
    }
  }

  let newDonId = 0;
  const now = new Date().toISOString();
  await db.withTransactionAsync(async () => {
    const r = await db.runAsync(
      `INSERT INTO don_hang(khach_hang_id,vai_id,ten_don,kho_cm,k_cm,hao_hut_pct,du_phong_cm,trang_thai,ghi_chu,tao_luc,sua_luc)
       VALUES (?,?,?,?,?,?,?,'CHUA_CAT',?,?,?)`,
      [
        input.khachHangId,
        input.vaiId,
        (input.tenDon ?? '').trim(),
        input.khoCm,
        input.kCm,
        input.haoHutPct,
        input.duPhongCm,
        (input.ghiChu ?? '').trim(),
        now,
        now,
      ],
    );
    newDonId = r.lastInsertRowId;

    for (let i = 0; i < hangMucList.length; i += 1) {
      const h = hangMucList[i];
      const ten = h.ten.trim();
      if (h.loai === 'HOP') {
        await db.runAsync(
          `INSERT INTO hang_muc(don_hang_id,loai,ten,so_luong,dai,rong,cao,thu_tu)
           VALUES (?,?,?,?,?,?,?,?)`,
          [newDonId, 'HOP', ten, h.soLuong, h.dai, h.rong, h.cao, i],
        );
      } else if (h.loai === 'L') {
        await db.runAsync(
          `INSERT INTO hang_muc(don_hang_id,loai,ten,so_luong,cao,l_a,l_b,l_c,l_f,thu_tu)
           VALUES (?,?,?,?,?,?,?,?,?,?)`,
          [newDonId, 'L', ten, h.soLuong, h.cao, h.a, h.b, h.c, h.f, i],
        );
      } else {
        await db.runAsync(
          `INSERT INTO hang_muc(don_hang_id,loai,ten,so_luong,dai,rong,thu_tu)
           VALUES (?,?,?,?,?,?,?)`,
          [newDonId, 'GOI', ten, h.soLuong, h.dai, h.rong, i],
        );
      }
    }
  });

  return newDonId;
}

export async function suaDonHang(db: Db, id: number, input: DonHangInput): Promise<void> {
  kiemTraDonInput(input);
  const r = await db.runAsync(
    `UPDATE don_hang
     SET khach_hang_id=?, vai_id=?, ten_don=?, kho_cm=?, k_cm=?, hao_hut_pct=?, du_phong_cm=?, ghi_chu=?, sua_luc=?
     WHERE id=?`,
    [
      input.khachHangId,
      input.vaiId,
      (input.tenDon ?? '').trim(),
      input.khoCm,
      input.kCm,
      input.haoHutPct,
      input.duPhongCm,
      (input.ghiChu ?? '').trim(),
      new Date().toISOString(),
      id,
    ],
  );
  if (r.changes === 0) throw new LoiDuLieu('Không tìm thấy đơn hàng');
}

/**
 * Lưu toàn bộ danh sách hạng mục của đơn trong 1 SQLite transaction.
 * Nếu có bất kỳ hạng mục lỗi hoặc lỗi DB, rollback toàn bộ.
 */
export async function luuHangMuc(db: Db, donHangId: number, hangMucList: HangMuc[]): Promise<void> {
  for (const h of hangMucList) {
    const errs = kiemTraHangMuc(h);
    if (errs.length > 0) {
      throw new LoiDuLieu(`Hạng mục "${h.ten || '(chưa đặt tên)'}": ${errs.join('; ')}`);
    }
  }

  await db.withTransactionAsync(async () => {
    const exists = await db.getFirstAsync<{ id: number }>('SELECT id FROM don_hang WHERE id = ?', [donHangId]);
    if (!exists) throw new LoiDuLieu('Không tìm thấy đơn hàng');

    await db.runAsync('DELETE FROM hang_muc WHERE don_hang_id = ?', [donHangId]);

    for (let i = 0; i < hangMucList.length; i += 1) {
      const h = hangMucList[i];
      const ten = h.ten.trim();
      if (h.loai === 'HOP') {
        await db.runAsync(
          `INSERT INTO hang_muc(don_hang_id,loai,ten,so_luong,dai,rong,cao,thu_tu)
           VALUES (?,?,?,?,?,?,?,?)`,
          [donHangId, 'HOP', ten, h.soLuong, h.dai, h.rong, h.cao, i],
        );
      } else if (h.loai === 'L') {
        await db.runAsync(
          `INSERT INTO hang_muc(don_hang_id,loai,ten,so_luong,cao,l_a,l_b,l_c,l_f,thu_tu)
           VALUES (?,?,?,?,?,?,?,?,?,?)`,
          [donHangId, 'L', ten, h.soLuong, h.cao, h.a, h.b, h.c, h.f, i],
        );
      } else {
        await db.runAsync(
          `INSERT INTO hang_muc(don_hang_id,loai,ten,so_luong,dai,rong,thu_tu)
           VALUES (?,?,?,?,?,?,?)`,
          [donHangId, 'GOI', ten, h.soLuong, h.dai, h.rong, i],
        );
      }
    }

    await db.runAsync('UPDATE don_hang SET sua_luc = ? WHERE id = ?', [new Date().toISOString(), donHangId]);
  });
}

export async function doiTrangThaiDon(db: Db, id: number, trangThai: TrangThaiDon): Promise<void> {
  const r = await db.runAsync('UPDATE don_hang SET trang_thai=?, sua_luc=? WHERE id=?', [
    trangThai,
    new Date().toISOString(),
    id,
  ]);
  if (r.changes === 0) throw new LoiDuLieu('Không tìm thấy đơn hàng');
}

/** Xóa đơn và tự động xóa hang_muc, lan_tinh qua ON DELETE CASCADE (FR-DON-03). */
export async function xoaDonHang(db: Db, id: number): Promise<void> {
  const r = await db.runAsync('DELETE FROM don_hang WHERE id=?', [id]);
  if (r.changes === 0) throw new LoiDuLieu('Không tìm thấy đơn hàng');
}
