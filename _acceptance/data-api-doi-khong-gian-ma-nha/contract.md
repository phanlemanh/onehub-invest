---
schema_version: 1
feature: Lập trình viên của khách API nhận mã nhà (universalPropertyId) trong không gian tên của VNRE thay cho urn:onehub:upi:, và việc đổi xong TRƯỚC khi cấp khoá thật đầu tiên cho đối tác, để không đối tác nào lưu mã cũ
slug: data-api-doi-khong-gian-ma-nha
owner: phanlemanh@gmail.com
risk_tier: T3
surfaces: [api]
status: implemented
approved_by: Mạnh
approved_at: 2026-12-14T03:39:09Z
design_doc: docs/superpowers/specs/2026-12-14-data-api-doi-khong-gian-ma-nha-design.md
---

# Acceptance Contract: data-api-doi-khong-gian-ma-nha

## Context

Hàng PB37 «đổi không gian tên mã nhà», đợt `cong-nha-phat-trien-1212`, mốc MSA-sau. Hỏi-1 của PB36 (Mạnh duyệt 13/12 08:40Z) giữ
`urn:onehub:upi:` trong PB36 và tách hàng này, phải xong TRƯỚC khoá thật đầu tiên. Thứ tự trước khoá thật: PB36 gộp → PB37 gộp và áp
→ PB38 bản mẫu chạy → lời riêng của Mạnh.

Hạng T3: migration mới trong `db/migrations/**`, ghi lại dữ liệu trên DB máy thu, lượt sync làm mới hai bảng cloud.

Khuôn mới (Hỏi-1, chờ Mạnh chốt; hợp đồng viết theo khuyến nghị): `urn:vnre:upi:1:VN:<ISO 3166-2 tỉnh>:bld_<26 ký tự>`. Dưới đây
«tiền tố mới» = `urn:vnre:upi:`, «tiền tố cũ» = `urn:onehub:upi:`. Số migration: 172 (giám sát cấp 14/12, ghi ở sổ số migration), ký hiệu `<M>`.

Số đếm trên DB máy thu 14/12 (bảng phủ ca ở design doc): `buildings.upi` 938/938 toà; `field_assertions` (field
`universal_property_id`) 79 132 dòng (77 674 còn hiệu lực, 1 458 đã rút); `sale_offer_records.field_provenance` 5 424 dòng (5 591
chuỗi); 0 ở `units`, `stacks`, `stg_*`, bí danh, mọi schema khác. Cloud: bảng FILL `registry_buildings`, `offer_registry_link`.

## Criteria

### AC-1: Bộ đúc mã nhà ghép từ một hằng tiền tố mới
- **Given** `pipeline/lib/danh-ba-vat-the.mjs` sau PB37
- **When** gọi `upiToa("VN-HN", "bld_01JD0000000000000000000001")` và mọi chỗ gọi của S08, S09, S16
- **Then** kết quả là `urn:vnre:upi:1:VN:VN-HN:bld_01JD0000000000000000000001`; tiền tố đến từ đúng một hằng xuất ra
  (`KHONG_GIAN_UPI`); không tệp mã nào dưới `pipeline/` (ngoài test) viết chuỗi tiền tố trơn.

### AC-2: DB chỉ nhận khuôn mới, rào chỉ-thêm còn sống sau migration
- **Given** DB dựng từ mọi migration tới `<M>` trên cụm dùng một lần
- **When** chèn toà khuôn mới, toà khuôn cũ, toà khuôn mới mà `upi` không khớp `iso_region`/`building_key`; rồi thử `UPDATE buildings
  SET upi = …` và `UPDATE field_assertions SET value = …`
- **Then** toà khuôn mới vào được; hai toà kia bị từ chối bởi đúng `buildings_upi_khuon` và `buildings_upi_khop_khoa`; hai câu UPDATE
  vẫn bị trigger chỉ-thêm từ chối như trước migration (trigger đã bật lại).

### AC-3: Migration đổi trọn dữ liệu, giữ số dòng và mối nối
- **Given** DB ở trạng thái migration ngay trước `<M>` (test đọc số `<M>` từ tên tệp lúc chạy) có fixture mang tiền tố cũ ở cả ba nơi: toà, phát biểu `universal_property_id` (còn hiệu
  lực và đã rút), `field_provenance` của bản ghi tin
- **When** áp migration `<M>`
- **Then** 0 dòng mang tiền tố cũ ở `buildings.upi`, `field_assertions.value`, `field_assertions.value_key`,
  `sale_offer_records.field_provenance`; số dòng mỗi bảng, số dòng đã rút, số dòng của `offer_building`, `offer_registry_link`,
  `registry_buildings` bằng trước; quét lại mọi cột text, varchar, jsonb, mảng của mọi bảng (đúng phép quét của
  `probes/dem-db-1412.md`) ra 0 chỗ khớp và số dòng mọi bảng — kể cả bảng lịch sử `history_*` — bằng trước; mỗi giá trị mới bằng giá trị cũ thay đúng tiền tố; migration chạy lần hai không đổi gì. Giao dịch
  còn sót một dòng tiền tố cũ thì RAISE và lùi trọn.

### AC-4: Mọi kết quả /v1/properties trả khuôn mới, mã cũ không tra được
- **Given** data-api trên lược đồ `data-api/db/schema.sql` + `seed.sql` sau PB37
- **When** gọi `GET /v1/properties`, `GET /v1/properties/:upi`, `GET /v1/properties/:upi/units/:unitKey` với mã khuôn mới; và
  `GET /v1/properties/urn:onehub:upi:1:VN:VN-HN:bld_01JD0000000000000000000001`
- **Then** mọi `universalPropertyId` và `mergedInto` trong phản hồi khớp `^urn:vnre:upi:1:VN:VN-[0-9A-Z]{2}:bld_[0-9A-HJKMNP-TV-Z]{26}$`;
  mã cũ nhận 404 như mọi mã lạ (Hỏi-3; Mạnh chọn lối dịch tiền tố ở route thì vế này đổi thành 301 tới mã mới); README tả khuôn `urn:vnre:upi:1:VN:<ISO 3166-2>:<buildingKey>`; `schema.sql` mang hai CHECK khuôn mới,
  `seed.sql` mang mã mới.

### AC-5: Gỡ miễn mã nhà khỏi test tên VNRE của PB36, test vẫn xanh
- **Given** `data-api/test/ten-vnre.test.ts` của PB36
- **When** chạy test sau PB37
- **Then** `DANH_SACH_MIEN` không còn mục `urn:onehub:upi:`; ca quét mọi tệp `git ls-files data-api` xanh mà không miễn mã nhà; ca chiều
  đỏ ở dòng mang `urn:onehub:upi:1:VN:` được viết lại để vẫn đỏ với chuỗi tên cũ.

### AC-6: Kho không còn mã cũ ngoài vùng lịch sử
- **Given** cây git sau PB37
- **When** test rào quét `git ls-files` tìm `urn:onehub:upi`
- **Then** mọi chỗ khớp nằm trong danh sách vùng lịch sử viết trong test (mỗi mục một lý do: migration đã commit 082, 088; hồ sơ
  `_acceptance/` của hàng khác; `docs/superpowers/**`, `docs/research/**`; chính hồ sơ PB37 và migration `<M>`, tệp lùi của nó);
  mọi test, fixture, itest của pipeline, app, agent, data-api và tài liệu hiện hành (ADR-0013, ADR-0016, `reso-khung-phan-loai.md`,
  `CONTEXT.md`) dùng khuôn mới; mục vùng lịch sử không còn khớp tệp nào thì đỏ «miễn thừa».

### AC-7: Chạy thử và lùi trên bản chép DB máy thu khớp số
- **Given** bản chép DB máy thu ở M5 (đường nội bộ Mac mini → M5)
- **When** script chạy thử chép vào một DB tạm, đếm bảng phủ ca, áp `<M>`, đếm lại, chạy tệp lùi, đếm và băm lại
- **Then** sau áp: 938→0, 79 132→0, 5 424→0 (số tại lúc chép, script in số thật), quét lại mọi cột text, jsonb của mọi bảng ra 0 chỗ
  khớp, số dòng mọi bảng (kể cả `history_*`) và mỗi view nối không đổi, thời gian
  giao dịch in ra; sau lùi: băm các dòng bị đổi khớp băm trước áp, hai CHECK cũ trở lại. Script chỉ ghi vào DB tạm, đỏ khi
  `DATABASE_URL` trỏ DB máy thu. Script ghi số vào `probes/chay-thu.json` và viết bảng số của hồ sơ áp từ chính tệp ấy (giữa hai
  dấu mốc); bảng trong hồ sơ lệch tệp json thì đỏ.

### AC-8: Hồ sơ áp đủ năm thứ, kể cả kiểm cloud (judgment)
- **Given** `_acceptance/data-api-doi-khong-gian-ma-nha/ap-may-thu.md` và tệp lùi
- **When** người ký Cổng Bằng chứng đọc hồ sơ
- **Then** có đủ: lệnh áp (migration + một lượt sync-cloud, ngoài khung chạy đêm, từ main; ghi rõ lượt sync định kỳ kế tiếp sẽ tự
  mang giá trị mới lên cloud, nên lời áp máy thu cũng là lời ghi cloud), số chạy thử của AC-7, sao lưu trước (lệnh,
  nơi, băm), cách lùi (tệp lùi đã thử ở AC-7, cả cách lùi cloud bằng một lượt sync sau lùi), lệnh kiểm sau đếm 0 tiền tố cũ trên máy
  thu và trên hai bảng cloud `registry_buildings`, `offer_registry_link` với số dòng bằng trước; ghi rõ bước ghi cloud cần lời riêng của
  Mạnh.

## Coverage

Trục (bảng phủ ca đếm từ DB máy thu, không quét bằng skill — xem dòng sổ «bỏ coverage-scan»):
- **Nơi lưu** × {toà `buildings.upi` · phát biểu `field_assertions.value`/`value_key` · jsonb `field_provenance` · view 117/131/148/155 ·
  bảng cloud FILL · data-api `schema.sql`/`seed.sql` · mã đúc · test/fixture · tài liệu} → AC-1, AC-2, AC-3, AC-4, AC-6, AC-8.
- **Trạng thái dòng** × {còn hiệu lực · đã rút · toà active · toà merged (`mergedInto`)} → AC-3, AC-4.
- **Đường ghi mới sau áp** × {S08 `danh-ba-vat-the.mjs` · S09 `s09-dung.mjs` · S16 `s16-dung.mjs` · ghép tin `ghep-tin-danh-muc-ghi`} →
  AC-1 (một hằng), AC-2 (CHECK chặn khuôn cũ).
- **Rào giữ nguyên** × {CHECK khuôn · CHECK khớp khoá · trigger chỉ-thêm toà · trigger chỉ-thêm phát biểu · trigger INSERT nối UPI} →
  AC-2, AC-3.
- **Lùi** × {máy thu · cloud} → AC-7, AC-8.
- Ô rỗng có lý do: `units`, `stacks`, SubId, `stg_*`, bí danh — 0 dòng, ngoài phạm vi vì không lưu tiền tố.

## Out of scope

- Đổi tên DB, role, schema, monorepo, chữ app nội bộ (PB36 đã chốt giữ nguyên).
- Sửa migration đã commit (082, 088) và tệp lùi đã ký `_acceptance/nap-s16-vao-danh-ba/lui/lui-088.sql`.
- Viết lại hồ sơ, kế hoạch, nghiên cứu cũ nhắc chuỗi cũ.
- Bảng bí danh mã cũ trong DB; lối chuyển hướng 301 ở route chỉ vào phạm vi nếu Mạnh chọn ở Hỏi-3.
- Đăng ký `urn:vnre:` với IANA; bản mẫu sandbox (PB38); cấp khoá thật.

## Đường đo

- «Mọi kết quả /v1/properties và README trả không gian tên mới» — số từ test data-api (E4); AC-4.
- «Không còn dòng toà nào mang tiền tố cũ trên DB máy thu và cloud» — số từ lệnh kiểm sau áp trong hồ sơ áp (máy thu + hai bảng cloud),
  số chạy thử từ E7; AC-3, AC-7, AC-8. Đo được sau áp, không trong S4.
- «Ràng buộc DB, bộ đúc, app và test theo khuôn mới» — E1, E2, E6; AC-1, AC-2, AC-6.
- «Gỡ miễn của PB36, test vẫn xanh» — E5; AC-5.
- «Có sao lưu và cách lùi trước khi ghi lại» — E7 (lùi thật trên bản chép), E8; AC-7, AC-8.

## Notes

- PR nhắm `main`, chỉ mở sau khi PB36 (PR #768) gộp; lấy nhánh PB36 bằng merge, không rebase.
- Known limits dự kiến: tệp lùi `lui-088.sql` của hồ sơ `nap-s16-vao-danh-ba` dựng lại khuôn cũ — sau PB37 lùi 088 phải lùi PB37 trước.
- Áp phải sau khi bộ đúc mới nằm trên main và ngoài khung chạy đêm: lượt nạp đang chạy với UPI cũ sẽ bị trigger INSERT từ chối.
