---
schema_version: 1
feature: Người vận hành mở sheet một căn «Giá tốt · suy ra» trên Ops và thấy tab «Căn cùng tiêu chí» liệt kê đúng số căn mà tab ghi, gồm cả tin suy ra
slug: can-cung-tieu-chi-gom-tin-suy-ra
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [ui, db]
status: signed-off
approved_by: Mạnh
approved_at: 2026-12-01
design_doc: docs/superpowers/specs/2026-12-01-can-cung-tieu-chi-gom-tin-suy-ra-design.md
---

# Acceptance Contract: can-cung-tieu-chi-gom-tin-suy-ra

## Context

Hàng CG22, đợt `no-cong-3011`, mốc MS5a. Cổng Đáng: Mạnh «Theo khuyến nghị» 30/11 16:43Z (`opportunity.md`). Lỗi gốc là mục Ngoài-3
ở Cổng Bằng chứng CG16 (30/11 14:32Z, Mạnh chọn «mở hợp đồng mới»). Mỗi dòng của `/ops/deals` có số «Căn cùng tiêu chí», đếm trên
tập đã hợp tin «Giá tốt · suy ra» (CG16). Nhưng danh sách trong tab của sheet lại do `getCanCungTieuChi` dựng, và hàm này đọc tập mà
không truyền `suyRa` (`app/src/lib/deals.ts:589`), nên danh sách thiếu tin suy ra. Hàng sửa để tab và danh sách dùng chung một tập.
Thiết kế: `design_doc`.

## Criteria

- AC-1 (cross-layer): Given máy thu có bảng 121 và tập viết trước của CG16 (8 tin suy ra có nhãn ở hai phường, 3 tin suy ra không
  nhãn, căn hai tin `h-that` + `h-suy`, hơn 15 căn có hạng thật), When đi hết mọi trang của danh sách bán (cỡ 15) và mở tab «Căn cùng
  tiêu chí» của từng căn trên trang ở cả hai chế độ «cùng tiêu chí» và «Xem mọi căn trong phường», Then với mọi căn, số trên dòng
  (`trang.cungTieuChi`) bằng `tong` của tab, số dòng danh sách bằng `min(tong, 20)` (trần 20 của CG17 giữ nguyên), và tập mã bằng
  tập viết tay; ma trận có ít nhất một căn với `tong` > 20 và có căn suy ra cùng tiêu chí.
- AC-2 (cross-layer): Given cùng tập, When mở tab của chính một căn chỉ có tin suy ra (`s-a-0`, cùng phường với tin suy ra khác và căn
  có hạng thật), Then tab không trả rỗng: `tong` bằng số viết tay (lớn hơn 0), danh sách có cả căn có hạng thật lẫn căn suy ra khác,
  không chứa chính căn ấy, và đúng thứ tự (căn cần xác minh cuối, giảm nhiều trước, mã căn tăng dần).
- AC-3 (cross-layer): Given cùng tập, When so kết quả của bản `deals.ts` trước hàng (bản chép đảo ngược đúng phần sửa) với bản sau
  hàng cho từng căn, Then mọi căn mà tập so không có căn suy ra nào cùng tiêu chí giữ nguyên `tong`, `moTa`, `bo` và danh sách mã,
  và có ít nhất một căn thường đổi số (đối chứng: bản trước hàng thật sự lệch).
- AC-4 (cross-layer): Given cùng tập, When mở tab «Xem mọi căn trong phường» của `s-a-0` và của `h-that` (mỗi tab có ít nhất một
  dòng suy ra), Then mỗi dòng suy ra mang khoảng như dòng cùng mã ở bảng (`khoangSuyRa.nhan = gia-tot-suy-ra`, mức giảm bằng
  `khoangSuyRa.duoiPct`, cờ cần xác minh lấy từ bảng mới), còn nguyên sau khi lọc theo vai, và hàng của bảng so trong tab vẽ ô giá/m²
  là «a–b tr/m² · suy ra» thay vì «—»; dòng có m² thật vẫn in một giá/m².
- AC-5 (cross-layer): Given lược đồ cloud (không có bảng 121) hoặc máy thu có bảng 121 nhưng bảng rỗng, When mở tab của một căn,
  Then tab chạy như trước hàng: không lỗi, không dòng suy ra, `tong` và danh sách bằng kết quả bản trước hàng.
- AC-6: Given DB thử chép từ DB máy thu (không ghi `oneinvest`), có áp migration 121 và chạy bước chấm, When đi hết danh sách bán ở
  `/ops/deals` không lọc, Then probe in số căn có số dòng ≠ `min(số tab, 20)` ở bản trước hàng và bản sau hàng, mỗi chế độ: sau hàng là
  0, trước hàng in đúng số đếm được, kèm số căn có số tab > 20; và số căn suy ra trong danh sách khớp đếm độc lập bằng SQL.

## Coverage

Bỏ quét không gian (descope `bỏ coverage-scan` trong sổ): một lỗi một chiều, hàm sai tập; các trục dưới đây là đủ, đếm trên tập
viết tay của CG16.

| Trục | Giá trị | AC |
|---|---|---|
| Căn đang xem | có hạng thật · chỉ suy ra · căn hai tin (đại diện hạng thật) | AC-1, AC-2 |
| Chế độ tab | cùng tiêu chí · chỉ phường | AC-1 |
| Tập so | có căn suy ra cùng tiêu chí · không có | AC-1, AC-3 |
| Nơi chạy | máy thu có 121 · cloud không bảng · bảng rỗng | AC-1, AC-5 |
| Dòng của tab | căn hạng thật · căn suy ra (ô giá/m²) | AC-4 |
| Trần 20 dòng | tong ≤ 20 · tong > 20 | AC-1, AC-6 |
| Dữ liệu thật | DB thử chép máy thu có 121 | AC-6 |

## Đường đo

- «Với mọi căn có nhãn suy ra trong mẫu, số trên tab = số dòng danh sách tải về» (`bat_khi` của hàng), đọc cùng trần 20 dòng đã ký
  ở CG17 (số dòng = `min(số tab, 20)`, tab ghi «Hiện 20 / N»): ca AC-1 trên fixture, probe AC-6 trên bản chép DB máy thu.
- «Mở chính một căn suy ra không ra danh sách rỗng khi tab báo có căn»: AC-2.
- «Căn không suy ra giữ nguyên số trước hàng»: AC-3, AC-5.
- Số đổi trên màn `/ops/deals`: sheet căn suy ra, tab «Căn cùng tiêu chí», từ «số tab > số dòng» về «số tab = số dòng». **Phụ thuộc
  lịch áp CG16**: hôm nay DB máy thu chưa áp 121, app chưa hợp tin suy ra, nên số lệch là 0 cả trước và sau hàng. Ô trên màn chỉ đổi
  khi CG16 được áp; số kỳ vọng lúc ấy lấy từ AC-6 (bản chép có 121). Cách đếm là câu Hỏi ở Cổng Phạm vi (sổ d-6).

## Out of scope

- Đổi luật tiêu chí (phường, loại hình, ±25% m²), trần 20 dòng, thứ tự hay chữ của tab.
- Tách một hàm dựng tập dùng chung cho `getDealsTrang`, `trangCuaCan`, `getCanCungTieuChi` (ghi trong design doc).
- Bước đọc đầy đủ `dealsTheoMaSql` (nối `offer_price_rank`): không đổi. Tin suy ra chỉ sinh từ tin bán có dòng hạng `thieu-gia`
  (CG16 AC-1), nên luôn có dòng hạng; AC-6 sẽ lộ ra nếu giả định này sai trên dữ liệu thật.
- Cổng Invest và cloud: bảng 121 không lên cloud (CG16, GC3).

## Known limits

## Notes

- Known limits — chọn ở Cổng Bằng chứng 2026-12-04:
  - Ngoài-1: Một bước kiểm tra phụ nói bắt hết các cách lấy giờ nhưng chỉ thử 7 trong 12 cách; nếu sau này đường đọc dùng 5 cách còn lại thì bước này không báo. Hiện chưa chỗ nào dùng, số căn hiện cho người vận hành không đổi.
  - Ngoài-2: Test ô «29–39 tr/m² · suy ra» trong tab dùng dữ liệu gõ tay, chưa đi trọn từ dữ liệu thật tới màn hình; nếu khoảng giá rơi giữa chừng thì test vẫn xanh. Phần kiểm bằng dữ liệu thật đã có ở bước chấm trên bản chép DB máy thu.
