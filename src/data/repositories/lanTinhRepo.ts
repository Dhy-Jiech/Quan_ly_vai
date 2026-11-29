/** Lịch sử các lần tính — bản chụp bất biến (FR-LS-01..03). */
import { tinhDon } from '../../domain/calculator';
import type { HangMuc, KetQuaTinh } from '../../domain/types';
import { kiemTraHangMuc } from '../../domain/validators';
import { LoiDuLieu } from '../errors';
import type { Db } from '../sql';
import { getDonHang } from './donHangRepo';

export interface ChiTietLanTinh {
  hangMuc: HangMuc[];
  ketQua: KetQuaTinh;
}

export interface LanTinhRecord {
  id: number;
  donHangId: number;
  tenKhach: string;
  tinhLuc: string;
  vaiTen: string;
  vaiMau: string;
  donGia: number;
  khoCm: number;
  kCm: number;
  haoHutPct: number;
  duPhongCm: number;
  tongDienTichCm2: number;
  metTho: number;
  metCanMua: number;
  thanhTien: number;
  chiTiet: ChiTietLanTinh;
}

interface LanTinhRow {
  id: number;
  don_hang_id: number;
  ten_khach: string;
  tinh_luc: string;
  vai_ten: string;
  vai_mau: string;
  don_gia: number;
  kho_cm: number;
  k_cm: number;
  hao_hut_pct: number;
  du_phong_cm: number;
  tong_dien_tich_cm2: number;
  met_tho: number;
  met_can_mua: number;
  thanh_tien: number;
  chi_tiet_json: string;
}

const SELECT_LAN_TINH = `
  SELECT l.*, k.ten AS ten_khach
  FROM lan_tinh l
  JOIN don_hang d ON d.id = l.don_hang_id
  JOIN khach_hang k ON k.id = d.khach_hang_id
`;

function mapLanTinh(r: LanTinhRow): LanTinhRecord {
  let chiTiet: ChiTietLanTinh;
  try {
    chiTiet = JSON.parse(r.chi_tiet_json) as ChiTietLanTinh;
  } catch {
    chiTiet = {
      hangMuc: [],
      ketQua: {
        hangMuc: [],
        loi: [],
        canhBaoVuotKho: [],
        tongDienTichCm2: r.tong_dien_tich_cm2,
        metTho: r.met_tho,
        metSauHaoHut: r.met_can_mua,
        metCanMua: r.met_can_mua,
        thanhTien: r.thanh_tien,
      },
    };
  }
  return {
    id: r.id,
    donHangId: r.don_hang_id,
    tenKhach: r.ten_khach,
    tinhLuc: r.tinh_luc,
    vaiTen: r.vai_ten,
    vaiMau: r.vai_mau,
    donGia: r.don_gia,
    khoCm: r.kho_cm,
    kCm: r.k_cm,
    haoHutPct: r.hao_hut_pct,
    duPhongCm: r.du_phong_cm,
    tongDienTichCm2: r.tong_dien_tich_cm2,
    metTho: r.met_tho,
    metCanMua: r.met_can_mua,
    thanhTien: r.thanh_tien,
    chiTiet,
  };
}

/** Chụp toàn bộ dữ liệu đơn + kết quả tính tại thời điểm hiện tại (FR-LS-01). */
export async function saveSnapshot(db: Db, donHangId: number): Promise<number> {
  const don = await getDonHang(db, donHangId);
  if (!don) throw new LoiDuLieu('Không tìm thấy đơn hàng');
  if (don.hangMuc.length === 0) throw new LoiDuLieu('Đơn hàng chưa có hạng mục nào để lưu lần tính');

  const hangMucSach: HangMuc[] = don.hangMuc.map((h) => {
    if (h.loai === 'HOP') return { loai: 'HOP', ten: h.ten, soLuong: h.soLuong, dai: h.dai, rong: h.rong, cao: h.cao };
    if (h.loai === 'L') return { loai: 'L', ten: h.ten, soLuong: h.soLuong, a: h.a, b: h.b, c: h.c, f: h.f, cao: h.cao };
    return { loai: 'GOI', ten: h.ten, soLuong: h.soLuong, dai: h.dai, rong: h.rong };
  });

  const ketQua = tinhDon({
    hangMuc: hangMucSach,
    khoCm: don.khoCm,
    kCm: don.kCm,
    haoHutPct: don.haoHutPct,
    duPhongCm: don.duPhongCm,
    donGia: don.donGia,
  });

  if (ketQua.loi.length > 0) {
    throw new LoiDuLieu(`Có hạng mục lỗi: ${ketQua.loi[0].thongBao}`);
  }

  const chiTiet: ChiTietLanTinh = { hangMuc: hangMucSach, ketQua };
  const r = await db.runAsync(
    `INSERT INTO lan_tinh(
       don_hang_id, tinh_luc, vai_ten, vai_mau, don_gia,
       kho_cm, k_cm, hao_hut_pct, du_phong_cm,
       tong_dien_tich_cm2, met_tho, met_can_mua, thanh_tien, chi_tiet_json
     ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
    [
      don.id,
      new Date().toISOString(),
      don.tenVai,
      don.mauVai,
      don.donGia,
      don.khoCm,
      don.kCm,
      don.haoHutPct,
      don.duPhongCm,
      ketQua.tongDienTichCm2,
      ketQua.metTho,
      ketQua.metCanMua,
      ketQua.thanhTien,
      JSON.stringify(chiTiet),
    ],
  );
  return r.lastInsertRowId;
}

export async function listLanTinh(db: Db, donHangId?: number): Promise<LanTinhRecord[]> {
  const where = donHangId != null ? 'WHERE l.don_hang_id = ?' : '';
  const params = donHangId != null ? [donHangId] : [];
  const rows = await db.getAllAsync<LanTinhRow>(
    `${SELECT_LAN_TINH} ${where} ORDER BY l.tinh_luc DESC, l.id DESC`,
    params,
  );
  return rows.map(mapLanTinh);
}

export async function getLanTinh(db: Db, id: number): Promise<LanTinhRecord | null> {
  const r = await db.getFirstAsync<LanTinhRow>(`${SELECT_LAN_TINH} WHERE l.id = ?`, [id]);
  return r ? mapLanTinh(r) : null;
}

/**
 * Dùng lại bản chụp (FR-LS-03): nạp thông số (khổ, k, hao hụt, dự phòng) và danh sách hạng mục
 * từ bản chụp vào đơn hàng gốc trong 1 SQLite transaction. Bản chụp cũ trong lan_tinh không đổi.
 */
export async function dungLaiLanTinh(db: Db, lanTinhId: number): Promise<number> {
  const snap = await getLanTinh(db, lanTinhId);
  if (!snap) throw new LoiDuLieu('Không tìm thấy bản chụp lịch sử');
  const hangMucList = snap.chiTiet.hangMuc ?? [];
  if (hangMucList.length === 0) {
    throw new LoiDuLieu('Bản chụp này không có danh sách hạng mục để dùng lại');
  }
  for (const h of hangMucList) {
    const errs = kiemTraHangMuc(h);
    if (errs.length > 0) {
      throw new LoiDuLieu(`Hạng mục "${h.ten}" trong bản chụp không hợp lệ: ${errs.join('; ')}`);
    }
  }

  await db.withTransactionAsync(async () => {
    const don = await db.getFirstAsync<{ id: number }>('SELECT id FROM don_hang WHERE id = ?', [snap.donHangId]);
    if (!don) throw new LoiDuLieu('Đơn hàng gốc không còn tồn tại');

    await db.runAsync(
      `UPDATE don_hang
       SET kho_cm=?, k_cm=?, hao_hut_pct=?, du_phong_cm=?, sua_luc=?
       WHERE id=?`,
      [snap.khoCm, snap.kCm, snap.haoHutPct, snap.duPhongCm, new Date().toISOString(), snap.donHangId],
    );

    await db.runAsync('DELETE FROM hang_muc WHERE don_hang_id = ?', [snap.donHangId]);

    for (let i = 0; i < hangMucList.length; i += 1) {
      const h = hangMucList[i];
      const ten = h.ten.trim();
      if (h.loai === 'HOP') {
        await db.runAsync(
          `INSERT INTO hang_muc(don_hang_id,loai,ten,so_luong,dai,rong,cao,thu_tu)
           VALUES (?,?,?,?,?,?,?,?)`,
          [snap.donHangId, 'HOP', ten, h.soLuong, h.dai, h.rong, h.cao, i],
        );
      } else if (h.loai === 'L') {
        await db.runAsync(
          `INSERT INTO hang_muc(don_hang_id,loai,ten,so_luong,cao,l_a,l_b,l_c,l_f,thu_tu)
           VALUES (?,?,?,?,?,?,?,?,?,?)`,
          [snap.donHangId, 'L', ten, h.soLuong, h.cao, h.a, h.b, h.c, h.f, i],
        );
      } else {
        await db.runAsync(
          `INSERT INTO hang_muc(don_hang_id,loai,ten,so_luong,dai,rong,thu_tu)
           VALUES (?,?,?,?,?,?,?)`,
          [snap.donHangId, 'GOI', ten, h.soLuong, h.dai, h.rong, i],
        );
      }
    }
  });

  return snap.donHangId;
}
