/** Mẫu bộ (FR-HM-01) và phiếu Zalo (FR-PHIEU-01). */
import { formatMeters } from './formatters';
import type { LoaiHangMuc } from './types';

export type MaMau = 'BO_LIEN' | 'BO_ROI';

/** Hạng mục chưa có kích thước; người dùng nhập sau. */
export interface MauHangMuc {
  loai: LoaiHangMuc;
  ten: string;
  soLuong: number;
  /** Gợi ý chiều dài = cạnh F của Văng L (sửa được). */
  goiYDaiBangCanhF?: boolean;
}

export const MAU_BO: Record<MaMau, readonly MauHangMuc[]> = {
  BO_LIEN: [
    { loai: 'L', ten: 'Văng L', soLuong: 1 },
    { loai: 'HOP', ten: 'Văng chữ nhật dài', soLuong: 1 },
    { loai: 'HOP', ten: 'Tựa', soLuong: 1, goiYDaiBangCanhF: true },
    { loai: 'HOP', ten: 'Đôn', soLuong: 1 },
    { loai: 'GOI', ten: 'Gối', soLuong: 1 },
  ],
  BO_ROI: [
    { loai: 'HOP', ten: 'Văng chữ nhật ngắn', soLuong: 2 },
    { loai: 'HOP', ten: 'Văng chữ nhật dài', soLuong: 3 },
    { loai: 'HOP', ten: 'Tựa', soLuong: 1 },
    { loai: 'HOP', ten: 'Đôn', soLuong: 1 },
    { loai: 'GOI', ten: 'Gối', soLuong: 1 },
  ],
};

/** Trả bản sao để người dùng sửa tự do mà không đụng hằng số mẫu. */
export function taoTuMau(ma: MaMau): MauHangMuc[] {
  return MAU_BO[ma].map((m) => ({ ...m }));
}

/** Phiếu đúng hai dòng. */
export function buildZaloSlip(vaiTen: string, vaiMau: string, metCanMua: number): string {
  return `Vải: ${vaiTen}, màu ${vaiMau}\nCần mua: ${formatMeters(metCanMua)}`;
}
