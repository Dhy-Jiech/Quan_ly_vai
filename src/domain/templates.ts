/** Mẫu bộ (FR-HM-01) và phiếu Zalo (FR-PHIEU-01). */
import { buildZaloSlip } from './formatters';
import type { LoaiHangMuc } from './types';

export { buildZaloSlip };

/** Mã mẫu bộ: BO_GOC ("Bộ góc") và BO_ROI ("Bộ rời"). */
export type MaMau = 'BO_GOC' | 'BO_ROI';

/** Quy tắc tự động gợi ý chiều dài = chiều dài hạng mục nguồn chia cho `chia`. */
export interface GoiYChieuDai {
  nguonTen: string;
  chia: number;
}

/** Hạng mục chưa có kích thước; người dùng nhập sau. */
export interface MauHangMuc {
  loai: LoaiHangMuc;
  ten: string;
  soLuong: number;
  /** Chiều dài tựa góc bộ góc gợi ý bằng cạnh F của Góc L (sửa được). */
  goiYDaiBangCanhF?: boolean;
  /** Chiều dài gợi ý bằng chiều dài hạng mục nguồn chia N (sửa được). */
  goiYDaiTheo?: GoiYChieuDai;
}

export const TEN_MAU: Record<MaMau, string> = {
  BO_GOC: 'Bộ góc',
  BO_ROI: 'Bộ rời',
};

export const MO_TA_MAU: Record<MaMau, string> = {
  BO_GOC: 'Bộ góc (Góc L + Văng chữ nhật + Tựa góc + Tựa văng ×3 + Đôn + Gối ×4). Tựa góc gợi ý theo cạnh F, tựa văng gợi ý bằng dài văng chia 3.',
  BO_ROI: 'Bộ rời (Văng ngắn ×2 + Văng dài ×3 + Tựa dài ×3 + Tựa ngắn ×2 + Đôn + Gối ×5).',
};

export const MAU_BO: Record<MaMau, readonly MauHangMuc[]> = {
  BO_GOC: [
    { loai: 'L', ten: 'Góc L', soLuong: 1 },
    { loai: 'HOP', ten: 'Văng chữ nhật', soLuong: 3 },
    { loai: 'HOP', ten: 'Tựa góc', soLuong: 1, goiYDaiBangCanhF: true },
    { loai: 'HOP', ten: 'Tựa văng', soLuong: 3, goiYDaiTheo: { nguonTen: 'Văng chữ nhật', chia: 1 } },
    { loai: 'HOP', ten: 'Đôn', soLuong: 1 },
    { loai: 'GOI', ten: 'Gối', soLuong: 4 },
  ],
  BO_ROI: [
    { loai: 'HOP', ten: 'Văng chữ nhật ngắn', soLuong: 2 },
    { loai: 'HOP', ten: 'Văng chữ nhật dài', soLuong: 3 },
    { loai: 'HOP', ten: 'Tựa dài', soLuong: 3, goiYDaiTheo: { nguonTen: 'Văng chữ nhật dài', chia: 1 } },
    { loai: 'HOP', ten: 'Tựa ngắn', soLuong: 2, goiYDaiTheo: { nguonTen: 'Văng chữ nhật ngắn', chia: 1 } },
    { loai: 'HOP', ten: 'Đôn', soLuong: 1 },
    { loai: 'GOI', ten: 'Gối', soLuong: 5 },
  ],
};

/** Tính chiều dài gợi ý làm tròn 1 chữ số thập phân (cm). */
export function tinhGoiYChieuDai(chieuDaiNguon: number, chia: number): number {
  return Math.round((chieuDaiNguon / chia) * 10) / 10;
}

/** Trả bản sao để người dùng sửa tự do mà không đụng hằng số mẫu. */
export function taoTuMau(ma: MaMau): MauHangMuc[] {
  return MAU_BO[ma].map((m) => ({
    ...m,
    goiYDaiTheo: m.goiYDaiTheo ? { ...m.goiYDaiTheo } : undefined,
  }));
}
