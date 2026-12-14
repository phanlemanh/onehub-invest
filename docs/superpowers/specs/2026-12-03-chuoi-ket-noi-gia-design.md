# HT50 + HT57 — dọn chuỗi kết nối giả

## Vấn đề
Trên main có 13 dòng (9 tệp) chứa địa chỉ DB giả dạng `tài khoản@máy`. Bộ quét git-secrets của M5 tưởng là khoá thật và chặn đẩy.
Số 13 do lượt quét trên M5 trả; P3 đọc từng dòng trên cây main 798a7c734: không dòng nào giống khoá thật.

## Cách sửa
| Chỗ | Số dòng | Sửa | Ca giữ nguyên sức |
|---|---|---|---|
| hai probe (`bo-nap-nhan`, `kiem-kho`) | 2 | bỏ phần tài khoản, giữ `127.0.0.1:1` | DB vẫn không nối được |
| `canh-bao-day.test.mjs` | 3 | bỏ phần tài khoản | nhận đúng DATABASE_URL; DB chết vẫn ra WARN `ai_calls` |
| `thuoc-dang-den-invest.test.mjs` | 1 | bỏ phần tài khoản, giữ `127.0.0.1:9` | vẫn thoát 2 |
| `nhan-bai-s03.test.mjs` | 2 | bỏ phần tài khoản | rào DB thử chặn DB chung, cho DB thử |
| `tin-rao-doi-chieu-mot-anh.test.tsx` | 2 | ghép lúc chạy, giá trị cuối không đổi | bảng 5 ô giữ nguyên |
| `sync-cloud-swap-pg.test.mjs` | 1 | ghép lúc chạy, giá trị cuối không đổi | ca mật khẩu lộ vẫn bắt |
| hai kế hoạch cũ ở `docs/superpowers/plans` | 2 | viết lại thành «cổng chết 127.0.0.1» | không phải mã |

Không đổi mã sản phẩm, hook, hay danh sách cho phép. Tệp đã gộp trong lịch sử git giữ nguyên.

## Rào (chọn ở Cổng Phạm vi)
- **Hỏi-1 A (khuyến nghị):** một ca test ở `scripts/chuoi-ket-noi-gia.test.mjs`, chạy sẵn trong CI job `scripts`. Luật: chuỗi `postgres`
  có tài khoản viết thẳng, trước một máy không phải `localhost`, là đỏ. Đo trên main: bắt đúng 13 dòng đã biết, 0 dòng khác.
  Luật không có danh sách tệp được bỏ qua.
- **B:** không thêm test; GS cho M5 quét cây trước mỗi lượt gộp. Đúng mẫu thật nhưng tốn người và chỉ M5 làm được.
- **C:** không rào.

Giới hạn của A: mẫu thật của M5 không có ở đây, luật này học từ 13 dòng. Chuỗi có biến đơn `${TÊN}` ở chỗ mật khẩu (biến dạng `${a.b.c}` vẫn bị bắt), có biến ở cổng,
hoặc có máy `localhost` thì luật bỏ qua (M5 cũng không báo các dòng ấy ở lượt quét). Vì vậy E6 vẫn đòi lượt quét M5.

## Hồ sơ đã ký bị kéo vào
Đo bằng một commit thử sửa cả 9 tệp rồi chạy `pre-merge-check.sh --base origin/main`: đúng hai hồ sơ báo stale.
- `lich-nguon-kho` (T2): lượt ghim gần nhất 9,6 phút.
- `sync-cloud-che-ten-nguon-moi-cot` (T3): lượt ghim gần nhất 104,4 phút.

Cả hai do sửa probe nằm trong thư mục hồ sơ. Bảy tệp còn lại không kéo hồ sơ nào. Một làn ghim chung chiếm s4 khoảng 105–114 phút
(chưa đo làn chung); làm làn này ở khung không có việc khác cần s4.

## Thứ tự
Nhánh chỉ gộp sau khi CG22 được ký (GS): tệp trong `app/tests` là lý do.
Lượt quét M5 do GS cho phiên M5 chạy trên đúng sha trước Cổng Bằng chứng.
