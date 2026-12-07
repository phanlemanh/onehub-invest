# Review findings: thuoc-tinh-nguon-s06 (round 1)

Người chấm: M5.chấm-2, làn tay, run-log ghi lúc chạy, tại `756c7526e38a548cec0221ebacd000cfe6b1abbb`. E3, E5 đo trên DB riêng lượt
`oneinvest_suite_ts1e3_cham` (TEMPLATE `oneinvest_may_thu`, áp 169, transform S06 đầy đủ).

## Trong hợp đồng — phải sửa trước vòng 2

- **Migration 169 làm năm ca cũ dựng lại view `sale_offers` đỏ: «cannot drop columns from view».** Ca KD-AC-3 (hai ca,
  `pipeline/scripts/kiem-do-sau-070.test.mjs:200`, `:221`) và SG-AC-4 (hai ca), SG-AC-5 (`pipeline/scripts/so-ghep-s06.test.mjs:333`,
  `:359`, `:370`) áp lại câu view của migration cũ lên DB đã có ba cột mới của 169 ở cuối view; câu view cũ ít cột hơn nên Postgres từ
  chối. Đối chứng: cùng hai tệp, gốc main `c2ce19ceeb86` 21/21 đạt, nhánh `756c7526e` 16/21 (log `evidence/cham-r1/nen-main-c2ce19ce.log`,
  `nhanh-756c7526.log`). Chạm AC-6 («cột cũ của view giữ nguyên»; E2 chỉ soát trên DB trống nên không bắt). KD-AC-3 nói tới
  `sqlNapLai` của `pipeline/lib/nap-view-song.mjs` — chỗ có lẽ cần biết câu view mới. severity: important. Đề xuất: sửa ở nhánh, chạy lại
  pipeline_a, pipeline_b.
- **Ba tệp test mới chưa xếp vào `pipeline/test-nua.json`.** CN-1 (`pipeline/scripts/chia-nua.test.mjs`) đỏ, gọi tên đúng
  `scripts/thuoc-tinh-s06-cloud.test.mjs`, `scripts/thuoc-tinh-s06-luoc-do.test.mjs`, `scripts/thuoc-tinh-s06-nguon-khac.test.mjs`.
  severity: important. Đề xuất: thêm ba tệp vào một nửa.

Bảy eval của hồ sơ đều đạt, mỗi eval có chiều đỏ đã chạy và đỏ đúng chỗ (E3 chiều đỏ trả mã 1, lệch hướng −2.880 bằng đúng số căn hộ có mã
ban công). Vòng 2 chỉ cần chạy lại E2, E7 (chạm `db/migrations/**`), pipeline_a, pipeline_b; các eval khác mang sang nếu diff không chạm
`paths` của chúng.

## Ngoài hợp đồng — người quyết ở Gate 2

Các mục dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi — người quyết. Viết lại theo khuôn máy đọc ngày 06/12 (P2), giữ nguyên nội
dung người chấm vòng 1 và vòng 2 nêu; mục «hợp đồng còn `status: approved`» của vòng 1 đã xử (P2 nâng lên `implemented` rồi `verified`
sau khi vòng 2 đạt), không còn là việc cần quyết.

- **Năm tin S06 có chữ pháp lý ngoài chín chữ của bảng**
  Người dùng thấy gì: Năm tin S06 ghi pháp lý bằng chữ chưa có trong bảng chín chữ, nên Trang tin của chúng không có dòng «Pháp lý»; các dòng khác vẫn hiện.
  Căn cứ: Chiều sai là thiếu một dòng chứ không hiện sai, chỉ năm tin, và bộ đo đã in cảnh báo để soát khi thêm chữ vào bảng.
  file: `pipeline/lib/dac-trung-s06.mjs`
  severity: low
  Đề xuất: known-limits

- **Đường nạp lại view của test và phép đo chưa có ca riêng trên DB đã áp 169**
  Người dùng thấy gì: Không thấy gì: đây là bộ nạp lại migration cũ chỉ dùng cho test và phép đo, không nằm trên đường chạy thật; trên DB đã có cột nhãn của 070 (máy thu, M5, cloud, và mọi DB đã áp 169) nó bỏ hẳn câu dựng lại view nên không gặp lỗi của vòng 1.
  Căn cứ: Lỗi vòng 1 chỉ có ở lược đồ thử «như trước 070» và đã sửa ở phía test; không có dữ liệu nào bị đổi hay lộ, thêm một ca riêng sau này là rẻ.
  file: `pipeline/lib/nap-view-song.mjs`
  severity: low
  Đề xuất: known-limits

## Không do hàng này

- Trên trang tin mẫu, dòng «Đường» của một tin S06 là tên dự án: dữ liệu `street_raw` sẵn có, ngoài bốn trường của TS1.
- Chữ «Chưa có số» trên trang là SĐT người bán ở thẻ «Tin cùng tiêu chí», không phải bốn dòng của AC-8.
- Dev server Next dừng một lần ở lời nhắc nâng bản bảo mật và sinh `app/AGENTS.md`; người chấm khởi lại và xoá tệp, không nâng bản.

Cụm ngoài vùng phủ: cluster: n-a.

## Vòng 2 (round 2) — `d4437834878a5510163b087b331569c2fb3c66aa`

- Hai mục «Trong hợp đồng» của vòng 1 đã sửa và đo lại: pipeline_a 502 đạt, 0 hỏng (CN-1, KD-AC-3 đạt); pipeline_b 984 đạt, 0 hỏng
  (SG-AC-4, SG-AC-5 đạt). Cách sửa nằm ở tệp test (`pipeline/tests/truoc-070.mjs` bỏ ba cột 169 khi dựng lược đồ trước 070;
  `so-ghep-s06.test.mjs` trả lại cột 159, 169 sau khi dựng view trước 070; `test-nua.json` xếp ba tệp vào nửa a), không đổi migration 169.
  Người chấm không soát đường nạp lại view lúc chạy thật (`sqlNapLai` của `pipeline/lib/nap-view-song.mjs`) trên một DB đã áp 169: lời
  sửa chỉ ở phía test, nên câu hỏi «đường nạp lại thật có gặp cùng lỗi không» còn mở. severity: low. Đề xuất: người làm trả lời một câu
  ở Gate 2, hoặc thêm một ca nạp lại trên DB đã áp 169.
- Hai mục «Ngoài hợp đồng» của vòng 1 giữ nguyên (hợp đồng vẫn `status: approved`; năm chữ pháp lý lạ).
