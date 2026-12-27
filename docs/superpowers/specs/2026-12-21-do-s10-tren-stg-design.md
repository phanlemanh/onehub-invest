# FR1 độ tươi S10 đo trên bảng căn — thiết kế

Hồ sơ: `_acceptance/do-s10-tren-stg/`. Hàng FR1 của `docs/plan/lo-trinh.json`. Hạng T2. Vai: nền, miễn «con số trên màn đổi».

## 1. Vấn đề

Câu đo S10 lấy `max(collected_at)` của mọi bản thu S10 trong `airbnb_snapshots`. Bộ nạp ghi dòng `airbnb_snapshots` cho mọi bản thu
S10, kể cả khi không bóc được căn nào vào `stg_s10_stock` (thiếu bộ lọc, lệch khuôn, trang trả rỗng). Lượt thu hỏng kiểu ấy vẫn làm S10
«tươi 0 giờ».

Lúc khai SLO (12/11) S10 chưa có bảng nạp, nên đo ở mức bản thu là đúng. Chú thích trong mã đã hẹn: «Có bảng stg thì siết về join như
S06, S08». Bảng có từ migration 089.

## 2. Cách làm

Đổi đúng một câu đo, ở hai bản chép:

- `scripts/lib/freshness.mjs` — CLI `check-freshness`, `bao-cao-ngay`, `push-ops-facts` (khối đẩy lên cloud).
- `app/src/lib/freshness.ts` — `/ops`, `/ops/collections`, `/api/v1/ops/coverage`.

Câu mới của S10 cùng khuôn S08: `stg_s10_stock` nối `airbnb_snapshots` theo `snapshot_id`, lọc `s.source` theo sổ, lấy
`max(s.collected_at)` theo thành phố. Cột thời gian giữ nguyên: giờ thu, không phải giờ nạp.

### Lối đã bỏ

| Lối | Vì sao bỏ |
|---|---|
| Xoá câu riêng của S10 để rơi về câu đo chung theo `stg_tables` | Migration 122 khai S10 có hai bảng: `stg_s10_project`, `stg_s10_stock`. Bộ nạp ghi tên dự án từ `meta` của item, kể cả khi item không có căn nào, nên lượt 0 căn vẫn tươi. Đúng lỗi đang sửa. |
| Sửa `stg_tables` của S10 còn một bảng | Thước nguồn kho đọc cột ấy; cần migration, ngoài vùng. |
| Đỏ theo từng bản thu 0 căn | Một bản thu S10 thường là một dự án (lượt 11/11 có 120 bản thu); dự án hết hàng ra 0 căn là lành. |

### Hỏi-1 — lượt 0 căn chạy khi lần có căn còn trong hạn

`bat_khi` của hàng viết «lượt nạp 0 dòng thì S10 không fresh»; câu giao viết «lượt nạp gần nhất có dòng». Hai câu cho hai đáp án ở khoảng
này, nên đây là câu cho người.

| Lối | Lượt hỏng đỏ khi nào | Giá |
|---|---|---|
| **A (khuyến nghị)** đỏ khi lần có căn quá 192 giờ | thu đều mỗi tuần: sau khoảng 24 giờ (168 → 192); thu tay lại ngay sau lượt tốt: muộn nhất 192 giờ | một câu SQL, cùng cách đo S08 |
| **B** đỏ ngay khi bản thu mới nhất muộn hơn lần có căn trên 24 giờ | ngay ở lần kiểm kế tiếp sau khi quá 24 giờ | thêm luật và câu báo riêng cho S10 ở cả hai bản chép; thu tay lại một dự án hết hàng sẽ đỏ nhầm |

Với A, màn hiện tuổi thật (168 giờ), không hiện 0 giờ như trước. Trên sáu ngày thu đã có, hai lối
cho cùng kết quả: B không đỏ nhầm lần nào, và không ngày nào B đỏ mà A không đỏ. Vậy B chưa mua được gì trên dữ liệu đã có.

## 3. Bảng phủ ca

Số đếm 21/12 trên bản chép DB máy thu ở M5 (chép 20/12 19:14Z), chỉ đọc; bảng gốc ở `rang/so-dem-2112.md`. 363 bản thu: 69 có căn, 173 chỉ có
tên dự án, 121 không có gì. Cột số đếm theo ngày thu.

| Bản thu S10 mới nhất | Lần trước có căn | Kết quả mới | Bản cũ | Số ở máy thu | Tiêu chí |
|---|---|---|---|---|---|
| có căn | bất kỳ | tuổi của bản thu ấy | như nhau | 2 ngày (10/12, 14/12) | AC-4 |
| không căn, không tên dự án | có, trong 192 giờ | tươi, tuổi lần trước | tươi, tuổi bản mới | 0 | AC-1 |
| không căn, không tên dự án | có, quá 192 giờ | quá hạn | tươi | 0 | AC-1 |
| không căn | chưa từng có | chưa có dữ liệu | tươi | 1 ngày (10/11, 119 bản thu) | AC-2 |
| chỉ có tên dự án | có hoặc không | như ba hàng trên | tươi | 1 ngày (24/11, lần có căn trước cách 13 ngày) | AC-3 |
| một lượt: dự án này 0 căn, dự án kia có căn | bất kỳ | tuổi của bản thu có căn cuối | trẻ hơn khoảng 11 phút | 2 ngày (11/11: 33/120; 01/12: 34/121) | AC-4 |
| không có bản thu nào | — | chưa có dữ liệu | như nhau | ngoài phạm vi, vì ca KSL-AC-3 đã giữ | — |

Trên bản chép ấy, gộp xong S10 không đổi màu: bản thu mới nhất (14/12 02:56:54Z) có căn. Sau giờ chép, máy thu đã nạp thêm hai bản có căn
(21/12 12:15Z), nên số kỳ vọng sau khi gộp phải đếm lại.

Ai đọc đầu ra này: `check-freshness` (mã thoát, webhook), `bao-cao-ngay`, `push-ops-facts` rồi `/ops` trên cloud, `/ops` và
`/ops/collections` ở máy thu. Khuôn hàng trả ra không đổi, nên bên đọc không phải sửa.

## 4. Tệp chạm

| Tệp | Đổi gì | Trong vùng khai? |
|---|---|---|
| `scripts/lib/freshness.mjs` | câu đo S10, chú thích | có |
| `scripts/check-freshness.mjs` | dòng S10 ở chú thích đầu tệp | có |
| `app/src/lib/freshness.ts` | câu đo S10, chú thích | **chưa** — `bat_khi` đòi `/ops` |
| `scripts/check-freshness.test.mjs` | mẫu «mọi nguồn tươi» thêm dòng căn S10; ca FR1 | **chưa** |
| `scripts/freshness-parity.test.mjs` | ca tóm tắt `/ops` của FR1 | **chưa** |
| `pipeline/scripts/ops-facts-fixture.mjs` | thêm `stg_s10_stock` vào danh sách bảng chép khuôn; thiếu thì câu đo S10 lỗi «không có bảng» | **chưa** |
| `pipeline/scripts/ops-facts-so-tong-hop.test.mjs` | ca ba trạng thái S10 của khối ops-facts | **chưa** |

Hàng HT7 (`script-kiem-dung-tren-mac-mini`) cùng dãy, đứng sau FR1, cũng chạm `scripts/check-freshness.mjs` và
`scripts/check-freshness.test.mjs`: làm tuần tự nên không chồng. HT27 chạm `scripts/check-freshness.mjs` ở chỗ khác; FR1 lấy main sau
khi HT27 vào.

## 5. Ca cũ đổi mẫu dữ liệu, không đổi phép đo

Bản thu `vn__s10__1` trong mẫu chung hiện không có dòng căn. Thêm một dòng căn cho nó thì các ca KSL-AC-2, GT-AC-4, GT-AC-8, NK-AC-2,
HT48-AC-4 giữ nguyên câu khẳng định và vẫn đo đúng điều cũ. HT48-AC-4 so với bản cũ cố định trên chính mẫu ấy, nên cũng là một lần
chứng «có căn thì như cũ».

## 6. Gộp và lùi

Không migration, không ghi dữ liệu, không khởi động lại dịch vụ. Gộp rồi kéo main ở checkout chính là đủ cho CLI. `/ops` ở máy thu chỉ
đổi khi app chạy bản mới. Lùi: hoàn tác commit.
