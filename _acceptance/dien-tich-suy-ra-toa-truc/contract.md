---
schema_version: 1
feature: "Tin căn hộ S03 thiếu m² mà gắn được trục, toà hoặc phân khu nhận một phát biểu diện tích suy ra dạng dải, dựng từ tin có ghi số cùng chỗ và cùng số phòng ngủ; không đổi diện tích, giá/m² và thước giá của tin"
slug: dien-tich-suy-ra-toa-truc
owner: phanlemanh@gmail.com
risk_tier: T3
surfaces: [cli, db, pipeline]
status: signed-off
approved_by: Mạnh
approved_at: 2026-12-02T03:48:39Z
design_doc: docs/superpowers/specs/2026-12-02-dien-tich-suy-ra-toa-truc-design.md
---

# Acceptance Contract: dien-tich-suy-ra-toa-truc

## Context

Hàng GC2, đợt `gan-can-s03-0411`, mốc MS5c (10/12). Cổng Đáng: Mạnh «GC2: build» (02/12). Tin căn hộ S03 đang sống thiếu m²:
bán 1.160, thuê 5.020 (đo 02/12, chỉ đọc). Phát biểu dải là đầu vào của GC3 (hiện trên Invest). Hạng T3 vì có migration 154
(cột `value_low` của `field_assertions`). Thiết kế: `design_doc`.

## Criteria

- AC-1 (cross-layer): Given tin căn hộ S03 sống thiếu m², có số phòng ngủ, gắn trục/toà/phân khu, và nhóm cùng chỗ × cùng PN có
  ≥ 5 tin có số (mẫu mức X gồm mọi tin có số thuộc X, kể cả tin gắn sâu hơn), When chạy `node pipeline/scripts/dien-tich-suy-ra.mjs --write`, Then mỗi post của tin có đúng một phát biểu sống
  `living_area` lớp `inferred`, `e1_rule`, `rule_id` theo mức (`dtsr-truc` | `dtsr-toa` | `dtsr-phan-khu`), `value_low` = phân vị
  10 và `value` = phân vị 90 của mẫu (làm tròn 0,1 m²), mức là mức sâu nhất đủ mẫu, evidence mang `living_area_source:
  "Estimated"`, `muc`, `nhom`, `pn`, `n`.
- AC-2: Given tin có m² > 0, tin không phải căn hộ, tin không gắn, tin thiếu PN, hay nhóm dưới 5 mẫu ở mọi mức, When chạy lệnh,
  Then tin đó không có phát biểu `dtsr-*` nào; mẫu không bao giờ lấy từ danh mục (S08, S16) hay từ tin nguồn khác S03.
- AC-3 (cross-layer): Given bản chép DB máy thu, When chạy `--write` rồi `resolve_offer_fields` cho mọi tin được suy, Then băm
  của `sale_offers.area_m2`, `price_perm2`, `offer_price_rank` (bỏ cột giờ chung), `project_area_band`,
  `offer_inferred_price_range` trước và sau bằng nhau, cột của `sale_offer_records` không đổi ngoài `field_provenance`, và phát
  biểu suy ra chỉ hiện trong `field_provenance` dạng `goi_y`.
- AC-4: Given dữ liệu không đổi, When chạy `--write` lần hai, Then 0 dòng chèn, 0 dòng rút; Given dải của một nhóm đổi, một tin
  có số mới, một tin rời nhóm hay một tin nghỉ, When chạy lại, Then phát biểu cũ bị rút kèm `retract_reason` nêu lý do và phát
  biểu mới (nếu còn) được chèn; không bao giờ có hai phát biểu `dtsr-*` sống cho cùng post.
- AC-5: Given migration 154 áp trên DB thử, Then `field_assertions` có cột `value_low`; chèn `value_low` cho trường khác
  `living_area`, lớp khác `inferred`, method khác `e1_rule`, giá trị không phải số dương, hay `value_low` lớn hơn `value` so theo
  SỐ (100 với 64 bị từ chối; 95 với 105 và 9.5 với 12.0 được nhận) đều bị từ chối với thông điệp nêu luật; áp lại không lỗi;
  tệp lùi bỏ cột và trigger.
- AC-6: Given `--thu-nguoc` trên bản chép DB máy thu, When giấu số của từng tin có số, chọn mức sâu nhất còn ≥ 5 mẫu sau khi giấu
  (hết mức thì tin không vào tập thử) và dựng lại dải theo đúng luật AC-1, Then lệnh in theo loại (bán, thuê) × mức: số tin thử,
  tỉ lệ số thật nằm trong dải, độ rộng dải trung vị; thoát 0 khi tỉ lệ trúng của bán, của thuê và của mỗi mức có ≥ 30 tin thử đều
  ≥ 80 % (ngưỡng chốt ở Cổng Phạm vi, Hỏi-1), thoát 1 nêu loại hay mức dưới ngưỡng.
- AC-7 (theo Hỏi-4): Given một toà × PN có ≥ 3 căn danh bạ mang diện tích (phát biểu `Unit` `living_area`) mà trung vị nằm ngoài dải, When chạy
  `--doi-chieu-danh-muc --write`, Then có đúng một thẻ `review_queue` `data_quality` mở với `item_id
  'dtsr-danh-muc:<building_key>:<pn>'` nêu dải, trung vị danh mục, nguồn, số căn; chạy lại không thêm thẻ; trung vị trong dải thì
  không có thẻ.
- AC-8: Given lượt nạp S03 (`pipeline/transform-zalo.mjs`), When bước diện tích suy ra chạy sau bước ghép trục, Then nhật ký có
  một dòng số đếm (chèn, rút, theo mức); bước lỗi chỉ in `JOB WARN` và lượt nạp vẫn xong với phát biểu của lượt trước giữ nguyên.
- AC-9: Given `pipeline/mappings.yaml`, Then có mục `living_area_source` trỏ field DD `LivingAreaSource`, lookup `AreaSource`, giá
  trị `Estimated` (không extension mới), và `vocab.generated.*` sinh lại khớp (test sinh từ vựng xanh).

## Coverage

Trục × giá trị, số đếm trên DB máy thu 02/12 (chỉ đọc). Cột «ai đọc phía sau»: GC3 đọc phát biểu dải; /ops đọc thẻ.

| Trục | Giá trị | Số (bán · thuê) | Ai đọc phía sau | AC |
|---|---|---|---|---|
| Mức gắn | trục · toà · phân khu · không gắn | 23·23 · 242·1.813 · 276·1.002 · 619·2.182 | GC3 (nhãn mức) | AC-1, AC-2 |
| Mức của dải (≥ 5, gộp loại, mẫu gồm tin gắn sâu hơn) | trục · toà (gồm lên từ trục) · phân khu · lên phân khu · thiếu mẫu | 1·1 · 89·496 · 131·449 · 0·0 · 310·1.876 | GC3 | AC-1, AC-2 |
| Thử ngược p10–p90 (02/12) | bán · thuê · theo mức | 88 % (1.256 tin) · 82 % (211) · toà thuê 80 %, phân khu 85/84 % | Cổng Phạm vi | AC-6 |
| Có m² | thiếu · có | 1.160·5.020 · 2.779·1.021 | thước giá (không đổi) | AC-2, AC-3 |
| PN / WC | có PN · có WC | 6.050/6.180 · 0/6.180 | — | AC-1 |
| Loại tin | bán · thuê | đo trúng riêng | Cổng Phạm vi | AC-6 |
| Vòng đời phát biểu | mới · giữ · dải đổi · tin có số · rời nhóm · tin nghỉ | ca dựng trong DB thử | GC3 | AC-4 |
| Danh mục | trong dải · ngoài dải · < 3 căn | 163.372 phát biểu Unit | /ops | AC-7 |
| Chỗ chạy | lệnh tay · lượt nạp · lượt nạp lỗi | — | vận hành | AC-8 |

## Ngân sách

Một lượt `--write` trên DB máy thu: đọc hai view gắn + một câu phân vị theo nhóm (ước < 30 s); thử ngược tương tự × số mức.

## Out of scope

- Hiện dải, lọc, khoảng giá/m² suy ra trên Invest và đồng bộ cloud — hàng GC3.
- Dải mức dự án (CG16 đã có `project_area_band` cho khoảng giá/m²).
- Nhà, đất, phòng; nguồn khác S03; phân biệt thông thuỷ / tim tường trong mẫu.

## Đường đo

- Ngưỡng sống «thử ngược giấu số, tách bán và thuê» → `--thu-nguoc` (AC-6), số đọc thẳng từ lệnh trên bản chép DB máy thu.
- «Băm area_m2, price_perm2 và thước trước sau bằng nhau» → AC-3.
- «S08 lệch dải thì có thẻ ở /ops» → AC-7 theo lối Hỏi-4 chọn (danh bạ căn thay S08, hay hoãn).

## Hỏi ở Cổng Phạm vi

- Hỏi-1 — cặp dải × ngưỡng: dải p10–p90, nhóm ≥ 5 tin có số, ngưỡng thử ngược ≥ 80 % theo loại và theo mức (đo 02/12: bán 88 %,
  thuê 82 %). Lối khác: p5–p95 (91/87 %, rộng hơn ~1,4 m²) hay min–max (96/92 %, rộng ~9 m²).
- Hỏi-2 — nhận dải mức phân khu (thống kê theo nhóm, rule `dtsr-phan-khu`)? Khuyến nghị có; không nhận thì 131 tin bán, 449 tin
  thuê mất dải.
- Hỏi-3 — dựng dải từ tin có số của cả bán và thuê? Khuyến nghị có (diện tích căn không theo loại tin); lối khác tách theo loại.
- Hỏi-4 — đối chiếu lệch dùng diện tích căn danh bạ (S16 chủ yếu) thay S08 của lời hàng? Khuyến nghị có, thẻ ghi nguồn, câu ngưỡng
  sống của ô sửa thành «danh mục lệch dải thì có thẻ ở /ops». Lối khác: hoãn đối chiếu (AC-7 ra ngoài phạm vi).

## Known limits

- Mẫu là số môi giới ghi (thông thuỷ hay tim tường lẫn nhau, lệch ~8–10 %); evidence ghi `co_so: "tin-rao"`, nhãn trên cổng do
  GC3 nói.
- Tin thiếu m² hôm nay không có số WC, nên nhóm theo WC chưa dùng tới (luật vẫn tách WC khi tin có).

## Notes

- Known limits — chọn ở Cổng Bằng chứng 2026-12-05:
  - Ngoài-1: danh sách tệp mỗi phép kiểm khai theo dõi còn thiếu tệp lõi, nên sửa các tệp ấy sau gộp thì máy không tự biết phải đo lại.
- Migration 154 do GS cấp (02/12) — số duy nhất của hàng.
- RESO: `LivingAreaSource` + lookup `AreaSource` (`Estimated`) là field DD 2.0 — không extension; `AssertedValueLow` của resource
  `FieldAssertion` đã khai ADR-0013 §6.
- Đối chiếu dùng diện tích căn danh bạ (phát biểu `Unit`, chủ yếu S16) vì `stg_s08_inventory` không có diện tích theo toà × PN.
