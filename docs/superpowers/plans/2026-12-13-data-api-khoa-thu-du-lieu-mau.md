# PB31 khoá thử trên dữ liệu mẫu — kế hoạch thi công

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Khoá thử (`ohk_test_…`) chỉ gọi được bản data-api khai `DATA_API_ENVIRONMENT=test` trên DB mẫu; khoá thật không gọi
được bản mẫu; bản không khai hay trỏ nhầm DB thì đóng.

**Architecture:** Ba lớp kiểm trong middleware `auth` (chế độ db), theo thứ tự: biến môi trường → tiền tố khoá (không chạm DB)
→ bảng dấu `data_api_dataset` (đọc một lần, đệm khi khớp) → băm và tra khoá như PB14. Khoá thử sinh bằng chính
`taoKhachVaKhoa({thu: true})`. `/v1/me` đọc loại bản từ biến.

**Tech Stack:** Hono, node-postgres, node:test qua tsx, `db/db-thu.sh --chay-trong`.

**Spec:** `docs/superpowers/specs/2026-12-13-data-api-khoa-thu-du-lieu-mau-design.md` · hợp đồng
`_acceptance/data-api-khoa-thu-du-lieu-mau/contract.md` (đã duyệt 13/12) · `evals.yaml` E1–E9.

## Global Constraints

- Biến: `DATA_API_ENVIRONMENT` nhận đúng `test` | `live` (phân biệt hoa thường; `TEST` là sai).
- Khoá thử: `ohk_test_` + 43 ký tự base64url (52 ký tự); `key_prefix` = 16 ký tự đầu. Khoá thật: không đổi (`ohk_` + 43, 12).
- Mã lỗi: `KEY_ENVIRONMENT_MISMATCH` (401, Hỏi-3 duyệt), `DATASET_MISMATCH` (503); giữ `AUTH_NOT_CONFIGURED`,
  `AUTH_UNAVAILABLE`, `UNAUTHORIZED`.
- Không migration, không DDL cloud, không đụng `data-api/src/docs/**` (PB30), không đổi câu đếm lượt của `/v1/me` (PB35).
- Test chạm DB chỉ chạy qua `bash db/db-thu.sh oneinvest_suite_pb31 --chay-trong …` trên M5 soát (không chạy trên Mac mini
  khi không giữ s4). Kiểm kiểu (`npm run typecheck`) và test thuần chạy được ở máy.
- Lời lỗi gọi tên biến, không in giá trị đặt.

## Review Focus

1. `DATA_API_ENVIRONMENT=" live "` (có khoảng trắng) — coi là sai, đóng; không `trim` ngầm. Ca riêng ở Task 2, ngoài ma trận 12 ô của E5.
2. Chuỗi `ohk_test` ngắn (`Bearer ohk_test_abc`) — mang họ thử nhưng sai khuôn: ở bản live trả `KEY_ENVIRONMENT_MISMATCH`, ở
   bản test đi tra DB rồi 401 `UNAUTHORIZED`. Ca trong Task 3.
3. Bản Node trên Vercel không có bước khởi động: bảng dấu đọc lười ở lời gọi đầu có khoá đúng loại; ca E6 gọi qua
   `taoAuth` trực tiếp, không qua `index.ts`.
4. Đệm khoá 30 s của PB14 không được giữ một khoá sai loại sang bản khác — kiểm tiền tố đứng TRƯỚC đệm.
5. `/health` ở chế độ db với biến sai phải 503, với biến đúng nhưng DB dấu lệch vẫn 200 (health không đọc khoá) — ghi rõ
   trong Task 3 và README.

---

### Task 1: Khoá thử trong thư viện khoá và lệnh `khoa:tao --thu`

`independent: false` (Task 2–5 dùng hàm mới) · phục vụ E8, phần sinh khoá của E1–E3.

**Files:**
- Modify: `data-api/src/lib/khoa-khach.ts`
- Modify: `data-api/scripts/tao-khoa.ts`
- Test: `data-api/test/khoa-thu.test.ts` (tạo; ca AC-8)

**Interfaces:**
- Produces: `TIEN_TO_KHOA_THU = "ohk_test_"`, `DO_DAI_TIEN_TO_LUU_THU = 16`, `KHUON_KHOA` (nhận cả hai), `KHUON_KHOA_THU`,
  `taoKhoa(thu = false): string`, `tienToKhoa(khoa: string): string` (16 khi khoá thử, 12 khi khác),
  `loaiKhoa(khoa: string): "test" | "live" | null` (`null` = không mang họ `ohk_`), `TaoKhachVaKhoa.thu?: boolean`.

- [ ] Viết ca «PB31-AC-8 khoa:tao --thu» trong `khoa-thu.test.ts`: chạy `npx tsx scripts/tao-khoa.ts --org … --kind partner --by …`
  có và không có `--thu` bằng `spawnSync` với `DATABASE_URL` của lượt; soát stdout một dòng khớp khuôn, `key_prefix` 16/12,
  `key_hash` = sha256, stderr không chứa khoá, không cột nào của `api_keys` chứa khoá thô. Chiều đỏ: chép `scripts/` và
  `src/lib/` sang thư mục tạm, sửa bản chép để bỏ cờ, chạy → thông điệp ghim «PB31 khoa:tao --thu sai khuôn».
- [ ] Ca thuần `loaiKhoa`: `ohk_test_`+43 → test · `ohk_`+43 → live · `ohk_test_abc` → test · `abc` → null · `""` → null.
- [ ] Viết mã: thêm hằng và hàm như Interfaces; `taoKhachVaKhoa` truyền `o.thu` vào `taoKhoa`; `tao-khoa.ts` đọc cờ `--thu`
  (không giá trị) và ghi trong dòng stderr «khoá thử».
- [ ] `cd data-api && npm run typecheck` → exit 0.
- [ ] Commit `feat(data-api): PB31 khoá thử trong thư viện khoá và lệnh khoa:tao --thu`.

### Task 2: Bản chạy tự khai — biến bắt buộc ở chế độ db

`independent: false` (sau Task 1) · phục vụ E5.

**Files:**
- Modify: `data-api/src/middleware/auth.ts` (`authMode`, `MISCONFIGURED_MESSAGE`)
- Modify: `data-api/src/index.ts`
- Modify: chín tệp test đặt `DATA_API_AUTH` (`auth-dong`, `bang-duong-lop`, `docs`, `han-muc`, `khoa-khach`, `lien-he-nguoi-ban`,
  `listing-reso`, `openapi-tai-lieu`, `v1-me`): thêm `process.env.DATA_API_ENVIRONMENT = "live"` (hay khoá env của ca
  spawn) cạnh chỗ đặt `DATA_API_AUTH`, không đổi gì khác.
- Test: `data-api/test/khoa-thu.test.ts` (ca AC-5)

**Interfaces:**
- Produces: `moiTruongBan(env?): "test" | "live" | null` (đúng hai giá trị, không trim); `authMode` trả `"misconfigured"` khi chế
  độ sẽ là `db` mà `moiTruongBan` là `null`. `MISCONFIGURED_MESSAGE` thêm câu gọi tên `DATA_API_ENVIRONMENT` (giá trị `test`
  hay `live`).

- [ ] Ca «PB31-AC-5»: ma trận viết trước đúng như E5 — 4 giá trị biến (vắng, `""`, `prod`, `TEST`) × 3 đường (`/v1/markets`,
  `/health`, `/openapi.json`) → 503 AUTH_NOT_CONFIGURED / 503 misconfigured / 200; đếm 12 ô; lời lỗi chứa
  `DATA_API_ENVIRONMENT`, không chứa giá trị đặt. Spawn `src/index.ts` với biến vắng: thoát ≠ 0 trong 10 s, không «Listening».
  Chế độ mở không đòi biến. Đối chứng `test`, `live` không 503 AUTH_NOT_CONFIGURED. Chiều đỏ: `authMode` bỏ vế biến (tiêm qua
  hàm thay thế trong test) → thông điệp ghim «PB31 biến môi trường vắng mà không đóng: vang × /v1/markets».
  Ca riêng ngoài ma trận (Review Focus 1): biến ` live ` có khoảng trắng → `/v1/markets` 503 AUTH_NOT_CONFIGURED.
- [ ] Viết mã `moiTruongBan`, sửa `authMode`, `index.ts` không cần đổi (đã thoát ở misconfigured).
- [ ] Sửa chín tệp test cũ đúng một dòng biến mỗi chỗ đặt `DATA_API_AUTH`.
- [ ] `npm run typecheck` → exit 0.
- [ ] Commit `feat(data-api): PB31 bản chạy tự khai mẫu hay thật`.

### Task 3: Kiểm tiền tố khoá và dấu DB trong auth

`independent: false` (sau Task 2) · phục vụ E1–E4, E6.

**Files:**
- Modify: `data-api/src/middleware/auth.ts` (`taoAuth`, thêm `kiemDauDb`, `taoDauDb`, hằng lời lỗi)
- Modify: `data-api/src/index.ts` (đọc dấu DB khi khởi động ở chế độ db)
- Modify: `data-api/db/schema.sql` (bảng `data_api_dataset`), `data-api/seed.sql` (dòng `test`)
- Test: `data-api/test/khoa-thu.test.ts` (ca AC-1, AC-2, AC-3, AC-4 chuỗi lạ, AC-6)

**Interfaces:**
- Consumes: `loaiKhoa` (Task 1), `moiTruongBan` (Task 2).
- Produces: `KEY_ENVIRONMENT_MISMATCH_TEST_ON_LIVE`, `KEY_ENVIRONMENT_MISMATCH_LIVE_ON_TEST`, `DATASET_MISMATCH_MESSAGE`;
  `docDauDb(db): Promise<"test" | "live">` (42P01 hay bảng rỗng → `live`, dòng `test` → `test`, lỗi khác → `KeyStoreError("AUTH_UNAVAILABLE")`);
  `taoAuth(layDb, dem?, dauDb?)` — tham số thứ ba là đệm dấu DB (mặc định một đệm suốt đời tiến trình, chỉ đặt khi khớp).
- Bảng: `CREATE TABLE IF NOT EXISTS data_api_dataset (environment text PRIMARY KEY CHECK (environment = 'test'));`
  seed: `INSERT INTO data_api_dataset VALUES ('test') ON CONFLICT DO NOTHING;`

- [ ] Ca dựng DB mẫu trong `khoa-thu.test.ts`: từ `DATABASE_URL` của lượt (DB lượt = «thật»), tạo DB `<tên lượt>_mau`, áp
  `data-api/db/schema.sql` rồi `data-api/seed.sql` đọc từ đĩa; xoá ở `after`. Pool riêng cho DB mẫu; app dựng bằng chuỗi
  middleware của `app.ts` với `layDb` trỏ đúng pool (khuôn `dungApp()` của `v1-me.test.ts`).
- [ ] Bộ đếm câu tra khoá: bọc `query` của từng pool, đếm mọi câu có `api_keys` (kể cả `public.api_keys`).
- [ ] Ca AC-1 (E1), AC-2 (E2), AC-3 (E3), AC-4 chuỗi lạ (E4), AC-6 (E6 a–d) đúng như `evals.yaml`, gồm đối chứng dương và
  chiều đỏ ghim thông điệp (hàm kiểm tiền tố, hàm đọc dấu, thứ tự kiểm được tiêm qua tham số để thay bản hỏng trong test).
  Thêm ô Review Focus 2 (`ohk_test_abc`).
- [ ] Viết mã: trong `taoAuth` sau `docKhoa` và trước `bamKhoa`: `loaiKhoa(khoa)`; `null` → đi tiếp như cũ (tra DB → 401);
  khác `moiTruongBan()` → 401 `KEY_ENVIRONMENT_MISMATCH` với lời theo chiều; khớp → `docDauDb` (đệm) — lệch 503
  `DATASET_MISMATCH`, lỗi 503 `AUTH_UNAVAILABLE` — rồi băm, đệm, tra như PB14. `index.ts`: sau kiểm kho khoá, đọc dấu DB, lệch →
  in `DATASET_MISMATCH_MESSAGE`, thoát 1.
- [ ] `npm run typecheck` → exit 0.
- [ ] Commit `feat(data-api): PB31 chặn khoá sai loại và bản trỏ nhầm DB`.

### Task 4: `/v1/me` nói loại khoá

`independent: false` (sau Task 2) · phục vụ E7.

**Files:**
- Modify: `data-api/src/routes/me.ts` (trường `environment` đầu `data`)
- Modify: `data-api/src/contract/openapi.ts` (`SCHEMA_ME`: thuộc tính `environment` enum `[test, live]`, có trong `required`)
- Modify: `data-api/test/v1-me.test.ts` — CHỈ danh sách khoá đóng 11 → 12 và đối tượng mong đợi thêm `environment: "live"`
- Test: `data-api/test/khoa-thu.test.ts` (ca AC-7)

**Interfaces:**
- Consumes: `moiTruongBan` (Task 2). `taoMeRoute(layDb, now?, moiTruong?)` — tham số thứ ba để chiều đỏ tiêm hằng.

- [ ] Ca «PB31-AC-7»: khoá thử × bản mẫu → `test`; khoá thật × bản thật → `live`; khoá của `data` đúng 12 (deepEqual sắp xếp);
  chiều đỏ handler viết cứng `live` → «PB31 /v1/me sai loại: live ≠ test».
- [ ] Viết mã; sửa `v1-me.test.ts` đúng hai chỗ.
- [ ] `npm run typecheck` → exit 0.
- [ ] Commit `feat(data-api): PB31 /v1/me nói khoá thử hay thật`.

### Task 5: Tài liệu — OpenAPI, README, docker-compose

`independent: true` so với Task 4 (khác tệp trừ `openapi.ts`; làm sau Task 4 để không chồng) · phục vụ E9.

**Files:**
- Modify: `data-api/src/contract/openapi.ts` (mô tả `securitySchemes` nêu `ohk_test_` và `ohk_`; response `KeyEnvironmentMismatch`
  401, `DatasetMismatch` 503 gắn vào lỗi chung của đường dữ liệu)
- Modify: `data-api/README.md` (bảng biến thêm `DATA_API_ENVIRONMENT`; mục Authentication: hai loại khoá, hai mã; mục tự dựng:
  `DATA_API_ENVIRONMENT=test`, `npm run khoa:tao -- … --thu`; mục Vercel: đặt `DATA_API_ENVIRONMENT=live` trước khi đẩy)
- Modify: `data-api/docker-compose.yml` (`DATA_API_ENVIRONMENT: test`)
- Test: `data-api/test/khoa-thu-tai-lieu.test.ts` (tạo; thuần, không DB)

- [ ] Ca E9 với ba chiều đỏ ghim («PB31 tài liệu thiếu: Me.environment», «… README DATA_API_ENVIRONMENT», «… docker-compose
  DATA_API_ENVIRONMENT») — chiều đỏ chạy trên bản chép chuỗi đã bỏ phần cần, không sửa tệp thật.
- [ ] Viết tài liệu.
- [ ] `cd data-api && node --import tsx --test test/khoa-thu-tai-lieu.test.ts test/openapi-tai-lieu.test.ts` → exit 0 (chạy ở máy,
  không DB).
- [ ] Commit `docs(data-api): PB31 tài liệu khoá thử, mã lỗi, biến môi trường`.

### Task 6: Chấm toàn bộ trên M5

`independent: false` (cuối) · phục vụ E1–E9.

- [ ] Đẩy nhánh; `~/dev/onehub-coord/bin/soat-m5 soat <sha40> data-api` rồi `ket-qua <sha40>`; đọc nhật ký nếu đỏ.
- [ ] Xong → S4 (lượt chấm của kit).
