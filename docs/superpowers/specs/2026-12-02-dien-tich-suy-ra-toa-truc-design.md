# GC2 — Diện tích suy ra theo toà, trục, phân khu (dien-tich-suy-ra-toa-truc)

Hàng GC2, đợt `gan-can-s03-0411`, mốc MS5c (10/12). Cổng Đáng: Mạnh «GC2: build» (02/12). Đứng trên PL36 (gắn trục). Hàng GC3
(`dien-tich-suy-ra-len-cong`) đọc phát biểu của hàng này để hiện dải trên Invest; GC2 không đụng cổng, không đụng cloud.

## Vấn đề

Tin căn hộ S03 thường không ghi m²: người trong nhóm biết dự án và toà nên bài chỉ nói toà, số phòng. Thiếu m² thì tin không có
giá/m², không vào thước giá. Đo 02/12 trên DB máy thu (chỉ đọc), tin căn hộ S03 đang sống:

| Loại | Thiếu m² | Có m² |
|---|---:|---:|
| Bán | 1.160 | 2.779 |
| Thuê | 5.020 | 1.021 |

Tin thiếu m² theo mức gắn (view `offer_unit`, `offer_building`, trạng thái `gan`):

| Loại | Trục | Toà | Phân khu | Không gắn |
|---|---:|---:|---:|---:|
| Bán | 23 | 242 | 276 | 619 |
| Thuê | 23 | 1.813 | 1.002 | 2.182 |

Tin thiếu m² CÓ số phòng ngủ: 6.050/6.180; có số WC: 0 (cột `bathrooms` của tin thiếu m² trống hết).

Theo luật §3 (mẫu mức X gồm cả tin gắn sâu hơn, ≥ 5 tin có số, gộp bán và thuê), tin thiếu m² nhận dải: bán 221 (trục 1 · toà
89 · phân khu 131), thuê 946 (trục 1 · toà 496 · phân khu 449). Hôm nay không tin gắn toà nào lên được phân khu (tin gắn toà không
mang phân khu). Còn lại thiếu mẫu (bán 310, thuê 1.876) hay không gắn (bán 554, thuê 2.143).

Thử ngược đo trước thẻ (02/12, chỉ đọc; giấu từng số, dựng lại dải theo luật §3):

| Loại · mức | Tin thử | p10–p90 trúng | p5–p95 | min–max | Rộng p10–p90 (trung vị) |
|---|---:|---:|---:|---:|---:|
| Bán · cả | 1.256 | 88 % | 91 % | 96 % | 5,0 m² |
| Bán · trục / toà / phân khu | 249 / 798 / 209 | 91 / 89 / 85 % | 91 / 92 / 91 % | 93 / 97 / 94 % | 0,0 / 7,2 / 8,4 |
| Thuê · cả | 211 | 82 % | 87 % | 92 % | 8,0 m² |
| Thuê · toà / phân khu | 122 / 88 | 80 / 84 % | 87 / 89 % | 93 / 92 % | 7,6 / 8,3 |

Số tròn môi giới hay ghi làm dải p10–p90 trúng cao hơn kỳ vọng lý thuyết của dữ liệu liên tục.

## Nguyên tắc (từ trang tri thức «Gắn tin S03 vào căn và diện tích suy ra», chốt 04/11)

- Tin có ghi số là nguồn dựng dải; danh mục S08 chỉ đối chiếu nội bộ (không dựng dải từ S08).
- Ở mức toà, trục, phân khu kèm loại căn, một số duy nhất sai nhiều → hiện DẢI và nói rõ là suy ra.
- Diện tích suy ra KHÔNG vào cột diện tích của tin, giá/m² hay thước giá (môi giới ghi thông thuỷ hay tim tường khác nhau).
- Phân khu thuộc họ Vùng: dải ở mức này là thống kê theo nhóm, ghi luật riêng.

## Thiết kế

### 1. Phát biểu dải (migration 154)

Một phát biểu `field_assertions` cho mỗi tin được suy: `resource_name='Property'`, `subject_key='S03:<post_id>'` (mọi post của
tin), `field='living_area'`, `value` = cận trên (`AssertedValue`), cột mới `value_low` = cận dưới (`AssertedValueLow`, ADR-0013 §6
đã khai), `evidence_tier='inferred'`, `method='e1_rule'`, `rule_id` = `dtsr-truc` | `dtsr-toa` | `dtsr-phan-khu`,
`method_version='dien-tich-suy-ra@154'`, `evidence` = `{ muc, nhom, pn, wc, n, p10, p90, living_area_source: "Estimated",
co_so: "tin-rao", offer_id }`.

Migration 154 (số GS cấp):
- `ALTER TABLE field_assertions ADD COLUMN IF NOT EXISTS value_low text` — văn bản như `value` (cùng khuôn số).
- Trigger mới `field_assertions_dai_154` BEFORE INSERT: `value_low` khác NULL chỉ khi `field='living_area'`, `evidence_tier=
  'inferred'`, `method='e1_rule'`; là số dương và `value_low::numeric ≤ value::numeric` (so theo SỐ, không theo chữ). Trigger 113 (số m² dương ≤ 100.000) giữ cho `value`.
- Không đổi khoá duy nhất `(subject_key, field, value_key, method, rule_id)`: dải đổi thì rút dòng cũ trước khi chèn (mục 4).

Vì sao một cột và không phải bảng riêng: phát biểu là nơi mọi giá trị máy tạo ra sống (ADR-0013 §6); GC3 đọc phát biểu như PL18.
Vì sao không mã hoá «55-63» trong `value`: trigger 113 và `assertion_value_key` đòi một số.

### 2. Nhãn nguồn — tra RESO DD trước (ADR-0011)

DD 2.0 có field chuẩn `LivingAreaSource` với lookup `AreaSource` (Appraiser · Assessor · Builder · Estimated · Owner · Plans ·
PublicRecords · Other · SeeRemarks — `docs/architecture/reso-khung-phan-loai.md` dòng 36). Giá trị `Estimated` có sẵn → KHÔNG
tạo extension. `pipeline/mappings.yaml` thêm mục `living_area_source` (`dd: LivingAreaSource`, lookup `AreaSource`, giá trị
dùng `Estimated`), sinh lại `vocab.generated.*`. `AssertedValueLow` thuộc resource `FieldAssertion` (đã là extension trong sổ
ADR-0013 §9, `AssertedValueLow` khai ở §6) — không thêm dòng sổ mới.

### 3. Dựng dải

- Tập suy: tin S03 sống, `property_type='apartment'`, `area_m2` NULL hay 0, có `bedrooms`, gắn `gan` ở trục (`offer_unit.muc` ∈
  {truc, can}), toà (`building_key` của `offer_unit` hay `offer_building`) hoặc phân khu (`offer_building.subzone_node_id`).
- Tập mẫu của mức X (trục, toà, phân khu): MỌI tin S03 sống, căn hộ, `area_m2` > 0 thuộc X, kể cả tin gắn sâu hơn (tin gắn trục
  thuộc toà của trục, tin gắn toà có phân khu thuộc phân khu ấy), cùng `bedrooms`; cùng `bathrooms` khi tin suy có WC (hôm nay 0
  tin). Gộp bán và thuê (Hỏi-3). Mẫu đếm theo tin, mỗi tin một số.
- Mức: lấy mức sâu nhất của tin (trục → toà → phân khu) mà nhóm × PN có ≥ `n_min` mẫu (Hỏi-4, khuyến nghị 5); không đủ thì lên
  mức trên; hết mức thì không suy.
- Dải: phân vị 10 và 90 của mẫu (nội suy tuyến tính, `percentile_cont`), làm tròn 0,1 m² (Hỏi-4).
- Thuần SQL trong một tệp `pipeline/sql/430_dien_tich_suy_ra.sql` (đọc view sống, ghi phát biểu), gọi bằng
  `pipeline/lib/dien-tich-suy-ra.mjs` (một giao dịch, trả số đếm).

### 4. Cập nhật và rút

Mỗi lượt dựng lại tập dải mong muốn D. Phát biểu sống của rule `dtsr-*` không nằm trong D (dải đổi, tin có số, tin rời nhóm,
tin nghỉ) → rút (`retracted_at`, `retract_reason` = `dtsr: dải đổi` | `dtsr: tin có số` | `dtsr: hết nhóm`). Dòng trong D chưa có
→ chèn. Chạy lại trên dữ liệu không đổi: 0 rút, 0 chèn.

### 5. Không đổi gì của tin và thước

- Bộ phân xử `resolve_offer_fields` chỉ đưa phát biểu suy ra vào `field_provenance` dạng `goi_y` (như mọi phát biểu `inferred`
  khác), không vào cột (061 «suy luận không bao giờ»). Cột `area_m2`, `price_perm2` của tin và các bảng thước (`offer_price_rank`,
  `project_area_band`, `offer_inferred_price_range`) không đọc `field_assertions` living_area → không đổi.
- Hàng này không sửa `sync-cloud`: phát biểu không lên cloud (GC3 làm).

### 6. Đối chiếu danh mục → thẻ /ops

Lời hàng nói «S08 lệch dải». Đo 02/12: diện tích theo căn của danh bạ nằm ở phát biểu `Unit` (`living_area`, 163.372 dòng
`fact`/`source_field` cùng `bedrooms`, nạp từ danh mục — S16 là chủ yếu); bảng `stg_s08_inventory` chỉ có `land_area`,
`construction_area` cấp dự án, không theo toà × PN. Nên đối chiếu dùng phát biểu `Unit` của các căn thuộc toà (khớp
`units.building_key`) cùng số PN, nêu nguồn (S08/S16) trong thẻ. Nhóm toà × PN có ≥ 3 căn danh bạ mà trung vị diện tích danh bạ
nằm ngoài dải → một thẻ `review_queue` loại `data_quality`, `item_id = 'dtsr-danh-muc:<building_key>:<pn>'` (không chèn khi đã có
thẻ mở cùng mã), evidence `{ dai: [p10, p90], danh_muc_trung_vi, n_danh_muc, nguon, n_mau }`. Thẻ hiện ở /ops/review hạng mục
«Khác» (không đổi app). Danh mục không bao giờ dựng dải.

### 7. Chỗ chạy

`pipeline/transform-zalo.mjs`: bước `buocDienTichSuyRa` ngay sau `buocGhepCan` (PL36), giao dịch riêng, lỗi in `JOB WARN` và lượt
nạp vẫn xong — như hai bước ghép trước nó. Lệnh tay: `node pipeline/scripts/dien-tich-suy-ra.mjs [--write] [--thu-nguoc]
[--doi-chieu-s08]` — mặc định chạy khô (in số sẽ chèn/rút, không ghi).

### 8. Thử ngược (ngưỡng sống của ô cơ hội)

`--thu-nguoc`: với mỗi tin có số, giấu số của nó (bỏ khỏi mẫu), chọn mức sâu nhất còn ≥ 5 mẫu sau khi giấu (không đủ thì lên mức,
hết mức thì tin không vào tập thử — không tính trượt), dựng dải theo đúng luật mục 3, kiểm số thật có nằm trong dải. In theo loại
(bán, thuê) × mức: số tin thử, tỉ lệ trúng, độ rộng dải trung vị. Thoát 1 khi tỉ lệ trúng của một loại, hay của một mức có ≥ 30
tin thử, dưới ngưỡng (Hỏi-1, khuyến nghị 80 %). Chỉ đọc.

## Hỏi ở Cổng Phạm vi (chỉ người có)

- Hỏi-1 — cặp dải × ngưỡng: dải p10–p90 từ nhóm ≥ 5 tin có số, ngưỡng thử ngược ≥ 80 % cho từng loại và từng mức có ≥ 30 tin thử
  (đo 02/12: bán 88 %, thuê 82 %). Lối khác: p5–p95 (91/87 %, rộng hơn ~1,4 m²) hay min–max (96/92 %, rộng ~9 m²).
- Hỏi-2 — nhận dải mức phân khu (thống kê theo nhóm, rule `dtsr-phan-khu`)? Khuyến nghị có. Không nhận thì 131 tin bán, 449 tin
  thuê mất dải.
- Hỏi-3 — dải dựng từ tin có số của cả bán và thuê (diện tích căn không phụ thuộc loại tin; đo trúng riêng)? Khuyến nghị có. Lối
  khác: tách theo loại — ít mẫu hơn, nhất là bán.
- Hỏi-4 — đối chiếu lệch dùng diện tích căn danh bạ (S16 chủ yếu) thay cho S08 của lời hàng? Khuyến nghị có (S08 không có diện
  tích theo toà × PN). Lối khác: hoãn đối chiếu tới khi S08 có diện tích theo căn — AC-7 ra ngoài phạm vi.

## Ngoài phạm vi

- Hiện dải trên Invest, lọc diện tích, khoảng giá/m² suy ra trên cổng, đồng bộ cloud — hàng GC3.
- Dải mức dự án (đã có `project_area_band` của CG16 cho khoảng giá/m²).
- Suy diện tích cho nhà, đất, phòng; cho nguồn khác S03.
- Phân biệt thông thuỷ / tim tường trong mẫu (evidence ghi `co_so: tin-rao`).
