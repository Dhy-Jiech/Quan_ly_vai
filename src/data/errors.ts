/** Lỗi nghiệp vụ ở lớp dữ liệu; `message` là tiếng Việt, hiển thị thẳng cho người dùng. */
export class LoiDuLieu extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'LoiDuLieu';
  }
}

export function thongBaoLoi(err: unknown): string {
  return err instanceof Error ? err.message : 'Đã xảy ra lỗi không xác định';
}

