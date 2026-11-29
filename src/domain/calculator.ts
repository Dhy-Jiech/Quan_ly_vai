/** Tính vải theo SRS mục 4. Chiều dài cm, diện tích cm², tiền số nguyên đồng. */
import { kiemTraHangMuc, suyRaDE } from './validators';
import type {
  DauVaoTinh,
  HangMuc,
  KetQuaHangMuc,
  KetQuaKho,
  KetQuaTinh,
  LoiHangMuc,
  MannhVuotKho,
} from './types';

/** Làm tròn lên bội 0,1 m (tránh sai số floating-point, vd 2.3 không thành 2.4). */
export function lamTronLenBoi01(x: number): number {
  return Math.ceil(x * 10 - 1e-9) / 10 + 0; // "+ 0" chuẩn hoá -0 thành 0
}

export function tinhThanhTien(metCanMua: number, donGia: number): number {
  return Math.round(metCanMua * donGia);
}

/** Mảnh (w, h) vượt khổ K nếu cạnh nhỏ hơn vẫn lớn hơn K. */
export function vuotKho(w: number, h: number, khoCm: number): boolean {
  return Math.min(w, h) > khoCm;
}

interface Mieng {
  ten: string;
  w: number;
  h: number;
}

interface TinhMotHangMuc {
  matTren: number;
  matDuoi: number;
  matBen: number;
  dienTich1Cai: number;
  mieng: Mieng[];
}

function tinhHop(a0: number, b0: number, c0: number, k: number): TinhMotHangMuc {
  const a = a0 + k;
  const b = b0 + k;
  const c = c0 + k;
  const matTren = a * b;
  const matDuoi = a * b;
  const matBen = 2 * (a * c + b * c);
  return {
    matTren,
    matDuoi,
    matBen,
    dienTich1Cai: matTren + matDuoi + matBen,
    mieng: [
      { ten: 'Mặt trên/dưới', w: a, h: b },
      { ten: 'Mặt bên dài', w: a, h: c },
      { ten: 'Mặt bên ngắn', w: b, h: c },
    ],
  };
}

function tinhL(h: Extract<HangMuc, { loai: 'L' }>, k: number): TinhMotHangMuc {
  const { d, e } = h.nhapDu6Canh ? { d: h.d as number, e: h.e as number } : suyRaDE(h);
  const A = h.a + k;
  const B = h.b + k;
  const hc = h.cao + k;
  const matTren = A * B - d * e;
  const matDuoi = matTren;
  const matBen = 2 * (A + B) * hc;
  return {
    matTren,
    matDuoi,
    matBen,
    dienTich1Cai: matTren + matDuoi + matBen,
    mieng: [
      { ten: 'Mặt trên/dưới (kích thước bao)', w: A, h: B },
      { ten: 'Mặt bên A', w: A, h: hc },
      { ten: 'Mặt bên C', w: h.c + k, h: hc },
      { ten: 'Mặt bên D', w: d, h: hc },
      { ten: 'Mặt bên E', w: e, h: hc },
      { ten: 'Mặt bên F', w: h.f + k, h: hc },
      { ten: 'Mặt bên B', w: B, h: hc },
    ],
  };
}

function tinhMot(h: HangMuc, k: number): TinhMotHangMuc {
  switch (h.loai) {
    case 'HOP':
      return tinhHop(h.dai, h.rong, h.cao, k);
    case 'L':
      return tinhL(h, k);
    case 'GOI': {
      // BR-05: gối không cộng khớp nối.
      const mat = h.dai * h.rong;
      return {
        matTren: mat,
        matDuoi: mat,
        matBen: 0,
        dienTich1Cai: 2 * mat,
        mieng: [{ ten: 'Mảnh gối', w: h.dai, h: h.rong }],
      };
    }
  }
}

/** metSauHaoHut → metCanMua dùng chung cho tinhDon và soSanhKho. */
function metTuDienTich(st: number, khoCm: number, haoHutPct: number, duPhongCm: number) {
  const metTho = st / khoCm / 100;
  const metSauHaoHut = metTho * (1 + haoHutPct / 100) + duPhongCm / 100;
  return { metTho, metSauHaoHut, metCanMua: lamTronLenBoi01(metSauHaoHut) };
}

function kiemTraThamSo(khoCm: number, kCm: number, haoHutPct: number, duPhongCm: number, donGia = 0) {
  if (!(Number.isFinite(khoCm) && khoCm > 0)) throw new RangeError('Khổ vải phải lớn hơn 0');
  if (!(Number.isFinite(kCm) && kCm >= 0)) throw new RangeError('Khớp nối không được âm');
  if (!(haoHutPct >= 0 && haoHutPct <= 100)) throw new RangeError('Hao hụt phải từ 0 đến 100%');
  if (!(Number.isFinite(duPhongCm) && duPhongCm >= 0)) throw new RangeError('Dự phòng không được âm');
  if (!(Number.isFinite(donGia) && donGia >= 0)) throw new RangeError('Đơn giá không được âm');
}

export function tinhDon(input: DauVaoTinh): KetQuaTinh {
  const { khoCm, kCm, haoHutPct, duPhongCm, donGia } = input;
  kiemTraThamSo(khoCm, kCm, haoHutPct, duPhongCm, donGia);

  const hangMuc: KetQuaHangMuc[] = [];
  const loi: LoiHangMuc[] = [];
  const canhBaoVuotKho: MannhVuotKho[] = [];
  let tong = 0;

  for (const h of input.hangMuc) {
    const errs = kiemTraHangMuc(h);
    if (errs.length > 0) {
      for (const thongBao of errs) loi.push({ tenHangMuc: h.ten, thongBao });
      continue; // FR-TINH-03: không tính hạng mục lỗi
    }
    const r = tinhMot(h, kCm);
    const dienTich = r.dienTich1Cai * h.soLuong;
    tong += dienTich;
    hangMuc.push({
      ten: h.ten,
      loai: h.loai,
      soLuong: h.soLuong,
      matTrenCm2: r.matTren,
      matDuoiCm2: r.matDuoi,
      matBenCm2: r.matBen,
      dienTich1CaiCm2: r.dienTich1Cai,
      dienTichCm2: dienTich,
    });
    for (const m of r.mieng) {
      if (vuotKho(m.w, m.h, khoCm)) {
        canhBaoVuotKho.push({ tenHangMuc: h.ten, mieng: m.ten, w: m.w, h: m.h });
      }
    }
  }

  const m = metTuDienTich(tong, khoCm, haoHutPct, duPhongCm);
  return {
    hangMuc,
    loi,
    canhBaoVuotKho,
    tongDienTichCm2: tong,
    metTho: m.metTho,
    metSauHaoHut: m.metSauHaoHut,
    metCanMua: m.metCanMua,
    thanhTien: tinhThanhTien(m.metCanMua, donGia),
  };
}

/** So sánh 2–5 khổ; khổ cần ít mét nhất được đánh dấu, hoà thì ưu tiên khổ nhỏ hơn. */
export function soSanhKho(
  tongDienTichCm2: number,
  khoList: number[],
  haoHutPct: number,
  duPhongCm: number,
  donGia = 0,
): KetQuaKho[] {
  if (khoList.length < 2 || khoList.length > 5) throw new RangeError('Chỉ so sánh từ 2 đến 5 khổ vải');
  for (const k of khoList) kiemTraThamSo(k, 0, haoHutPct, duPhongCm, donGia);

  const rows: KetQuaKho[] = khoList.map((khoCm) => {
    const m = metTuDienTich(tongDienTichCm2, khoCm, haoHutPct, duPhongCm);
    return {
      khoCm,
      metTho: m.metTho,
      metCanMua: m.metCanMua,
      thanhTien: tinhThanhTien(m.metCanMua, donGia),
      tot: false,
    };
  });

  let best = rows[0];
  for (const r of rows) {
    const a = Math.round(r.metCanMua * 10);
    const b = Math.round(best.metCanMua * 10);
    if (a < b || (a === b && r.khoCm < best.khoCm)) best = r;
  }
  best.tot = true;
  return rows;
}
