# TS1 — Nội thất, pháp lý, hướng, tầng của tin S06 từ trường nguồn: kế hoạch thi công

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Trang tin S06 trên Invest hiện bốn dòng «Tầng · theo tin đăng», «Hướng · theo tin đăng», «Nội thất · theo tin đăng»,
«Pháp lý · theo tin đăng», đọc từ chữ nguồn của chính tin; số tin có từng trường trên bản chép DB máy thu ở M5 nằm trong khoảng
đích AC-7.

**Architecture:** Bộ đọc thuần `docDacTrungS06` trả thêm phát biểu `floor_raw`, `direction_faces`, `furnished`,
`documents_available`; `transform-chotot.mjs` ghi chúng vào `field_assertions` như các phát biểu sẵn có; migration 169 mở miền
trường, thêm ba cột cho `sale_offer_records`, vá `resolve_offer_fields` theo khuôn 095, dựng lại view `sale_offers` với ba cột ở
cuối; app đọc ba cột ở câu chi tiết và `offerFacts` dựng dòng kèm nhãn nguồn; cloud chỉ chuẩn bị (danh sách cho phép, tệp DDL, tờ
áp), không chạy.

**Tech Stack:** Node .mjs (pipeline), PostgreSQL migration, Next.js/TS (app), node:test.

**Spec:** `docs/superpowers/specs/2026-12-05-thuoc-tinh-nguon-s06-design.md` · hợp đồng `_acceptance/thuoc-tinh-nguon-s06/contract.md`
(status approved, Mạnh 05/12) · evals `…/evals.yaml` · bảng phủ ca `…/bang-phu-ca.md`.

## Global Constraints

- Migration số **169** (giám sát cấp 05/12; 156–158 và 161–168 đang có nhánh giữ): `db/migrations/169_thuoc_tinh_nguon_s06.sql`,
  chạy lại an toàn, có dòng «Lùi:».
- Bảng «Giá trị viết trước» trong `contract.md` là nguồn DUY NHẤT của chữ nguồn → mã → chữ hiện. Test E1, E4 đọc bảng ấy bằng một
  bộ đọc chung (`_acceptance/thuoc-tinh-nguon-s06/probes/bang-gia-tri.mjs`), không chép tay.
- Tên trường: `furnished` (năm mã local, Hỏi-3), `documents_available` (chín mã, Hỏi-4), `direction_faces` (tám mã sẵn có),
  `floor_raw` (cột sẵn có từ 095). Thêm hai trường mới vào `pipeline/mappings.yaml`, sinh lại từ vựng bằng
  `node pipeline/vocab.mjs --write`; không sửa tay `vocab.generated.mjs`.
- Bộ đọc đọc CHỮ nguồn (`payload.feature_params.compare.items[]`, `payload.params[]`), không dựng bảng mã cho nội thất và pháp lý.
  Ngoại lệ duy nhất: mã ban công 1–8 (không có chữ nguồn) giải theo bảng mã hướng cửa của AC-3.
- Phát biểu: resource `Property`, `evidence_tier: fact`, `method: source_field`, `rule_id = payload.<khoá>`, `replaceOwn`.
- CHECK của `field_assertions` dựng ĐỘNG từ định nghĩa đang có (thêm hai trường nếu chưa có), không chép lại danh sách của 131 —
  nhánh khác (161–168) có thể đã mở thêm trường trước khi 169 chạy.
- Mốc vá `resolve_offer_fields`: dòng `floor_raw_095` (chuỗi đánh dấu của 095), đánh dấu mới `thuoc_tinh_169`; mất mốc thì
  `RAISE EXCEPTION 'MOC-169: …'`, không âm thầm sai.
- Cột cũ của view `sale_offers` giữ nguyên tên và thứ tự; ba cột mới ở CUỐI.
- Test chạm DB chỉ trên DB của riêng lượt: `bash db/db-thu.sh oneinvest_suite_* --chay-trong …`. Không chạy `--chay` hay test chạm
  :5433 trên Mac mini khi không giữ s4. Đếm số chạy thử (E3) chạy trên M5 với bản chép DB máy thu, qua cửa tải (tải 1′ < 9 và < 3 làn).
- Fixture dựng từ bản thô thật: rút CHỈ ĐỌC (một kết nối, giao dịch READ ONLY, statement_timeout 60 s) từ bảng stg S06, che mọi chuỗi
  có thể là định danh tài khoản thu, tên miền nguồn, URL; tầng A không vào tệp fixture (kho công khai).
- Cloud: không lệnh cloud nào trong vòng này. Tờ áp cloud trích nguyên văn lời Mạnh «có, áp sau khi gộp theo tờ áp».
- TypeScript strict; chữ UI tiếng Việt; comment domain tiếng Việt; thuật ngữ mới vào `CONTEXT.md` cùng commit với nhãn.

## Review Focus

1. Mã 3 nội thất: tin bán «Hoàn thiện cơ bản», tin thuê «Nhà trống» → hai mã khác nhau; bộ đọc lấy chữ, không lấy mã (Task 2, E1
   chiều đỏ).
2. Pháp lý mã 4–6 căn hộ khác nhà, đất → chín mã khác nhau từng đôi; chữ nguồn trùng mã số («1», «3») không phát biểu (Task 2).
3. Căn hộ (nhóm danh mục 1010) chỉ có hướng cửa → KHÔNG phát biểu hướng; có ban công → hướng ban công (Task 2, E3 chiều đỏ).
4. Vá `resolve_offer_fields` khi nhánh khác đã vá trước: mốc `floor_raw_095` vẫn còn, đánh dấu `thuoc_tinh_169` chặn vá hai lần (Task 4).
5. Tin S03, S05 không nhận phát biểu S06; ba cột mới NULL (Task 7).
6. Fixture không mang tầng A (Task 2, soát bằng `grep` tên miền nguồn trước commit).

---

### Task 1: Từ vựng hai trường mới

**Files:** Modify `pipeline/mappings.yaml` · Regenerate `pipeline/lib/vocab.generated.mjs` (lệnh sinh) · Test sẵn có của vocab
**Phục vụ:** E1, E2 (tiền đề) · **independent:** false (Task 2, 4 dùng)

- [ ] Thêm `furnished` (RESO `Furnished`, năm mã local, alias + bảng ánh xạ sang `Furnished` DD cho việc lọc sau) và
      `documents_available` (RESO `DocumentsAvailable`, chín mã local) vào khối trường phát biểu; khai đủ sáu điều kiện ADR-0011
      cho phần mã local.
- [ ] `node pipeline/vocab.mjs --write`; kiểm `ASSERTION_FIELD.furnished`, `ASSERTION_FIELD.documents_available` có mặt.
- **Verify:** `node pipeline/vocab.mjs --write && node pipeline/vocab.mjs --check` (lệnh sinh cũng cập nhật khối từ vựng của `CONTEXT.md`)

### Task 2: Bộ đọc `docDacTrungS06` thêm bốn trường

**Files:** Modify `pipeline/lib/dac-trung-s06.mjs` · Create `pipeline/lib/dac-trung-s06.test.mjs`,
`_acceptance/thuoc-tinh-nguon-s06/probes/bang-gia-tri.mjs` (bộ đọc bảng «Giá trị viết trước»),
`pipeline/lib/fixtures/s06-thuoc-tinh.json` (dòng thô thật đã che)
**Phục vụ:** E1 (AC-1…AC-5) · **independent:** false (cần Task 1; Task 3, 5, 8 dùng)

**Interfaces — Produces:**
- `docDacTrungS06(ad, { nhom })` trả thêm `{field, value, rule_id}`: `floor_raw` (số nguyên 1–100, chữ số không đệm), `direction_faces`
  (tám mã), `furnished` (năm mã), `documents_available` (chín mã). `nhom` = nhóm danh mục nguồn (1010 căn hộ).
- `bangGiaTri()` trong `bang-gia-tri.mjs` → `{huong: [{chu, ma, hien}], phapLy: […], noiThat: […]}` đọc từ `contract.md`.

- [ ] Viết test trước (đỏ): ma trận toàn phần từ `bangGiaTri()`; ca tầng 1, 100 / 0, 101, «abc»; ca căn hộ ban công 1–8, căn hộ chỉ hướng
      cửa; mã 3 nội thất bán/thuê; chữ pháp lý «1»; chiều đỏ: bản phá đọc mã thay chữ làm đỏ ca mã 3 nội thất và ca pháp lý mã 4.
- [ ] Rút fixture: script một lần ở thư mục nháp (không commit script có chuỗi kết nối), chỉ đọc, mỗi dòng bảng một tin thật; che
      định danh; soát tên miền nguồn bằng `grep` trước khi ghi tệp.
- [ ] Cài bộ đọc: hàm nhỏ `chuNguon(ad, khoa)` tìm chữ trong `feature_params.compare.items[]` rồi `params[]`; bảng chữ → mã là hằng
      trong mã (test đối chiếu với bảng hợp đồng, nên lệch là đỏ).
- **Verify:** `node --test pipeline/lib/dac-trung-s06.test.mjs` (E1)

### Task 3: Transform truyền nhóm danh mục

**Files:** Modify `pipeline/transform-chotot.mjs` (~223–236)
**Phục vụ:** E3, E7 · **independent:** false (cần Task 2)

- [ ] Truyền `{ nhom: <category của tin> }` vào `docDacTrungS06`; phát biểu mới đi chung vòng `dacTrung` sẵn có, cùng `chung`
      (`fact`, `source_field`, `method_version` tăng `transform-chotot@169`), `replaceOwn: true`.
- [ ] Không đụng nhánh S03/S05 trong tệp.
- **Verify:** `node --test pipeline/lib/dac-trung-s06.test.mjs && node --check pipeline/transform-chotot.mjs`

### Task 4: Migration 169

**Files:** Create `db/migrations/169_thuoc_tinh_nguon_s06.sql`, `pipeline/scripts/thuoc-tinh-s06-luoc-do.test.mjs`
**Phục vụ:** E2 (AC-6) · **independent:** true sau Task 1 (chỉ cần danh sách mã; không đụng tệp của Task 2, 3, 5, 6)

- [ ] Test trước (E2): bản chụp `information_schema.columns` của `sale_offers` trước migration; áp hai lần; ghi phát biểu trong miền /
      ngoài miền; chạy `resolve_offer_fields` trên tin dựng sẵn → ba cột đúng giá trị; chiều đỏ: mã ngoài miền bị trigger từ chối, ca gọi
      tên mã.
- [ ] Migration: (1) CHECK `field_assertions_field_chk` dựng động từ `pg_get_constraintdef`, thêm `furnished`, `documents_available`;
      (2) trigger miền giá trị `field_assertions_gia_tri_169` cho hai trường; (3) `ALTER TABLE sale_offer_records ADD COLUMN IF NOT
      EXISTS direction_faces text, furnished text, documents_available text`; (4) DO block vá `resolve_offer_fields` theo khuôn 095,
      mốc `floor_raw_095`, đánh dấu `thuoc_tinh_169`; (5) `CREATE OR REPLACE VIEW sale_offers` = định nghĩa 159 + ba cột ở cuối;
      (6) `ref_lookup` nhãn hiện cho ba trường (ON CONFLICT DO NOTHING); dòng «Lùi:» ở đầu tệp.
- **Verify:** `bash db/db-thu.sh oneinvest_suite_ts1 --chay-trong node --test --test-concurrency=1 pipeline/scripts/thuoc-tinh-s06-luoc-do.test.mjs` (E2)

### Task 5: Trang tin — bốn dòng kèm nhãn nguồn

**Files:** Modify `app/src/lib/offers-public.ts` (câu chi tiết ~500, ánh xạ ~520, kiểu), `app/src/components/listing/offer-body.tsx`
(`offerFacts`), `CONTEXT.md` · Create `app/tests/thuoc-tinh-nguon-s06.test.tsx`. Bảng mã → chữ hiện và hằng nhãn đặt trong
`offers-public.ts` (nằm trong `paths` của E4, để sửa bảng làm hồ sơ cũ đúng chỗ)
**Phục vụ:** E4, E5 (AC-8) · **independent:** false (ca nối E4 dùng bộ đọc Task 2)

- [ ] Test trước (E4): lặp toàn bảng «Giá trị viết trước» qua `offerFacts`; ca nối E1 → E4; tin thiếu từng trường bỏ đúng dòng; không
      «chưa có», không mã thô; chiều đỏ: bỏ hậu tố nhãn, thiếu một mã trong bảng nhãn.
- [ ] Câu chi tiết đọc `o.direction_faces, o.furnished, o.documents_available` cạnh `o.floor_raw`; giá trị qua `cheDinhDanh` như
      `floor`. Cloud chưa có cột thì câu không được lỗi — dùng cùng lối dò cột sẵn có của PL37 (`building_name_post`).
- [ ] `offerFacts`: nhãn «Tầng · theo tin đăng» (đổi nhãn dòng sẵn có), thêm «Hướng · …», «Nội thất · …», «Pháp lý · …»; dòng null bị
      bỏ như luật sẵn có. Không thêm thành phần mới, không đổi lưới hai cột.
- [ ] `CONTEXT.md`: ba thuật ngữ (nhãn · code · định nghĩa · `_Avoid_`), cùng commit.
- **Verify:** `cd app && node --import tsx --test tests/thuoc-tinh-nguon-s06.test.tsx && npx tsc --noEmit && npm run lint -- src/components/listing/offer-body.tsx src/lib/offers-public.ts`

### Task 6: Đường lên cloud (chuẩn bị, không chạy)

**Files:** Modify `pipeline/sync-cloud.mjs` (`CLOUD_ALLOW.sale_offers`) · Create `_acceptance/thuoc-tinh-nguon-s06/ap-cloud/169_cloud_sale_offers.sql`,
`_acceptance/thuoc-tinh-nguon-s06/ap-cloud/ap.md`, `pipeline/scripts/thuoc-tinh-s06-cloud.test.mjs`
**Phục vụ:** E6 (AC-9) · **independent:** true (không đụng tệp của task khác)

- [ ] Test trước (E6): ba cột trong `CLOUD_ALLOW.sale_offers`; tệp DDL chỉ có `ALTER TABLE sale_offers ADD COLUMN IF NOT EXISTS` cho
      đúng ba cột; `ap.md` có đủ năm mục; chiều đỏ in câu lạ.
- [ ] `ap.md` năm mục: lệnh áp (sau khi PR gộp, từ main), số chạy thử, sao lưu trước, cách lùi (DROP COLUMN), lệnh kiểm sau; trích
      nguyên văn «có, áp sau khi gộp theo tờ áp» (Mạnh 05/12).
- [ ] Bộ soát rò rỉ sẵn có của `sync-cloud` vẫn xanh.
- **Verify:** `node --test pipeline/scripts/thuoc-tinh-s06-cloud.test.mjs pipeline/sync-cloud.test.mjs pipeline/sync-cloud-che.test.mjs pipeline/sync-cloud-nguyen-van.test.mjs pipeline/scripts/sync-cloud-pii.test.mjs` (test thuần, không chạm DB)

### Task 7: Nguồn khác không đổi

**Files:** Create `pipeline/scripts/thuoc-tinh-s06-nguon-khac.test.mjs`
**Phục vụ:** E7 (AC-10) · **independent:** false (cần Task 3, 4)

- [ ] Trên DB trống của lượt: dựng tin S03, S05, S06; chụp cột cũ; áp 169; chạy `resolve_offer_fields`; cột cũ S03/S05 giữ nguyên, ba cột
      mới NULL; S06 có cột mới. Chiều đỏ: bản phá cho S03 nhận phát biểu S06 → ca đỏ gọi tên tin.
- **Verify:** `bash db/db-thu.sh oneinvest_suite_ts1b --chay-trong node --test --test-concurrency=1 pipeline/scripts/thuoc-tinh-s06-nguon-khac.test.mjs` (E7)

### Task 8: Probe đếm và tờ áp máy thu

**Files:** Create `_acceptance/thuoc-tinh-nguon-s06/probes/dem-may-thu.mjs`, `_acceptance/thuoc-tinh-nguon-s06/ap-may-thu/ap.md`
**Phục vụ:** E3 (AC-7) · **independent:** false (cần Task 2, 3, 4)

- [ ] Probe chỉ đọc (READ ONLY, một kết nối), DB ghim bằng `--db`: đếm cột chuẩn `sale_offers` S06 hiện được từng trường; đếm độc lập
      trên bản thô cùng ảnh chụp bằng SQL riêng (không gọi bộ đọc); so hai số; kiểm khoảng đích AC-7; đếm chữ lạ (cảnh báo, không chặn);
      kiểm `ap-may-thu/ap.md` đủ năm mục. Chiều đỏ: bộ đọc bản phá bỏ luật ban công → số hướng lệch đúng số căn hộ có mã ban công.
- [ ] Tờ áp máy thu năm mục: lệnh áp (migration 169 + chạy lại transform S06 + resolve, từ main sau gộp), số chạy thử (từ lượt M5), sao
      lưu trước (pg_dump bảng chạm), cách lùi, lệnh kiểm sau (chính probe trên :5433).
- [ ] Chạy trên M5: bản chép DB máy thu → DB lượt, áp 169, chạy lại transform S06, chạy probe với `TS1_DB_URL`; ghi số vào tờ áp.
- **Verify:** `node _acceptance/thuoc-tinh-nguon-s06/probes/dem-may-thu.mjs --db "$TS1_DB_URL"` trên M5 (E3)

---

## Thứ tự

Task 1 → (Task 2 → Task 3) ‖ Task 4 ‖ Task 6 → Task 5 → Task 7 → Task 8 (M5) → S4.
Task 4 và Task 6 độc lập với chuỗi 2–3; làm tuần tự trong phiên này (ít tệp, tránh chi phí tách worktree).
E5 (ui-check) chấm ở S4 trên dev :3460 với DB lượt chép từ máy thu.
