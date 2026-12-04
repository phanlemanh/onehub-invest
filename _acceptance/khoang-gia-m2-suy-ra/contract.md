---
schema_version: 1
feature: Tin thiếu m² trên Ops hiện «Khoảng giá/m²» có nhãn «suy ra» dựng từ dải diện tích dự án × số phòng ngủ, và tin bán mang nhãn riêng «Giá tốt · suy ra» chỉ khi cả khoảng đạt ngưỡng giá tốt
slug: khoang-gia-m2-suy-ra
owner: phanlemanh@gmail.com
risk_tier: T3
surfaces: [ui, db, pipeline]
status: signed-off
approved_by: Mạnh
approved_at: 2026-11-19
design_doc: docs/superpowers/specs/2026-11-19-khoang-gia-m2-suy-ra-design.md
---

# Acceptance Contract: khoang-gia-m2-suy-ra

## Context

Hàng CG16, đợt `sau-soat-s03-1911`. Cổng Đáng: Mạnh «Làm cả ba» 2026-11-19T04:57:19Z (`opportunity.md`). Lời gốc: «Giá trên m2 sẽ
thành Khoảng giá / m2», «Duyệt cả hai» (18/11 23:12Z). Bước mới `pipeline/sql/425` tính khoảng giá/m² = giá ÷ [p90, p10] của dải dự án
× PN (`project_area_band`) vào một bảng riêng của máy thu, gắn «Giá tốt · suy ra» khi đầu đắt của khoảng đạt ngưỡng của nhóm cấp dự án
dựng từ m² thật, kèm kiểm ngược mỗi lượt. `offer_price_rank`, `project_area_band`, `area_m2` không đổi. Hợp đồng soạn theo khuyến nghị
Hỏi-1 (phần Invest và đồng bộ dải lên cloud dời sang GC3). Thiết kế: `design_doc`.

## Criteria

- AC-1 (cross-layer): Given tập viết trước trên DB của riêng lượt (căn hộ bán thiếu m² có dải: đầu đắt đúng bằng p20, trên p20 một
  đồng, dưới trung vị đúng 5% và 4,9%; nhóm × PN 10 căn và 9 căn (không lùi về nhóm cả dự án); đầu rẻ 4,9 tr/m² và đầu đắt 501 tr/m²;
  tin thuê thiếu m²; nhà phố thiếu m²; tin dự án xung đột; tin thiếu PN; tin `thieu-phuong` và tin `chua-ro-loai` có dự án và dải; tin
  có m² thật), When chạy `xep-hang-gia`, Then bảng mới có đúng một dòng cho mỗi tin bán `thieu-gia` và tin thuê thiếu m² đủ điều kiện,
  khoảng bằng giá ÷ p90 và giá ÷ p10, `dat_nguong` và nhãn `gia-tot-suy-ra` đúng các tin bán viết tay, `ly_do` đúng cho tin không nhãn
  (`nhom-pn-duoi-10`, `ngoai-khoang`, `khoang-chua-dat`), và không có dòng cho tin có m² thật, nhà phố, xung đột, thiếu PN,
  `thieu-phuong`, `chua-ro-loai`.
- AC-2 (cross-layer): Given cùng DB, When chấm có bước 425 và chấm khi bỏ bước 425, Then `offer_price_rank` giống từng byte (băm cả
  bảng), `project_area_band` và `sale_offer_records.area_m2` không đổi, nhóm so của tin suy ra lấy đúng `n`, `trung_vi`, `p20` của nhóm
  m² thật; chạy lại hai lần ra cùng bảng mới.
- AC-3: Given mẫu kiểm ngược viết trước (tin bán có m² thật cấp dự án có dải) cho độ đúng 92%, 89% và mẫu 29 tin gắn, When chấm,
  Then mỗi lượt ghi một dòng `inferred_label_backtest` với số mẫu, gắn, đúng, độ đúng; 92% thì nhãn bật; 89% hay dưới 30 tin gắn thì
  lượt đó không tin nào mang nhãn, mọi dòng ghi `nhan-tat-kiem-nguoc`, khoảng vẫn có.
- AC-4 (cross-layer): Given DB thử chép từ DB máy thu, When áp migration của hàng và chấm, Then số tin bán S03 đạt ngưỡng
  trước công tắc (`dat_nguong`) khớp lệnh đếm độc lập (đo 19/11 theo khuyến nghị Hỏi-6, Hỏi-7: 58), số mang nhãn bằng số ấy khi dòng
  kiểm ngược `bat = true` và bằng 0 khi `bat = false`, băm `offer_price_rank` có và không có 425 bằng nhau, số tin bán S03 mang
  «Giá tốt» in kèm (19/11: 306), dòng kiểm ngược in mẫu, gắn, đúng, `bat` (19/11: 93, 85, 91,4%), bước 425 không quá 20% thời gian 422.
- AC-5 (cross-layer): Given tin bán có nhãn suy ra, tin có hạng thật và tin rời ngưỡng, When mở `/ops/deals` bán ở mọi tab và lọc vị
  trí, dự án, Then tin suy ra có trong Tất cả và «Còn thiếu», không có trong «Đủ để gọi», đứng sau mọi căn có hạng thật, đi hết các trang ở cỡ 15
  ra đúng tập của tab (không thiếu, không lặp, số trang = ⌈N/15⌉), mang badge
  «Giá tốt · suy ra» khác «Giá tốt», cột giá/m² ghi «a–b tr/m² · suy ra»; tin có m² thật vẫn một giá/m²; số tab, số trang khớp lệnh đếm
  trên tập có tin suy ra.
- AC-6: Given tin bán có nhãn, tin bán không đạt, tin thuê thiếu m² có dải, tin có m² thật, When mở sheet và trang một căn, Then khối
  «Vì sao giá tốt» ghi «Khoảng giá/m²», dải m² kèm nhóm (dự án × PN) và số mẫu, thước dự án, mức dưới trung vị ở đầu đắt và câu chứng
  minh; tin không đạt và tin thuê có khoảng, không badge; tin có m² thật giống hệt hôm nay.
- AC-7 (cross-layer): Given lược đồ cloud không có bảng mới, bảng mới rỗng, và lượt nhãn tắt, When dựng danh sách và trang một căn,
  Then không lỗi, không khoảng ở cloud, trang ghi «Nhãn suy ra đang tắt: kiểm ngược x% < 90%» khi tắt; `sync-cloud.mjs` không đưa bảng
  mới lên (không trong `FILL`, kiểm cột cloud vẫn sạch); lỗi đọc khác thiếu bảng vẫn lên khối lỗi có «Thử lại».
- AC-8: Given mỗi trạng thái `ST-khoang-gia-*`, When dựng màn ở sáng, tối, 390 px, Then đúng chữ, đúng badge, không cuộn ngang trang,
  `Skeleton` lúc tải, lỗi có «Thử lại»; typecheck, lint, sàn thiết kế M1 sạch.
- AC-9 (judgment): Given các tệp của hàng, When soát, Then CONTEXT.md có «Khoảng giá/m²», «Giá tốt · suy ra» đủ nhãn · code · slug ·
  định nghĩa · `_Avoid_`; ROADMAP §3 mục 50 ghi nhãn riêng là ngoại lệ có tên của luật «dải không chia giá khi chấm» và vẫn cấm dải vào
  thước, hạng phần trăm, `area_m2`; lời GC3 có khoảng giá/m²; chữ định nghĩa trên `/ops/deals` khớp CONTEXT.md.

## Coverage

Quét theo khuôn ma trận kiểm thử (morphological-scan, preset test-matrix). Số đếm từ DB máy thu 19/11, một snapshot
`REPEATABLE READ READ ONLY`, lượt chấm `xhg-942ee75b…`.

| Trục | Giá trị và số tin | Ai đọc đầu ra | AC |
|---|---|---|---|
| Kind × m² | bán thiếu m² S03 854 (S05 2) · thuê thiếu m² S03 3.817 · bán có m² thật S03 2.130 | Bước 425; danh sách | AC-1, AC-6 |
| Lý do hiện của tin bán thiếu m² | `thieu-gia` 800 (vào) · `chua-ro-loai` 31 · `thieu-phuong` 22 (2 đạt ngưỡng, không vào — Hỏi-6) · phi lý 1 | Bước 425 | AC-1 |
| Loại hình, PN, dự án | căn hộ có giá, PN, một dự án 737 · căn hộ thiếu PN 41 · nhà phố 15 · không dự án 4 | Bước 425 | AC-1 |
| Dải dự án × PN | có 725 · không 12; 312 dải, độ rộng trung vị 21% | Bước 425; ô dải | AC-1, AC-6 |
| Nhóm so | dự án × PN 721 · chỉ có nhóm cả dự án 4 (không lùi — Hỏi-6, mất 1 nhãn) · không nhóm 4 | Bước 425 | AC-1, AC-2 |
| Kết quả nhãn | đạt ngưỡng nhóm × PN 64 · trong 5–500 tr/m² 58 (nhãn) · vào danh sách 56, cần xác minh 5 · chỉ đầu rẻ đạt 415 (không nhãn) | Danh sách, sheet | AC-1, AC-4, AC-5 |
| Biên ngưỡng | đúng p20 · trên p20 · dưới trung vị 5% · 4,9% · nhóm 10 · 9 căn · đầu rẻ 4,9 tr/m² · đầu đắt 501 tr/m² | Bước 425 | AC-1 |
| Dự án mang nhãn | Grand Park 37 · Ocean Park 1 27 · khác 1 | Người vận hành | AC-4 |
| Kiểm ngược | S03 nhóm × PN 1.480 tin, gắn 93, đúng 85 (91,4%) · S03 mọi nhóm 94/86 · S03 7 ngày 26/21 (81%) · S06 214/182 (85%, không dùng) | Công tắc nhãn; Ops | AC-3, AC-4 |
| Bảng hạng hiện có | 129.078 dòng; «Giá tốt» bán S03 306 | Danh sách, API `/v1/deals` | AC-2, AC-4 |
| Thuê thiếu m² căn hộ | 3.728 · có dải 3.648 | Sheet (khoảng để xem) | AC-6 |
| Tab danh sách × trang | Tất cả · Đủ để gọi · Cần xác minh · Còn thiếu × trang đầu, ranh giới căn có hạng / suy ra, trang cuối | Người vận hành | AC-5 |
| Nơi chạy | máy thu · cloud không bảng · bảng rỗng · nhãn tắt | Ops | AC-7 |
| Trạng thái màn | `ST-khoang-gia-*` × sáng, tối, 390 px; nhãn bật (DB thử `bat = true`) · nhãn tắt | Người vận hành | AC-8 |
| Chữ và luật | CONTEXT.md · ROADMAP §3 mục 50 · GC3 · định nghĩa trên màn | Agent sau, người ký | AC-9 |

Ô bỏ, ngoài phạm vi: dải toà × PN (Hỏi-4, chưa có bảng), cổng Invest và đồng bộ cloud (Hỏi-1, sang GC3), tin nhà phố, đất (dải chỉ có
cho căn hộ), số «đủ khi tính suy ra» (DF8). `[GIẢ ĐỊNH]` không có dòng nào.

## Đường đo

- «Tin bán S03 thiếu m² mang «Giá tốt · suy ra» khớp đếm độc lập (đo 19/11: 66 tin)»: `probes/do-may-thu.sh` trên DB thử chép, đếm
  «đạt ngưỡng trước công tắc» bằng SQL viết riêng so cột `dat_nguong`, rồi số nhãn theo `bat` (AC-4). Hôm nay 58 theo khuyến nghị
  Hỏi-6, Hỏi-7 (64 nếu lùi nhóm và bỏ khoảng 5–500 tr/m²; 66 là số của phiên ĐT2 trước hai lọc ấy).
- «Thước so chỉ dựng từ tin có m² thật», «hạng hiện có không đổi»: băm `offer_price_rank` có và không có 425 (AC-2, AC-4).
- «Đọc lại mẫu mỗi tuần, độ đúng dưới 90% thì nhãn tắt»: sổ `inferred_label_backtest` mỗi lượt (AC-3), số in ở AC-4.
- «Tin có m² thật vẫn một giá/m²»: AC-5, AC-6.
- «Invest chỉ hiện dải sau khi dải đồng bộ lên cloud, không vào lọc diện tích»: theo Hỏi-1 sang GC3; ở đây AC-7 chứng dải không lên
  cloud.

## Out of scope

- Cổng Invest và đồng bộ dải lên cloud (Hỏi-1: sang GC3, cùng DDL cloud cần lời riêng của Mạnh).
- Dải toà × số phòng ngủ và dải từ danh mục căn S08, S16 (Hỏi-4).
- Nhãn cho nhóm «có thể rẻ», chấm theo điểm giữa dải, nhãn suy ra cho tin thuê.
- Tin bán `thieu-phuong`, `chua-ro-loai` (Hỏi-6): vào khi pipeline điền phường, loại hình.
- Số «đủ khi tính suy ra», thang B0–B5 (hàng DF8).
- Đưa dải vào thước, hạng phần trăm, `area_m2`, lọc diện tích hay API `/v1/deals`.

## Known limits

- Kiểm ngược dùng dải dựng từ chính mẫu nên lạc quan (91,4% hôm nay so 93% ngoài thời gian); sát ngưỡng 90%, nhãn có thể bật tắt
  giữa các lượt.
- Gần hết nhãn nằm ở hai dự án (Grand Park, Ocean Park 1); độ đúng toàn kho chủ yếu là của hai dự án này.
- Áp migration và lượt chấm lên DB máy thu đi cùng chữ ký Cổng Bằng chứng theo hồ sơ áp (lệnh áp, số chạy thử, sao lưu, cách lùi,
  lệnh kiểm sau), sau khi PR gộp, từ `main`.

## Notes

- Known limits — chọn ở Cổng Bằng chứng 2026-11-30:
  - Ngoài-1: Ảnh bằng chứng E8 của vòng trước còn câu «căn rộng nhất»; ảnh vòng 3 đã chụp lại với câu đúng.
  - Ngoài-2: «Mức giảm ở đầu đắt» viết số thập phân bằng dấu chấm, chỗ khác trên cùng màn dùng dấu phẩy.
  - Ngoài-4: Khi nhãn suy ra tắt vì dưới 30 tin gắn, câu giải thích vẫn ghi «kiểm ngược x% < 90%».
  - Ngoài-5: Ca kiểm HTML dựng trên dữ liệu viết tay, chưa nối đầu ra của bước đọc dữ liệu với bộ vẽ màn.
  - Ngoài-6: Ca «chiều hai đầu» kiểm hằng số của test và chữ từ điển, không kiểm mã tính đầu đắt.
