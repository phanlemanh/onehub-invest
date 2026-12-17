# DA15 — Chỗ ghi thuộc tính của dự án và phân khu (kho-thuoc-tinh-du-an)

Hàng DA15 (`docs/plan/lo-trinh.json`) · mốc MS5b (14/12) · luật L1–L12: `docs/architecture/mo-hinh-danh-ba-du-an.md` §3.2 · ADR-0011, 0016.
**Miễn «con số trên màn đổi»:** hàng nền. Áp xong vẫn 0 giá trị; DA16, DA11 mới đổ giá trị.

## 1. Vấn đề

Dự án và phân khu chưa có chỗ ghi «chủ đầu tư là ai, theo nguồn nào». Bảng phát biểu `field_assertions` chỉ nhận tin, toà, trục, căn.
Đo 04/12 trên DB máy thu (chỉ SELECT): **0** phát biểu cấp dự án, **0** chủ đầu tư ở cấp toà.

## 2. Bảng phủ ca (DB máy thu, 04/12)

| Chiều | Ca | Số | Phải ra gì | Ai đọc phía sau |
|---|---|---|---|---|
| Nút | dự án đang dùng | 660 | nhận phát biểu `Subdivision` | DA16, DA11, DN4, KT1 |
| | trong đó bậc «một lời khai» | 640 | nhận; L8 chỉ cấm gắn tin và lên Invest | DA16, DA20 |
| | phân khu đang dùng | 75 | nhận phát biểu `Complex` | như trên |
| | phân khu đã nghỉ (`meta.nghi`) | 7 | từ chối ghi; phát biểu cũ không hiện ở view | — |
| | 3 nút loại `building` (phân khu Grand Park, L1) | 3 | nhận như `Complex` tới khi DA1 đổi loại | 17 toà |
| | phân khu nằm dưới phân khu | 18 | leo từng nấc tới dự án | kế thừa CĐT |
| | phân khu nằm dưới nút `building` | 1 | như trên | kế thừa CĐT |
| | dự án có dự án cha (L2) | 0 hôm nay | **không** leo qua dự án đầu tiên gặp: dự án con thường khác chủ đầu tư | kế thừa CĐT |
| Toà (937) | nút vùng là dự án | 644 | CĐT của dự án ấy | Danh bạ |
| | nút vùng là phân khu | 276 | CĐT của phân khu nếu có, không thì lên dự án | Danh bạ |
| | nút vùng là `building` cũ | 17 | như phân khu | Danh bạ |
| Nguồn sau này | S08: đã nối / nút / nút có CĐT | 159 / 154 / 154; 0 nút có hai CĐT khác nhau; 200 toà sẽ kế thừa | DA16 | — |
| | S08 (190 dự án): địa chỉ 190 · CĐT 190 · sở hữu 160 · diện tích 118 · tiến độ 51 · điểm 186 | | | DA16 |
| | S07 (410): địa chỉ 409 · CĐT 214 · pháp lý 168 · diện tích 309 · số căn 205 · số toà 165 · trạng thái 409 · điểm 409 | | | DA11 |
| Lệch nguồn | một nguồn / hai nguồn cùng giá trị / hai nguồn khác giá trị / người quyết | 0 hôm nay | thắng / thắng / để trống, cờ lệch / người thắng | thẻ (DA16) |
| Giá trị có sẵn trong `meta` | `legal_note` | 1 (Ecopark) | rút, xem §6 | — |
| | `diem` (toạ độ S08) | 146 nút, 0 chỗ trong mã đọc | để DA16 chuyển, xem §6 | — |
| | `city` | 20 | giữ: tên thành phố để nối, không phải thuộc tính công bố | `danh-ba-vat-the` |

Ngoài phạm vi vì: nhà thấp tầng (DA12), cấp căn và tin (DA16, DA17), cấp toà ngoài các trường ở §3.

## 3. Trường, loại đối tượng, RESO

Tra `research-local/reso/dd-2.1.json` ngày 04/12: DD 2.1 có 43 resource, **không** có `Subdivision`, `Complex`. Cả hai là resource local
(extension, ADR-0016 §11), dùng lại tên field của `Building`. `D` = Subdivision, `P` = Complex, `T` = Building.

| Mã | Field DD 2.1 | Nơi ghi | Miền giá trị |
|---|---|---|---|
| builder_name | BuilderName | D P T | chữ, ≥ 2 ký tự |
| unparsed_address | UnparsedAddress | D P T | chữ |
| street_raw | StreetName | D P T (tin giữ như cũ) | chữ |
| street_number | StreetNumber | D P T (tin giữ như cũ) | chữ, khác «0» |
| latitude, longitude | Latitude, Longitude | D P T (tin giữ như cũ) | 8–24 và 102–118 (gồm quần đảo) |
| lot_size_area | LotSizeArea | D P (căn, tin giữ như cũ) | số m² > 0; trần 100.000 m² của 113 chỉ còn cho tin và căn |
| number_of_units_total | NumberOfUnitsTotal (Building) | D P T | số nguyên > 0 |
| number_of_buildings_total | NumberOfBuildingsTotal (Building) | D P | số nguyên > 0 |
| development_status | DevelopmentStatus | D P T | proposed · site_plan_filed · site_plan_approved · under_construction · completed |
| documents_available | DocumentsAvailable (nhiều giá trị, lookup mở) | D P T | so_hong · so_do · hop_dong_mua_ban · cho_so · quyet_dinh_chu_truong · giay_phep_xay_dung · du_dieu_kien_ban |
| building_id | BuildingId | T | chữ |
| short_term_rental_allowed_yn | ShortTermRentalAllowedYN | D P T | true · false |
| lease_restrictions_yn | LeaseRestrictionsYN | D P T | true · false |
| certificate_of_occupancy_yn | CertificateOfOccupancyYN | D P T | true · false |
| parcel_number | ParcelNumber | D P T | chữ |
| zoning | Zoning | D P T | chữ |
| common_interest | CommonInterest | D P T | condominium · planned_development · community_apartment |
| association_name | AssociationName | D P T | chữ |
| project_scale | extension | D | dai_do_thi · khu_do_thi · cum_toa · toa_don |
| sales_status | extension | D P | sap_mo_ban · dang_mo_ban · da_ban_het |
| handover_date | extension | D P T | ngày ISO |
| construction_start_date | extension | D P | ngày ISO |
| land_use_term | extension | D P T | lau_dai · co_thoi_han |
| land_use_expiration_date | extension | D P T | ngày ISO |
| delivery_standard | extension | D P | tho · co_ban · hoan_thien · day_du_noi_that |
| building_coverage_ratio | extension | D | số trong (0, 100] |

`area_id` giữ như cũ (toà, tin): phường của nút đi theo `asset_nodes.area_ids`.
Không khai: `SourceSystemName`, `OriginatingSystemName`, tên nguồn thật. Mã `S0x` nằm trong `evidence`.
Ô được phép ở bảng trên: D 26, P 24, T 20, cộng 70.

Field ưu tiên 1–2 của §9.4 (danh-ba-du-an-0811) không làm ở hàng này (**Hỏi-2** ở Cổng Phạm vi):

| Field | Xử | Vì sao |
|---|---|---|
| ParentSubdivisionKey | đã có | `asset_nodes.parent_id` |
| ComplexName trên tin | đã có | `subzone_node_id` trên tin |
| AreaBasis | đã có | hai trường riêng `living_area`, `building_area_total` |
| PropertyUnitTypes, BasementLevelsTotal, UnitsPerFloorMin/Max | hoãn sang DA16 | chỉ DA16 có nguồn |
| MarketTier, EarlyPaymentPrice | hoãn, chưa có hàng | thuộc tính của tin, không phải của dự án |
| CityCode | hoãn sang DN4 | field xuất API, suy từ phường |
| FoundationArea | hoãn sang DA12 | thuộc lô thấp tầng |

Bỏ hẳn `BalconyDirection`. Field ưu tiên 3 không làm.
Trường chưa nguồn nào có giá trị (mã công trình, cho thuê ngắn hạn, thửa, quy hoạch…) vẫn mở vì ghi chú hàng nêu tên từng trường.

## 4. Ghi và phân xử

- Khoá đối tượng `node:<id>`, đúng dạng bí danh đang dùng. `Subdivision` chỉ nút `project`; `Complex` chỉ nút `subzone` hay ba nút `building`
  cũ. Nút phải có và chưa nghỉ. Trường sai nơi ghi hay giá trị ngoài miền bị từ chối, thông báo gọi tên trường.
- Migration `171_kho_thuoc_tinh_du_an.sql` (số do GS cấp; bản đầu 162, đổi 08/12 khi làm lại trên nền 169 của TS1: giấy tờ dự án là trục `project_documents`, trường `documents_available` dùng chung với tin): mở CHECK `resource_name`, `subject_key`, `field`; thân `field_assertions_vat_the_082` giữ luật 131 và thêm luật nút;
  một trigger riêng kiểm miền giá trị. Dòng cũ không đổi.
- Phát biểu nút không phải `hitl` phải mang `rule_id` bắt đầu bằng mã nguồn (`S08:`) và `evidence.nguon` cùng mã; thiếu thì từ chối. Nhờ đó
  hai nguồn cùng giá trị là hai dòng sống, không bị chỉ mục duy nhất của 045 nuốt mất.
- Mỗi nút × trường × nguồn tối đa một giá trị sống (chỉ mục duy nhất riêng phần), trừ `documents_available`. Nguồn đổi giá trị thì bộ ghi rút
  dòng cũ trước; không rút mà ghi thì DB từ chối.
- Hàm 113 sửa: trần 100.000 m² chỉ áp cho `Property` và `Unit`; mọi luật khác của 113 giữ nguyên.
- Trường mới ở `Property`, `Stack`, `Unit`: từ chối. Luật cũ của trường cũ giữ nguyên.
- View `v_node_attributes`: một dòng mỗi nút × trường. Bỏ phát biểu đã rút, lớp suy luận và nút nghỉ. Người quyết (`hitl`) thắng; không có thì
  xét lớp cao nhất; cùng giá trị (so sau chuẩn hoá) thì lấy; khác thì `value` trống, `conflict = true`. Hai lời `hitl` khác nhau cũng là lệch.
  Không nguồn nào tự thắng (§1.3 mô hình). `documents_available`: có lời `hitl` thì chỉ lấy tập của người, không thì gom hợp; không lệch.
  So «cùng giá trị»: chữ bỏ hoa thường và dấu cách thừa · số so theo trị («100» = «100.0») · diện tích làm tròn 1 m² · ngày so theo tháng ·
  toạ độ làm tròn 4 số lẻ, xét vĩ độ và kinh độ thành một cặp (một bên lệch thì cả cặp lệch; thiếu một bên thì cả cặp trống).
  Khi cùng giá trị mà viết khác nhau, lấy dạng nhỏ nhất theo thứ tự chữ, nên thứ tự ghi không đổi kết quả.
- View `v_project_attributes`: mỗi nút đang dùng một dòng, mỗi trường một cột; đọc từ view trên. Đây là «cột cấp dự án». Dùng view, không
  thêm cột `asset_nodes`, vì bảng ấy đi cloud, và view không bao giờ cũ.

## 5. Chủ đầu tư kế thừa xuống toà

Lệnh `pipeline/ke-thua-chu-dau-tu.mjs`: mặc định chỉ đếm, `--ghi` mới ghi, chỉ DB máy này.
1. Với mỗi toà đang dùng, đi từ nút vùng hiệu lực (`v_toa_nut_vung`) lên, dừng ở nút đầu có CĐT; gặp dự án thì dừng hẳn. Gặp nút lệch thì dừng,
   không kế thừa, đếm vào «lệch». Tối đa 16 nấc.
2. Toà đã có phát biểu CĐT không phải kế thừa: không ghi; khác giá trị thì đếm «mâu thuẫn» và in khoá toà. Thẻ duyệt làm ở DA16.
3. Ghi `registry_inherit` · `inferred`, bằng chứng gồm nút, id phát biểu gốc, `catalog_tier` của nút.
4. Chạy lại không nhân dòng. Giá trị đổi, toà đổi nút, nút nghỉ, nút thành lệch, phát biểu gốc rút, toà có chủ đầu
   tư riêng, toà gộp hay nghỉ: rút dòng kế thừa cũ kèm lý do, ghi dòng mới nếu còn giá trị.
Toà đã gộp hay nghỉ: không ghi mới, chỉ rút. Bộ phân xử của nút bỏ qua lớp suy luận nên không tự nuôi.
Lệnh chưa vào chuỗi chạy đêm: DA16 đặt lịch khi có giá trị. Không tự động hoá một lệnh luôn ra 0.

## 6. Giá trị đang nằm thẳng trong `meta`

- `legal_note` (1 nút, Ecopark, ghi từ 026): «Hưng Yên (cũ) — sáp nhập Hà Nội 2025». Không phải pháp lý dự án, và trái với mã phường Hưng Yên
  của chính nút. **Rút** khỏi `meta`, ghi giá trị cũ vào `ops_audit`. Chỉ xoá khi đúng nguyên giá trị ấy.
- Rào: trigger `asset_nodes` từ chối khoá `meta` trùng tên trường ở §3 hay `legal_note` (chỉ xét khoá mới hay đổi giá trị). INSERT có
  slug đã tồn tại thì bỏ qua rào, để chạy lại 026 (`ON CONFLICT DO NOTHING`) vẫn không lỗi.
- `diem` (146 nút): bộ nối S08 ghi làm căn cứ lúc đúc nút. **Hỏi-1** ở Cổng Phạm vi.

## 7. Áp lên máy thu, lùi

Làm đủ năm thứ trong `_acceptance/kho-thuoc-tinh-du-an/ap-may-thu/`: lệnh áp · số chạy thử · sao lưu · cách lùi · lệnh kiểm sau.
Số chờ sau khi áp: 0 phát biểu mới, 1 `legal_note` về 0, view 735 dòng trống (660 + 75) cộng 3 nút cũ = 738. Lùi, theo thứ tự:
bỏ trigger `asset_nodes` → trả `legal_note` từ `ops_audit` → bỏ hai view, chỉ mục mới, trigger miền giá trị → trả thân hàm 113 và 131 → trả CHECK →
gỡ dòng `ref_lookup` mới. Đã có dòng nút thì rút dòng, giữ CHECK và `ref_lookup`, phần còn lại vẫn lùi. Không DDL cloud, không sync: DN4 lo.
Dòng Ecopark đổi ở cloud ở lượt sync thường kế tiếp vì `asset_nodes` đi cloud; nêu trong hồ sơ áp.

## 8. Cần phán

Vùng thêm ngoài khai ban đầu: `pipeline/lib/vocab.generated.mjs`, `agent/src/vocab.generated.ts`, `app/src/lib/vocab.generated.ts`,
`pipeline/dq-enum-vocab.mjs`, `pipeline/ke-thua-chu-dau-tu.mjs`, `pipeline/scripts/vocab.test.mjs`, `pipeline/test-nua.json`, `CONTEXT.md`.

- **Hỏi-1 (Mạnh):** `diem` của 146 nút để DA16 chuyển thành phát biểu (khuyên), hay chuyển ngay? Chuyển ngay phải sửa bộ nối S08 và ghim lại
  hồ sơ của nó. Để DA16 thì điều kiện «0 giá trị ghi thẳng» còn một ngoại lệ có tên; không bộ nào đọc `diem`.
- **Hỏi-2 (Mạnh):** cắt các field ưu tiên 1–2 ở bảng cuối §3 (khuyên cắt): ba field đã có chỗ khác, bảy field chưa có dữ liệu để ghi.
- **Hỏi-3 (Mạnh):** kéo DA16 vào MS5b (khuyên kéo)? DA15 một mình không làm số nào trên màn đổi. DA16 đổ chủ đầu tư S08 cho 154 nút và 200 toà
  kế thừa theo. Không kéo thì mốc đóng với 0 chủ đầu tư.
