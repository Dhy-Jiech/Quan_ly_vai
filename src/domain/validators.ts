/** Kiểm tra dữ liệu hạng mục. Trả về danh sách lỗi tiếng Việt (rỗng nếu hợp lệ). */
import type { HangMuc, HangMucL } from './types';
import { parseVietnameseDecimal } from './formatters';

const EPS = 1e-6;

export function kiemTraSoDuong(value: number, tenTruong: string): string | null {
  if (!Number.isFinite(value)) return `${tenTruong} không hợp lệ`;
  if (value <= 0) return `${tenTruong} phải lớn hơn 0`;
  return null;
}

function gom(...ds: [number, string][]): string[] {
  const out: string[] = [];
  for (const [v, t] of ds) {
    const e = kiemTraSoDuong(v, t);
    if (e) out.push(e);
  }
  return out;
}

export interface VaiInput {
  ten: string;
  mau: string;
  loai: 'VAI' | 'DA';
  coChieu: boolean;
  khoMacDinhCm: number;
  donGia: number;
  haoHutPct: number;
  duPhongCm: number;
}

/** FR-VAI: tên bắt buộc, khổ > 0, đơn giá ≥ 0 (nguyên đồng), hao hụt 0–100, dự phòng ≥ 0. */
export function kiemTraVai(v: VaiInput): string[] {
  const loi: string[] = [];
  if (v.ten.trim() === '') loi.push('Tên vải không được để trống');
  const kho = kiemTraSoDuong(v.khoMacDinhCm, 'Khổ vải');
  if (kho) loi.push(kho);
  if (!Number.isInteger(v.donGia) || v.donGia < 0) loi.push('Đơn giá phải là số nguyên đồng, không âm');
  if (!(v.haoHutPct >= 0 && v.haoHutPct <= 100)) loi.push('Hao hụt phải từ 0 đến 100%');
  if (!(Number.isFinite(v.duPhongCm) && v.duPhongCm >= 0)) loi.push('Dự phòng không được âm');
  return loi;
}

/** Dữ liệu thô từ form vải (chuỗi người dùng gõ). */
export interface FormVai {
  ten: string;
  mau: string;
  loai: 'VAI' | 'DA';
  coChieu: boolean;
  kho: string;
  donGia: string;
  haoHut: string;
  duPhong: string;
}

export type LoiFormVai = Partial<Record<'ten' | 'kho' | 'donGia' | 'haoHut' | 'duPhong', string>>;

/** Phân tích form vải: trả lỗi theo từng ô, hoặc giá trị hợp lệ. */
export function phanTichFormVai(f: FormVai): { loi: LoiFormVai; giaTri: VaiInput | null } {
  const loi: LoiFormVai = {};
  const so = (s: string) => parseVietnameseDecimal(s);
  if (f.ten.trim() === '') loi.ten = 'Nhập tên vải';

  const kho = so(f.kho);
  if (kho === null) loi.kho = 'Nhập khổ vải (cm)';
  else if (kho <= 0) loi.kho = 'Khổ vải phải lớn hơn 0';

  const gia = so(f.donGia);
  if (gia === null) loi.donGia = 'Nhập đơn giá (đ/m)';
  else if (gia < 0) loi.donGia = 'Đơn giá không được âm';
  else if (!Number.isInteger(gia)) loi.donGia = 'Đơn giá phải là số nguyên đồng';

  const hao = so(f.haoHut);
  if (hao === null) loi.haoHut = 'Nhập hao hụt (%)';
  else if (hao < 0 || hao > 100) loi.haoHut = 'Hao hụt phải từ 0 đến 100';

  const dp = so(f.duPhong);
  if (dp === null) loi.duPhong = 'Nhập dự phòng (cm), nhập 0 nếu không có';
  else if (dp < 0) loi.duPhong = 'Dự phòng không được âm';

  if (Object.keys(loi).length > 0) return { loi, giaTri: null };
  return {
    loi,
    giaTri: {
      ten: f.ten.trim(),
      mau: f.mau.trim(),
      loai: f.loai,
      coChieu: f.coChieu,
      khoMacDinhCm: kho as number,
      donGia: gia as number,
      haoHutPct: hao as number,
      duPhongCm: dp as number,
    },
  };
}

/** Suy ra D, E từ 4 cạnh (BR-04). */
export function suyRaDE(h: HangMucL): { d: number; e: number } {
  return { d: h.a - h.f, e: h.b - h.c };
}

export function kiemTraHangMuc(h: HangMuc): string[] {
  const loi: string[] = [];
  if (!Number.isInteger(h.soLuong) || h.soLuong < 1) loi.push('Số lượng phải là số nguyên ≥ 1');

  if (h.loai === 'HOP') {
    loi.push(...gom([h.dai, 'Dài'], [h.rong, 'Rộng'], [h.cao, 'Cao']));
  } else if (h.loai === 'GOI') {
    loi.push(...gom([h.dai, 'Dài'], [h.rong, 'Rộng']));
  } else {
    const co = gom([h.a, 'A'], [h.b, 'B'], [h.c, 'C'], [h.f, 'F'], [h.cao, 'Chiều cao']);
    loi.push(...co);
    if (co.length > 0) return loi;

    if (h.nhapDu6Canh) {
      const d = h.d ?? NaN;
      const e = h.e ?? NaN;
      loi.push(...gom([d, 'D'], [e, 'E']));
      if (Number.isFinite(d) && !(Math.abs(h.a - (h.f + d)) < EPS)) loi.push('A phải bằng F + D');
      if (Number.isFinite(e) && !(Math.abs(h.b - (h.c + e)) < EPS)) loi.push('B phải bằng C + E');
    } else {
      if (!(h.f < h.a)) loi.push('F phải nhỏ hơn A');
      if (!(h.c < h.b)) loi.push('C phải nhỏ hơn B');
    }
  }
  return loi;
}
