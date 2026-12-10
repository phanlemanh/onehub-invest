---
schema_version: 1
feature: "Sổ nguồn khớp bản thu: S09 đo thêm bảng danh bạ (hết báo quá hạn 423 giờ khi bản thu thật 103 giờ), source_ids S07/S09/S16 gồm mọi nguồn bộ thu ghi, S07 từ nháp sang đang thu với nhịp 48 giờ"
slug: thuoc-s09-s07-nguon-kho
owner: phanlemanh@gmail.com
risk_tier: T3
surfaces: [cli]
status: signed-off
design_doc: docs/superpowers/specs/2026-12-01-thuoc-s09-s07-nguon-kho-design.md
approved_by: Mạnh
approved_at: 2026-12-01
---

# Acceptance Contract: thuoc-s09-s07-nguon-kho

## Context

Hàng NK5 (GS giao P4 01/12, đợt dot0-cam-mau). Đo DB máy thu 01/12 ~08:30Z (chỉ đọc, chỉ mã và số): S09 khai `stg_tables
{stg_s09_item}` (bản thu 428 giờ) nhưng bộ thu nay ghi `stg_s09_danh_ba` (34.236 dòng, bản thu 103 giờ) → `check-freshness` báo S09
quá hạn 423+ giờ; S09 quá hạn thật khoảng 05/12 01:00Z nếu không thu, nên hàng phải vào main trước mốc đó. `source_ids`: S09 0/2
và S16 0/2 trùng nguồn trên snapshot, S07 1/1. S07 `draft` (Ops «chưa thu») dù đang thu hằng ngày. Migration **149**. `source_registry`
không đồng bộ cloud → không DDL cloud. Thiết kế: `docs/superpowers/specs/2026-12-01-thuoc-s09-s07-nguon-kho-design.md`.

## Criteria

- AC-1 (S09 khai bảng danh bạ): Given sổ trước 149 có S09 `stg_tables {stg_s09_item}`, When áp 149 rồi áp lại lần hai, Then S09
  `stg_tables` = `{stg_s09_item, stg_s09_danh_ba}` (giữ thứ tự, không lặp); lần hai không đổi ô nào của sổ; dòng mọi mã khác bằng
  trước áp từng ô.
- AC-2 (S09 tuổi theo bản thu mới nhất): Given lược đồ cấy có snapshot S09 ở `stg_s09_item` 428 giờ và ở `stg_s09_danh_ba` 103 giờ,
  When CLI và bản app đọc độ tươi sau 149, Then cả hai trả đúng một hàng S09/vn tuổi 103, SLO 192, `fresh`; cùng lược đồ trước 149
  trả S09/vn tuổi 428 `stale` (đối chứng).
- AC-3 (source_ids khớp bản thu, không literal): Given snapshot của bảng nạp S07/S09/S16 mang nguồn ngoài `source_ids` của mã, When
  áp 149, Then `source_ids` của từng mã chứa mọi nguồn trên snapshot có dòng ở bảng trong `stg_tables` của CHÍNH mã đó, id cũ giữ
  nguyên, không id trùng; mã không có bản thu và mọi mã khác không đổi; nguồn chỉ có ở bảng ngoài `stg_tables` của mã không được
  cộng; nguồn có dòng ở bảng nạp của HAI mã thì không cộng vào mã nào (sổ không nhận một nguồn cho hai mã) và 149 báo một dòng
  NOTICE chỉ nêu mã; thông điệp ca đỏ chỉ mang mã và số đếm, không mang giá trị id.
- AC-4 (149 không mang tên nguồn): Given tệp `db/migrations/149_*.sql`, When quét (a) mọi chuỗi trong nháy đơn và (b) TOÀN VĂN tệp
  kể cả chú thích, Then (a) chỉ gặp mã `S0x`, tên bảng `stg_*`/`source_registry`/`airbnb_snapshots` và hai trạng thái `draft`,
  `active`; (b) không chứa `real_name`, phần tử `source_ids` hay nguồn snapshot nào của sổ trong DB lượt (so khớp không phân biệt hoa
  thường, không in giá trị); cấy một chuỗi lạ hay một chú thích mang giá trị của sổ vào bản chép thì ca đỏ gọi số dòng và mã.
- AC-5 (S07 vào đo, nhịp 48): Given sổ trước 149 có S07 `draft` không nhịp và snapshot S07 ở `stg_s07_project_card`, When áp 149, Then
  S07 `active`, `cadence_hours` 48; CLI và app trả S07/vn `fresh` khi bản thu 47 giờ, `stale` khi 49 giờ, dòng chữ CLI
  «S07/vn: quá hạn — 49 giờ (SLO 48 giờ)»; trước 149 không có hàng S07 (đối chứng).
- AC-6 (chặn đúng chỗ): Given S07 `paused` có lý do (hay đã `active` với nhịp khác), When áp 149, Then trạng thái, lý do và nhịp
  S07 giữ nguyên; Given lược đồ không có `source_registry`, When áp 149, Then không lỗi, không tạo bảng nào.
- AC-7 (dữ liệu thật): Given bản chép DB máy thu của lượt (sổ chép vào lược đồ tạm, snapshot và bảng nạp thật), When áp 149 lên sổ
  chép, Then trước áp tuổi S09/vn bằng tuổi đo độc lập trên riêng `stg_s09_item`, sau áp bằng tuổi đo độc lập (`max(collected_at)`)
  trên hợp hai bảng S09, và trạng thái = `fresh` khi tuổi ≤ 192, ngược lại `stale` (quan hệ, không hằng); S07 có hàng SLO 48 với tuổi
  bằng tuổi đo độc lập trên ba bảng S07 và trạng thái theo cùng quan hệ; với S07, S09, S16 mọi nguồn trên snapshot nằm trong
  `source_ids` của đúng mã đó và không nguồn nào thuộc `source_ids` của hơn một mã; hàng mọi mã khác bằng nhau trước/sau; sổ của
  `public` không bị ghi; thông điệp chỉ mang mã và số. DB không có snapshot S09 (CI dựng từ migration) → ca bỏ qua bằng đúng một dòng
  «NK5-AC-7: DB không có bản thu S09» — lượt chấm trên DB lượt thì không được bỏ qua.

## Coverage

Trục: điểm giao (S09 bảng · `source_ids` · S07 trạng thái + nhịp) × lúc (trước 149 · sau 149 · áp lần hai) × chỗ chạy (lược đồ cấy ·
bản chép dữ liệu thật · lược đồ không có sổ) × bản đọc (CLI · app).
- S09 bảng: sau/lần hai → AC-1; tuổi trước/sau, hai bản → AC-2; dữ liệu thật → AC-7.
- `source_ids`: cấy (cộng, giữ cũ, bẫy bảng ngoài) → AC-3; tầng A trong tệp → AC-4; dữ liệu thật → AC-7.
- S07: nháp → đang thu, biên 47/49, hai bản → AC-5; không phải nháp → AC-6; dữ liệu thật → AC-7.
- Lược đồ không có sổ → AC-6.
- Bỏ quét hình thái đầy đủ: xem sổ quyết định (dòng «bỏ coverage-scan»).

## Đường đo

Không có `opportunity.md` (hàng GS giao thẳng) — số trên màn: `node scripts/check-freshness.mjs` trên DB máy thu sau áp: S09/vn từ
«quá hạn — 4xx giờ» về «tươi — ~1xx giờ»; S07/vn xuất hiện (đỏ tới khi ZK nạp). Lệnh kiểm nằm trong `ho-so-ap.md`.

## Out of scope

- Nạp 34 snapshot S07 và gắn bước nạp S07 vào lượt hằng ngày — làn ZCode (zk), LL giao.
- S16 quá hạn thật (411 giờ > SLO 192): không đổi nhịp S16.
- Đổi mã đo độ tươi hay giao diện Ops — sổ là chỗ duy nhất đổi.

## Notes

- Sau áp, S07 đỏ (bản thu mới nhất 472 giờ > 48) tới khi làn ZCode nạp — đỏ trung thực thay cho «chưa thu».

- Known limits — chọn ở Cổng Bằng chứng 2026-12-05:
  - Ngoài-1: Bài kiểm AC-7 trên dữ liệu thật không trả danh sách nguồn về trạng thái trước 149, nên sau áp phần kiểm ấy không còn tác dụng.
  - Ngoài-2: Bài kiểm sổ nguồn sẽ báo đỏ giả nếu người vận hành tạm dừng S07 hợp lệ sau khi áp 149.
  - Ngoài-3: Phép áp thử trên bản chép máy thu vẫn xanh khi 149 không đổi gì; chỉ số đo sau áp mới cho thấy có đổi.
  - Ngoài-4: Phần kiểm danh sách nguồn trên dữ liệu thật thiếu đối chứng dương.
  - Ngoài-5: Chưa có bài kiểm nào bắt khi bản cập nhật vô tình đổi nhịp hay trạng thái S16, hay các cột khác của S07, S09.
