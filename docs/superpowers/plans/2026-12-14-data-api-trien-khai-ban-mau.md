# PB38 triển khai bản mẫu — kế hoạch thi công

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Trong kho có đủ lệnh dựng và soát DB mẫu, lệnh kiểm sau triển khai, test chứng minh bản `test` không có đường tới DB thật, và hướng dẫn phần cloud, để bốn bước cloud (mỗi bước một lời riêng của Mạnh) dựng được `sandbox.vnre.io`.

**Architecture:** Hai lệnh Node `.mjs` dưới `data-api/scripts/` (dựng · soát) xuất hàm thuần cho test gọi và chạy CLI khi gọi trực tiếp; một lệnh bash kiểm sáu ô qua HTTP; một bộ test `node:test` trên cụm PostGIS dùng một lần (`db/db-thu.sh --chay-trong`), DB lượt dựng từ migration đóng vai DB thật; một tiến trình con `test/ban-mau-con.ts` chạy app của `src/app.ts` (đúng thứ `api/index.ts` bọc) để phục vụ HTTP hoặc đếm câu SQL. Không sửa `src/`, `api/`, `vercel.json`, `db/schema.sql`, `seed.sql`, `README.md`.

**Tech Stack:** Node 22 ESM, `pg`, Hono + `@hono/node-server`, `tsx`, `node:test`, bash + curl, PostGIS.

**Spec:** `docs/superpowers/specs/2026-12-14-data-api-trien-khai-ban-mau-design.md` · hợp đồng `_acceptance/data-api-trien-khai-ban-mau/contract.md` (đã duyệt 14/12) · tiêu chí đo `_acceptance/data-api-trien-khai-ban-mau/evals.yaml`.

## Global Constraints

- Tệp mới duy nhất: `data-api/scripts/{dung-db-ban-mau.mjs,kiem-db-ban-mau.mjs,ban-mau-ky-vong.json,kiem-ban-mau.sh}`, `data-api/test/ban-mau.test.ts`, `data-api/test/ban-mau-con.ts`, `docs/ops/ban-mau-data-api.md`, `_acceptance/data-api-trien-khai-ban-mau/probes/{huong-dan.mjs,pham-vi.mjs}` (AC-9).
- Không in giá trị `DATABASE_URL`, mật khẩu, tên máy chủ, hay khoá ở bất kỳ đầu ra nào (AC-1, AC-5).
- Rào DB: chỉ ghi khi `public` không có bảng nào ngoài bảng của phần mở rộng (bảng có `pg_depend.deptype = 'e'`, vd `spatial_ref_sys`); có dấu `data_api_dataset` → «đã là DB mẫu», thoát 0; còn lại thoát 3 với lời «không phải DB trống hay DB mẫu» + số bảng lạ.
- Mã thoát chung: 0 đạt · 1 ô lệch · 2 dùng sai (thiếu `DATABASE_URL`, cờ lạ) · 3 rào từ chối (chỉ lệnh dựng).
- Bốn bảng khách bỏ qua khi so số dòng: `api_agreements`, `api_clients`, `api_keys`, `api_usage_daily`.
- Thông điệp ghim chiều đỏ mở đầu bằng `PB38 ` đúng chữ trong `evals.yaml`.
- Test từ chối chạy khi `DATABASE_URL` không mang `_suite_` (khuôn PB31) — không bao giờ chạm DB máy thu.
- Kho công khai qua `/sync-public`: không tên nguồn thật, máy chủ DB thật, khoá thật trong mọi tệp mới.
- Chạy DB trong S3: chỉ `config:executors.test.pb38_ban_mau` (cụm dùng một lần, không chạm :5433). Bộ đầy đủ `pb38_dapi_all` (`--chay`, chép DB) chỉ ở S4 dưới khoá s4 hoặc soát M5.

## Review Focus

1. **Vercel bản mẫu thiếu `LISTING_KEY_SECRET`** — `NODE_ENV=production` không có khoá thử (`src/lib/listing-key.ts`), nên `/v1/listings` 503 trên cloud dù sáu ô xanh. Hướng dẫn bước Vercel liệt biến này (giá trị mới, khác bản live); test AC-5 chạy bản Node với `LISTING_KEY_SECRET` đặt và `NODE_ENV=production` — thiếu biến thì bản không khởi động, ca đỏ ngay. Thêm vào probe E7: hướng dẫn có `LISTING_KEY_SECRET`.
2. **`DATABASE_URL` có `sslmode`/pooler của Neon** — lệnh dựng áp `schema.sql` một giao dịch qua pooler kiểu giao dịch có thể lỗi `CREATE EXTENSION`. Hướng dẫn bước 2 dùng chuỗi kết nối TRỰC TIẾP (không pooler) cho lệnh dựng, chuỗi pooler cho Vercel; probe E7 soát hướng dẫn nêu hai chuỗi.
3. **Chạy `--ghi` hai lần hay chạy trên DB mẫu đã có khoá khách** — phải thoát 0 «đã là DB mẫu», không áp lại seed (trùng khoá chính). Ca AC-1 chạy `--ghi` lần hai sau khi cấp một khoá thử: số dòng bảng seed không đổi.
4. **`kiem-ban-mau.sh` với URL có `/` cuối, hay máy chủ không trả lời** — cắt `/` cuối như `kiem-ban-chay.sh`; curl hết giờ (`--max-time 20`) thì ô KHÔNG ĐẠT mã `000`, thoát 1, không treo. Ca AC-5 gọi với `<url>/`.
5. **Dấu `data_api_dataset` có ràng buộc `CHECK (environment = 'test')`** — phá thử «dấu đổi thành live» phải `ALTER TABLE data_api_dataset DROP CONSTRAINT data_api_dataset_environment_check` trên bản sao trước khi `UPDATE`; bản soát đọc giá trị, không dựa vào ràng buộc.

---

### Task 1: Lệnh dựng DB mẫu + tệp kỳ vọng (AC-1, AC-2, AC-4)

**Files:**
- Create: `data-api/scripts/dung-db-ban-mau.mjs`
- Create: `data-api/scripts/ban-mau-ky-vong.json` (máy sinh ở Step 5)
- Create: `data-api/test/ban-mau.test.ts` (khung chung + ba ca)

**Interfaces:**
- Produces (xuất từ `dung-db-ban-mau.mjs`):
  - `theDb(client: pg.Client): Promise<{ loai: "trong" | "mau" | "la"; bangLa: string[] }>` — `bangLa` = bảng `public` không thuộc phần mở rộng, sắp xếp.
  - `apNguon(client: pg.Client, schemaSql: string, seedSql: string): Promise<void>` — `BEGIN; schema; seed; COMMIT`, lỗi thì `ROLLBACK` rồi ném.
  - `sinhKyVong(client: pg.Client): Promise<KyVong>` với `KyVong = { bang: Record<string, number>; thi_truong: string[]; bo_qua: string[] }` — `bang` mọi bảng không phần mở rộng của `public` (khoá sắp xếp) → `count(*)`; `thi_truong` = `SELECT id FROM areas WHERE region_type='market' ORDER BY id`; `bo_qua` = bốn bảng khách, sắp xếp.
  - CLI: `node data-api/scripts/dung-db-ban-mau.mjs [--ghi] [--sinh-ky-vong [<tệp>]] [--schema <tệp>] [--seed <tệp>]`; mặc định `--schema` = `data-api/db/schema.sql`, `--seed` = `data-api/seed.sql`, đích kỳ vọng = `data-api/scripts/ban-mau-ky-vong.json` (đường tính từ thư mục của script). JSON ghi `JSON.stringify(x, null, 2) + "\n"`.
  - Lời in: chạy thử `DB đích: trống — sẽ áp schema.sql rồi seed.sql (thêm --ghi để làm)` · `đã là DB mẫu (dấu test) — không ghi lại` · `đã áp schema.sql + seed.sql` · stderr thoát 3 `không phải DB trống hay DB mẫu: <n> bảng lạ — không ghi gì`.
- Produces (khung test, dùng ở Task 2–4): hằng `DAPI`, `URL_LUOT`, `TEN_LUOT`; hàm `urlCuaDb(ten: string): string`; `taoDb(ten: string): Promise<void>` (DROP IF EXISTS WITH (FORCE) + CREATE, qua client nối DB `postgres`); `chayLenh(file: string, args: string[], env: Record<string,string>): { status: number; out: string; err: string }` (spawnSync node, env tối thiểu PATH + biến truyền vào); `demDong(url): Promise<Record<string, number>>`; biến `URL_MAU` (DB `<lượt>_pb38_mau`, dựng ở `before` bằng chính lệnh CLI `--ghi` — Task 2–4 dùng).

- [ ] **Step 1: Viết khung test và ba ca đỏ**

`before`: nối client `postgres`; `CREATE DATABASE <lượt>_pb38_that TEMPLATE <lượt>` (bản sao DB thật cho AC-2, tạo TRƯỚC khi nối DB lượt); `CREATE ROLE pb38_nguoi LOGIN PASSWORD 'pb38matkhau'` nếu chưa có; DB `<lượt>_pb38_trong` OWNER `pb38_nguoi`, trong đó `CREATE EXTENSION postgis` bằng quyền siêu người dùng. `after`: dọn mọi DB `<lượt>_pb38_*`, `rmSync` mọi thư mục `.pb38-*` dưới `data-api/`.

```ts
test("PB38-AC-1 dựng DB mẫu trên DB trống", async () => {
  // url = DB lượt <lượt>_pb38_trong trên cụm thử, nối bằng người dùng pb38_nguoi (tài khoản không viết ở đây)
  const thu = chayLenh("scripts/dung-db-ban-mau.mjs", [], { DATABASE_URL: url });
  assert.equal(thu.status, 0); assert.deepEqual(await bangPublic(url), []);
  const ghi = chayLenh("scripts/dung-db-ban-mau.mjs", ["--ghi"], { DATABASE_URL: url });
  assert.equal(ghi.status, 0);
  assert.deepEqual(kiemKhopKyVong(await demDong(url), KY_VONG), []);      // [] hoặc ["PB38 DB mẫu lệch kỳ vọng: <bảng>"]
  assert.equal(await dau(url), "test");
  // cấp một khoá thử rồi --ghi lần hai: «đã là DB mẫu», bảng seed không đổi
  const lai = chayLenh("scripts/dung-db-ban-mau.mjs", ["--ghi"], { DATABASE_URL: url });
  assert.equal(lai.status, 0); assert.match(lai.out, /đã là DB mẫu/);
  for (const s of [thu, ghi, lai].flatMap((r) => [r.out, r.err]))
    for (const bi of [url, "pb38matkhau", new URL(url).host]) assert.ok(!s.includes(bi), "PB38 lệnh dựng in bí mật");
  // chiều đỏ cùng fixture: --seed trỏ tệp rỗng trên DB trống thứ hai → kiemKhopKyVong trả đúng «PB38 DB mẫu lệch kỳ vọng: areas» …
});
test("PB38-AC-2 từ chối DB thật", …);      // trên <lượt>_pb38_that: --ghi thoát 3, stderr /không phải DB trống hay DB mẫu: \d+ bảng lạ/ với số = số bảng lạ thật; anhDb() trước = sau; to_regclass('data_api_dataset') IS NULL. Đối chứng dương: DB trống thứ ba → 0. Chiều đỏ: chép script vào mkdtemp dưới data-api/ (.pb38-*), thay `if (the.loai === "la") {` bằng `if (false) {` (assert chuỗi thay có mặt), chạy trên <lượt>_pb38_that sau ca xanh → to_regclass khác NULL → kiemKhongGhi trả «PB38 lệnh dựng ghi vào DB thật».
test("PB38-AC-4 tệp kỳ vọng khớp nguồn", …); // DB trống mới, --ghi, --sinh-ky-vong <tmp>; deepEqual(tmp, ban-mau-ky-vong.json). Chiều đỏ: bản sao seed.sql + một INSERT areas ('vn-pb38-them' …) qua --seed, sinh ra tmp2 → kiemKyVong trả «PB38 tệp kỳ vọng cũ — chạy: node data-api/scripts/dung-db-ban-mau.mjs --sinh-ky-vong».
```

Mỗi ca dựng hàm `kiem…(): string[]`, chiều xanh đòi `[]`, chiều đỏ chạy CÙNG hàm và đòi đúng thông điệp ghim (khuôn PB31).

- [ ] **Step 2: Chạy, thấy đỏ**

Run: `bash db/db-thu.sh oneinvest_suite_pb38 --chay-trong sh -c 'cd data-api && node --import tsx --test --test-reporter=spec --test-concurrency=1 --test-name-pattern="AC-1|AC-2|AC-4" test/ban-mau.test.ts'`
Expected: FAIL — `scripts/dung-db-ban-mau.mjs` không có.

- [ ] **Step 3: Viết `dung-db-ban-mau.mjs`**

`theDb`: bảng `public` loại bảng phần mở rộng bằng `NOT EXISTS (SELECT 1 FROM pg_depend d WHERE d.objid = c.oid AND d.deptype = 'e')`; không bảng → `trong`; có `data_api_dataset` với dòng `test` → `mau`; còn lại `la`. CLI chạy `main()` chỉ khi `import.meta.url === pathToFileURL(process.argv[1]).href`. Dòng rào giữ đúng chữ `if (the.loai === "la") {` (ca đỏ AC-2 thay chuỗi này). Lỗi kết nối in `e.code` + `e.message` đã lọc bỏ URL, không in `e.stack`.

- [ ] **Step 4: Sinh tệp kỳ vọng trên một DB trống thật**

Thêm ca phụ chạy một lần tay (không commit cờ): trong lượt `--chay-trong`, `node scripts/dung-db-ban-mau.mjs --ghi && node scripts/dung-db-ban-mau.mjs --sinh-ky-vong` trên DB trống. Kiểm tay: `thi_truong` = `["vn-hanoi","vn-hcmc","vn-thanh-pho-da-nang"]`, `bang.areas` = số dòng INSERT areas của seed.sql.

- [ ] **Step 5: Chạy lại, thấy xanh** — lệnh Step 2, Expected: 3 ca PASS.

- [ ] **Step 6: Commit** — `feat(data-api): PB38 triển khai bản mẫu — lệnh dựng DB mẫu và tệp kỳ vọng`.

### Task 2: Lệnh soát DB mẫu chỉ đọc (AC-3)

**Files:**
- Create: `data-api/scripts/kiem-db-ban-mau.mjs`
- Modify: `data-api/test/ban-mau.test.ts` (ca AC-3)

**Interfaces:**
- Consumes: `URL_MAU`, `taoDb`, `chayLenh` (Task 1); `KyVong` từ `ban-mau-ky-vong.json`.
- Produces: `moKetNoiChiDoc(url: string): Promise<pg.Client>` (connect rồi `SET SESSION CHARACTERISTICS AS TRANSACTION READ ONLY`); `soatDb(client: pg.Client, kv: KyVong): Promise<{ dat: string[]; loi: string[] }>` với ô `tập bảng` · `dấu data_api_dataset` · `số dòng <bảng>` (mỗi bảng có trong `kv.bang`, trừ `bo_qua`) · lỗi bảng lạ ghi tên bảng. CLI `node data-api/scripts/kiem-db-ban-mau.mjs [--ky-vong <tệp>]`: `ĐẠT <ô>` ra stdout, `KHÔNG ĐẠT <ô>: <chi tiết>` ra stderr, thoát 0/1/2.

- [ ] **Step 1: Viết ca đỏ** — `test("PB38-AC-3 soát DB mẫu", …)`: ma trận viết trước năm ô, mỗi ô một bản sao `CREATE DATABASE <lượt>_pb38_s<i> TEMPLATE <lượt>_pb38_mau` (đóng mọi kết nối tới DB mẫu trước). Ô: lành → 0 · `CREATE TABLE la_pb38(x int)` → 1 + stderr chứa `la_pb38` · `ALTER TABLE data_api_dataset DROP CONSTRAINT data_api_dataset_environment_check; UPDATE data_api_dataset SET environment='live'` → 1 + `data_api_dataset` · thêm một dòng `areas` → 1 + `areas` · cấp khoá thử bằng `npm run khoa:tao -- --org "PB38 soat" --kind partner --by pb38-test@local.test --thu` → 0. `assert.equal(daChay, 5)`. Ô chỉ đọc: `const c = await moKetNoiChiDoc(urlS0); await assert.rejects(c.query("INSERT INTO areas(id,name,region_type,country_code) VALUES ('x','x','market','vn')"), { code: "25006" })`. Ô lệch mà thoát 0 → thông điệp «PB38 soát DB bỏ sót: <ô>».
- [ ] **Step 2: Chạy, thấy đỏ** — `--test-name-pattern="AC-3"`, Expected FAIL (thiếu tệp).
- [ ] **Step 3: Viết `kiem-db-ban-mau.mjs`** — `soatDb` không dựa vào ràng buộc CHECK; đọc `SELECT environment FROM data_api_dataset`, thiếu bảng/dòng/khác `test` đều là lỗi ô dấu.
- [ ] **Step 4: Chạy, thấy xanh** — Expected: AC-3 PASS, Task 1 vẫn PASS.
- [ ] **Step 5: Commit** — `feat(data-api): PB38 triển khai bản mẫu — lệnh soát DB mẫu chỉ đọc`.

### Task 3: Lệnh kiểm sau triển khai (AC-5)

**Files:**
- Create: `data-api/scripts/kiem-ban-mau.sh`
- Create: `data-api/test/ban-mau-con.ts` (chế độ `phuc-vu`)
- Modify: `data-api/test/ban-mau.test.ts` (ca AC-5)

**Interfaces:**
- Consumes: `URL_MAU`, `chayLenh`, `ban-mau-ky-vong.json` (`thi_truong`).
- Produces:
  - `bash data-api/scripts/kiem-ban-mau.sh <url>`; khoá đọc từ `VNRE_TEST_KEY`. Sáu dòng, đúng nhãn: `ĐẠT /health` · `ĐẠT /docs` · `ĐẠT /v1/me` · `ĐẠT /v1/markets` · `ĐẠT khoá thật bị từ chối` · `ĐẠT không khoá`; lỗi `KHÔNG ĐẠT <nhãn>: mã <http> …` ra stderr; thiếu khoá: một dòng `BỎ QUA /v1/me, /v1/markets: chưa đặt VNRE_TEST_KEY`. Thoát 0/1/2 (2 = thiếu `<url>`). Khoá thật ngẫu nhiên: `vnre_live_` + `node -e` `randomBytes(32).toString("base64url")` (43 ký tự). Mã thị trường đọc từ tệp kỳ vọng cạnh script. Không bao giờ `echo` khoá; `curl -H @<tệp tạm 600>` để khoá không lên dòng lệnh tiến trình.
  - `test/ban-mau-con.ts`, biến `PB38_CHE_DO=phuc-vu`: `serve({ fetch: app.fetch, port: Number(PORT) })` với `app` mặc định của `src/app.ts`, in `Listening` — đóng vai Vercel (không qua rào khởi động của `src/index.ts`).

- [ ] **Step 1: Viết ca đỏ** — `test("PB38-AC-5 kiểm sau triển khai", …)`: (xanh) spawn `src/index.ts` với `NODE_ENV=production`, `DATA_API_ENVIRONMENT=test`, KHÔNG `DATA_API_AUTH`, `LISTING_KEY_SECRET=pb38-listing-thu`, `DATABASE_URL=URL_MAU`, PORT trống; khoá thử cấp bằng `khoa:tao --thu` trên DB mẫu (lấy dòng stdout khớp `KHUON_KHOA_THU`); `kiem-ban-mau.sh http://127.0.0.1:<cổng>/` → 0, đúng 6 dòng `ĐẠT`, `out+err` không chứa khoá; không `VNRE_TEST_KEY` → 0, đúng 4 dòng `ĐẠT` + dòng `BỎ QUA /v1/me, /v1/markets`. (đỏ) ba bản, mỗi bản đòi thoát 1 và nhãn: `ban-mau-con.ts phuc-vu` test trên `<lượt>_pb38_that` với khoá thử cấp ở đó → stderr có `/v1/markets` và `503` («PB38 kiểm bỏ sót bản test trỏ DB thật») · `src/index.ts` live trên `<lượt>_pb38_that` với khoá thử → `/v1/me` («PB38 kiểm bỏ sót bản live») · `src/index.ts` `DATA_API_AUTH=off NODE_ENV=test` trên DB mẫu → `không khoá` («PB38 kiểm bỏ sót bản mở»). Dừng mọi tiến trình con ở `after` (khuôn `conSong` của PB31).
- [ ] **Step 2: Chạy, thấy đỏ** — `--test-name-pattern="AC-5"`.
- [ ] **Step 3: Viết `kiem-ban-mau.sh` và chế độ `phuc-vu`** — khuôn `kiem-ban-chay.sh` (`set -u`, `mktemp -d` + `trap`, `curl -sS --max-time 20`, đọc JSON bằng `node -e`).
- [ ] **Step 4: Chạy, thấy xanh**.
- [ ] **Step 5: Commit** — `feat(data-api): PB38 triển khai bản mẫu — lệnh kiểm sau triển khai`.

### Task 4: Không đường tới DB thật (AC-6)

**Files:**
- Modify: `data-api/test/ban-mau-con.ts` (chế độ `dem`)
- Modify: `data-api/test/ban-mau.test.ts` (ca AC-6)

**Interfaces:**
- Consumes: `<lượt>_pb38_that`, `taoKhoa` qua `src/lib/khoa-khach.ts` (`taoKhachVaKhoa`, `thu: true|false`), `DATASET_MISMATCH_MESSAGE` từ `src/middleware/auth.ts`.
- Produces: `PB38_CHE_DO=dem`, `PB38_GOI` = JSON `{ p: string; khoa: string }[]`: bọc `pool.query`/`pool.connect` của `src/db/client.ts` TRƯỚC khi nạp `src/app.ts` (khuôn `pb31-con.ts`), gọi `app.fetch(new Request("http://ban-mau" + p, { headers }))`, in một dòng `KQ <json>` — mỗi lời gọi `{ status, ma, soCauDuLieu }`, `soCauDuLieu` = số câu khớp `/\b(areas|listings|sale_offers|properties|market_metrics)\b/`.

- [ ] **Step 1: Viết ca đỏ** — `test("PB38-AC-6 không đường tới DB thật", …)`: (a) `dem` test trên `<lượt>_pb38_that`, khoá thử cấp ở đó, ba đường `/v1/markets`, `/v1/listings`, `/v1/properties` → mọi `status` 503, `ma` `DATASET_MISMATCH`, tổng `soCauDuLieu` = 0; đối chứng dương `dem` live cùng DB, khoá thật → tổng ≥ 1, không thì «PB38 bộ đếm câu dữ liệu không đếm được». (b) `src/index.ts` test trên DB ấy: thoát khác 0 trong 10 s, không `Listening`, stderr chứa `DATASET_MISMATCH_MESSAGE` (thông điệp của mã `DATASET_MISMATCH`). (c) quét tĩnh `quetChuoiKetNoi(tep: string[]): string[]` trên mọi tệp `src/**`, `api/**`, `vercel.json`, bốn tệp mới dưới `scripts/` — `assert.ok(tep.length > 0)`; mẫu `/postgres(ql)?:\/\//`, `/supabase\.(co|com)/`, `/:5433\b/`; kết quả `[]`. Chiều đỏ: bản sao `src/app.ts` trong mkdtemp `.pb38-*` cấy một chuỗi kết nối có tài khoản (ghép lúc chạy) → `["PB38 chuỗi kết nối trong mã: <tệp>"]`.
- [ ] **Step 2: Chạy, thấy đỏ** — `--test-name-pattern="AC-6"`.
- [ ] **Step 3: Viết chế độ `dem`**.
- [ ] **Step 4: Chạy cả tệp, thấy xanh** — lệnh `config:executors.test.pb38_ban_mau` nguyên văn (`bash db/db-thu.sh oneinvest_suite_pb38 --chay-trong sh -c 'cd data-api && node --import tsx --test --test-reporter=spec --test-concurrency=1 test/ban-mau.test.ts'`), Expected: 6 ca PASS; `cd data-api && npm run typecheck` sạch; `git status --ignored data-api` không còn `.pb38-*`.
- [ ] **Step 5: Commit** — `test(data-api): PB38 triển khai bản mẫu — bản mẫu không đường tới DB thật`.

### Task 5: Hướng dẫn phần cloud + probe (AC-7)

**Files:**
- Create: `docs/ops/ban-mau-data-api.md`
- Create: `_acceptance/data-api-trien-khai-ban-mau/probes/huong-dan.mjs`

**Interfaces:**
- Consumes: tên lệnh của Task 1–3; lời Mạnh ở Cổng Phạm vi (Hỏi-1 Neon Free Singapore tài khoản riêng · Hỏi-2 `vnre-data-api-sandbox` nối kho công khai nhánh main · Hỏi-3 `sandbox.vnre.io` · Hỏi-4 Mạnh tạo tài khoản/token · Hỏi-5 hai lượt ký).
- Produces: `kiemHuongDan(vanBan: string, goc: string): string[]` trong probe; probe chạy trên tệp thật (đòi `[]`) rồi trên ba bản phá trong bộ nhớ (đòi đúng thông điệp ghim), thoát 0 chỉ khi cả bốn đúng.

- [ ] **Step 1: Viết probe trước** — soát: đúng 6 đề mục `## Bước`; bốn bước cloud (DB, Vercel, tên miền, khoá thử đầu tiên) mỗi mục chứa `cần lời riêng của Mạnh` và `Cách lùi`; mọi `data-api/scripts/…` trong khối mã tồn tại; mọi `npm run <x>` có trong `data-api/package.json`; có `DATABASE_URL`, `DATA_API_ENVIRONMENT=test`, `DATA_API_AUTH`, `LISTING_KEY_SECRET`, `/sync-public`; bước 1 nêu hai chuỗi kết nối (có chữ `trực tiếp` và `pooler`); không khớp `/postgres(ql)?:\/\/[^<\s]*@/`, `/vnre_(test|live)_[A-Za-z0-9_-]{43}/`, `/[a-z0-9-]+\.(supabase\.co|pooler\.supabase\.com|neon\.tech|aws\.neon\.tech)\b/`. Bản phá: xoá `Cách lùi` ở bước tên miền → «PB38 hướng dẫn thiếu cách lùi: tên miền» · cấy `vnre_test_` + 43 ký tự → «PB38 hướng dẫn chứa khoá» · cấy `ep-abc-123.ap-southeast-1.aws.neon.tech` → «PB38 hướng dẫn chứa máy chủ DB».
- [ ] **Step 2: Chạy** `node _acceptance/data-api-trien-khai-ban-mau/probes/huong-dan.mjs`, Expected: thoát 1 (tệp hướng dẫn chưa có).
- [ ] **Step 3: Viết hướng dẫn** — mục «Trước khi bắt đầu» (PR PB38 đã gộp sau PB36; Mạnh gọi `/sync-public`; kiểm `/docs` trên kho công khai mang tên VNRE). Sáu bước: 1 Tạo DB Neon (Free, Singapore, tài khoản riêng; lấy hai chuỗi: trực tiếp cho lệnh dựng, pooler cho Vercel; đặt tay vào biến, không dán vào kho hay chat) · 2 Dựng và soát DB mẫu (`dung-db-ban-mau.mjs` chạy thử → `--ghi` → `kiem-db-ban-mau.mjs`) · 3 Project Vercel `vnre-data-api-sandbox` (nối kho công khai nhánh main; biến `DATABASE_URL`, `DATA_API_ENVIRONMENT=test`, `LISTING_KEY_SECRET` mới; `DATA_API_AUTH` để vắng; không đụng project `vnre-data-api`) · 4 Gắn `sandbox.vnre.io` (một CNAME) · 5 Kiểm không khoá (`kiem-ban-mau.sh https://sandbox.vnre.io` → 4 dòng ĐẠT) · 6 Khoá thử đầu tiên (`npm run khoa:tao -- … --thu` trên DB mẫu; kiểm đủ sáu ô + `kiem-db-ban-mau.mjs` = AC-8; lượt ký riêng). Bốn bước cloud mỗi bước: ai làm, lệnh kiểm sau, `Cách lùi` (xoá project Neon · xoá project Vercel · gỡ CNAME · thu hồi khoá bằng `revoked_at`).
- [ ] **Step 4: Chạy probe**, Expected: thoát 0, bốn dòng đúng.
- [ ] **Step 5: Commit** — `docs(ops): PB38 triển khai bản mẫu — hướng dẫn phần cloud`.

### Task 6: Probe phạm vi nhánh (AC-9)

**Files:**
- Create: `_acceptance/data-api-trien-khai-ban-mau/probes/pham-vi.mjs`

**Interfaces:**
- Produces: `kiemPhamVi(tep: string[]): string[]`; nền diff = `git merge-base HEAD origin/feat/pb36-doi-ten-vnre-data-api` khi nhánh ấy còn trên origin và chưa là tổ tiên của `origin/main`, ngược lại `git merge-base HEAD origin/main`. Danh sách cho phép: bốn tệp `data-api/scripts/` của AC-9, `data-api/test/ban-mau*`, `docs/ops/ban-mau-data-api.md`, `_acceptance/data-api-trien-khai-ban-mau/**`, `_acceptance/config.yaml`, `docs/superpowers/specs/2026-12-14-data-api-trien-khai-ban-mau-design.md`, `docs/superpowers/plans/2026-12-14-data-api-trien-khai-ban-mau.md`, `PRODUCT-MAP.md`, `LO-TRINH.html`. Cấm rõ: `data-api/src/**`, `data-api/api/**`, `data-api/vercel.json`, `data-api/db/schema.sql`, `data-api/seed.sql`, `data-api/README.md`.

- [ ] **Step 1: Viết probe** — chạy trên diff thật (đòi `[]`), rồi trên diff + `data-api/seed.sql` (đòi đúng «PB38 ngoài phạm vi: data-api/seed.sql»); in nền diff và số tệp.
- [ ] **Step 2: Chạy** `node _acceptance/data-api-trien-khai-ban-mau/probes/pham-vi.mjs`, Expected: thoát 0.
- [ ] **Step 3: Commit** — `test(acceptance): PB38 triển khai bản mẫu — probe phạm vi nhánh`.

### Task 7: Đóng S3

- [ ] **Step 1:** `cd data-api && npm run typecheck` sạch; `node --check` hai tệp `.mjs` và hai probe; `bash -n data-api/scripts/kiem-ban-mau.sh`.
- [ ] **Step 2:** Hạ contract `status: implemented`; báo phiên giám sát (sha40) để gắn dãy và xin s4 cho S4 — bộ `pb38_dapi_all` chạy ở đó, không trên Mac mini khi chưa giữ khoá.
