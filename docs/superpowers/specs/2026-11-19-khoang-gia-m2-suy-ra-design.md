# Thiết kế: Khoảng giá/m² và nhãn «Giá tốt · suy ra» cho tin thiếu m² (CG16)

Hồ sơ: `_acceptance/khoang-gia-m2-suy-ra/`. Cổng Đáng: Mạnh «Làm cả ba» 2026-11-19T04:57:19Z. Lời gốc: «Giá trên m2 sẽ thành
Khoảng giá / m2», «Tính, có nhãn riêng», «Duyệt cả hai» (18/11 23:12Z, đợt `sau-soat-s03-1911`). Cắt từ main `8e01a548c` (đã có
CG3 và CG17).

## 1. Vấn đề, đo trên DB máy thu ngày 19/11

Một snapshot `REPEATABLE READ READ ONLY`, lượt chấm `xhg-942ee75b…` (129.078 dòng `offer_price_rank`), 312 dải dự án × PN
(`project_area_band`, 8.651 mẫu, độ rộng trung vị 21%).

| Tập | Số tin | Ghi chú |
|---|---:|---|
| Tin bán S03 thiếu m² trong bảng hạng | 854 | `thieu-gia` 800 · `chua-ro-loai` 31 · `thieu-phuong` 22 · phi lý 1 (S05 thêm 2) |
| … căn hộ, có giá, có PN, một dự án | 737 | 41 căn hộ thiếu PN, 15 nhà phố, 4 không dự án |
| … có dải dự án × PN | 725 | 721 có nhóm so dự án × PN, 4 chỉ có nhóm cả dự án |
| … «cả khoảng đạt ngưỡng», nhóm dự án × PN | 64 | thêm 1 nếu lùi về nhóm cả dự án (Hỏi-6); Grand Park 37, Ocean Park 1 27 |
| … và cả khoảng trong 5–500 tr/m² (nhãn theo khuyến nghị) | **58** | 6 tin có khoảng phi lý (Hỏi-7); 56 vào danh sách (≤ 50%), 5 trong đó cần xác minh |
| … chỉ đầu rẻ đạt («có thể rẻ», không gắn nhãn) | 415 | |
| Tin bán S03 `thieu-phuong` thiếu m² đạt ngưỡng | 2 | không vào (Hỏi-6), chờ DA45 điền phường |
| Tin thuê S03 thiếu m², căn hộ | 3.728 | 3.648 có dải: hiện khoảng để xem, không nhãn |
| Tin bán S03 có m² thật | 2.130 | 306 mang «Giá tốt» — không đổi |

Hôm nay tin bán thiếu m² vào bảng hạng với lý do `thieu-gia`, không có khoảng, không lên danh sách `/ops/deals`; trang một căn chỉ hiện
dải m² cho căn đã có hạng cấp dự án (`daiM2Cua` đòi `rank.level = 'du_an'`), nên tin bán thiếu m² không có dải.

**Kiểm ngược** (tin bán căn hộ có m² thật cấp dự án có dải, giả như thiếu m², dải hiện tại): S03 gắn 94, đúng 86 (91,5%); chỉ nhóm × PN như luật khuyến nghị: gắn 93, đúng 85 (91,4%); S06 gắn 214,
đúng 182 (85%); S03 chỉ tin 7 ngày qua: 26 gắn, 21 đúng (81%). Bản đo 19/11 của phiên ĐT2 (dải dựng trước 13/11, thử ngoài thời gian)
cho 93%. Số trong mẫu lạc quan vì dải dựng từ chính các tin ấy.

## 2. Hướng chọn

| Việc | Cách làm |
|---|---|
| Nơi tính | Bước mới `pipeline/sql/425_khoang_gia_suy_ra.sql`, chạy trong `xep-hang-gia.mjs` SAU 421 và 422, cùng giao dịch (xoá trọn rồi chèn). Chỉ chạy khi DB có bảng mới, `offer_project` và `project_area_band` |
| Lưu ở đâu (Hỏi-5) | Bảng mới của máy thu (migration số kế tiếp, lấy ở sổ số migration lúc S3), tên dự kiến `offer_inferred_price_range`: `offer_id`, `kind`, `project_node_id`, `bedrooms`, `area_p10`, `area_p90`, `area_n`, `price_perm2_low` = giá ÷ p90, `price_perm2_high` = giá ÷ p10, nhóm so (`pn_nhom`, `n`, `trung_vi`, `p20`), `duoi_trung_vi_pct` tính ở đầu đắt, `dat_nguong` (đạt ngưỡng trước công tắc kiểm ngược), `nhan` (`gia-tot-suy-ra` hay NULL), `can_xac_minh`, `ly_do`, `run_id`. Kèm bảng sổ `inferred_label_backtest` (một dòng mỗi lượt: `run_id`, `at`, `n_mau`, `n_gan`, `n_dung`, `do_dung_pct`, `bat`) |
| Ai có dòng (Hỏi-6) | Tin bán mà 422 ghi `ly_do = 'thieu-gia'` (đủ loại hình, có phường, không phi lý, chỉ thiếu thước) và tin thuê không có m² thật; thêm: căn hộ, `offer_project.status = 'mot_du_an'`, có PN, giá > 0, dải dự án × PN có. Tin `chua-ro-loai`, `thieu-phuong`, `phi-ly:*` và tin có m² thật không bao giờ có dòng |
| Nhóm so (Hỏi-6) | Đọc nhóm cấp dự án đã chấm trong `offer_price_rank` (thước `gia-m2`, cùng dự án × loại × bán, `pn_nhom` = PN của tin), nhóm từ 10 căn. Không có nhóm × PN thì không nhãn (`nhom-pn-duoi-10`), không lùi về nhóm cả dự án. Nhóm này chỉ dựng từ tin có m² thật |
| Nhãn | Chỉ tin bán: `giá ÷ p10 ≤ p20` và `(1 − (giá ÷ p10) ÷ trung vị) ≥ 5%` (ngưỡng của CONTEXT.md), cả hai đầu khoảng trong 5–500 tr/m² (Hỏi-7, không thì `ngoai-khoang`), lượt kiểm ngược bật. Bảng ghi riêng cột `dat_nguong` (đạt trước công tắc) và `nhan` (sau công tắc). Không dùng điểm giữa, không gắn «có thể rẻ». Cần xác minh khi mức dưới trung vị ở đầu đắt trên 35%; trên 50% không vào danh sách — như căn có hạng |
| Kiểm ngược | Cùng lượt: mọi tin bán S03 căn hộ có m² thật, có hạng cấp dự án trong nhóm × PN, có dải; tính nhãn như thể thiếu m², «đúng» là tin ấy mang `gia-tot` thật. Độ đúng < 90% hay số gắn < 30 → `bat = false`, lượt đó mọi dòng `nhan` NULL, `ly_do = 'nhan-tat-kiem-nguoc'` (Hỏi-3) |
| Hạng không đổi | 425 chỉ đọc `offer_price_rank`, `project_area_band`, `sale_offers`; không ghi chúng. Đo bằng băm `offer_price_rank` có và không có 425 |
| Danh sách `/ops/deals` | `tinNheSql` hợp thêm dòng bán có `nhan = 'gia-tot-suy-ra'` (Hỏi-2): `discount_pct` = mức dưới trung vị ở đầu đắt, `hang_pct` NULL nên đứng sau mọi căn có hạng thật; thiếu diện tích nên vào tab «Còn thiếu» theo `thieuGi` có sẵn. Mỗi căn một dòng như CG10 |
| Ô trên màn | Cột giá/m² và khối «Vì sao giá tốt»: tin có m² thật giữ một số; tin có dòng suy ra hiện «Khoảng giá/m² 45–60 tr/m² · suy ra», dải «≈ 68–92 m² · suy ra · dự án × 2 PN, 40 căn», thước dự án, mức dưới trung vị ở đầu đắt, câu «Kể cả khi căn rộng nhất trong dải, giá/m² vẫn trong 20% thấp nhất của dự án» |
| Cloud | Bảng mới không vào `FILL` của `sync-cloud.mjs`. Ops trên cloud không có bảng: không khoảng, không nhãn suy ra, không lỗi (`thieuLuocDo`) |
| Sửa cùng hàng | ROADMAP §3 mục 50 (nhãn riêng là ngoại lệ có tên của luật «dải không chia giá khi chấm»), lời hàng GC3 trong `lo-trinh.json`, chữ định nghĩa trên `/ops/deals`, CONTEXT.md hai thuật ngữ |

**Phương án đã loại.** (a) Thêm cột vào `offer_price_rank`: bảng này lên cloud, thêm cột là DDL cloud, và «hạng không đổi» phải
chứng bằng so từng cột thay vì so cả bảng. (b) Tính ở app khi dựng trang: phạm luật 10 (metrics tính sẵn), và danh sách phải đọc
dải cho mọi tin thiếu m². (c) Điểm giữa dải hay đầu rẻ: kiểm ngược đúng 54%, 28%.

**Phần Invest (Hỏi-1).** Tin thiếu m² hôm nay không lên Invest: `offers-public.ts` đòi `area_m2 > 0`. Mở chúng là hàng GC3, còn ba câu
chờ Mạnh. Khuyến nghị: dời phần Invest và việc đồng bộ dải lên cloud sang GC3 (ghi chú CG16 đã dự liệu), sửa lời GC3 thành «hiện dải
và Khoảng giá/m² có nhãn suy ra». Hợp đồng này soạn theo khuyến nghị: 9 tiêu chí, không DDL cloud. Giữ chung thì thêm hai tiêu chí
(đồng bộ dải có DDL cloud cần lời riêng; ô Invest không vào lọc diện tích).

## 3. Giới hạn đã biết của dữ liệu

- Dải dựng từ tin có m², không từ danh mục căn (S08 27.319 căn có diện tích chưa nối). Dải toà × PN để hàng sau (Hỏi-4).
- Kiểm ngược trong mẫu lạc quan; 91,5% sát ngưỡng 90%, nhãn có thể bật tắt giữa các lượt. Sổ `inferred_label_backtest` cho thấy.
- Hai dự án (Grand Park, Ocean Park 1) gánh gần hết nhãn: độ đúng toàn kho chủ yếu là độ đúng hai dự án này.
- Số trong lời hàng (66) là số của phiên ĐT2 trước các lọc Hỏi-6, Hỏi-7; theo khuyến nghị hôm nay là 58. Thước «khớp đếm độc lập» so
  số đạt ngưỡng trước công tắc với cột `dat_nguong`, nên đứng được cả khi lượt kiểm ngược tắt nhãn.

<!-- <<<UX-SPEC-TEMPLATE -->
## Đặc tả UX

### 1. Luồng

- Suôn sẻ: `/ops/deals` bán → tab «Còn thiếu» (hay Tất cả, cuối danh sách) → dòng có nhãn «Giá tốt · suy ra», cột giá/m² ghi khoảng
  → bấm dòng → sheet, khối «Vì sao giá tốt» ghi khoảng, dải, thước, mức dưới trung vị ở đầu đắt → trang một căn (điểm ra: gọi người bán).
- Biên: tin thuê thiếu m² → khoảng để xem, không nhãn; tin có m² thật → một số như cũ; nhãn đang tắt do kiểm ngược → khoảng vẫn hiện,
  khối ghi «Nhãn suy ra đang tắt: kiểm ngược 87% < 90% (ngày …)»; cloud không có bảng → như hôm nay.
- Lỗi & quay lại: đọc bảng lỗi (không phải thiếu bảng) → khối lỗi có «Thử lại» như mọi vùng của trang.

### 2. Kiểm kê màn

| Màn | MỘT việc của màn | Vào từ / ra tới |
|---|---|---|
| `/ops/deals` (bảng) | Chọn căn để gọi, thấy căn suy ra tách khỏi căn có hạng thật | Từ menu Ops / tới sheet |
| Sheet và trang một căn `/ops/deals/<mã>` | Hiểu vì sao căn thiếu m² được coi là giá tốt | Từ dòng bảng / tới gọi người bán |

### 3. Bảng trạng thái

<!-- <<<UX-STATE-TABLE -->
| Trạng thái | Màn | Hiển thị gì | Người làm gì tiếp |
|---|---|---|---|
| ST-khoang-gia-co-nhan | Bảng, sheet | Badge «Giá tốt · suy ra» (success-outline), «Khoảng giá/m² a–b tr/m² · suy ra», dải, thước | Mở căn, gọi |
| ST-khoang-gia-khong-nhan | Sheet (bán chưa đạt, thuê) | «Khoảng giá/m² a–b tr/m² · suy ra», không badge | Xem, so tay |
| ST-khoang-gia-nhan-tat | Sheet, mô tả trang | «Nhãn suy ra đang tắt: kiểm ngược x% < 90% (ngày …)», khoảng vẫn hiện | Chờ lượt chấm sau |
| ST-khoang-gia-m2-that | Bảng, sheet | Một giá/m² như hôm nay | Không đổi |
| ST-khoang-gia-cloud | Ops trên cloud | Như hôm nay, không khoảng, không lỗi | Không đổi |
| ST-khoang-gia-loading | Bảng | `Skeleton` có sẵn của trang | Chờ |
| ST-khoang-gia-error | Bảng, sheet | Khối lỗi có sẵn + «Thử lại» | Thử lại |
<!-- UX-STATE-TABLE>>> -->

### 4. Hành vi

- Số khoảng: tròn triệu, «a–b tr/m²»; dưới một triệu (thuê) «nghìn/m²» như `chuGiaM2`.
- 390 px: ô giá/m² xuống hai dòng; bảng lẫn sheet không cuộn ngang trang (`scrollWidth ≤ clientWidth`).
- Vai Người xem: thấy khoảng và nhãn (không phải dữ liệu liên hệ).

### 5. Xuất xứ component

| Component | Nấc (dùng / ghép / mở rộng / tạo) | Vì sao (1 dòng) |
|---|---|---|
| `reui/badge` (variant=success-outline) | dùng | Nhãn riêng cùng họ màu «Giá tốt», nhìn khác |
| `DealHangNhom`, `DiscountBar` | mở rộng | Nhận dòng suy ra: nhãn, chữ thước, mức ở đầu đắt |
| `DealBody` khối «Vì sao giá tốt» | mở rộng | Dòng «Khoảng giá/m²», dải có số mẫu, câu chứng minh |

### 6. Khuôn IA đã chọn + căn cứ

Khuôn IA: danh-sách-chi-tiết (master-detail)
Căn cứ: giữ khuôn bảng + sheet đã duyệt (CG3, CG17); vòng này thêm loại dòng và ô chữ, không đổi cấu trúc.

### 7. Thẻ việc

| Trường | Giá trị |
|---|---|
| Ai dùng | Người vận hành (Vận hành, Quản trị); Người xem đọc không liên hệ |
| Việc chính | Thấy căn thiếu m² có giá tốt chắc chắn và biết vì sao trước khi gọi |
| Tần suất | mỗi ngày nhiều lần |
| Số bản ghi | hàng trăm trở lên |
| Thiết bị | máy tính |
<!-- UX-SPEC-TEMPLATE>>> -->
