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

| Ca | Số thật | Kết quả phải ra | Tiêu chí |
|---|---:|---|---|
| Bài S03 đi vào hàm trong một lượt | 351.044 lần gọi | như hàm cũ | AC-1 |
| Chữ bài khác nhau, S03 và S05 | 224.942 | như hàm cũ, mọi thị trường | AC-2 |
| Lần gọi mà chữ bài có tiền tố | 152 (HCMC 64, Hà Nội 30, Đà Nẵng 29, Hải Phòng 29) | như hàm cũ | AC-1 |
| Bài ra xã qua tên cũ ở lượt thật | 0 | như hàm cũ | AC-1; dữ liệu cấy ở AC-3 |
| Cặp bài và thị trường ra xã khi quét rộng | 170 | như hàm cũ | AC-2 |
| Tên xã cũ dùng được | 8.572, nhiều nhất 490 mỗi thị trường | mọi tên ra đúng xã | AC-3 |
| Tên một ký tự («Phường 4») | 30 | null, luật cũ | AC-3 |
| Tên không gọi đích danh, tiền tố dính chữ khác | mọi tên | null | AC-3 |
| Tên này là đầu của tên kia | có, bản «lấy tên ngắn nhất» bị bắt | lấy tên dài | AC-3 |
| Hai tên cùng độ dài, hai xã | có, bản «không nhường» bị bắt | null | AC-3 |
| Tên dính chữ hay số đứng sau | mọi tên | không nhận tên ấy | AC-3 |
| Bài gọi hai hay ba tên | mọi tên ghép với một tên khác cùng thị trường | tên dài nhất trên cả bài; bằng nhau mà khác xã thì null | AC-3 |
| Chữ kiểu đứng sát tên hay tiền tố | mọi tên | như hàm cũ, coi là chữ | AC-3 |
| Danh sách rỗng hay vắng (DB chưa áp danh bạ), chữ rỗng | 0 ở máy thu | null | AC-3, AC-6 |

## 3. Hồ sơ đã ký

| Hồ sơ | Chạm thế nào | Cách giữ |
|---|---|---|
| PX1 danh bạ phường xã toàn quốc | 8 phép khai tệp `pipeline/lib/dvhc.mjs` | AC-6: E1–E4 của PX1 bằng `px1_db`, E7 và E8 bằng `px1_thuan`, E10 bằng `px1_cu` và E9 bằng `px1_do`, mỗi phép chạy trên hai cây (Mạnh duyệt 26/12) |
| DV1 nút dự án trỏ xã mới | có nhắc tệp trong chữ, không khai trong phạm vi | không chạm |
| Các hồ sơ khai `pipeline/**` | mọi thay đổi trong pipeline đều chạm | đã gộp từ trước, lưới trước gộp chỉ xét hồ sơ có tệp trong PR |
