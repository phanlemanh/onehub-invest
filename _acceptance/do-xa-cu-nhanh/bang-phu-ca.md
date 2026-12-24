# HT98 dò xã cũ nhanh hơn — bảng phủ ca

Số đếm từ bản chép DB máy thu trên M5, chụp ngày 25/12; đo bằng `discovery/do.mjs`, kết quả ở `discovery/do-2512.txt`.

## 1. Ai gọi hàm, ai đọc đầu ra

| Nơi | Gọi `matchXaCuCoTienTo`? | Đầu ra đi đâu |
|---|---|---|
| `pipeline/transform-zalo.mjs` `ganPhuongS03` | có, nơi duy nhất trong mã chạy thật | khu vực của bài, rồi khoá gom tin, khu vực của tin, độ tin cậy, thước độ phủ |
| `pipeline/transform-chotot.mjs` (S06) | không, tra thẳng tên phường có cấu trúc | không bị chạm |
| S05, S01 | không | không bị chạm |
| `pipeline/scripts/nap-dvhc-do.mjs` | qua `ganPhuongS03`, chỉ là thước của PX1 | bảng trước sau theo tỉnh |
| `pipeline/lib/dvhc.test.mjs` | có, năm câu kiểm của PX1 AC-8 | giữ nguyên, phải xanh |

`app/`, `agent/`, `data-api/`, `collector/`, `scripts/` không gọi hàm này.

## 2. Ca và số

@@CA@@

## 3. Hồ sơ đã ký

| Hồ sơ | Chạm thế nào | Cách giữ |
|---|---|---|
| PX1 danh bạ phường xã toàn quốc | 8 phép khai tệp `pipeline/lib/dvhc.mjs` | chạy lại ở AC-6, không sửa câu kiểm |
| DV1 nút dự án trỏ xã mới | có nhắc tệp trong chữ, không khai trong phạm vi | không chạm |
| Các hồ sơ khai `pipeline/**` | mọi thay đổi trong pipeline đều chạm | đã gộp từ trước, lưới trước gộp chỉ xét hồ sơ có tệp trong PR |
