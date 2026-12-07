/** Bộ đệm tạm trong RAM để truyền danh sách hạng mục từ Lịch sử → Tạo đơn mới (không ghi DB trước). */
import type { HangMuc } from '../domain/types';

let reuseHangMuc: HangMuc[] | null = null;

export function setReuseHangMuc(list: HangMuc[]): void {
  reuseHangMuc = list.map((h) => ({ ...h }));
}

export function getReuseHangMuc(): HangMuc[] | null {
  return reuseHangMuc ? reuseHangMuc.map((h) => ({ ...h })) : null;
}

export function clearReuseHangMuc(): void {
  reuseHangMuc = null;
}

