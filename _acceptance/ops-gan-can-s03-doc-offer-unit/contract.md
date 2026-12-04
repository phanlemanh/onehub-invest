---
schema_version: 1
feature: Ops — «Gắn căn» của S03 đọc bộ gắn căn offer_unit; thêm số mốc «Khớp trục», «Gắn căn»
slug: ops-gan-can-s03-doc-offer-unit
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [ui, cli]
status: machine-cleared
approved_by: Mạnh
approved_at: 2026-11-27T19:23:53Z
design_doc: docs/superpowers/specs/2026-11-28-ops-gan-can-s03-doc-offer-unit-design.md
---

# Acceptance Contract: ops-gan-can-s03-doc-offer-unit

## Context

Hàng ON26, giám sát cắt 28/11 sau khi PL36 (`ghep-tin-vao-truc-can`) áp migration 131 + 138 trên máy thu (2026-11-27 19:07Z). View
`offer_unit` có 3.167 tin S03 sống: 2.617 dừng ở toà, 493 tới trục, 57 tới căn. Chặng «Gắn căn» của `/ops/data-flow` vẫn viết cứng 0.
Nhánh cắt từ ON25 (`ops-hien-dung-chang-s03`) vì cùng tệp `600_data_flow.sql`.

## Acceptance Criteria

- **AC-1** Given lược đồ tạm có bảng `offer_unit` với tin S03 sống ở bốn ô (`gan/can`, `gan/truc`, `gan/toa`, không dòng), một tin S03
  đã nghỉ `gan/can` và một tin S05 `gan/can`, When lượt làm tươi thật chạy, Then `sources[S03].unitLinked`,
  `deepest.unitLinked` cửa sổ all và `days[].unitLinked` theo ngày `first_seen` đếm đúng ô S03 sống `gan/can` (mỗi ô một assert, giá trị viết trước); đột biến đặt `gan_can_link`
  về CTE rỗng hay bỏ `muc = 'can'` thì đỏ, thông điệp nêu `unitLinked` và tên ô.
- **AC-2** Given tin S03 đủ định danh (toà + mã căn) có và không có dòng `gan/can`, tin định vị cấp dự án có và không có dòng
  `gan/can`, When làm tươi, Then `uniqueIdPending` chỉ đếm tin đủ định danh chưa gắn căn và `deepest.located`, `deepest.clustered` không đếm tin đã gắn
  căn (mức sâu nhất loại trừ nhau); đột biến bỏ `NOT m.unit_linked` ở mỗi ô thì đỏ, thông điệp nêu tên khoá.
- **AC-3** Given DB chưa có `offer_unit` (lược đồ thiếu view), When bộ chạy làm tươi, Then dòng nối «Gắn căn» về CTE rỗng, lượt không
  lỗi, stderr một dòng nêu `offer_unit`; có view thì bộ chạy giữ nguyên dòng.
- **AC-4** Given cùng ma trận AC-1, When làm tươi, Then dòng `s03-moc-ngay` hôm nay có đúng tám khoá khi cờ nhánh tắt, đúng mười khoá khi cờ nhánh bật (lượt làm tươi
  thật; thêm `basket`, `ad` của GT8 AC-6): sáu khoá SM1 + `stack_linked`
  (tin S03 sống có `offer_unit.muc` là `truc` hoặc `can` — theo Hỏi-2) + `unit_linked` (`muc = 'can'`); ô `gan/truc` vào `stack_linked`, không vào
  `unit_linked`; đột biến đếm `stack_linked` chỉ `muc = 'truc'` thì ô `gan/can` đỏ.
- **AC-5** Given chuỗi số mốc có ngày cũ thiếu hai khoá mới và ngày mới có đủ, When `milestoneTiles` dựng ô, Then có hai ô «Khớp trục»,
  «Gắn căn» với số hôm nay đúng, điểm ngày cũ là `null`, `delta` của ngày đầu có khoá là `null` (không `NaN`, không 0); bản tin cũ mà ngày mới nhất cũng thiếu khoá thì hai ô
  in «—»; bốn ô cũ không đổi; nhãn có trong `CONTEXT.md` mục Số mốc S03.
- **AC-6** Given bản chép dữ liệu thật của riêng lượt (không DB chung), When chạy lượt làm tươi của nhánh và của merge-base, Then lệnh đo
  in `unitLinked` S03 all = số `offer_unit gan/can` S03 sống (28/11: 57, trước sửa 0), `stack_linked` = số `muc IN (truc, can)`
  (28/11: 550), `unitLinked` S03 7d bằng số gắn căn có `first_seen` trong 7 ngày (28/11: 20), `uniqueIdPending` S03 all nhỏ
  hơn trước sửa (28/11: 390 → 333), và view thật có đúng một dòng mỗi tin, bảy cột trùng bảng fixture của test.
- **AC-7** Given dev server trỏ DB của riêng lượt đã làm tươi bằng 600 của nhánh và tài khoản ops thử, When mở `/ops/data-flow`, Then ảnh
  chụp thấy nhánh «Gắn căn» S03 có số trên Sankey, cột «Gắn căn» của lưới có số, và hai ô số mốc «Khớp trục», «Gắn căn» (`ui-check`).

## Out of scope

- «Gom cụm» S03: đọc `property_offers`, máy thu chỉ có dòng S06 — chưa có bộ dựng căn S03 (hàng khác, lớn).
- Thêm bậc «Khớp trục» vào Sankey hay lưới mức nhận diện: đổi thang đã chốt ở `gan-can-dinh-danh-duy-nhat`; nếu Mạnh chọn ở Hỏi-1 thì mở hàng riêng.
- Ghi lại số mốc các ngày đã chốt: hai đường mới bắt đầu từ ngày gộp.
- Thang bậc B0–B5 và các trang ngoài `/ops/data-flow`; ghi cloud (khối `dataFlow` lên ở lượt đẩy thường sau gộp).

## Coverage

- Trục mức `offer_unit` của tin: `can` · `truc` · `toa` · không dòng [thước CE: đếm máy thu 28/11 — 57 · 493 · 2.617 · còn lại] — AC-1, AC-4.
- Trục tin: S03 sống · S03 đã nghỉ · S05 [CE: nguồn trong `sale_offers`] — AC-1.
- Trục ô phụ thuộc `unit_linked`: `uniqueIdPending` · `deepest.located` · `deepest.clustered` · chuỗi ngày `days[].unitLinked` — AC-2.
- Trục DB: có `offer_unit` · thiếu view — AC-3.
- Trục chuỗi số mốc: ngày cũ thiếu khoá · ngày đầu có khoá · ngày sau — AC-5.
- Trục mặt hiển thị: Sankey · lưới · biểu đồ số mốc · cloud (khối cũ) — AC-5, AC-7.

## Đường đo

- «Gắn căn» S03 all 0 → 57 (7d 0 → 20) — AC-6.
- «Khớp trục» (số mốc mới) — → 550 — AC-6.
- «Chờ định danh» S03 all 390 → 333 — AC-6.

## Notes

- Ngoài-1 (máy định tuyến 2026-11-28, đề xuất S4 known-limits): Sau khi nhánh liên quan được gộp và xoá, lệnh đo so sánh trước và sau sửa của số «Gắn căn» sẽ báo đỏ dù hệ thống vẫn đúng. Người dùng cuối không bị ảnh hưởng, chỉ người chạy lại phép đo thấy báo lỗi giả. — `_acceptance/ops-gan-can-s03-doc-offer-unit/probes/may-thu.mjs`
- Ngoài-2 (máy định tuyến 2026-11-28, đề xuất S4 known-limits): Một màu xanh trên nền tối sáng hơn một chút so với quy ước của tài liệu màu. Người dùng vẫn đọc được biểu đồ, chỉ lệch nhẹ về đồng bộ giao diện. — `.claude/skills/onehub-ui/data-color.md`
- Ngoài-3 (máy định tuyến 2026-11-28, đề xuất S4 known-limits): Phép kiểm chuỗi số theo ngày chưa phân biệt được ngày thật sự bằng 0 với ngày bị thiếu dòng. Nếu có lỗi làm mất một ngày, biểu đồ số mốc có thể hiện 0 mà không ai phát hiện sớm. — `pipeline/tests/so-moc-s03.itest.mjs`
