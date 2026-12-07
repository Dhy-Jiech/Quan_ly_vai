# AGENTS.md — Quy tắc phát triển dự án

## 1. Nguồn tham chiếu (Source of Truth)
* Mọi nghiệp vụ, công thức tính, cấu trúc bảng SQLite, giao diện và bộ ca kiểm thử (`TC-01` đến `TC-10`) tuân thủ tuyệt đối theo tài liệu trong thư mục `doc/` `SRS.md` .
* Không tự ý đoán nghiệp vụ hoặc thêm tính năng ngoài phạm vi phiên bản 1 (không đăng nhập, không gọi mạng/cloud, không tính công thợ, không quản lý tồn kho, không làm bản vẽ xếp mảnh).

## 2. Công nghệ bắt buộc
* **Nền tảng:** Android, React Native + Expo, **TypeScript (`strict: true`)**.
* **Hoạt động:** 100% Offline.
* **Thư viện cốt lõi:** `expo-sqlite`, `expo-clipboard`, `expo-file-system`, `expo-sharing`, `expo-document-picker`, Jest (unit test).

## 3. Kiến trúc 3 lớp (Bắt buộc tách biệt)
1. **Lớp nghiệp vụ (`src/domain/`):** Pure TypeScript. Tuyệt đối **không** import React, React Native, Expo hay SQLite. Toàn bộ logic tính vải, validation và tạo phiếu Zalo đặt tại đây.
2. **Lớp dữ liệu (`src/data/`):** Quản lý `expo-sqlite`, repository, backup/restore JSON. Không chứa logic UI.
3. **Lớp giao diện (`app/`, `src/ui/`):** Chỉ hiển thị và điều phối state. **Không** viết công thức tính toán hoặc câu lệnh SQL trực tiếp trong component.

## 4. Quy tắc kỹ thuật quan trọng (Tránh lỗi hay gặp)
* **Chính xác số thực:** Khi làm tròn lên bội $0.1\text{ m}$, bắt buộc dùng `Math.ceil(x * 10 - 1e-9) / 10` để tránh sai số floating-point.
* **Toàn vẹn SQLite:**
  * Luôn bật `PRAGMA foreign_keys = ON;`.
  * Mọi thay đổi schema phải tăng `PRAGMA user_version` và có migration không làm mất dữ liệu cũ.
  * Lưu đơn hàng + hạng mục và thao tác phục hồi (restore) JSON bắt buộc chạy trong **1 SQLite transaction** (lỗi thì rollback).
  * Lịch sử tính (`lan_tinh`) là bản chụp bất biến; không xóa cứng vải/khách đã phát sinh đơn.
* **Nhập/xuất số liệu tiếng Việt:**
  * Ô nhập số dùng bàn phím số và **chấp nhận cả dấu phẩy `,` lẫn dấu chấm `.`**.
  * Hiển thị số mét vải dùng dấu phẩy thập phân (ví dụ: `4,6 m`).
* **UI dùng tại xưởng:** 100% tiếng Việt đúng thuật ngữ URD; hỗ trợ thao tác một tay, chữ tối thiểu $16\text{sp}$, nút bấm tối thiểu $48\text{dp}$; danh sách lớn phải dùng `FlatList` tối ưu.

## 5. Quy trình làm việc của Agent
1. Đọc lại mục tương ứng trong `doc/SRS` trước khi code bất kỳ tính năng nào.
2. Với tính năng lớn, trình bày ngắn gọn kế hoạch (danh sách file cần tạo/sửa) trước khi viết code.
3. Ưu tiên viết và chạy pass $100\%$ unit test (`TC-01` đến `TC-10`) cho lớp `src/domain/` trước khi nối vào UI.
4. Sau mỗi thay đổi, bắt buộc kiểm tra bằng `npx tsc --noEmit` và `npm test`.

## 6. Nguyên tắc bất biến bổ sung (v0.1)
* Ô nhập số dùng `decimal-pad` (component `DecimalInput`), chấp nhận cả `,` và `.`; số mét luôn hiển thị dấu phẩy thập phân (`4,6 m`).
* Chiều dài lưu theo **cm**, diện tích tính theo **cm²** (hiển thị kèm **m²**), tiền lưu số nguyên đồng (`INTEGER`).
* Giao diện 100% tiếng Việt, dùng được một tay: chữ ≥ 16sp, vùng chạm ≥ 48dp (hằng số trong `src/ui/theme.ts`).
* Không tự ý thêm tính năng ngoài phạm vi v0.1: không đăng nhập, không tồn kho cuộn, không tính công thợ, chưa vẽ sơ đồ xếp mảnh.
* Jest dùng preset `jest-expo`; test lớp data chạy trên `node:sqlite` (`DatabaseSync`) in-memory qua giao diện `SqlExecutor` / `Db`.

