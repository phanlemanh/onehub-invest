# HT48 — SLO S02 tám ngày, lỡ một đêm là đỏ — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Tách nhịp (`cadence_hours`, thị trường mới nhất + 12 giờ ân hạn) khỏi SLO (`slo_hours` mới, thị trường cũ nhất) để S02 đỏ ngay sáng sau một đêm thu hỏng và đỏ khi vòng quay cũ quá 8 ngày.

**Architecture:** Migration 140 thêm `source_registry.slo_hours` và đặt S02 24/192. Hai bản độ tươi (`scripts/lib/freshness.mjs`, `app/src/lib/freshness.ts`) đọc thêm cột đó; mã có `slo_hours` khác NULL đi đường hai ngưỡng, mã NULL giữ nguyên đường cũ từng byte đầu ra. Hàng đầu ra mang cặp `ageHours`/`sloHours` đang quyết trạng thái để lưới `/ops` không phải đổi mã.

**Tech Stack:** Node 24 ESM (`node --test`), TypeScript thuần (Node nạp thẳng), PostgreSQL/PostGIS qua `pg` mượn từ `app/`.

**Spec:** `docs/superpowers/specs/2026-11-29-slo-s02-tam-ngay-canh-bao-dem-dau-design.md` · hợp đồng `_acceptance/slo-s02-tam-ngay-canh-bao-dem-dau/contract.md` (đã duyệt 29/11) · evals `…/evals.yaml`.

## Global Constraints

- S02: `cadence_hours = 24`, `slo_hours = 192`, ân hạn `12` giờ → ngưỡng nhịp 36 giờ. Mọi mã khác `slo_hours` NULL.
- `slo_hours` NULL ⇒ đầu ra của mã đó bằng bản merge-base từng hàng, không có khoá mới.
- Tập trạng thái giữ `fresh | stale | none | no-slo`. Khoá mới chỉ ở mã hai ngưỡng: `newestAgeHours`, `oldestAgeHours`, `cadenceHours`, và `reason` khi `stale`.
- Chuỗi lỗi: `LOI_140 = "source_registry chưa có cột slo_hours — áp migration 140"`; `LOI_122` giữ nguyên.
- SPL: chỉ mã `S0x` trong mã, test, đầu ra; không literal nguồn thật; không đọc `real_name`.
- Không sửa migration đã commit; số 140 do GS giữ chỗ. Không DDL cloud (`source_registry` không sync).
- Tên ca test mở bằng `HT48-AC-n` (evals đọc tiền tố trong TAP); mỗi AC có ca chiều đỏ.
- Không chạy suite có DB trên Mac mini: ca DB chạy trên M5 qua `~/dev/onehub-coord/bin/soat-m5`. Ca thuần không DB (`freshness-parity`, `s05-slo`) chạy tại chỗ được.
- Comment domain tiếng Việt; Conventional Commits; trailer `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Ranh giới (GS phán 29/11: lối A)

AC-6 bắt «dòng sổ thiếu khoá `slo_hours` → ném LOI_140». Vì vậy mọi sổ giả hay lược đồ cấy thiếu cột sẽ đỏ, gồm cả những chỗ ngoài vùng:
`scripts/s05-slo.test.mjs` (dòng giả thiếu khoá), cùng các test chạy trên bản chép DB chưa áp 140 qua `themCot122` / `ap122NeuThieu` / `ap122VaoSchema`
(`app/tests/slo-mot-nguon.test.tsx`, `app/tests/quyen-bon-vai.test.tsx`, `app/tests/ops-nhan-theo-context.test.tsx`,
`pipeline/scripts/ops-facts-fixture.mjs`, `scripts/bao-cao-ngay.test.mjs`).

- **Lối A (khuyến nghị):** ba hàm đó trong `scripts/lib/so-nguon-122.mjs` đưa sổ tới bản 140 luôn: giữ chữ ký, chỉ thêm việc. Thêm một dòng `slo_hours: null` vào `scripts/s05-slo.test.mjs` là tệp DUY NHẤT ngoài vùng bị chạm.
- **Lối B:** chỉ thêm hàm mới (`ap140NeuThieu`…), và sửa năm tệp gọi ngoài vùng.

**GS chọn lối A** và đã mở vùng `scripts/s05-slo.test.mjs` cho HT48 (chỉ một dòng `slo_hours: null`). Năm tệp gọi ngoài vùng KHÔNG sửa, nhưng phải xanh trong lượt soát M5 (Task 7).

## Review Focus

1. **Bản chép DB chưa áp 140** (`db-thu.sh --chay` chép từ DB chung trước khi máy thu áp): mọi test đọc độ tươi trên bản chép phải tự đưa sổ lên 140, không được đỏ «áp migration 140». Ca `HT48 ap122NeuThieu nâng 140` ở Task 1 ghim điều này.
2. **Thị trường mới nhất và cũ nhất là một** (một thị trường, hay vòng quay mới bắt đầu): `oldestAgeHours === newestAgeHours`, hàng vẫn ra đúng một cặp. Ca `HT48-AC-2 một thị trường` ở Task 2 ghim.
3. **`captured_at` NULL ở một vài thị trường** (thị trường chưa từng tải): `min()` bỏ NULL của Postgres. Ca `HT48-AC-3 thị trường captured_at NULL không thành cũ nhất` ở Task 2 ghim.
4. **Người vận hành đổi nhịp S02 sau áp rồi áp lại 140**: không bị ghi đè (`WHERE slo_hours IS NULL`). Ca `HT48-AC-1 áp lại không ghi đè ô đã đổi` ở Task 1 ghim.
5. **`DATABASE_URL` mặc định `localhost`** (macOS phân giải ::1 và 127.0.0.1 → AggregateError, `message` rỗng): dòng lỗi phải có mã và từng lỗi con. Ca `HT48-AC-10 localhost gộp hai lỗi con` ở Task 4 ghim, thêm vào ca 127.0.0.1 của hợp đồng.

---

### Task 1: Migration 140 và bộ đọc 140 cho test (AC-1)

**Files:**
- Create: `db/migrations/140_source_registry_slo_hours.sql`
- Modify: `scripts/lib/so-nguon-122.mjs` (thêm bộ đọc 140; ba hàm cấy cũng nâng 140 — lối A)
- Test: `scripts/so-nguon-kho.test.mjs` (khối `describe("HT48-AC-1 migration 140")` đặt SAU khối NK-AC-1)

**Interfaces:**
- Produces (`so-nguon-122.mjs`): `TEP_140: string` · `doc140(): string` · `khoiCot140(sql?): string` (khối `COT-140`) ·
  `nhip140(sql?): { [code]: { cadence_hours: number, slo_hours: number } }` (khối `NHIP-140`, rỗng hay sai khuôn thì ném) ·
  `nhipHienHanh(): { [code]: { cadence_hours: number|null, slo_hours: number|null } }` = `nhip122()` phủ bằng `nhip140()`.
  `cadenceMap122` không đổi (vẫn là số của 122).

- [ ] **Step 1: Viết migration 140**

Header theo khuôn 122 (nguồn: HT48/HT49, hồ sơ, Mạnh duyệt Cổng Phạm vi 29/11; RESO: cột sổ vận hành, không vào mappings; không DDL cloud). Nội dung cố định:

```sql
-- <<<COT-140
ALTER TABLE source_registry ADD COLUMN IF NOT EXISTS slo_hours integer
  CONSTRAINT source_registry_slo_hours_check CHECK (slo_hours > 0);
-- COT-140>>>
COMMENT ON COLUMN source_registry.slo_hours IS '…SLO đo trên thị trường cũ nhất; NULL = SLO bằng cadence_hours. HT48.';
COMMENT ON COLUMN source_registry.cadence_hours IS '…Nhịp đo trên lần thu mới nhất (+12 giờ ân hạn khi slo_hours khác NULL). HT48.';
-- <<<NHIP-140
UPDATE source_registry r SET cadence_hours = v.cadence_hours, slo_hours = v.slo_hours
  FROM (VALUES ('S02', 24, 192)) AS v(code, cadence_hours, slo_hours)
 WHERE r.code = v.code AND r.slo_hours IS NULL;
-- NHIP-140>>>
```

- [ ] **Step 2: Viết ca hỏng trước**

Trong `so-nguon-kho.test.mjs`, khối mới dùng lại client của tệp (cùng rào «không DB chung `oneinvest`»), `before` áp `doc140()` một lần sau 122:
- `HT48-AC-1 áp 140 hai lần: S02 24/192, dòng khác giữ nguyên, lần hai không đổi băm` — chụp `SO` + `slo_hours` trước áp; sau áp: cột `slo_hours` là `integer`, `YES`; S02 `[24, 192]`; mọi dòng khác `cadence_hours` bằng ảnh chụp và `slo_hours === null`; áp lần hai thì `md5(string_agg(row_to_json(r)::text, '|' ORDER BY code))` bằng nhau; `nhip140()` bằng `{ S02: { cadence_hours: 24, slo_hours: 192 } }`.
- `HT48-AC-1 chiều đỏ: slo_hours = 0 bị ràng buộc từ chối` — trong `BEGIN … ROLLBACK`, `UPDATE … SET slo_hours = 0 WHERE code='S01'` bị từ chối, `/source_registry_slo_hours_check/` có trong thông điệp.
- `HT48-AC-1 áp lại không ghi đè ô đã đổi` — trong giao dịch: `UPDATE … SET cadence_hours = 30, slo_hours = 200 WHERE code='S02'`, áp 140, S02 vẫn `[30, 200]`.
- `HT48 ap122NeuThieu nâng 140` — client giả kiểu ca `ap122NeuThieu` sẵn có: DB thử có `cadence_hours`, thiếu `slo_hours` thì hàm áp CHÍNH `doc140()` (câu SQL chứa 200 ký tự đầu của tệp); DB tên lạ thiếu `slo_hours` thì ném gọi tên DB; đủ cả hai cột thì 0 câu DDL.

- [ ] **Step 3: Thêm bộ đọc 140 và nâng ba hàm cấy (lối A)**

`themCot122(c, schema, sql)` chạy thêm `khoiCot140()` gắn schema (cùng phép thay `ALTER TABLE source_registry`). `ap122NeuThieu(c)` kiểm hai cột: thiếu `cadence_hours` thì áp 122 như cũ, rồi thiếu `slo_hours` thì áp `doc140()` dưới cùng khoá cố vấn và cùng rào `DB_THU`; trả `true` khi áp ít nhất một tệp. `ap122VaoSchema(c, schema)` chạy `doc122()` rồi `doc140()`. Không đổi chữ ký nào.

- [ ] **Step 4: Chạy trên M5**

Run: `~/dev/onehub-coord/bin/soat-m5 <sha> -- bash db/db-thu.sh oneinvest_suite_nk --chay node --test --test-concurrency=1 scripts/so-nguon-kho.test.mjs`
Expected: các ca `HT48-AC-1 …` và `HT48 ap122NeuThieu nâng 140` ok, không skip; ca NK-AC-1 cũ vẫn ok.

- [ ] **Step 5: Commit** — `feat(db): migration 140 slo_hours, S02 nhịp 24 · SLO 192 (HT48)`

### Task 2: Hai ngưỡng ở bản CLI (AC-2, AC-3, AC-4, AC-6)

**Files:**
- Modify: `scripts/lib/freshness.mjs`
- Test: `scripts/check-freshness.test.mjs`

**Interfaces:**
- Consumes: `nhipHienHanh()`, `doc140()` (Task 1).
- Produces (`freshness.mjs`): `AN_HAN_GIO = 12` · `LOI_140` · `REGISTRY_SQL` thêm cột `slo_hours` ·
  `PROBES.S02.sql = SELECT country_code AS city, max(captured_at) AS last, min(captured_at) AS first FROM airdna_markets GROUP BY country_code` ·
  `haiNguong({ newestAge, oldestAge, cadence, slo }) → { ageHours, sloHours, status, reason? }` (hàm thuần, xuất ra) ·
  hàng hai ngưỡng thêm `newestAgeHours`, `oldestAgeHours`, `cadenceHours`, `reason`; `last` = lần thu mới nhất.

Luật `haiNguong` (cố định, theo design §2):
- `newestAge > cadence + AN_HAN_GIO` và `oldestAge > slo` → `{ageHours: newestAge, sloHours: cadence + 12, status: "stale", reason: "<lỡ nhịp>; <vòng quay>"}`
- chỉ lỡ nhịp → cặp nhịp, `reason` = `lỡ nhịp: thị trường mới nhất ${newestAge} giờ (nhịp ${cadence} + 12)`
- chỉ vòng quay → `{ageHours: oldestAge, sloHours: slo, status: "stale", reason: "vòng quay cũ: thị trường cũ nhất ${oldestAge} giờ (SLO ${slo})"}`
- không gì → `{ageHours: oldestAge, sloHours: slo, status: "fresh"}`

`oldestAge` tính từ `r.first ?? r.last` (probe không có `first` thì cũ nhất = mới nhất). Mã có `slo_hours` NULL đi nguyên đường cũ: giữ đúng dòng `const sloHours = cadence ?? null;` (hai bản phá sẵn có thay đúng chuỗi này). `describe(row)` cho `stale`: `reason` mở bằng «lỡ nhịp» thì in `${where}: quá hạn — ${reason}`, ngược lại giữ câu cũ `${where}: quá hạn — ${age} giờ (SLO ${slo} giờ)`. `docSo`: lỗi 42703 có `slo_hours` trong thông điệp → `LOI_140`, còn lại → `LOI_122`; dòng thiếu khoá 122 → `LOI_122` (xét trước), thiếu `slo_hours` → `LOI_140`.

- [ ] **Step 1: Chỉnh fixture cho sổ sau 140**

`seed()` gọi `themCot122` (nay nâng 140) và chèn `cadence_hours`/`slo_hours` từ `nhipHienHanh()` (ca nào ghi đè thì đặt `cadence`/`slo` trên dòng fixture). `nkOf()` chạy `doc122()` rồi `doc140()`. `baseFixture().airdna` và `nkFixture().airdna` đổi `ago(48)` → `ago(2)`; dòng S02 của `NK_MONG` thành `["S02", "vn", 2, 192, "fresh"]`. Bỏ S02 khỏi `EDGE` (biên S02 nằm ở HT48-AC-2/3), ca đếm đổi thành «đủ 14 ca» và so với `PROBE_SLO` trừ mã có `slo_hours` trong `nhipHienHanh()`. Bảng 122 ở ca «AC-5 bảng SLO» giữ nguyên.

- [ ] **Step 2: Viết ca hỏng trước**

Sổ giả S02 24/192, `airdna` hai thị trường `m-moi`, `m-cu`, `NOW` cố định:
- `HT48-AC-2 nhịp S02` — ma trận viết trước, mỗi ô một assert theo `[status, ageHours, sloHours, newestAgeHours, oldestAgeHours, cadenceHours]`: mới 35/cũ 100 → `fresh,100,192,35,100,24` · 36/100 → `fresh,100,192,36,100,24` · 37/100 → `stale,37,36,37,100,24`, reason khớp `/^lỡ nhịp: thị trường mới nhất 37 giờ \(nhịp 24 \+ 12\)$/` · 37/193 → `stale,37,36`, reason khớp `/^lỡ nhịp.*; vòng quay cũ/`.
- `HT48-AC-2 một thị trường` — một thị trường 10 giờ → `fresh,10,192`, `newestAgeHours === oldestAgeHours === 10`.
- `HT48-AC-2 chiều đỏ: bỏ ân hạn thì ô 35 đỏ` — `napBanPha` thay `AN_HAN_GIO = 12` bằng `AN_HAN_GIO = 0` (ngưỡng 24); ô 35 phải `stale`, thông điệp nêu «ô 35».
- `HT48-AC-3 SLO vòng quay S02` — mới 2, cũ 191/192/193 → `fresh` · `fresh` · `stale,193,192`, reason `/^vòng quay cũ/`, `newestAgeHours` 2; `moTa(row)` bằng đúng `S02/vn: quá hạn — 193 giờ (SLO 192 giờ)`.
- `HT48-AC-3 thị trường captured_at NULL không thành cũ nhất` — thêm thị trường `captured_at` NULL vào ô 191 → vẫn `fresh,191`.
- `HT48-AC-3 chiều đỏ: câu đo chỉ max() thì ô 193 đỏ` — `napBanPha` bỏ `, min(captured_at) AS first` khỏi câu S02; ô 193 ra `fresh` → ca báo lỗi nêu `oldestAgeHours`.
- `HT48-AC-4 mã một ngưỡng: bản mới bằng bản merge-base từng hàng` — `git show $(git merge-base HEAD origin/main):scripts/lib/freshness.mjs` ghi vào `SCRATCH`, import; chạy cả hai bản trên `nkOf(nkFixture())`; lọc S01, S03, S06, S08, S09, S10, S16: `deepEqual` cả object từng hàng; không hàng nào có `cadenceHours`/`oldestAgeHours`.
- `HT48-AC-4 chiều đỏ: S06 slo_hours = 1 thì lệch, ca nêu S06` — cùng ca với `sua: UPDATE … SET slo_hours = 1 WHERE code='S06'`; hàm so trả đúng một mục mở bằng `S06`.
- `HT48-AC-6 thiếu slo_hours (42703 và dòng thiếu khoá) → lỗi nêu migration 140, hai bản` — `ALTER … DROP COLUMN slo_hours` trên lược đồ cấy, và client giả trả dòng đủ khoá 122 nhưng thiếu `slo_hours`: cả hai `rejects` với đúng `LOI_140`, không trả hàng. (Bản app vào ca này ở Task 3; Task 2 chỉ chạy `[["CLI", …]]`.)
- `HT48-AC-6 thiếu cadence_hours vẫn ra lỗi 122` — ca NK-AC-2 sẵn có đổi tên tiền tố thêm `HT48-AC-6`; giữ nguyên assert.

- [ ] **Step 3: Cài `haiNguong`, probe S02, `docSo`, `describe` vào `scripts/lib/freshness.mjs`** theo luật trên; cập nhật chú thích đầu tệp (nhịp/SLO, ân hạn).

- [ ] **Step 4: Chạy trên M5** — Run: `soat-m5 <sha> -- bash db/db-thu.sh oneinvest_suite_nk --chay node --test --test-concurrency=1 scripts/check-freshness.test.mjs` · Expected: mọi ca `HT48-AC-2/3/4/6` ok, ca cũ ok, 0 skip.

- [ ] **Step 5: Commit** — `feat(freshness): S02 hai ngưỡng — nhịp mới nhất + 12 giờ, SLO cũ nhất (HT48)`

### Task 3: Bản app và parity (AC-5, AC-6 phía app)

**Files:**
- Modify: `app/src/lib/freshness.ts` (bản chép đúng Task 2: `AN_HAN_GIO`, `LOI_140`, `REGISTRY_SQL`, probe S02, `haiNguong`, kiểu `FreshnessRow` thêm bốn khoá tuỳ chọn)
- Test: `scripts/freshness-parity.test.mjs`, `scripts/check-freshness.test.mjs` (ca AC-6 chạy `HAI_BAN`), `scripts/s05-slo.test.mjs` (một dòng, lối A)

**Interfaces:**
- Consumes: mọi tên ở Produces của Task 2, đúng chữ.

- [ ] **Step 1: Viết ca hỏng trước**

`REGISTRY` giả của parity mang `slo_hours` từ `nhipHienHanh()`; `fakeClient` trả `first` cho S02 khi ca đặt; hai ca mới:
- `HT48-AC-5 hai bản cùng hàng, cùng reason, cùng hằng SQL S02 và REGISTRY_SQL` — chạy đủ ma trận ô của HT48-AC-2, HT48-AC-3 và ma trận mã cũ trên cùng client giả; `deepEqual` hai mảng; `app.AN_HAN_GIO === cli.AN_HAN_GIO`, `app.LOI_140 === cli.LOI_140`, `norm(SQL S02)`, `norm(REGISTRY_SQL)` bằng nhau.
- `HT48-AC-5 chiều đỏ: ân hạn lệch một bản thì parity đỏ, nêu tên hằng` — chép `freshness.ts` vào thư mục tạm, thay `AN_HAN_GIO = 12` bằng `13`; hàm so trả mục nêu `AN_HAN_GIO`.
Ca `HT48-AC-6 …` của Task 2 chuyển sang `HAI_BAN`. `s05-slo.test.mjs` dòng 28 thêm `slo_hours: null`.

- [ ] **Step 2: Chạy tại chỗ (không DB)** — Run: `node --test scripts/freshness-parity.test.mjs scripts/s05-slo.test.mjs` · Expected: FAIL ở hai ca HT48-AC-5 trước khi sửa TS.

- [ ] **Step 3: Chép logic vào `app/src/lib/freshness.ts`**; `cd app && npx tsc --noEmit` sạch.

- [ ] **Step 4: Chạy lại** — Run như Step 2 (tại chỗ) rồi `soat-m5 <sha> -- …check-freshness.test.mjs` cho ca AC-6 hai bản · Expected: ok, 0 skip.

- [ ] **Step 5: Commit** — `feat(app): bản độ tươi của app theo hai ngưỡng S02, parity (HT48)`

### Task 4: CLI — dòng lỡ nhịp, webhook, SPL, lỗi không tới DB (AC-7, AC-10)

**Files:**
- Modify: `scripts/check-freshness.mjs`
- Test: `scripts/check-freshness.test.mjs`

**Interfaces:**
- Produces: `export function moTaLoi(e): string[]` — dòng đầu `check-freshness: không chạy được — ${e?.code || e?.errors?.[0]?.code || e?.message || String(e)}`, rồi mỗi phần tử của `e.errors` một dòng `  ${x?.code ? x.code + " " : ""}${x?.message ?? String(x)}`; không phần tử rỗng. `main().catch` in từng dòng của `moTaLoi(e)`.

- [ ] **Step 1: Viết ca hỏng trước** (dùng `withSchema`, `cli`, `hookUrl` sẵn có; fixture chỉ S02 trong sổ, `real_name`/`source_ids` mang chuỗi canh):
- `HT48-AC-7 CLI thật S02 37 giờ: thoát 1, dòng lỡ nhịp, --json stale cùng reason, webhook một body, chuỗi canh vắng` — mới 37/cũ 100; stderr có đúng dòng `S02/vn: quá hạn — lỡ nhịp: thị trường mới nhất 37 giờ (nhịp 24 + 12)`; `--json` hàng S02/vn `stale` cùng `reason`; `bodies.length === 1` và body chứa dòng ấy; chuỗi canh có trong sổ, vắng ở stdout, stderr, json, body.
- `HT48-AC-7 chiều đỏ: 36 giờ thoát 0, webhook không nhận` — `code === 0`, `bodies.length === 0`.
- `HT48-AC-10 không tới DB: thoát 1, dòng «check-freshness: không chạy được — <mã>» và từng lỗi con, không dòng trống` — mở rồi đóng một `net` server để lấy cổng trống; CLI với `DATABASE_URL=postgres://x:x@127.0.0.1:<cổng>/x`: `code 1`, stderr dòng đầu khớp `/^check-freshness: không chạy được — ECONNREFUSED/`, không dòng rỗng. Thêm cùng ca với host `localhost`: mỗi lỗi con (nếu có) một dòng `  ECONNREFUSED …`. Thêm ca thuần `moTaLoi(new AggregateError([e1, e2], ""))` ra đúng ba dòng.
- `HT48-AC-10 chiều đỏ: bỏ in lỗi con thì ca đỏ, nêu «lỗi con»` — bản phá của `check-freshness.mjs` (chép vào `SCRATCH` cạnh bản chép `lib/`) bỏ vòng `e.errors`; ca thuần AggregateError báo lỗi chứa «lỗi con».

- [ ] **Step 2: Cài `moTaLoi`** và sửa `main().catch`; chú thích đầu tệp đổi dòng S02 (xem Task 6).

- [ ] **Step 3: Chạy trên M5** — `soat-m5 <sha> -- …check-freshness.test.mjs` · Expected: `HT48-AC-7`, `HT48-AC-10` ok, 0 skip.

- [ ] **Step 4: Commit** — `fix(check-freshness): in lý do lỡ nhịp S02 và lỗi con khi không tới DB (HT48, gom #528)`

### Task 5: Phép đo dữ liệu thật trên bản chép máy thu (AC-8)

**Files:**
- Create: `_acceptance/slo-s02-tam-ngay-canh-bao-dem-dau/probes/may-thu.mjs`
- Modify: `_acceptance/config.yaml` — ĐÚNG một dòng dưới `executors.script`:
  `ht48_may_thu: "bash db/db-thu.sh oneinvest_suite_ht48 --chay node _acceptance/slo-s02-tam-ngay-canh-bao-dem-dau/probes/may-thu.mjs"`

**Interfaces:**
- Consumes: `doc140()` (Task 1), CLI `scripts/check-freshness.mjs --json --now` (Task 2–4), bản merge-base của `scripts/lib/freshness.mjs` (lấy bằng `git show`).
- KHÔNG import `haiNguong`: kỳ vọng tính bằng luật viết lại trong probe (36/192), để đo độc lập.

Trình tự, mỗi bước một dòng ra; lệch ở đâu thì thoát 1 tại đó:
1. Rào: `current_database()` khớp `DB_THU` (từ `so-nguon-122.mjs`), không thì thoát 2. Bản chép đã có `slo_hours` → in `DA-AP-140 — AC-8 là số chạy thử trước áp` và thoát 2.
2. Băm `source_registry` của DB chung (kết nối `oneinvest` với `options: "-c default_transaction_read_only=on"`): `md5(string_agg(row_to_json(r)::text,'|' ORDER BY code))`.
3. `TRUOC S02/vn <status> slo=<sloHours>` từ `readFreshness` của bản merge-base trên bản chép (cùng `now`).
4. Áp `doc140()` vào public của bản chép.
5. `SELECT max(captured_at), min(captured_at) FROM airdna_markets WHERE country_code = 'vn'` → `KY-VONG status=… ageHours=… sloHours=… ly_do=<lỡ nhịp|vòng quay|—>`.
6. CLI thật `--json --now <now>` → `SAU …` cùng khuôn; so từng trường với KY-VONG (`ly_do` so theo từ mở đầu của `reason`).
7. `KHAC <n>`: hàng mã khác S02 của TRUOC và SAU so theo `[code, city, ageHours, sloHours, status]`; n phải 0.
8. Chiều đỏ trong cùng lệnh: `ly_do` là «vòng quay» → `UPDATE … SET slo_hours = 10000 WHERE code='S02'`, còn «lỡ nhịp» → `cadence_hours = 10000`; tính lại KY-VONG và CLI, cả hai phải đổi và bằng nhau → `DO-CHUNG ok`.
9. Băm DB chung lần hai bằng lần một → `DB-CHUNG khong doi`.

- [ ] **Step 1: Viết probe** theo trình tự trên (Node ESM, `pg` qua `createRequire(app/package.json)`, chỉ in mã `S0x`).
- [ ] **Step 2: Thêm dòng config**, kiểm `node scripts/product-map.mjs --root . --check` không đỏ vì config.
- [ ] **Step 3: Chạy** — KHÔNG chạy trong S3 (GS 29/11). AC-8 chạy ở vòng S4 trên **Mac mini**, dưới khoá `s4` (db-thu.sh chép DB máy thu hiện tại; bản `oneinvest` của M5 là bản chép cũ). Trong S3 chỉ kiểm cú pháp: `node --check _acceptance/slo-s02-tam-ngay-canh-bao-dem-dau/probes/may-thu.mjs`. Lệnh S4: `bash db/db-thu.sh oneinvest_suite_ht48 --chay node _acceptance/slo-s02-tam-ngay-canh-bao-dem-dau/probes/may-thu.mjs` · Expected: thoát 0; `TRUOC S02/vn fresh slo=840`; KY-VONG = SAU; `KHAC 0`; `DO-CHUNG ok`; `DB-CHUNG khong doi`.
- [ ] **Step 4: Commit** — `test(acceptance): HT48 phép đo bản chép máy thu (AC-8)`

### Task 6: Tài liệu cho người vận hành (AC-9)

**Files:**
- Modify: `scripts/check-freshness.mjs` (chú thích đầu: thay dòng `S02 ≤ 35 ngày` bằng hai ngưỡng), `CONTEXT.md` mục «Độ tươi» (dòng 713), `.claude/skills/ops-check/SKILL.md` (dòng 14)

- [ ] **Step 1: Sửa ba chỗ** cho đủ ba ý: S02 nhịp 24 giờ đo thị trường mới nhất cộng 12 giờ ân hạn; SLO 8 ngày (192 giờ) đo thị trường cũ nhất; `slo_hours` để trống nghĩa là SLO bằng nhịp. Không còn câu «S02 ≤ 35 ngày».
- [ ] **Step 2: Kiểm** — Run: `grep -n "35 ngày" scripts/check-freshness.mjs CONTEXT.md .claude/skills/ops-check/SKILL.md` · Expected: không dòng nào nói về S02.
- [ ] **Step 3: Commit** — `docs: độ tươi S02 hai ngưỡng (HT48)`

### Task 7: Đóng S3

- [ ] **Step 1:** `cd app && npx tsc --noEmit`; `node --test scripts/freshness-parity.test.mjs scripts/s05-slo.test.mjs` tại chỗ; cả `nk_db` và năm tệp gọi ngoài vùng (`app/tests/slo-mot-nguon.test.tsx`, `app/tests/quyen-bon-vai.test.tsx`, `app/tests/ops-nhan-theo-context.test.tsx`, `pipeline/scripts/ops-facts-so-tong-hop.test.mjs`, `scripts/bao-cao-ngay.test.mjs`) qua `soat-m5` ở đầu nhánh. Expected: xanh, 0 skip.
- [ ] **Step 2:** Liệt hồ sơ bị `so-nguon-122.mjs` làm cũ (hồ sơ có eval `paths` chứa tệp này): `git grep -l "so-nguon-122.mjs" -- '_acceptance/*/evals.yaml'` → ghi danh sách vào sổ quyết định để đưa lên thẻ Cổng Bằng chứng.
- [ ] **Step 3:** Contract `status: implemented`; commit; đẩy nhánh; báo sha40 cho GS.
