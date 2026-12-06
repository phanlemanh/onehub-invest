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

- **Hợp đồng còn `status: approved`.** Đỉnh nhánh có đủ mã và test, nhưng chưa ai nâng hợp đồng lên `implemented` trước S4. severity:
  low. Đề xuất: người làm nâng trạng thái ở vòng sửa.
- **Năm chữ pháp lý lạ** (probe cảnh báo, không chặn): 5 tin S06 có chữ pháp lý ngoài chín chữ của bảng, nên không phát biểu. severity:
  low. Đề xuất: known-limits; soát khi thêm chữ vào bảng.

## Không do hàng này

- Trên trang tin mẫu, dòng «Đường» của một tin S06 là tên dự án: dữ liệu `street_raw` sẵn có, ngoài bốn trường của TS1.
- Chữ «Chưa có số» trên trang là SĐT người bán ở thẻ «Tin cùng tiêu chí», không phải bốn dòng của AC-8.
- Dev server Next dừng một lần ở lời nhắc nâng bản bảo mật và sinh `app/AGENTS.md`; người chấm khởi lại và xoá tệp, không nâng bản.

Cụm ngoài vùng phủ: cluster: n-a.
