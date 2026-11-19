# Bảng phủ ca GT9: bài chỉ có ảnh thành tin S03

Đếm ngày 19/11/2026 trên DB máy thu, chỉ đọc, bằng `probes/phu-ca.mjs`. Nhãn đọc gộp `dg3-s03-v3` có từ 08/11.

**Đơn vị** là một tin theo khoá gom hiện hành: chính hàm `repostKey` của transform, người đăng là người của bài sớm nhất cùng nhãn. Mỗi đơn vị tính một lần ở ngày đầu tiên xuất hiện.
**Bài** là số bài chỉ có ảnh mang đơn vị đó, gồm bài nhận nhãn qua băm tệp.

## Số tin mới theo ngày

| Ngày VN | Tin mới (U2) | Trùng tin chữ | Nhiều căn | Bị chặn | ĐT2 đo |
|---|---:|---:|---:|---:|---:|
| 12/11 | 84 | 40 | 7 | 16 | 112 |
| 13/11 | 2 | 1 | 0 | 0 | 2 |
| 14/11 | 24 | 13 | 1 | 7 | 32 |
| 15/11 | 71 | 18 | 2 | 13 | 72 |
| 16/11 | 83 | 23 | 1 | 18 | 92 |
| 17/11 | 83 | 31 | 1 | 22 | 96 |
| 18/11 | 77 | 16 | 2 | 39 | 83 |
| **Toàn bộ nhãn hiện có** | **813** | **363** | **29** | **177** | |

Ngày thu bình thường (15–18/11) ra **71–83 tin mới theo khoá gom hiện hành**. ĐT2 đo 72–96 vì đếm theo tệp ảnh và chưa có bộ chặn giá. Ngưỡng nghiệm thu: **60–95 tin mỗi ngày**, chạy lại bằng lệnh `DATABASE_URL=… node _acceptance/bai-anh-thanh-tin-s03/probes/phu-ca.mjs` từ thư mục `pipeline`. Khoá gom sắp đổi ở hàng GT5 và GT10 nên ngưỡng này chỉ đúng với khoá hiện hành.

## Đọc mẫu hai bộ chặn giá

Đọc toàn bộ 57 đơn vị bị hai bộ chặn bản đầu giữ lại, dựa trên trích dẫn của model, chưa mở ảnh gốc:

| Bộ chặn bản đầu | Đơn vị | Chặn đúng | Chặn nhầm | Sửa |
|---|---:|---:|---:|---|
| Nghi bảng tính giá | 52 | 41 | 11 | Chỉ chặn giá lẻ tới từng đồng. Bỏ luật theo chữ VAT, KPBT vì giá tròn «9,92 tỷ chưa gồm VAT» là giá chào thật |
| Nghi số tiền giảm | 5 | 2 | 3 | Không chặn «cắt lỗ» vì giá căn vẫn đúng, chỉ chặn «cắt hẳn 1,7 tỉ» |
| **Cộng** | **57** | **43** | **14** | Bộ chặn mới giữ đúng 43 đơn vị đã xác định là chặn đúng |

## Phủ ca

Hàng dưới đếm bài tin rao có nhãn; một đơn vị có thể mang nhiều bài nên cột đơn vị của các chiều khác nhau không cộng được với nhau.

| Chiều | Giá trị | Đơn vị | Bài | Xử lý | Ai đọc đầu ra phía sau |
|---|---|---:|---:|---|---|
| Ý định | Tin rao | 1.382 | 15.439 | Xét tiếp | Bước gom |
| Ý định | Không phải tin | 83 | 2.878 | Không thành tin | Không ai |
| Ý định | Yêu cầu | 12 | 21 | Ngoài phạm vi, vì Yêu cầu có đường riêng | Không ai |
| Đủ điều kiện | Nhận | 1.205 | 14.489 | Xét trùng rồi vào bước gom | Gom, đóng dấu địa chỉ, định vị, giá tốt |
| Đủ điều kiện | Thiếu loại tin | 76 | 369 | Chặn, ghi lý do | Sổ dấu vết |
| Đủ điều kiện | Thiếu giá | 51 | 137 | Chặn, ghi lý do | Sổ dấu vết |
| Đủ điều kiện | Nghi bảng tính giá | 41 | 90 | Chặn, ghi lý do | Sổ dấu vết |
| Đủ điều kiện | Nghi số tiền giảm | 2 | 3 | Chặn, ghi lý do | Sổ dấu vết |
| Đủ điều kiện | Tệp mang nhãn khác nhau | 24 | 351 | Chặn, ghi lý do | Sổ dấu vết |
| Số căn | Một căn | | 15.340 | Nhận | Bước gom |
| Số căn | Nhiều căn | 29 | 104 | Ngoài phạm vi, vì tách bài rổ hàng là hàng khác | Sổ dấu vết |
| Trùng | Đã có tin chữ của cùng người hoặc SĐT | 363 | 4.055 | Không sinh tin mới | Tin chữ giữ nguyên |
| Trùng | Chưa có tin trùng | 813 | | Sinh tin mới | Gom, định vị, giá tốt, đồng bộ |
| Vai bài | Bài đại diện mang nhãn | | 3.380 | Dùng nhãn của chính bài | Sổ dấu vết |
| Vai bài | Bài cùng tệp, nhận nhãn qua băm | | 12.064 | Dùng chung nhãn, không sinh tin thêm | Sổ dấu vết |
| Giá đọc từ | Ảnh | | 10.278 | Nhận | Giá tốt |
| Giá đọc từ | Chữ bài do model dẫn | | 4.136 | Nhận | Giá tốt |
| Dự án | Có tên dự án trong nhãn | | 15.254 | Đi qua bước gán dự án có sẵn | Định vị, giá tốt |
| Diện tích | Thiếu | | 13.649 | Vẫn nhận, tin thiếu diện tích | Giá tốt so giá tháng theo số phòng |

## Giới hạn của phép đếm

- Phép đếm chưa có phường của bài, nên khoá gom thật có thể gộp khác đôi chút khi đóng dấu địa chỉ nhóm.
- Bảng đọc mẫu dựa trên trích dẫn của model. Độ đúng so với ảnh gốc do AC-11 đo.
- Chưa đo lại độ đúng của tin được nhận. Số 96% (23/24 tin) là mẫu của ĐT2, cỡ mẫu nhỏ.
