# GT6 đổi giá cùng căn — kế hoạch thi công

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Một căn S03 cùng người rao đổi giá vẫn là một tin; giá mới thành giá hiện hành, giá cũ vào `history_transactional` kèm bài và
ngày đăng, tin mang ba cột tín hiệu; tin gộp không còn mất diện tích khi bài đầu không ghi.

**Architecture:** GT6 là một bước chạy SAU `gomHaiTang` của GT5: gộp các tin GT5 cùng người, cùng loại, cùng tập mã có mã căn đầy đủ,
bỏ giá khỏi điều kiện. Một hàm thuần dựng giá hiện hành, diện tích, tín hiệu và chuỗi lịch sử từ các bài của tin; transform-zalo ghi
chúng, đặt biến phiên để trigger 059 không ghi trùng. Công tắc `gom-tin:doi-gia` tắt thì đầu ra (tập bài, giá, lịch sử) bằng GT5.

**Tech Stack:** Node ESM `.mjs` (pipeline), `node:test`, PostgreSQL 16 (migration SQL), bash probe dưới `db/db-thu.sh`.

**Spec:** `docs/superpowers/specs/2026-12-18-doi-gia-cung-can-design.md` · hợp đồng `_acceptance/doi-gia-cung-can/contract.md` ·
evals `_acceptance/doi-gia-cung-can/evals.yaml` · bảng phủ ca `_acceptance/doi-gia-cung-can/discovery/bang-phu-ca.md`.

## Global Constraints

- Bắt đầu Task 1 chỉ khi GT5 khoá gom hai tầng đã vào `main`: `git merge origin/main` vào `feat/doi-gia-cung-can` (luật kho: merge, không rebase).
- Migration số **176** (GS cấp 18/12): `db/migrations/176_doi_gia_cung_can.sql`, tệp lùi `db/migrations/lui/176_doi_gia_cung_can.sql`.
  Không sửa migration đã commit.
- Mọi Hỏi đã chốt theo khuyến nghị (Mạnh duyệt Cổng Phạm vi 18/12):
  - Hỏi-1: bốn lớp `toa-can`, `toa-so-dai`, `toa-hoac-ma-tin`, `ma-tin` là mã căn đầy đủ.
  - Hỏi-2: lớp `toa-truc` chỉ bỏ giá khi có tầng và tầng bằng nhau.
  - Hỏi-3: ba cột tín hiệu và khoá bài ở lại máy thu; `CLOUD_ALLOW` của `sync-cloud.mjs` không đổi.
  - Hỏi-5: số phòng, diện tích, phân khu bằng nhau hoặc thiếu ở một bên.
- Công tắc `ops_audit` action `gom-tin:doi-gia`, mặc định tắt, chỉ có tác dụng khi `gom-tin:hai-tang` bật; dòng id lớn nhất thắng
  (`docCongTac`). Tắt: tập bài mỗi tin, giá, bảng lịch sử bằng GT5 từng byte.
- Luật diện tích (diện tích của bài mới nhất có ghi, giá/m² và độ tin cậy tính lại) chạy theo công tắc **hai tầng**, không theo công tắc GT6.
- Thứ tự bài: `posted_at` tăng, hoà thì `post_id` tăng: dùng đúng `sapBai` của `gom-tin-hai-tang.mjs` (xuất nó ra).
- Biến phiên `onehub.gia_tu_bai`, giá trị `'bat'`, đặt bằng `set_config(..., true)` trong giao dịch của lượt nạp.
- Test hay lệnh chạm DB chỉ chạy trên M5 (DB lượt từ bản chép) hoặc dưới khoá s4; trên Mac mini không khoá thì chỉ `node --check`.
- Không đưa tên nguồn thật, mã tin, chữ bài, tên hay SĐT vào test, commit, probe in ra; fixture rút từ bài thật rồi viết ngắn theo dạng.
- Comment logic miền viết tiếng Việt; tên code tiếng Anh hoặc theo nếp tệp đang sửa (tệp GT5 dùng tên tiếng Việt).

## Review Focus

1. Ba tin GT5 cùng mã đầy đủ mà một tin thiếu diện tích, hai tin kia có diện tích khác nhau: không được bắc cầu gộp cả ba (A~B, B~C mà A≁C).
2. Bài có `priceVnd` null (chỉ có giá/m²) nằm giữa chuỗi: không sinh dòng lịch sử, không cắt chuỗi thành đổi giá giả.
3. Bài có `posted_at` null: không vào chuỗi lịch sử (cột `modification_timestamp` NOT NULL) và không thành bài mới nhất.
4. Nạp lại khi `offer_id` của tin hợp nhất đổi (khoá dính chọn tin cũ khác): lịch sử mới gắn khoá mới, không nhân dòng ở khoá cũ.
5. Mã viết khác hoa thường giữa hai bài («s2.03» và «S2.03»): cùng một mã (maMoi đã viết HOA; `unit` của parser phải viết HOA y vậy).

Mỗi dòng có một test ở task sở hữu (đánh dấu «RF-n»).

---

### Task 1: Migration 176, tệp lùi, từ vựng RESO

Phục vụ E10, nền cho E5, E9 · independent: false (mọi task DB cần nó) · verify: `cd pipeline && node --test scripts/vocab.test.mjs scripts/doi-gia-reso.test.mjs`


**Files:**
- Create: `db/migrations/176_doi_gia_cung_can.sql`, `db/migrations/lui/176_doi_gia_cung_can.sql`
- Modify: `pipeline/mappings.yaml` (khối `canonical.fields`, thêm khối `history_transactional:` theo khuôn khối `media:`)
- Test: `pipeline/scripts/doi-gia-reso.test.mjs`

**Interfaces:**
- Produces: cột `sale_offer_records.original_list_price bigint`, `previous_list_price bigint`, `price_change_timestamp timestamptz`;
  cột `history_transactional.originating_system_history_key text`; chỉ số duy nhất một phần
  `history_transactional_bai_uq ON (resource_record_key, field_name, originating_system_history_key) WHERE originating_system_history_key IS NOT NULL`;
  hàm `history_doi_gia()` mới; view `sale_offers` có ba cột nối cuối.

- [ ] **Step 1: Viết test đỏ** `doi-gia-reso.test.mjs`: đọc `mappings.yaml` bằng bộ đọc của `vocab.mjs`; assert
  `canonical.fields.original_list_price.dd === "OriginalListPrice"`, `previous_list_price.dd === "PreviousListPrice"`,
  `price_change_timestamp.dd === "PriceChangeTimestamp"`, `history_transactional.fields.originating_system_history_key.dd === "OriginatingSystemHistoryKey"`;
  không trường nào mang cờ trường VN riêng; đọc tệp 176 và assert có đủ bốn tên cột trong câu `ADD COLUMN IF NOT EXISTS`. Thông điệp
  mỗi assert ghim tên trường.
- [ ] **Step 2:** `cd pipeline && node --test scripts/doi-gia-reso.test.mjs` → FAIL (thiếu trường).
- [ ] **Step 3: Viết 176**, idempotent:
  - `ALTER TABLE ... ADD COLUMN IF NOT EXISTS` cho bốn cột, rồi `CREATE UNIQUE INDEX IF NOT EXISTS`.
  - `CREATE OR REPLACE FUNCTION history_doi_gia()` y thân 059, thêm ở đầu
    `IF current_setting('onehub.gia_tu_bai', true) = 'bat' THEN RETURN NULL; END IF;`.
  - Dựng lại view theo khuôn MOC của 170 §5: dừng nếu đã có cột `original_list_price`; `RAISE EXCEPTION 'MOC-176…'` khi mốc lệch.
  - Header nêu: chỉ local, không vào sync cloud (Hỏi-3).
- [ ] **Step 4: Viết tệp lùi.** Dựng lại view không có ba cột (khuôn ngược: `replace` bỏ ba cột khỏi `pg_get_viewdef`). Thân
  `history_doi_gia` trả về y 059. `DROP INDEX IF EXISTS`, rồi `ALTER TABLE ... DROP COLUMN IF EXISTS` bốn cột.
- [ ] **Step 5: Khai `mappings.yaml`** bốn trường, mỗi trường có `dd`, `note`, `checked_on: "2026-12-18"`; chạy `node pipeline/vocab.mjs --write` nếu sinh lại hằng.
- [ ] **Step 6:** `cd pipeline && node --test scripts/vocab.test.mjs scripts/doi-gia-reso.test.mjs` → PASS (E10).
- [ ] **Step 7: Kiểm áp và lùi trên M5** (gửi phiên chấm M5, không chạy trên Mac mini):
  - Trên DB lượt: `pg_dump --schema-only` → áp 176 hai lần (lần hai không lỗi) → áp lùi → `pg_dump --schema-only` bằng bản đầu.
  - Kiểm trigger trên tin S06 thử: đặt biến phiên → 0 dòng; không đặt → 1 dòng.
- [ ] **Step 8: Commit** `feat(db): GT6 đổi giá cùng căn — migration 176 lịch sử giá theo bài và ba cột tín hiệu (doi-gia-cung-can)`.

### Task 2: Lớp mã và công tắc GT6

Phục vụ E1, E2, E8 · independent: false · verify: `cd pipeline && node --test scripts/gom-tin-ma.test.mjs scripts/gom-tin-cong-tac.test.mjs`


**Files:**
- Modify: `pipeline/lib/gom-tin-ma.mjs` (thêm `lopMa`, `MA_DAY_DU`), `pipeline/lib/gom-tin.mjs` (thêm công tắc)
- Modify: `_acceptance/doi-gia-cung-can/probes/bang-phu-ca.mjs` (import `lopMa` từ lib, bỏ bản chép)
- Test: `pipeline/scripts/gom-tin-ma.test.mjs`, `pipeline/scripts/gom-tin-cong-tac.test.mjs` (tạo mới nếu chưa có)

**Interfaces:**
- Produces: `lopMa(ma: string) => "toa-can"|"toa-so-dai"|"toa-hoac-ma-tin"|"ma-tin"|"toa-truc"|"toa"|"khac"` (thân chuyển nguyên từ
  `probes/bang-phu-ca.mjs:34-43`); `MA_DAY_DU: ReadonlySet<string>` = bốn lớp đầu; `CONG_TAC_DOI_GIA = "gom-tin:doi-gia"`;
  `congTacDoiGia(client) => Promise<"bat"|"tat">` cùng thân với `congTacGom`, khác action.

- [ ] **Step 1: Test đỏ.**
  - `lopMa` cho bảy dạng mẫu §2.1 của thiết kế: `S2.03`, `A-1203`, `S203`, `AB1234`, `ABCD12345`, `S2XX13`, `S2`.
  - `congTacDoiGia` với rows giả qua `docCongTac`: dòng id lớn nhất thắng; vắng dòng thì tắt.
  - Đột biến «đọc dòng cũ nhất» phải đỏ ở ca hai dòng.
- [ ] **Step 2:** chạy → FAIL. **Step 3:** cài. **Step 4:** chạy → PASS. Chạy lại `probes/bang-phu-ca.mjs` bằng `node --check`.
- [ ] **Step 5: Commit** `feat(pipeline): GT6 đổi giá cùng căn — lớp mã căn đầy đủ và công tắc gom-tin:doi-gia (doi-gia-cung-can)`.

### Task 3: Bước gộp đổi giá sau gom hai tầng (AC-2, AC-3)

Phục vụ E2, E3 · independent: false (cần Task 2) · verify: `bash _acceptance/doi-gia-cung-can/probes/ham-gom.sh`


**Files:**
- Modify: `pipeline/lib/gom-tin-hai-tang.mjs` (xuất `sapBai`; thêm `gomDoiGia`)
- Test: `pipeline/scripts/gom-tin-doi-gia.test.mjs`; probe `_acceptance/doi-gia-cung-can/probes/ham-gom.sh`

**Interfaces:**
- Consumes: `gomHaiTang(baiDaDoc, opts) => Array<{items, banChu}>`, `nguoiDang`, `maMoi`, `tapPhanKhu`, `lopMa`, `MA_DAY_DU`.
- Produces: `gomDoiGia(tinGt5: Array<{items, banChu}>, { tuDien, gatSo }) => Array<{items, banChu, doiGia: boolean}>`. Tin không
  đổi giữ nguyên object `{items, banChu}` (thêm `doiGia: false`). Thứ tự kết quả theo bài neo như `gomHaiTang`.

Luật (thiết kế §2.1–2.2, Hỏi-1, 2, 5). Mỗi tin GT5 có hồ sơ tính từ mọi bài của nó:
- Hồ sơ gồm `nguoi` (của bài đầu); `loai`; `ma` = hợp các mã như tầng một GT5 (`maMoi(gatSo(text))` ∪ `unit` viết HOA);
  `pn`, `dt`, `pk` = giá trị khác null duy nhất của các bài, có hai giá trị khác nhau thì `xung`; `tang` = tầng của các bài (`it.floor`)
  theo cùng luật.
- Tin đủ điều kiện khi có ít nhất một mã lớp `MA_DAY_DU`, hoặc có mã lớp `toa-truc` và `tang` khác null.
- Tin không đủ điều kiện, có `xung`, hay người là `bai:` thì đứng nguyên.
- Nhóm tin đủ điều kiện theo khoá `nguoi|loai|ma.join(",")`; có `toa-truc` mà không mã đầy đủ thì thêm `|tang`.
- Trong nhóm, xếp theo bài neo rồi gộp THAM LAM: mỗi tin vào cụm đầu tiên mà với từng trường `pn`, `dt`, `pk` thì cụm hoặc tin thiếu,
  hoặc hai bên bằng nhau. Cụm nhận tin thì lấp trường còn thiếu, nên không bắc cầu (RF-1).
- Cụm có ≥ 2 tin → một tin `doiGia: true`, `items` sắp bằng `sapBai`, `banChu` cộng dồn.

- [ ] **Step 1: Test đỏ, một assert mỗi ô**, tên ô dạng `GT6-AC-2 <ô>`, bài viết ngắn theo dạng bài thật:
  - Năm ô chỉ khác giá theo lớp: `toa-can` 1 tin · `toa-so-dai` 1 · `toa-hoac-ma-tin` 1 · `toa` 2 · không mã 2.
  - Sáu ô khác giá cộng một trường có ở cả hai bên: loại · số phòng · diện tích · phân khu · tập mã · người, mỗi ô 2 tin.
  - Ba ô thiếu một bên: phân khu · số phòng · diện tích, mỗi ô 1 tin.
  - AC-3: trục `S2XX13` cùng diện tích cùng tầng 1 tin · khác tầng 2 · thiếu tầng 2.
  - RF-1: ba tin dt 69, dt vắng, dt 75 → 2 tin.
  - RF-5: «s2.03» và «S2.03» → 1 tin.
  - Tin không mã đầy đủ đi qua `gomDoiGia` giữ nguyên object (`===`).
- [ ] **Step 2:** `cd pipeline && node --test scripts/gom-tin-doi-gia.test.mjs` → FAIL (`gomDoiGia` không có).
- [ ] **Step 3:** cài `gomDoiGia`.
- [ ] **Step 4:** chạy → PASS; chạy lại `scripts/gom-tin-hai-tang.test.mjs` → không đổi.
- [ ] **Step 5: Viết `probes/ham-gom.sh`** theo khuôn `_acceptance/khoa-gom-hai-tang/probes/ham-gom.sh` (cây riêng, trả tệp, băm kiểm). Ba đột biến, mỗi đột biến ghim tên ô:
  - Cho `toa` vào `MA_DAY_DU` → ô `GT6-AC-2 toa` đỏ.
  - Bỏ điều kiện tầng → ô `GT6-AC-3 khác tầng` đỏ.
  - Bỏ lấp trường cụm → ô RF-1 đỏ.
- [ ] **Step 6:** `bash _acceptance/doi-gia-cung-can/probes/ham-gom.sh` → «XANH: ham-gom».
- [ ] **Step 7: Commit** `feat(pipeline): GT6 đổi giá cùng căn — gộp tin cùng mã căn đầy đủ khi chỉ khác giá (doi-gia-cung-can)`.

### Task 4: Giá hiện hành, diện tích, tín hiệu, chuỗi lịch sử (AC-4, AC-6)

Phục vụ E4, E6 · independent: false (dùng `sapBai` của Task 3) · verify: `bash _acceptance/doi-gia-cung-can/probes/lich-su-gia.sh`


**Files:**
- Create: `pipeline/lib/lich-su-gia.mjs`
- Test: `pipeline/scripts/lich-su-gia.test.mjs`; probe `_acceptance/doi-gia-cung-can/probes/lich-su-gia.sh`

**Interfaces:**
- Consumes: `sapBai` (Task 3), `mucTinCay` (`transform-zalo.mjs:887`, chuyển sang `lib/` nếu import vòng).
- Produces: `dungGiaTin(items, { doiGia: boolean, hasPhuong: boolean }) => { priceVnd, areaM2, pricePerm2, confidence,
  originalListPrice, previousListPrice, priceChangeTimestamp, lichSu: Array<{ post_id, posted_at, previous, next }> }`.
  - `items` là bài đã đọc (`{ priceVnd, pricePerm2Vnd, areaM2, post: { post_id, posted_at } }`).
  - `areaM2` = của bài mới nhất có ghi (cả khi `doiGia` false).
  - `priceVnd` = của bài mới nhất có `priceVnd` khi `doiGia`; khi tắt thì của bài đầu, như GT5.
  - `pricePerm2` = `Math.round(priceVnd / areaM2)` khi đủ hai số, không thì `pricePerm2Vnd` của bài mới nhất có nó.
  - `confidence = mucTinCay({ hasPrice, hasArea, hasPhuong })` trên trường của tin.
  - Chuỗi lịch sử chỉ dựng khi `doiGia`: đi các bài có `priceVnd != null` và `posted_at != null` theo `sapBai`; mỗi lần giá khác bài
    trước thì một phần tử. Ba cột tín hiệu là `null` khi `doiGia` tắt.

- [ ] **Step 1: Test đỏ**, một assert mỗi trường:
  - Giá hiện hành: A→B = B · A→B→A = A · hoà `posted_at` thì post_id lớn hơn · một bài.
  - Tín hiệu: chưa đổi `{original: A, previous: null, ts: null}` · giảm một lần · tăng một lần · đổi hai lần
    `previous` = giá ngay trước lần đổi cuối.
  - Diện tích, mỗi ô chạy cả `doiGia` false và true: bài đầu thiếu, bài sau 69 → `areaM2` 69, `pricePerm2` ≠ null, `confidence` tính lại.
  - RF-2: A · (chỉ giá/m²) · A → 0 dòng lịch sử.
  - RF-3: bài `posted_at` null không vào chuỗi và không là bài mới nhất.
  - Thông điệp ghim giá trị mong và thấy.
- [ ] **Step 2:** chạy → FAIL. **Step 3:** cài. **Step 4:** chạy → PASS.
- [ ] **Step 5: Viết `probes/lich-su-gia.sh`** (khuôn ham-gom.sh). Ba đột biến:
  - Lấy giá bài đầu → ô A→B đỏ.
  - Lấy diện tích bài đầu → ô diện tích đỏ.
  - `previous` = giá bài đầu → ô đổi hai lần đỏ.
- [ ] **Step 6: Commit** `feat(pipeline): GT6 đổi giá cùng căn — giá hiện hành, diện tích, tín hiệu và chuỗi lịch sử của tin (doi-gia-cung-can)`.

### Task 5: Nối vào transform-zalo và ghi lịch sử (AC-1, AC-5)

Phục vụ E1, E5, E7, E8, E9, E11 · independent: false · verify: itest dưới `db/db-thu.sh --chay` trên M5


**Files:**
- Modify: `pipeline/transform-zalo.mjs` (bước 4 quanh `gomHaiTang` dòng ~1171–1210, khối `rows.push` ~1241, sau `ghiTin`)
- Modify: `pipeline/lib/lich-su-gia.mjs` (thêm `ghiLichSuGia`)
- Test: `pipeline/tests/doi-gia-transform.itest.mjs` (dưới `db/db-thu.sh --chay`, chỉ M5)

**Interfaces:**
- Consumes: `gomDoiGia`, `congTacDoiGia`, `dungGiaTin`.
- Produces:
  - Tham số `doiGia?: "bat"|"tat"` của `runTransformZalo`, cùng nếp `gom`: vắng thì đọc công tắc, chỉ đọc khi `gomBat`.
  - `ghiLichSuGia(client, rows: Array<{ offer_id, lichSu }>) => Promise<{ them: number }>`: INSERT `history_transactional`
    (`field_name 'ListPrice'`, `change_type 'price_change'`, `previous_value`, `new_value` dạng text, `modification_timestamp = posted_at`,
    `originating_system_history_key = post_id`) `ON CONFLICT (resource_record_key, field_name, originating_system_history_key)
    WHERE originating_system_history_key IS NOT NULL DO NOTHING`.
  - DB thiếu cột 176 thì in «chưa áp 176 — bỏ đổi giá» và chạy như `doiGia` tắt.

- [ ] **Step 1: Itest đỏ** trên DB của riêng lượt, nạp 176 trong giao dịch:
  - AC-5 hai pha: A·A·B, rồi thêm bài A → đúng 2 dòng `price_change` có khoá bài; dòng B→A mang post_id và posted_at bài cuối; nạp lần ba +0.
  - Tin S06: đổi `price_vnd` không biến → 1 dòng; có biến → 0.
  - AC-1: `doiGia` tắt → tập bài, giá, đếm lịch sử bằng lượt chỉ GT5.
  - RF-4: đổi `offer_id` giữa hai lượt → không nhân dòng ở khoá cũ.
- [ ] **Step 2:** chạy trên M5 → FAIL.
- [ ] **Step 3: Cài.**
  - Khi `gomBat`: `tin = gomHaiTang(...)`; nếu `doiGiaBat` thì `tin = gomDoiGia(tin, ...)`. Bảng `tinCuaBai` dựng từ kết quả cuối.
  - Trong vòng `dedup`, khi `gomBat`, ghi đè `priceVnd`, `areaM2`, `pricePerm2`, `confidence` của `o` bằng `dungGiaTin(o.items, …)`
    sau khi đủ bài. `o.items` là các bài đã đọc của tin; giữ thêm mảng ấy song song `o.posts`.
  - Khi `doiGiaBat`, `rows.push` thêm `original_list_price`, `previous_list_price`, `price_change_timestamp`. Khi tắt thì KHÔNG
    thêm khoá, để cột giữ nguyên.
  - Trước `ghiTin`: khi `doiGiaBat`, `SELECT set_config('onehub.gia_tu_bai','bat', true)`.
  - Sau `ghiTin`: `ghiLichSuGia`; log một dòng «đổi giá: N tin gộp · M dòng lịch sử mới».
- [ ] **Step 4:** chạy itest trên M5 → PASS; `cd pipeline && npm run test:a` (hay suite pipeline_that) do làn chấm chạy.
- [ ] **Step 5: Commit** `feat(pipeline): GT6 đổi giá cùng căn — bước 4 dùng giá bài mới nhất và ghi lịch sử giá theo bài (doi-gia-cung-can)`.

### Task 6: Probe trên bản chép (E1, E5, E7, E8, E9)

Phục vụ E1, E5, E7, E8, E9 · independent: false (cần Task 5) · verify: `node --check` và `bash -n`; chạy thật ở S4 trên M5


**Files (Create):** trong `_acceptance/doi-gia-cung-can/probes/`: `cong-tac.sh`, `lich-su-db.sh`, `duong-noi.sh`, `chi-so.sh`,
`hai-luot.sh`, `gt6-db.mjs` (lệnh con dùng chung). Khuôn: `_acceptance/khoa-gom-hai-tang/probes/{dung-thu.sh, gt5-db.mjs, cong-tac.sh, duong-noi.sh}` (đã ở main sau GT5).

**Interfaces:**
- Consumes: `runTransformZalo({ gom, doiGia })`, `CONG_TAC_DOI_GIA`, `lopMa`, `MA_DAY_DU`.
- Produces: `gt6-db.mjs` lệnh con:
  - `cong-tac <bat|tat> <ghi chú>`
  - `chup <tệp>` (băm tập bài mỗi offer, giá, đếm lịch sử)
  - `so-sanh <a> <b>`
  - `dem-cap` (SQL + hàm đọc riêng, không gọi `gomHaiTang`; in tách theo độ đủ trường, số tin mất diện tích)
  - `kiem-lich-su` (đếm độc lập của E9).

- [ ] **Step 1: Viết năm probe** đúng `expected` của E1, E5, E7, E8, E9 trong `evals.yaml`.
  - Mỗi probe từ chối DB không mang tên `oneinvest_suite_*`/`oneinvest_gt6_*` và chỉ in con số.
  - Đỏ thì thoát 1, kèm thông điệp ghim.
- [ ] **Step 2: Chiều đỏ của từng probe chạy trong cùng probe**:
  - E1: đột biến đọc dòng công tắc cũ nhất.
  - E5: bỏ `set_config`.
  - E7: xoá `superseded_by` ở bản sao.
  - E8: GT6 tắt.
  - E9: chèn dòng trùng hay xoá một dòng ở bản sao.
- [ ] **Step 3:** `node --check` mọi `.mjs`, `bash -n` mọi `.sh` trên Mac mini. Chạy thật chỉ ở lượt chấm S4 trên M5.
- [ ] **Step 4: Commit** `test(acceptance): GT6 đổi giá cùng căn — probe trên bản chép cho E1, E5, E7, E8, E9 (doi-gia-cung-can)`.

### Task 7: Tài liệu

Phục vụ: không eval (tài liệu) · independent: true · verify: đọc lại


**Files:** `pipeline/CLAUDE.md` (dòng `transform-zalo.mjs`: thêm GT6; bảng schema: ba cột, khoá bài của `history_transactional`),
`docs/ROADMAP.md` §2 as-built (một dòng), `_acceptance/khoa-gom-hai-tang/contract.md` không sửa.

- [ ] **Step 1:** sửa hai tệp, mỗi chỗ một câu.
- [ ] **Step 2: Commit** `docs: GT6 đổi giá cùng căn — tài liệu pipeline và ROADMAP (doi-gia-cung-can)`.

---

Thứ tự: Task 1 → 2 → 3 → 4 → 5 → 6 → 7. Task 3 và 4 độc lập nhau sau Task 2 nhưng cùng sửa `gom-tin-hai-tang.mjs` (xuất `sapBai`),
nên làm tuần tự.
