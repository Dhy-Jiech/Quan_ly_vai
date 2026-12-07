/** Định dạng số kiểu Việt Nam: dấu phẩy thập phân. */

/** Chấp nhận cả `,` lẫn `.`; trả về null nếu không hợp lệ. */
export function parseVietnameseDecimal(input: string): number | null {
  const s = input.trim().replace(',', '.');
  if (!/^(\d+\.?\d*|\.\d+)$/.test(s)) return null;
  return Number(s);
}

/** Chuẩn hoá để tìm kiếm: bỏ dấu tiếng Việt, đ→d, chữ thường. */
export function boDau(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .toLowerCase();
}

/** Tương thích cũ (UI): NaN nếu không hợp lệ. */
export function parseSoThuc(input: string): number {
  return parseVietnameseDecimal(input) ?? NaN;
}

/** 4.5 -> "4,5 m"; `digits` mặc định 1 (metTho dùng 4). */
export function formatMeters(value: number, digits = 1): string {
  return `${value.toFixed(digits).replace('.', ',')} m`;
}

/** Tương thích cũ (UI). */
export const formatMet = formatMeters;

/** 1500000 -> "1.500.000 đ" */
export function formatTien(dong: number): string {
  const s = Math.round(dong).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${s} đ`;
}

export function formatSo(n: number): string {
  return String(Math.round(n * 100) / 100).replace('.', ',');
}

/** ISO → "30/11/2026 05:53" (giờ địa phương). */
export function formatNgayGio(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const p = (n: number) => String(n).padStart(2, '0');
  return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

/** cm² -> m², ví dụ "1,25 m²" */
export function formatM2(cm2: number): string {
  const text = String(Math.round((cm2 / 10000) * 100) / 100).replace('.', ',');
  return `${text} m²`;
}

/**
 * Phiếu gửi Zalo đúng 2 dòng (không còn trường màu vải):
 *   Vải: {vaiTen}
 *   Cần mua: {metCanMua dạng dấu phẩy} m
 */
export function buildZaloSlip(vaiTen: string, metCanMua: number): string;
export function buildZaloSlip(vaiTen: string, vaiMau: string, metCanMua: number): string;
export function buildZaloSlip(vaiTen: string, arg2: number | string, arg3?: number): string {
  const metCanMua = typeof arg2 === 'number' ? arg2 : (arg3 as number);
  return `Vải: ${vaiTen}\nCần mua: ${formatMeters(metCanMua)}`;
}
