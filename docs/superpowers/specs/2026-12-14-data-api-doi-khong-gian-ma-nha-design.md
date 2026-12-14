# PB37 đổi không gian tên mã nhà — thiết kế (data-api-doi-khong-gian-ma-nha)

Ngày 14/12/2026 · hạng T3 · đứng trên PB36 (`feat/pb36-doi-ten-vnre-data-api`, PR #768) · mốc MSA-sau.

## Việc này là gì

Mã nhà (`universalPropertyId`, cột `buildings.upi`) đang mang không gian tên `urn:onehub:upi:`. Lời Mạnh 13/12 «không còn danh
tính onehub»; Hỏi-1 của PB36 (Mạnh duyệt 13/12 08:40Z) giữ chuỗi này trong PB36 và tách hàng PB37 đổi nó TRƯỚC khoá thật đầu
tiên. Lúc này chưa đối tác nào nhận mã (DB máy thu 0 dòng `api_keys`, cloud 0 khoá thật theo giám sát 12/12, data-api chưa có bản
chạy), nên đổi bây giờ không phá ai; đổi sau khoá thật là phá khách đã lưu mã.

## Bảng phủ ca (đếm trên DB máy thu 14/12 ~03:20Z, chỉ SELECT, phiên read-only)

| Nơi lưu | Số dòng | Mang `urn:onehub:upi:` | Rào hiện có | Ai đọc đầu ra này phía sau |
|---|---|---|---|---|
| `buildings.upi` (text NOT NULL UNIQUE) | 938 | 938 (100%, 938 active; HN 640 · SG 194 · VN-66 80 · VN-21 10 · DN 9 · còn lại ≤2) | CHECK `buildings_upi_khuon`, CHECK `buildings_upi_khop_khoa`, trigger chỉ-thêm `vat_the_chi_them` (chỉ đổi status, merged_into) | data-api `/v1/properties` (list, `/:upi`, `/:upi/units/:unitKey`), view 117/131/148/155, sync-cloud |
| `field_assertions.value` (field `universal_property_id`) | 3 843 176 cả bảng | 79 132 (77 674 còn hiệu lực, 1 458 đã rút; luật ghep-toa-cot 76 197 · ghep-toa-cot-chuan 2 222 · ghep-toa-chu-model 713) | `field_assertions_guard` chỉ-thêm (UPDATE chỉ để rút); trigger INSERT `field_assertions_vat_the_082` đòi value = `buildings.upi` active | view `offer_building`, `offer_registry_link`, `ghep-tin-truc-can-doc.mjs`, `toa-quy-uoc-do.mjs` |
| `field_assertions.value_key` (GENERATED từ value) | — | 79 132 | tự sinh lại khi value đổi | tra phát biểu theo khoá |
| `sale_offer_records.field_provenance` (jsonb, `universal_property_id.goi_y[].v`) | 212 034 | 5 424 dòng · 5 591 chuỗi · 151 giá trị (chỉ S03) | không chặn sửa; trigger `sale_offer_records_chieu_view_170`, ba trigger history_* | `/ops/review` (gợi ý gắn toà); không lên cloud (`COT_CAM_CLOUD`) |
| view `registry_buildings.universal_property_id` | 938 | 938 | — | sync-cloud FILL → bảng cloud `registry_buildings` (UNIQUE, không CHECK khuôn) |
| view `offer_registry_link.universal_property_id` | 31 024 | 5 195 | — | sync-cloud FILL → bảng cloud `offer_registry_link` (chỉ mục `offer_registry_link_upi_idx`); `do-gan-tin-cloud.mjs` nối theo UPI |
| view `offer_building.upi` | 7 330 | 5 191 | — | data-api, Ops |
| `units.sub_id`, phát biểu `universal_property_sub_id`, `stacks` | 325 579 · 17 067 | 0 · 0 | SubId không mang tiền tố | — |
| `stg_*`, bí danh (`registry_aliases`…), mọi schema khác (sync_stage, cron, ~25 schema thử) | 361 bảng / 2 531 cột đã quét | 0 | — | — |
| `field_assertions.evidence` (jsonb) | 3 843 176 | 0 | — | — |
| Cloud (Supabase) `registry_buildings`, `offer_registry_link` | chưa đếm (đọc cloud để dành cho lệnh kiểm sau áp) | ước = số view local sau lọc VT1 | không CHECK khuôn | app nối bằng `building_key`, không bằng UPI (`offers-public.ts:631`) |

Không có FK nào trên cột UPI; không domain, hàm, default hay biểu thức index nào chứa «onehub». Bỏ qua duy nhất `stg_calendar`
(11,3 triệu dòng, không cột UPI). Chi tiết lệnh và đầu ra: `_acceptance/data-api-doi-khong-gian-ma-nha/probes/dem-db-1412.md`.

**Trong mã (main + PB36, grep 14/12):** bộ đúc `pipeline/lib/danh-ba-vat-the.mjs:26` (`upiToa`, gọi từ `danh-ba-vat-the.mjs:147`,
`lib/s09-dung.mjs:160,513`, `lib/s16-dung.mjs:225`); migration 082 (hai CHECK) và 088 (thay CHECK khuôn); `data-api/db/schema.sql:548-549`,
`seed.sql:173,194`, `README.md:154`, `test/properties.test.ts:34`, `test/ten-vnre.test.ts:41,192` (danh sách miễn PB36); test và
fixture: pipeline/scripts 12 tệp 23 dòng, pipeline/tests 13 tệp 19 dòng, app/tests 5 tệp, agent/tests 1 tệp; tài liệu hiện hành:
ADR-0013:71,132, ADR-0016, `docs/architecture/reso-khung-phan-loai.md`, `CONTEXT.md:1057`. `data-api/src`, `app/src`, `collector/`,
`pipeline/sql/`: 0 chuỗi literal.

## Khuôn mới (Hỏi-1, Mạnh chốt)

Khuyến nghị: `urn:vnre:upi:1:VN:<ISO 3166-2 tỉnh>:bld_<26 ký tự ULID Crockford>` — chỉ đổi đoạn `onehub` → `vnre`, giữ phiên bản
`1`, quốc gia, tỉnh, khoá toà. Ví dụ `urn:vnre:upi:1:VN:VN-HN:bld_01JD0000000000000000000001`. Hợp ADR-0013:73 («không dùng
namespace `urn:reso:`») và R3 của `reso-khung-phan-loai.md` («không mượn namespace của RESO»). Phần sau tiền tố không đổi nên
`building_key`, SubId, mọi mối nối theo `building_key` (app, cloud) giữ nguyên.

Lối khác: `urn:vnre:upi:2:…` (tăng phiên bản để báo khuôn đổi — nhưng cấu trúc giống hệt, số phiên bản nói sai); `urn:vnre:property:…`
(bỏ chữ upi quen với người đọc RESO). Không gian `urn:vnre:` chưa đăng ký IANA, cùng tình trạng `urn:onehub:` hôm nay.

## Cách đổi

1. **Một nguồn cho tiền tố.** `pipeline/lib/danh-ba-vat-the.mjs` xuất hằng `KHONG_GIAN_UPI = "urn:vnre:upi:"`; `upiToa` ghép từ
   hằng ấy. Mọi chỗ gọi (S08, S09, S16) đi qua `upiToa`, không chép chuỗi.
2. **Một migration (số do giám sát cấp, dự kiến 172)**, một giao dịch:
   - DROP hai CHECK cũ;
   - tạm tắt đúng các trigger chỉ-thêm của `buildings` (`buildings_chi_them_dong`) và `field_assertions` (`field_assertions_guard`)
     — `ALTER TABLE … DISABLE TRIGGER <tên>` — đổi tiền tố tại chỗ ở `buildings.upi`, `field_assertions.value` (mọi dòng
     `universal_property_id`, cả dòng đã rút), `sale_offer_records.field_provenance` (thay chuỗi trong jsonb; trigger
   `sale_offer_records_chieu_view_170` và ba trigger `history_*` của bảng này để nguyên — `history_transactional` chỉ nhận đổi giá,
   trạng thái theo CHECK `field_name` của 059, test đòi số dòng mọi bảng kể cả `history_*` bằng trước), rồi BẬT LẠI trigger
     trước COMMIT;
   - ADD hai CHECK mới (`buildings_upi_khuon`, `buildings_upi_khop_khoa`) theo khuôn `urn:vnre:upi:1:VN:`;
   - cuối giao dịch tự kiểm: còn dòng nào mang tiền tố cũ ở bốn cột đã kê thì RAISE (giao dịch lùi trọn); test và chạy thử quét thêm
     mọi cột text, jsonb của mọi bảng.
   Trên DB trống (CI, cụm dùng một lần) migration chỉ đổi ràng buộc, 0 dòng dữ liệu.
   `data-api/db/schema.sql` và `seed.sql` đổi theo.
3. **Cloud** không có CHECK khuôn, hai bảng `registry_buildings`, `offer_registry_link` là FILL của sync-cloud. Cách tráo của
   sync-cloud (`pipeline/sync-cloud.mjs:8-16`): một giao dịch DELETE bảng thay-trọn rồi INSERT, bảng giữ-chỗ thì UPSERT theo khoá
   chính rồi xoá dòng không còn ở local — nên sau một lượt, cloud có đúng các dòng local, không dòng mã cũ nào sót, không nhân đôi. Không
   DDL cloud. Lượt sync định kỳ kế tiếp sau áp tự mang giá trị mới lên: lời áp máy thu vì thế cũng là lời ghi cloud, cần lời riêng của
   Mạnh cho cả hai. Lùi cloud = lùi máy thu rồi một lượt sync.
4. **Mã cũ (Hỏi-3, Mạnh chốt):** khuyến nghị `/v1/properties/urn:onehub:…` trả 404 như mọi mã lạ, không bảng bí danh. Lối khác: dịch
   tiền tố ngay ở route rồi trả 301 tới mã mới — không lưu gì vào DB, nhưng `data-api/src` phải mang chuỗi «onehub» (đúng thứ test tên
   VNRE của PB36 cấm, phải miễn lại) và đối tác có thể giữ mã cũ vô hạn. Bảng bí danh trong DB thì chết: giữ đúng chuỗi bắt-khi đòi hết.
   ADR-0016 §4 «UPI cũ thành bí danh» áp cho mã đã phát; ở đây chưa ai nhận mã.
5. **Test và fixture** (pipeline, app, agent, data-api) đổi sang khuôn mới trong cùng PR — CHECK mới làm mọi fixture cũ đỏ ngay.
   Gỡ mục `urn:onehub:upi:` khỏi `DANH_SACH_MIEN` của `data-api/test/ten-vnre.test.ts` (test tự đỏ «miễn thừa» nếu để lại).
6. **Rào kho**: một test quét `git ls-files`, đỏ khi `urn:onehub:upi` còn ở tệp nào ngoài vùng lịch sử khai trong test (hồ sơ
   `_acceptance/` của hàng khác, `docs/superpowers/**`, `docs/research/**`, migration đã commit 082/088 và sổ, chính hồ sơ PB37).
7. **Tài liệu hiện hành**: ADR-0013 (khuôn :71, :132), ADR-0016 §4 (một dòng sửa đổi có ngày), `reso-khung-phan-loai.md`,
   `CONTEXT.md:1057`.

## Hồ sơ áp (năm thứ, áp sau gộp, từ main)

- **Sao lưu trước:** `pg_dump` hai bảng nhỏ (`buildings`) + `COPY` các dòng bị đổi (`field_assertions` id + value của
  `universal_property_id`, `sale_offer_records` id + field_provenance của 5 424 dòng) ra tệp trong `~/.local/share/onehub/sao-luu/`,
  kèm băm.
- **Số chạy thử:** chạy migration trên bản chép DB máy thu ở M5 (đường nội bộ Mac mini → M5) — số trước/sau từng nơi ở bảng phủ ca
  phải về 938→0, 79 132→0, 5 424→0; số dòng mỗi bảng và số dòng của `offer_building`, `offer_registry_link` không đổi.
- **Cách lùi:** tệp lùi trong hồ sơ, một giao dịch đảo tiền tố và dựng lại CHECK cũ; thử trên cùng bản chép: đổi → lùi → băm của các
  dòng bị đổi khớp bản trước.
- **Lệnh áp:** áp migration lên DB máy thu (khung không có giờ chạy đêm), rồi một lượt sync-cloud.
- **Lệnh kiểm sau:** đếm lại bảng phủ ca trên máy thu (0 chuỗi cũ), và đọc hai bảng cloud: 0 dòng `LIKE 'urn:onehub:upi:%'`, số dòng
  bằng trước.

## Ngoài phạm vi

- Đổi tên DB, role, schema, monorepo, chữ app nội bộ (đã chốt ở PB36: «giữ nguyên monorepo, DB, role, chữ app»).
- Sửa migration đã commit (082, 088) và tệp lùi đã ký `_acceptance/nap-s16-vao-danh-ba/lui/lui-088.sql` — tệp ấy dựng lại khuôn cũ,
  ghi vào Known limits: sau PB37 nó không còn dùng được, lùi 088 phải đi qua tệp lùi của PB37 trước.
- Viết lại hồ sơ, kế hoạch, nghiên cứu cũ nhắc chuỗi cũ (vật lịch sử).
- Đăng ký `urn:vnre:` với IANA.
- Bản mẫu sandbox (PB38), cấp khoá thật (lời riêng của Mạnh).

## Rủi ro

- Áp trùng lượt nạp S03 hay lượt ghép toà đang ghi `field_assertions` với UPI cũ → trigger INSERT từ chối (UPI cũ không còn trong
  `buildings`) — áp ngoài khung chạy đêm, và bộ đúc mới phải nằm trên main trước khi áp.
- Giao dịch giữ khoá ghi trên `field_assertions` (3,8 triệu dòng, đổi 79 132) — đo thời gian ở lượt chạy thử.
- Tắt trigger là tiền lệ đầu tiên trong `db/migrations/`: giới hạn ở đúng tên trigger, cùng giao dịch, bật lại trước COMMIT, test đòi
  rào chỉ-thêm còn sống sau migration.
