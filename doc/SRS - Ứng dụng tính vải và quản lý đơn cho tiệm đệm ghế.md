# SRS - Ứng dụng tính vải và quản lý đơn cho tiệm đệm ghế

Đặc tả yêu cầu phần mềm (Software Requirements Specification)

Phiên bản 0.1 · Ngày 30/11/2026 · Dựa trên URD v0.1 · Trạng thái: bản nháp chờ duyệt

## 1. Giới thiệu

### 1.1 Mục đích

Tài liệu đặc tả chi tiết yêu cầu chức năng, quy tắc tính toán, dữ liệu và yêu cầu phi chức năng của ứng dụng, làm cơ sở thiết kế, lập trình và kiểm thử.

### 1.2 Phạm vi

Xem mục 1.2 và 1.3 của URD. Phiên bản đầu gồm: danh mục vải, khách hàng, đơn hàng, hạng mục, tính vải, so sánh khổ, lịch sử tính, phiếu sao chép Zalo, sao lưu và phục hồi. Bản vẽ xếp mảnh để giai đoạn 2.

### 1.3 Quy ước

- Đơn vị chiều dài: cm. Diện tích: cm² (hiển thị thêm m²). Số mét vải: m, hiển thị dấu phẩy thập phân (ví dụ 4,6 m).
- Mã yêu cầu: FR-xxx (chức năng), NFR-xx (phi chức năng), BR-xx (quy tắc nghiệp vụ, xem URD), TC-xx (ca kiểm thử).

## 2. Mô tả tổng quan

### 2.1 Môi trường và công nghệ

- Nền tảng: Android, React Native + Expo.
- Lưu trữ: SQLite cục bộ (expo-sqlite), không cần mạng.
- Sao chép phiếu: expo-clipboard. Sao lưu: chia sẻ file qua hộp thoại chia sẻ của hệ điều hành; nhập bằng bộ chọn file.

### 2.2 Kiến trúc phân lớp

1. Lớp giao diện (màn hình, biểu mẫu).
2. Lớp nghiệp vụ tính toán: module thuần, không phụ thuộc giao diện hay cơ sở dữ liệu, có kiểm thử đơn vị đối chiếu các ca TC mục 4.9.
3. Lớp dữ liệu (repository SQLite, sao lưu/phục hồi).

### 2.3 Người dùng

Chủ tiệm, dùng chung một ứng dụng, chưa đăng nhập.

### 2.4 Giả định và ràng buộc

- Mỗi máy giữ dữ liệu riêng; chuyển dữ liệu giữa các máy bằng file sao lưu.
- Một đơn dùng một loại vải. Gối khác chất liệu rất hiếm: xử lý bằng cách tạo đơn riêng và ghi chú.
- Vát cong nhập như hình chữ nhật (BR-06).
- Khổ vải thay đổi theo lô nên được nhập ở từng đơn.

## 3. Yêu cầu chức năng

### 3.1 Danh mục vải/da

| Mã | Yêu cầu | Ưu tiên |
| --- | --- | --- |
| FR-VAI-01 | Thêm vải/da với các trường: tên (bắt buộc), màu, loại (vải hoặc da), có chiều/không chiều, khổ mặc định (cm, > 0), đơn giá (đồng/m, ≥ 0), hao hụt mặc định (%, 0-100), dự phòng mặc định (cm, ≥ 0). | Bắt buộc |
| FR-VAI-02 | Sửa thông tin vải. Việc sửa không làm đổi kết quả các lần tính đã lưu (lịch sử lưu bản chụp). | Bắt buộc |
| FR-VAI-03 | Vải đã dùng trong đơn chỉ được ẩn, không xóa; vải chưa dùng được xóa sau khi xác nhận. | Bắt buộc |
| FR-VAI-04 | Danh sách vải có tìm kiếm theo tên và màu. | Bắt buộc |

### 3.2 Khách hàng

| Mã | Yêu cầu | Ưu tiên |
| --- | --- | --- |
| FR-KH-01 | Thêm khách hàng với tên (bắt buộc). | Bắt buộc |
| FR-KH-02 | Sửa tên; chỉ xóa khách chưa có đơn. | Bắt buộc |
| FR-KH-03 | Tìm khách theo tên. | Bắt buộc |
| FR-KH-04 | Thêm nhanh khách mới ngay trên màn hình tạo đơn. | Nên có |

### 3.3 Đơn hàng

| Mã | Yêu cầu | Ưu tiên |
| --- | --- | --- |
| FR-DON-01 | Tạo đơn: chọn khách, chọn vải, nhập khổ lô (mặc định lấy từ vải, sửa được), k, hao hụt và dự phòng (mặc định lấy từ vải, sửa được), ghi chú. | Bắt buộc |
| FR-DON-02 | Sửa thông tin đơn. Đổi vải, khổ, k, hao hụt hoặc dự phòng thì tính lại ngay. | Bắt buộc |
| FR-DON-03 | Xóa đơn sau khi xác nhận; xóa luôn hạng mục và lịch sử tính của đơn. | Bắt buộc |
| FR-DON-04 | Danh sách đơn, mới nhất trước; hiển thị tên khách, vải, số mét cần mua, trạng thái; lọc theo trạng thái; tìm theo tên khách. | Bắt buộc |
| FR-DON-05 | Trạng thái đơn: Chưa cắt (mặc định) và Đã cắt; đổi qua lại bằng một thao tác, có thể thực hiện ngay trên danh sách. | Bắt buộc |

### 3.4 Hạng mục

| Mã | Yêu cầu | Ưu tiên |
| --- | --- | --- |
| FR-HM-01 | Thêm hạng mục theo mẫu. Bộ liền = Văng L + Văng chữ nhật dài + Tựa + Đôn + Gối. Bộ rời = Văng chữ nhật ngắn (chia 2) + Văng chữ nhật dài (chia 3) + Tựa + Đôn + Gối, trong đó văng dài chia thành 3 đệm và văng ngắn chia thành 2 đệm. Mẫu chỉ tạo danh sách hạng mục chưa có kích thước, người dùng bật/tắt tựa, gối và sửa tự do. | Bắt buộc |
| FR-HM-02 | Thêm hạng mục lẻ: Văng chữ nhật, Văng L, Đôn, Tựa, Hộp đệm, Gối (đáp ứng khách đặt thêm). | Bắt buộc |
| FR-HM-03 | Ba kiểu nhập kích thước. HỘP (văng chữ nhật, đôn, tựa, hộp đệm): dài, rộng, cao. L: các cạnh A, B, C, F và chiều cao; D và E tự suy ra (D = A − F, E = B − C), có thể mở chế độ nhập đủ 6 cạnh để đối chiếu số đo. GỐI: dài, rộng của vải cắt. | Bắt buộc |
| FR-HM-04 | Mỗi hạng mục có tên hiển thị sửa được, số lượng nguyên ≥ 1 (mặc định 1). | Bắt buộc |
| FR-HM-05 | Sửa, xóa, nhân bản hạng mục; sắp xếp thứ tự. | Nên có |
| FR-HM-06 | Hình minh họa hình chữ L có gắn nhãn A, B, C, D, E, F trên màn hình nhập để thợ đo đúng cạnh. Gợi ý chiều dài tựa của bộ liền bằng cạnh F, sửa được. | Nên có |

### 3.5 Tính vải

| Mã | Yêu cầu | Ưu tiên |
| --- | --- | --- |
| FR-TINH-01 | Tính diện tích từng hạng mục, tổng diện tích, số mét thô, số mét cần mua và thành tiền vật tư theo mục 4. | Bắt buộc |
| FR-TINH-02 | Kết quả tự cập nhật khi dữ liệu thay đổi, hiển thị diện tích cm² và m², số mét thô (4 chữ số thập phân), số mét cần mua (làm tròn lên 0,1 m). | Bắt buộc |
| FR-TINH-03 | Kiểm tra số đo: mọi số > 0; với L phải có F < A, C < B; khi nhập đủ 6 cạnh phải thỏa A = F + D và B = C + E, sai thì báo lỗi và không tính hạng mục đó. | Bắt buộc |
| FR-TINH-04 | Cảnh báo (không chặn) khi có mảnh mà cạnh nhỏ nhất vẫn lớn hơn khổ (cần ghép hoặc đổi khổ). Hiển thị tên mảnh vi phạm. | Nên có |
| FR-TINH-05 | So sánh khổ: nhập 2 đến 5 khổ, ứng dụng tính số mét cần mua cho từng khổ, đánh dấu khổ cần ít mét nhất. | Nên có |
| FR-TINH-06 | Hiển thị chi tiết diện tích từng hạng mục và từng mặt (trên, dưới, các mặt bên). | Nên có |

### 3.6 Lịch sử các lần tính

| Mã | Yêu cầu | Ưu tiên |
| --- | --- | --- |
| FR-LS-01 | Khi bấm Lưu lần tính, ghi một bản chụp gồm: thời điểm, tên và màu vải, đơn giá, khổ, k, hao hụt, dự phòng, danh sách hạng mục và kích thước, tổng diện tích, số mét thô, số mét cần mua, thành tiền. | Bắt buộc |
| FR-LS-02 | Xem danh sách lần tính theo đơn và toàn bộ theo thời gian; mở xem chi tiết. | Bắt buộc |
| FR-LS-03 | Chức năng Dùng lại: nạp dữ liệu của một lần tính vào đơn để sửa và tính lại. Bản chụp cũ không bị sửa. | Nên có |

### 3.7 Phiếu gửi Zalo

| Mã | Yêu cầu | Ưu tiên |
| --- | --- | --- |
| FR-PHIEU-01 | Tạo nội dung phiếu gồm đúng hai dòng: Vải: {tên}, màu {màu} và Cần mua: {số mét} m (dấu phẩy thập phân, ví dụ Cần mua: 4,6 m). | Bắt buộc |
| FR-PHIEU-02 | Nút Sao chép đưa nội dung vào clipboard và hiện thông báo; người dùng tự dán vào Zalo. | Bắt buộc |

### 3.8 Sao lưu và phục hồi

| Mã | Yêu cầu | Ưu tiên |
| --- | --- | --- |
| FR-SL-01 | Xuất toàn bộ dữ liệu ra một file (JSON có số phiên bản lược đồ và thời điểm xuất) và chia sẻ bằng hộp thoại chia sẻ của hệ điều hành. | Bắt buộc |
| FR-SL-02 | Nhập file sao lưu: kiểm tra định dạng và phiên bản, hiển thị tóm tắt (số đơn, số vải, số khách), xác nhận, rồi thay toàn bộ dữ liệu trong một giao dịch. Lỗi thì giữ nguyên dữ liệu cũ. | Bắt buộc |
| FR-SL-03 | Hiển thị ngày sao lưu gần nhất trong màn hình cài đặt. | Nên có |

## 4. Đặc tả tính toán

### 4.1 Ký hiệu

k: phần khớp nối (cm). Một đại lượng x sau khi thêm viết là x' = x + k. hao: hao hụt (tỷ lệ, 5% = 0,05). dp: dự phòng (cm). K: khổ vải (cm).

### 4.2 Hộp chữ nhật (dài a, rộng b, cao c)

- a' = a + k, b' = b + k, c' = c + k.
- Diện tích = 2 × (a'×b' + a'×c' + b'×c'), gồm: mặt trên + mặt dưới = 2 × a'×b', các mặt bên = 2 × (a'×c' + b'×c').
- Nhân với số lượng.

### 4.3 Văng L (A, B, C, F, cao h)

- D = A − F; E = B − C. Phải có D > 0, E > 0.
- A' = A + k, B' = B + k, h' = h + k. D và E giữ nguyên (phần thêm bù trừ ở góc lõm).
- Mặt trên S = A'×B' − D×E; mặt dưới bằng mặt trên.
- Mặt bên gồm 6 mảnh chữ nhật cao h', rộng lần lượt A', C + k, D, E, F + k, B'. Tổng chu vi = 2 × (A' + B').
- Diện tích = 2 × S + 2 × (A' + B') × h'.
- Mặt trên và mặt dưới cắt thành miếng liền hình chữ L (BR-12).

### 4.4 Gối (dài a, rộng b là kích thước vải cắt)

Diện tích mỗi gối = 2 × a × b, không cộng k. Nhân với số lượng.

### 4.5 Tổng hợp

- Tổng diện tích St (cm²) = tổng diện tích các hạng mục (đã nhân số lượng).
- Số mét thô = St ÷ K ÷ 100 (m).
- Số mét sau hao hụt = số mét thô × (1 + hao) + dp ÷ 100.
- Số mét cần mua = làm tròn lên bội của 0,1 m của số mét sau hao hụt.
- Thành tiền vật tư = số mét cần mua × đơn giá, làm tròn đến đồng.

### 4.6 Làm tròn

Làm tròn lên 0,1 m bằng công thức ceil(x × 10 − 1e-9) ÷ 10 để tránh lỗi số thực (ví dụ đúng 2,3 m không thành 2,4 m).

### 4.7 Kiểm tra mảnh so với khổ

Mỗi mảnh có hai cạnh (w, h). Mảnh được coi là vượt khổ nếu min(w, h) > K. Vải có chiều: mảnh xếp theo chiều dọc cuộn; vải không chiều: được xoay (BR-10). Mặt trên/dưới của L kiểm tra theo kích thước bao A' × B'.

### 4.8 So sánh khổ

Với từng khổ Ki do người dùng nhập, tính số mét cần mua theo 4.5; đánh dấu khổ có kết quả nhỏ nhất; nếu bằng nhau ưu tiên khổ nhỏ hơn.

### 4.9 Ca kiểm thử đối chiếu

| Mã | Dữ liệu vào | Kết quả mong đợi |
| --- | --- | --- |
| TC-01 | Hộp 180×60×15, k = 2, K = 145, hao 0%, dp 0 | a'b'c' = 182, 62, 17; diện tích 30.864 cm² (3,0864 m²); số mét thô 2,1286; cần mua 2,2 m; với đơn giá 120.000 đ/m thành tiền 264.000 đ |
| TC-02 | Như TC-01, hao 5% | 2,1286 × 1,05 = 2,2350; cần mua 2,3 m |
| TC-03 | Văng L: A = 250, B = 200, C = 60, F = 60, cao 15, k = 2, K = 145, hao 0% | D = 190, E = 140; mặt trên 24.304 cm²; mặt bên 15.436 cm²; tổng 64.044 cm²; số mét thô 4,4168; cần mua 4,5 m; có cảnh báo mảnh 252 × 202 vượt khổ 145 |
| TC-04 | Gối 50×40, số lượng 2, K = 145, hao 0% | 8.000 cm²; số mét thô 0,5517; cần mua 0,6 m |
| TC-05 | Văng 180×60×15 + 2 gối 50×40, k = 2, K = 145, hao 5% | Tổng 38.864 cm²; số mét thô 2,6803; sau hao 2,8143; cần mua 2,9 m |
| TC-06 | Nhập đủ 6 cạnh L: A = 250, F = 60, D = 180 | Báo lỗi A phải bằng F + D, không tính hạng mục |
| TC-07 | Nhập 4 cạnh L với F ≥ A | Báo lỗi F phải nhỏ hơn A |
| TC-08 | Tổng 33.350 cm², K = 145, hao 0%, dp 0 | Số mét thô đúng 2,3; cần mua 2,3 m (không thành 2,4) |
| TC-09 | Như TC-01, dp 10 cm, hao 0% | 2,1286 + 0,1 = 2,2286; cần mua 2,3 m |
| TC-10 | So sánh khổ với diện tích TC-01 (30.864 cm²), K = 140, 145, 150 | 2,3 m; 2,2 m; 2,1 m; khổ 150 được đánh dấu tốt nhất |

## 5. Mô hình dữ liệu (SQLite)

### 5.1 Các bảng

| Bảng | Cột chính |
| --- | --- |
| vai | id (PK), ten, mau, loai (VAI hoặc DA), co\_chieu (0/1), kho\_mac\_dinh\_cm, don\_gia (số nguyên, đồng/m), hao\_hut\_pct, du\_phong\_cm, an (0/1), tao\_luc, sua\_luc |
| khach\_hang | id (PK), ten, tao\_luc |
| don\_hang | id (PK), khach\_hang\_id (FK), vai\_id (FK), kho\_cm, k\_cm, hao\_hut\_pct, du\_phong\_cm, trang\_thai (CHUA\_CAT hoặc DA\_CAT), ghi\_chu, tao\_luc, sua\_luc |
| hang\_muc | id (PK), don\_hang\_id (FK), loai (HOP, L, GOI), ten, so\_luong, dai, rong, cao, l\_a, l\_b, l\_c, l\_f, thu\_tu |
| lan\_tinh | id (PK), don\_hang\_id (FK), tinh\_luc, vai\_ten, vai\_mau, don\_gia, kho\_cm, k\_cm, hao\_hut\_pct, du\_phong\_cm, tong\_dien\_tich\_cm2, met\_tho, met\_can\_mua, thanh\_tien, chi\_tiet\_json |

### 5.2 Quan hệ

- khach\_hang 1 – n don\_hang.
- vai 1 – n don\_hang.
- don\_hang 1 – n hang\_muc, 1 – n lan\_tinh.

### 5.3 Ghi chú

- Chiều dài lưu số thực (cm, 1 chữ số thập phân), tiền lưu số nguyên đồng.
- Chỉ mục: don\_hang(trang\_thai, tao\_luc), lan\_tinh(don\_hang\_id, tinh\_luc), khach\_hang(ten).
- Ràng buộc khóa ngoại bật; lưu đơn và hạng mục trong cùng một giao dịch.
- Cột phiên bản lược đồ (PRAGMA user\_version) để di chuyển dữ liệu khi nâng cấp.
- File sao lưu JSON chứa toàn bộ các bảng trên cùng số phiên bản lược đồ.

## 6. Giao diện

### 6.1 Danh sách màn hình

| Màn hình | Nội dung |
| --- | --- |
| Danh sách đơn (trang chủ) | Đơn, lọc trạng thái, tìm theo tên khách, đổi trạng thái nhanh |
| Tạo/sửa đơn | Khách, vải, khổ, k, hao hụt, dự phòng, ghi chú |
| Hạng mục | Chọn mẫu bộ hoặc thêm lẻ; biểu mẫu theo loại HỘP, L, GỐI |
| Kết quả tính | Diện tích, số mét, thành tiền, cảnh báo, so sánh khổ, nút Lưu lần tính và Sao chép phiếu |
| Lịch sử tính | Danh sách và chi tiết các lần tính |
| Danh mục vải | Danh sách, thêm, sửa, ẩn |
| Khách hàng | Danh sách, thêm, sửa |
| Sao lưu | Xuất, nhập, ngày sao lưu gần nhất |

### 6.2 Nguyên tắc

- Điều hướng bằng thanh tab: Đơn, Vải, Khách, Lịch sử, Cài đặt.
- Nút lớn, chữ từ 16sp trở lên, bàn phím số; chấp nhận cả dấu phẩy và dấu chấm khi nhập số thập phân.
- Hiển thị số mét bằng dấu phẩy thập phân.

## 7. Yêu cầu phi chức năng

| Mã | Yêu cầu |
| --- | --- |
| NFR-01 | Hoạt động hoàn toàn offline. |
| NFR-02 | Tính toán dưới 200 ms với đơn tối đa 30 hạng mục; mở danh sách 1.000 đơn dưới 1 giây. |
| NFR-03 | Kết quả tính khớp chính xác các ca TC mục 4.9; xử lý sai số số thực khi làm tròn. |
| NFR-04 | Toàn vẹn dữ liệu: ghi theo giao dịch, xác nhận trước khi xóa hoặc nhập đè. |
| NFR-05 | Giao diện tiếng Việt, dùng được một tay ngoài hiện trường. |
| NFR-06 | Module tính toán tách riêng, có kiểm thử đơn vị đối chiếu TC-01 đến TC-10. |
| NFR-07 | Có cơ chế nâng cấp lược đồ cơ sở dữ liệu không mất dữ liệu cũ. |
| NFR-08 | Chạy trên các phiên bản Android mà Expo SDK đang dùng hỗ trợ. |

## 8. Truy vết URD sang SRS

| URD | SRS |
| --- | --- |
| UR-01 | FR-VAI-01 đến FR-VAI-04 |
| UR-02 | FR-KH-01 đến FR-KH-04 |
| UR-03 | FR-DON-01, FR-DON-02 |
| UR-04 | FR-HM-01, FR-HM-02, FR-HM-04, FR-HM-05 |
| UR-05 | FR-HM-03, FR-HM-06 |
| UR-06 | FR-TINH-01, FR-TINH-02 |
| UR-07 | FR-TINH-06 |
| UR-08 | FR-TINH-03, FR-TINH-04 |
| UR-09 | FR-TINH-05 |
| UR-10 | FR-LS-01 đến FR-LS-03 |
| UR-11 | FR-DON-04, FR-DON-05 |
| UR-12 | FR-TINH-01 |
| UR-13 | FR-PHIEU-01, FR-PHIEU-02 |
| UR-14 | FR-SL-01 đến FR-SL-03 |
| UR-15 | NFR-01, NFR-02, NFR-05 |
| UR-16 | Giai đoạn 2, chưa đặc tả |

## 9. Sơ đồ hoạt động

Các sơ đồ hoạt động mô tả luồng xử lý của những chức năng chính.

### 9.1 Tạo đơn và nhập hạng mục (UC-03, UC-04)

&#91;embedded content: tạo đơn · 7 bước, 2 điểm rẽ nhánh\]

Người dùng chọn hoặc thêm nhanh khách, chọn vải, nhập khổ, k và kích thước từng hạng mục; chỉ khi mọi số đo hợp lệ (FR-TINH-03) đơn mới được lưu với trạng thái Chưa cắt.

### 9.2 Tính diện tích và số mét vải (UC-05)

&#91;embedded content: tính vải · 3 công thức, 1 vòng lặp\]

Mỗi hạng mục dùng công thức theo loại (mục 4.2 đến 4.4); kết quả cộng vào một tổng rồi mới chia khổ, cộng hao hụt, dự phòng và làm tròn lên 0,1 m. Cảnh báo mảnh vượt khổ không chặn việc hiển thị kết quả.

### 9.3 Từ kết quả tính đến khi cắt vải (UC-06 đến UC-09)

&#91;embedded content: lưu, gửi phiếu, cắt · 1 điểm rẽ nhánh\]

Số mét được lưu thành bản chụp lịch sử trước khi sao chép phiếu gửi đi; thợ cắt đánh dấu Đã cắt sau khi cắt xong.

### 9.4 Sao lưu và phục hồi dữ liệu (UC-10)

&#91;embedded content: sao lưu và phục hồi · 2 luồng, 2 điểm rẽ nhánh\]

Sao lưu chỉ đọc dữ liệu; phục hồi chỉ ghi đè sau khi file hợp lệ và người dùng xác nhận. Ở mọi nhánh thất bại, dữ liệu hiện tại giữ nguyên.
