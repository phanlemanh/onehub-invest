# DN4 danh-ba-len-cloud — kế hoạch thi công

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

Hợp đồng duyệt 05/12 (Mạnh), hạng **T3**: kế hoạch này chờ Cổng 1.5 trước khi viết mã. DDL và lượt ghi cloud đầu tiên là lời riêng của
Mạnh lúc áp, sau gộp.

**Goal:** trang `/ops/registry` trên cloud đọc được cây dự án → toà → căn (0 → 660 dự án, 82 phân khu; toà · trục · căn 912 · 3.471 · 96.510),
không mang tên nguồn thật, không có 25 toà L4.

**Architecture:** một view `v_toa_l4` (migration 167) là định nghĩa L4 duy nhất. `pipeline/sync-cloud.mjs` (khuôn tăng dần của HT10) thêm
tám bảng danh bạ và ba bảng chiếu vào `FILL`, mỗi bảng có câu đọc lọc; bí danh lên cloud dưới tên `registry_object_aliases` (đổi tên ở cửa
ra như bảng hiệu chuẩn S02 → `ref_calib_`) để kiểm «`registry_aliases` trên cloud phải rỗng» của `leakGate` giữ nguyên. App đọc cùng lib registry, rẽ
một chỗ khi chạy cloud.

**Tech Stack:** Node `.mjs`, `pg`, Next.js 16 (TS strict), PostGIS :5433, `db/db-thu.sh`, Supabase (DDL tay qua Management API sau gộp).

**Spec:** `_acceptance/danh-ba-len-cloud/design.md` · hợp đồng `_acceptance/danh-ba-len-cloud/contract.md` · evals `_acceptance/danh-ba-len-cloud/evals.yaml`.

## Global Constraints

- Migration mới số **167** (sổ LL 05/12; 166 của HT59). Không sửa migration đã commit.
- `leakGate` không nới: danh sách `checks` của nhánh ⊇ `origin/main` (gồm `registry_aliases`, `field_assertions`, `offer_project`, mọi `stg_*`).
- Bí danh khoá `pty_` (người) KHÔNG lên cloud; `field_assertions`, `stg_*`, view `v_*` không lên nguyên bảng.
- Toà L4 = toà active có ≥ 1 căn `property_sub_type = 'house'` (định nghĩa rộng, Hỏi-6). Mọi bộ lọc L4 đọc `v_toa_l4`.
- Mọi bảng FILL mới đi qua bộ che HT26 (`pipeline/lib/che-ten-nguon-gia-tri.mjs`) và bộ soát tên nguồn; giá trị mang tên nguồn thật về mã `S0x`.
- Bảng mới vào `BANG_TUY_CHON` trỏ tệp DDL của DN4: cloud chưa áp DDL thì sync bỏ qua đúng bảng ấy với một dòng (khuôn CG9/VT1).
- App: chỉ đọc; nút «Mở trang gốc» không hiện trên cloud; giữ trạng thái trống, tải, lỗi có sẵn; luật ReUI (không thêm màn mới).
- Test chạm DB qua `db/db-thu.sh` (DB `oneinvest_suite_dn4*`); trên Mac mini chỉ khi giữ s4, không thì soát M5. Không ghi cloud thật.
- Phụ thuộc: HT10 đã ở `main` (cb98082aa) — gộp `main` vào nhánh lúc mở S3 (merge, không rebase). DA15 (`v_project_attributes`) CHƯA ở
  `main`: Task 3 phần `project_attributes` và E5 chờ DA15 gộp; các task khác không chờ.

## Review Focus

1. **`registry_aliases` vs `leakGate`**: `leakGate` của `main` coi `registry_aliases` có dòng trên cloud là rò (VT1 AC-6). Đổi tên cloud thành
   `registry_object_aliases` và thêm kiểm «`registry_object_aliases` có `object_key ~ '^pty_'` → rò» (chặt hơn, không nới). Ca ở Task 2.
2. **Lượt tăng dần gỡ L4**: HT10 tính phần xoá từ sổ băm; dòng L4 có trong sổ của lượt trọn trước (25 toà VT1 đã lên) phải ra phần xoá
   ở lượt tăng dần kế, và toà thành L4 giữa hai lượt cũng vậy. Cloud giả ghi câu xoá. Ca ở Task 2.
3. **Bộ che trên bảng mới**: tên nguồn có thể nằm trong `value` bí danh, `ly_do`, `can_cu`, giá trị thuộc tính; token đọc từ `source_registry`
   của lượt, không hằng viết tay. Tắt che → dừng ở pha soát, 0 câu stage. Ca ở Task 2.
4. **App cloud đọc quan hệ máy thu**: mọi câu của lib registry ở chế độ cloud không được chạm `stg_*`, `v_*`, `offer_project`; exec giả ghi
   câu. Ô «tin đang rao» trên cloud đếm qua `offer_registry_link` nên có thể thấp hơn máy thu (tin gắn qua phát biểu chưa có liên kết) —
   khai bằng một ca hiệu số, không giấu. Ca ở Task 5.
5. **Quỹ căn S09 chi tiết** (giá chủ đầu tư từng căn, `v_s09_db_quy_can`) không lên cloud: trên cloud ô quỹ S09 hiện số đếm từ
   `registry_catalog_counts` (Hỏi-3), lưới căn đọc `units`. Hàm đọc quỹ trả `null` trên cloud như khi DB chưa áp 130 — trang không vỡ. Ca ở Task 5.

## Bảng phủ ca

Lấy nguyên từ `design.md` §2 và Coverage của hợp đồng (đếm 04/12, chỉ đọc). Bổ sung ở S2: `leakGate.checks` của `main` có `registry_aliases`
(đọc `origin/main:pipeline/sync-cloud.mjs` dòng 860–861) — người đọc đầu ra: lượt sync và bộ soát cloud.

## File Structure

| Tệp | Việc | Task |
|---|---|---|
| `db/migrations/167_v_toa_l4.sql` (mới) | view `v_toa_l4(building_key)` | T1 |
| `_acceptance/danh-ba-len-cloud/probes/dem-danh-ba.sql` (mới) | câu đếm độc lập cho E10, E11 (tự viết luật L4, lọc `pty_`) | T1 |
| `pipeline/sync-cloud.mjs` | `FILL`, `NGUON_DOC` (câu đọc lọc theo bảng), `RENAME` thêm bí danh, `BANG_TUY_CHON`, `leakGate` thêm kiểm `pty_` | T2, T3 |
| `pipeline/sync-cloud-danh-ba.test.mjs` (mới) | E1, E2, E3 (cloud giả, lược đồ cấy) | T2 |
| `pipeline/tests/danh-ba-fixture.mjs` (mới) | MỘT bộ cấy lược đồ dùng chung E1–E7, dựng từ migration thật | T2 |
| `pipeline/tests/danh-ba-chieu.itest.mjs` (mới) | E4, E5 | T3 |
| `docs/ops/cloud-schema-catchup-2026-12-05-danh-ba.sql` (mới) | 11 bảng, không FK, `REVOKE` | T4 |
| `pipeline/tests/danh-ba-ddl.itest.mjs` (mới) | E9 | T4 |
| `_acceptance/danh-ba-len-cloud/ap.md` (mới) | năm phần áp | T4 |
| `app/src/lib/ops/registry/{doc,du-an,quy-can,cay,hang-toa}.ts` | chỗ rẽ cloud | T5 |
| `app/src/components/ops/registry/{registry-content,du-an-content}.tsx` | bỏ màn «chỉ máy thu» khi bảng chiếu có | T5 |
| `app/tests/danh-ba-cloud.itest.tsx` (mới) | E7 | T5 |
| `scripts/quet-ten-nguon-html.mjs` | hai trang vào `TRANG`, cờ `--thu-pha` | T6 |
| `_acceptance/config.yaml` | khoá `executors.script.dn4_{sync,chieu,app,quet,ddl,kho,cloud}` | T7 |

## Thứ tự và độc lập

T1 `independent: true` · T2 `independent: false` (cần T1) · T3 `independent: false` (cần T1, T2; phần `project_attributes` cần DA15 ở main) ·
T4 `independent: false` (cột đọc từ payload của T2, T3) · T5 `independent: false` (cần T4 dựng lược đồ cloud) · T6 `independent: true` ·
T7 cuối. Chạy tuần tự trong main loop. Trước T1: `hang vung` cho các thư mục ngoài vùng (Notes hợp đồng).

---

### Task 1: Định nghĩa L4 và câu đếm độc lập — phục vụ E1, E10 — independent: true

**Files:** Create `db/migrations/167_v_toa_l4.sql`, `_acceptance/danh-ba-len-cloud/probes/dem-danh-ba.sql`.

**Interfaces — Produces:** view `v_toa_l4(building_key text)` = toà `buildings.status = 'active'` có ít nhất một căn trong `v_unit_thuoc_tinh`
với `property_sub_type = 'house'`. `dem-danh-ba.sql` in một dòng mỗi bảng (`bang`, `n`) cho 11 bảng + ba dòng `l4_toa`, `l4_can`, `l4_bi_danh`,
viết lại luật từ đặc tả, KHÔNG đọc `v_toa_l4` hay câu của sync.

- [ ] Viết migration theo skill `/new-migration` (header, idempotent `CREATE OR REPLACE VIEW`, không DDL khác).
- [ ] Áp lên DB lượt (`db/db-thu.sh oneinvest_suite_dn4 --chay-trong`) — dưới s4 hay soát M5; `SELECT count(*) FROM v_toa_l4` trên bản chép
  bằng 25 (04/12; lệch do dữ liệu trôi thì ghi số).
- [ ] Commit `feat(db): DN4 view v_toa_l4 — định nghĩa toà L4 duy nhất (danh-ba-len-cloud)`.

### Task 2: Tám bảng danh bạ lên FILL, lọc, che, soát — phục vụ E1, E2, E3 — independent: false

**Files:** Modify `pipeline/sync-cloud.mjs`; Create `pipeline/tests/danh-ba-fixture.mjs`, `pipeline/sync-cloud-danh-ba.test.mjs`.

**Interfaces — Produces:**
- `FILL` thêm `buildings`, `stacks`, `units`, `registry_aliases`, `project_links`, `s08_project_links`, `s10_project_links`, `project_link_rules`.
- `RENAME(t)`: `registry_aliases` → `registry_object_aliases` (thêm cạnh luật đổi tên bảng hiệu chuẩn S02); mọi chỗ dùng `RENAME` giữ nguyên.
- `NGUON_DOC: Record<string, string>` — mệnh đề WHERE riêng của bảng, gộp vào `childFilterSql`:
  `registry_aliases`: `object_key !~ '^pty_' AND object_key NOT IN (SELECT building_key FROM v_toa_l4) AND <khoá trục, căn của toà L4 không vào>`;
  `buildings`, `registry_buildings`: `building_key NOT IN (SELECT building_key FROM v_toa_l4)`; `units`, `stacks`: theo `building_key` như trên.
- `BANG_TUY_CHON` thêm tám bảng (và ba bảng chiếu ở T3) trỏ `docs/ops/cloud-schema-catchup-2026-12-05-danh-ba.sql`.
- `leakGate`: giữ nguyên `checks`; thêm một kiểm: `registry_object_aliases` có dòng `object_key ~ '^pty_'` → `registry_object_aliases.pty_=<n>`.
- Xuất `LEAK_CHECKS` (hằng danh sách bảng của `leakGate`) để E3 so `⊇ origin/main`.
- `danh-ba-fixture.mjs`: `cayDanhBa(client) → {l4: string[], thuong: string[], ...}` — cấy đủ ô của Coverage AC-1 trên lược đồ dựng từ
  migration thật của nhánh; token tên nguồn đọc từ `source_registry` của lược đồ.

- [ ] Ca đỏ trước (tên đúng evals): `DN4-AC-1/<ô>` cho từng ô của ma trận E1 (toà thường, toà L4, toà hỗn hợp, trục, căn active, căn merged,
  bí danh `bld`/`stk`/`unt`/`node`, `pty_` ×4, nối S06/S08/S09 × `noi`/`chua_noi`, thẻ luật, L4 có sẵn trên cloud giả, thành L4 giữa hai lượt
  tăng dần); tập lọc so `SELECT building_key FROM v_toa_l4` (quan hệ, không danh sách tay). Cặp chiều đỏ: bỏ lọc L4 ở `registry_buildings` →
  ca nêu `registry_buildings: <building_key>`; bỏ lọc `pty_` → ca nêu `registry_aliases pty_`.
- [ ] `DN4-AC-2`: bốn ô cấy token; tắt che (`che: false`) → `PhaseError` pha scan nêu `<bảng>.<cột>`, exec giả nhận 0 câu stage.
- [ ] `DN4-AC-3`: ma trận bảng cấm × {vắng, rỗng, có dòng} gồm `stg_s08_project`, `field_assertions`, `source_registry`, `offer_project`,
  `v_toa_nut_vung`, `registry_aliases` (tên máy thu trên cloud); `LEAK_CHECKS` nhánh ⊇ `origin/main` (đọc bằng `git show`); ca `pty_` trên
  `registry_object_aliases` đỏ. Chiều đỏ: gỡ `field_assertions` khỏi danh sách thì ô «có dòng» của nó đỏ.
- [ ] Viết mã; `node --test pipeline/sync-cloud.test.mjs pipeline/sync-cloud-danh-ba.test.mjs` (DB lượt, dưới s4 hay soát M5).
- [ ] Commit `feat(pipeline): DN4 tám bảng danh bạ lên cloud, lọc L4 và pty_ (danh-ba-len-cloud)`.

### Task 3: Ba bảng chiếu — phục vụ E4, E5 — independent: false

**Files:** Modify `pipeline/sync-cloud.mjs`; Create `pipeline/tests/danh-ba-chieu.itest.mjs`.

**Interfaces — Produces:** `BANG_CHIEU: Record<string, string>` — tên đích cloud → câu đọc máy thu (thay `FROM <bảng>` trong `localReadSql`):
- `toa_nut_vung` ← `SELECT * FROM v_toa_nut_vung WHERE building_key NOT IN (SELECT building_key FROM v_toa_l4)`;
- `project_attributes` ← `SELECT * FROM v_project_attributes` (vắng view ở máy thu → bỏ qua bảng với một dòng, không dừng lượt);
- `registry_catalog_counts(node_id bigint, source text, n int, as_of date)` ← đếm theo nút: S08 đã nạp (`stg_s08_project` × `s08_project_links`
  `noi`), S09 dự án mới (`v_s09_du_an_moi` × `project_links` S09), quỹ S09 (`v_s09_db_quy_can`); `as_of = current_date`.
  Khoá chính đích cho HT10: `toa_nut_vung(building_key)`, `project_attributes` (khoá của view DA15), `registry_catalog_counts(node_id, source)`.

- [ ] `DN4-AC-4`: `toa_nut_vung` payload `EXCEPT` hai chiều với view trừ L4 = 0; `registry_catalog_counts` = câu đếm viết lại trong test
  (không đọc câu của sync); cột đúng `{node_id, source, n, as_of}`. Chiều đỏ: thêm cột tên dự án nguồn vào câu chiếu → ca nêu cột lạ.
- [ ] `DN4-AC-5` (chờ DA15 ở `main`): phát biểu Complex, Subdivision, đã rút, nút nghỉ ghi bằng hàm ghi của DA15; payload = view; không cột
  `evidence`/`url`/mã phát biểu; không câu đọc `field_assertions`. Chiều đỏ: thêm `evidence` → ca nêu `project_attributes.evidence`.
- [ ] Itest qua `db/db-thu.sh oneinvest_suite_dn4c --chay-trong` (dưới s4 hay soát M5). Commit `feat(pipeline): DN4 ba bảng chiếu danh bạ (danh-ba-len-cloud)`.

### Task 4: DDL cloud và hồ sơ áp — phục vụ E9 — independent: false

**Files:** Create `docs/ops/cloud-schema-catchup-2026-12-05-danh-ba.sql`, `pipeline/tests/danh-ba-ddl.itest.mjs`, `_acceptance/danh-ba-len-cloud/ap.md`.

**Interfaces — Produces:** 11 `CREATE TABLE IF NOT EXISTS public.<t>` (tên cloud: `buildings`, `stacks`, `units`, `registry_object_aliases`,
`project_links`, `s08_project_links`, `s10_project_links`, `project_link_rules`, `toa_nut_vung`, `project_attributes`, `registry_catalog_counts`),
khoá chính theo máy thu, KHÔNG FK, `REVOKE ALL ... FROM anon, authenticated` mỗi bảng; không tạo quan hệ khác.

- [ ] `DN4-AC-8`: áp hai lần lên lược đồ trống không lỗi; cột/kiểu = cột payload đọc từ máy thu (`information_schema` hai phía); 0 FK; đếm
  `pg_class` tăng đúng 11; `ap.md` có năm mục tên đúng. Chiều đỏ: thêm cột vào câu đọc mà không vào DDL → ca nêu tên cột.
- [ ] `ap.md` năm phần: lệnh áp (Management API, lời riêng của Mạnh) · số chạy thử (E10) · sao lưu trước (đếm 11 bảng + `registry_buildings`
  trên cloud) · cách lùi (`DROP TABLE` 11 bảng; gỡ tám bảng khỏi `FILL` bằng revert; `registry_buildings` tự đầy lại ở lượt trọn) · lệnh kiểm
  sau (`probes/dem-danh-ba.sql` hai phía, E11).
- [ ] Commit `docs(ops): DN4 DDL cloud 11 bảng danh bạ và hồ sơ áp (danh-ba-len-cloud)`.

### Task 5: App đọc danh bạ trên cloud — phục vụ E6, E7 — independent: false

**Files:** Modify `app/src/lib/ops/registry/*.ts`, `app/src/components/ops/registry/registry-content.tsx`, `du-an-content.tsx`;
Create `app/tests/danh-ba-cloud.itest.tsx`. Trước khi sửa: nạp skill `reui` rồi `onehub-ui`, viết kế hoạch ReUI trong trả lời.

**Interfaces — Produces:**
- `cheDoDanhBa(): "may-thu" | "cloud" | "vang"` (trong `doc.ts`): `VERCEL=1` và có `toa_nut_vung` → `cloud`; `VERCEL=1` mà thiếu → `vang`
  (giữ màn «chỉ ở máy thu» cũ); không `VERCEL` → `may-thu`.
- Một bộ đổi quan hệ cho chế độ cloud (cùng khuôn `RENAME_REFCALIB` của `db.ts`): `v_toa_nut_vung`→`toa_nut_vung`,
  `registry_aliases`→`registry_object_aliases`, `offer_project (mot_du_an)`→ đếm qua `offer_registry_link`, `stg_s08_project`/`v_s09_*`→
  `registry_catalog_counts`. Hàm `docDanhBa`, `docDuAn` giữ chữ ký; `docQuyCan` trả `null` trên cloud.
- Hai tệp content: `vang` → `<RegistryView mode="cloud" />` như cũ; `cloud` → truy vấn như máy thu.

- [ ] `DN4-AC-6` (E7): DB lượt dựng từ tệp DDL T4 rồi nạp ĐÚNG payload `syncOnce` của fixture (kể cả `offer_registry_link` của VT1); cây và số
  đếm chế độ cloud = chế độ máy thu cùng fixture, trừ ô hiệu tin-qua-phát-biểu (in hai số, hiệu 1); số dự án, phân khu = `asset_nodes` trừ
  nút nghỉ; exec ghi câu: 0 câu chạm `stg_`/`v_`. Chiều đỏ: chèn tay một dòng `offer_registry_link` phía cloud → ca nêu lệch; trả lại
  `v_toa_nut_vung` → ca nêu «quan hệ máy thu trên cloud: v_toa_nut_vung».
- [ ] E6 (ui-check, tác tử chấm S4): app dev `VERCEL=1` trỏ DB của E7, tài khoản ops thử, chụp hai trang ở 1280 và 390 px, khung trống, khung lỗi.
- [ ] `cd app && npx tsc --noEmit` và lint; self-check ReUI trên tệp đổi. Commit `feat(ops): DN4 trang Danh bạ đọc được trên cloud (danh-ba-len-cloud)`.

### Task 6: Thước quét tên nguồn trên hai trang — phục vụ E8 — independent: true

**Files:** Modify `scripts/quet-ten-nguon-html.mjs` (+ test có sẵn của nó).

**Interfaces — Produces:** `TRANG` thêm `/ops/registry` và `/ops/registry/<nodeId mẫu>`; cờ `--thu-pha`: cấy token từ `source_registry` vào
một bí danh toà của DB lượt, quét lại, kỳ vọng thoát 1 nêu trang và token đã che bằng mã.

- [ ] `DN4-AC-7` xanh trên app chế độ cloud; `--thu-pha` đỏ đúng trang. Commit `test(scripts): DN4 quét tên nguồn hai trang Danh bạ (danh-ba-len-cloud)`.

### Task 7: Khoá executor, lượt khô trên bản chép M5 — phục vụ mọi eval, E10

**Files:** `_acceptance/config.yaml`.

- [ ] Khoá `executors.script.dn4_sync|dn4_chieu|dn4_app|dn4_quet|dn4_ddl|dn4_kho|dn4_cloud` (lệnh bọc `db/db-thu.sh` như `dv7_db`); kiểm từng
  khoá bằng `resolveConfigKey` của kit.
- [ ] E10 trên M5 (soát M5, bản chép, READ ONLY, mọi đường cloud trỏ 127.0.0.1:1): số dòng payload = `dem-danh-ba.sql`; L4 bỏ ra in cạnh đếm
  04/12; soát tên nguồn 0; lượt khô thứ hai 0 dòng cho tám bảng. Ghi số vào `ap.md` mục «số chạy thử».
- [ ] `bash scripts/pre-merge-check.sh . --base origin/main`; commit.

## Lựa chọn load-bearing của kế hoạch (trình ở Cổng 1.5)

- **Tên cloud của bí danh là `registry_object_aliases`.** Lối khác: giữ tên `registry_aliases` và gỡ nó khỏi `leakGate` — chết vì hợp đồng
  AC-3 và luật kho cấm nới leak gate tay. Đổi lại: hợp đồng nói «11 bảng», «`registry_aliases`» theo tên máy thu; trên cloud tên khác.
- **Quỹ căn S09 chi tiết ở lại máy thu**, cloud hiện số đếm (đúng Hỏi-3). Lưới toà và lưới căn trên cloud đọc `buildings`/`units`.
- **Ô «tin đang rao» trên cloud đếm qua `offer_registry_link`** (VT1), có thể thấp hơn máy thu; khai bằng ca hiệu số trong E7.
