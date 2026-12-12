# PB28 đường /v1/me cho khách — kế hoạch thi công

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Thêm `GET /v1/me`: khoá đang gọi xem lớp, trần, lượt đã dùng hôm nay của khách và hạn khoá — không trừ lượt, không lộ gì ngoài 11 đường lá.

**Architecture:** Một route mới `routes/me.ts` đứng sau đúng chuỗi middleware hiện có (auth → routeLayer → layerGrant → quota). Handler chỉ đọc ngữ cảnh `apiKey` mà auth đã gắn, cộng hai câu đọc theo mã (lượt hôm nay theo khách, `expires_at` theo mã khoá). Ngoại lệ «không trừ lượt» khai ở MỘT chỗ — tập `ACCOUNT_ROUTES` trong `contract/route-layers.ts` — và hai nơi đọc nó: middleware `quota` (bỏ đếm) và bộ dựng tài liệu `contract/openapi.ts` (giữ đòi khoá, không 403/429).

**Tech Stack:** Hono, node:test qua tsx, pg; DB thử bằng `db/db-thu.sh`.

**Spec:** `docs/superpowers/specs/2026-12-12-data-api-v1-me-design.md` · hợp đồng `_acceptance/data-api-v1-me/contract.md` (duyệt 12/12, Hỏi-1…4 theo khuyến nghị) · phép đo `_acceptance/data-api-v1-me/evals.yaml`.

## Global Constraints

- Không sửa `src/middleware/auth.ts`, không migration, không DDL hay quyền trên cloud, không triển khai, không `/sync-public`, không khoá thật.
- `/v1/me` có lớp `none` trong bảng đường → lớp (Hỏi-2); vẫn đòi khoá (auth không bỏ qua đường này).
- Không trừ lượt, vẫn trả 200 khi khách đã chạm trần (Hỏi-1). Hai số «còn lại» = trần − đã dùng, kẹp về 0; `null` khi không có trần.
- Phản hồi đúng 11 đường lá: `data.layers`, `data.quota.dailyCalls`, `data.quota.dailyContactListings`, `data.usage.day`, `data.usage.timeZone` (`"Asia/Ho_Chi_Minh"`), `data.usage.calls`, `data.usage.contactListings`, `data.usage.callsRemaining`, `data.usage.contactListingsRemaining`, `data.usage.resetsAt`, `data.key.expiresAt`.
- Không trả: khoá, băm, tiền tố khoá, mã khoá, mã khách, mã thoả thuận, tên tổ chức, người liên hệ, `document_ref`, lượt từng khoá, gì của khách khác (Hỏi-4).
- Lỗi: 401 `UNAUTHORIZED` (kể cả chế độ mở không khoá); 503 từ auth như cũ; 503 `USAGE_UNAVAILABLE` khi đọc lượt hay hạn khoá lỗi.
- Ngày = `ngayVN`, nửa đêm kế = `giayToiNuaDemVN` của `middleware/quota.ts` (không viết lại phép tính ngày).
- Chữ mã, tên hàm tiếng Anh hay theo lệ hiện có của `data-api/`; comment domain tiếng Việt. `data-api/` công khai: không tên nguồn thật, không hostname nội bộ.

## Năm điểm giám sát hỏi (T3, chạm xác thực khoá)

1. **Không thêm đường đọc khoá thứ hai.** `/v1/me` đi qua `auth` y như mọi đường: auth đọc header, băm, tra `key_hash` (có đệm 30 s), gắn `apiKey`. Handler KHÔNG đọc header khoá, không gọi `bamKhoa`, không truy `key_hash`; nó chỉ đọc `c.get("apiKey")`. Câu đọc `api_keys` duy nhất của handler là `SELECT expires_at FROM api_keys WHERE id = $1` theo `keyId` đã xác thực — đọc một thuộc tính, không xác thực (dòng sổ d-20261212T065418Z-6, máy quyết vì sửa auth là mở vùng T3 sang mọi đường). Chặn bằng: ca tĩnh quét `routes/me.ts` (không `authorization`, `x-api-key`, `bamKhoa`, `key_hash`, `SELECT *`, `to_jsonb`) và ca chạy đếm câu khớp `key_hash` trong một lời gọi `/v1/me` không đệm = đúng 1 (của auth), có đệm = 0.
2. **«Không trừ lượt» cài ở đâu, không lọt sang đường khác.** `ACCOUNT_ROUTES: ReadonlySet<string> = new Set(["GET /v1/me"])` trong `contract/route-layers.ts`. `routeLayer` đã tính route xử lý đầu tiên; nó ghi thêm `routeKey` vào ngữ cảnh. `quota` đọc `routeKey`, bỏ đếm khi `ACCOUNT_ROUTES.has(routeKey)` — so nguyên khoá bảng, không so chuỗi đường dẫn. Ca kiểm không lọt (trong `test/v1-me.test.ts`, chạy dưới E3):
   - bảng: `ACCOUNT_ROUTES` đúng một phần tử `GET /v1/me`, và mọi phần tử có lớp `none` (một đường mang dữ liệu không bao giờ vào được tập);
   - chạy: khách chạm trần → gọi mọi đường của bảng ROUTE_LAYERS đi qua `quota` (trừ `/health`, `/openapi.json`, đường tài liệu PB29 vốn không qua khoá) → tất cả 429, `/v1/me` 200, `api_usage_daily` không đổi;
   - lối né: `/v1/me/`, `/V1/ME`, `/v1/me/x`, `/v1/markets?x=/v1/me`, `POST /v1/me` → không cái nào trả 200 thân `/v1/me`, và mỗi lời gọi được đếm như đường thường (404/405 đếm theo bảng PB15-N3);
   - chiều đỏ: bản sao `quota` so `c.req.path.startsWith("/v1/me")` thay cho khoá bảng → ca lối né đỏ, thông điệp ghim «PB28 ngoại lệ hạn mức lọt: <đường>».
3. **Bảng đường → lớp và ma trận khoá PB14.** Thêm `"GET /v1/me": "none"` vào `ROUTE_LAYERS`. `test/bang-duong-lop.test.ts`: thêm vào `MONG` (none) và `GOI` (`/v1/me` chế độ mở → 401), số đường 21 → 22 (sau PB29). `test/khoa-khach.test.ts`: ma trận PB14 so mã với chế độ mở, mà `/v1/me` ở chế độ mở trả 401 theo thiết kế → loại đúng `GET /v1/me` khỏi ma trận bằng tập so nguyên chuỗi, cạnh tập năm đường tài liệu PB29 (`DUONG_TAI_LIEU`), số ô 32/96 không đổi. Ma trận khoá riêng của `/v1/me` nằm ở `v1-me.test.ts` (AC-1 hai lối gửi khoá, AC-4 sáu trạng thái khoá, AC-6 không thoả thuận). **Thứ tự gộp: PB27 → PB29 → PB28.** PB29 đã sửa `khoa-khach.test.ts`, `bang-duong-lop.test.ts`, `route-layers.ts`, `app.ts` và đang ở vòng chấm; PB28 bắt đầu viết mã khi PB29 đã vào main (và PB27), lấy main bằng merge, nên hai nhánh không bao giờ cùng sửa các tệp ấy song song. PB29 trễ mà giám sát cho viết trước → Task 1–2 viết được (không chạm bốn tệp chung), Task 3–4 chờ.
4. **Không bao giờ chứa khoá, băm, mã khách nội bộ.** Handler dựng thân bằng một object literal đúng 11 lá, giá trị lấy từ ngữ cảnh và hai câu đọc cột tường minh. E5: so tập đường lá = 11 phần tử viết trước, quét đệ quy mọi giá trị không chứa khoá thô, băm, tiền tố, mã khoá, mã khách, mã thoả thuận, tên tổ chức, người liên hệ của khách gọi lẫn khách kia; chiều đỏ cấy `data.clientId`, bỏ `data.key.expiresAt`, cấy `org_name` khách kia.
5. **Phần chờ PB27 gộp.** `contract/openapi.ts` (bộ dựng tài liệu của PB27) và `test/openapi-tai-lieu.test.ts` chỉ có trên nhánh PB27: Task 4 chờ PB27 vào main. `app.ts`: PB27 dời `/openapi.json` sang bộ dựng, PB29 gắn `/docs` trước auth — Task 3 mount route sau cả hai. Task 1 (route) và Task 2 (ngoại lệ hạn mức) chỉ chạm tệp không ai đang sửa.

## Review Focus

1. Khách có nhiều khoá gọi đồng thời `/v1/markets` và `/v1/me`: `/v1/me` đọc tổng theo khách KHÔNG giữ khoá tư vấn của `quota` → số có thể trễ một lượt đang chạy; chấp nhận (chỉ đọc), ghi Known limits ở Gate 2 nếu ca đồng thời lộ ra. Ca: đọc sau khi `demLuot` commit trả đúng tổng.
2. Trần bị hạ giữa ngày dưới số đã dùng → `callsRemaining` 0, không âm (AC-3, ô vượt trần).
3. Khoá vẫn trong đệm 30 s sau thu hồi → `/v1/me` vẫn 200 như mọi đường (Notes hợp đồng); test AC-4 xoá đệm trước mỗi ô.
4. `expires_at` NULL → `data.key.expiresAt: null`; có giá trị → ISO 8601 UTC (`toISOString()`).
5. Nửa đêm VN: lời gọi 23:59:59 và 00:00:00 giờ VN đọc đúng `day` mới, `resetsAt` = nửa đêm kế (tiêm `now`).

---

### Task 1: Route `/v1/me` (không mount)

`independent: true` · phục vụ E1, E2, E4, E5, E6, E8 · verify: `config:executors.test.pb28_me` (ca của task này)

**Files:**
- Create: `data-api/src/routes/me.ts`
- Create: `data-api/test/v1-me.test.ts` (dựng app thử nhỏ: auth thật + `taoMeRoute`, chưa đụng `app.ts`)

**Interfaces:**
- Produces: `taoMeRoute(layDb: () => Promise<Pick<Pool, "query">>, now?: () => number): Hono` — một route `GET /`; đọc `c.get("apiKey")`; không có → 401 `UNAUTHORIZED` thân y `THAN_401`.
- Produces: `export const meRoute = taoMeRoute(async () => (await import("../db/client.js")).pool)`.
- Consumes: `ngayVN`, `giayToiNuaDemVN`, `USAGE_UNAVAILABLE` từ `middleware/quota.ts`; `ApiKeyContext`, `UNAUTHORIZED_MESSAGE` từ `middleware/auth.ts`; `taoKhachVaKhoa` từ `lib/khoa-khach.ts` (fixture).

- [ ] **Step 1: Viết test đỏ** — `v1-me.test.ts` các ca `PB28-AC-1` (trần 5, đã dùng 3 qua `demLuot` → `callsRemaining` 2, `quota.dailyCalls` 5, `expiresAt` = T; Bearer và X-API-Key cùng thân), `PB28-AC-2` (A1 2/1, A2 1/2, B 7, hôm qua 9 → 3/3, L0–L3, còn 7/7, khớp câu đối chiếu SUM theo client_id), `PB28-AC-4` (sáu ô 401 thân `THAN_401`, mỗi ô khoá hỏng đối chứng cùng khoá gọi `/v1/markets` cũng 401 cùng thân — ca thay cho ma trận PB14; đối chứng dương: khoá còn dùng → ≥ 1 câu đọc `api_usage_daily` trên cùng pool bọc, thông điệp «PB28 pool bọc không đếm được lời đọc»; sáu ô âm → 0 câu), `PB28-AC-5` (11 đường lá, quét đệ quy, ba chiều đỏ có thông điệp ghim), `PB28-AC-6` (không thoả thuận → `layers: []`, trần và còn lại `null`, `calls` vẫn đúng), `PB28-AC-8` (pool hỏng cho câu đọc lượt, rồi cho câu `expires_at` → 503 `USAGE_UNAVAILABLE`, thân không lộ chữ lỗi pg), và ca tĩnh điểm 1.
- [ ] **Step 2: Chạy đỏ** — `bash db/db-thu.sh oneinvest_suite_pb28 --chay-trong sh -c 'cd data-api && node --import tsx --test --test-concurrency=1 test/v1-me.test.ts'` → FAIL «Cannot find module ../src/routes/me.js».
- [ ] **Step 3: Cài `taoMeRoute`** — hai câu đọc cột tường minh: `SELECT coalesce(sum(u.calls),0)::int AS calls, coalesce(sum(u.contact_listings),0)::int AS contact FROM api_usage_daily u JOIN api_keys k ON k.id = u.key_id WHERE k.client_id = $1 AND u.day = $2::date` và `SELECT expires_at FROM api_keys WHERE id = $1`; lỗi bất kỳ → 503 `USAGE_UNAVAILABLE`; còn lại = `Math.max(0, tran - daDung)` hoặc `null`; `resetsAt` = ISO của `now + giayToiNuaDemVN(now)*1000` làm tròn về giây.
- [ ] **Step 4: Chạy xanh** — cùng lệnh, PASS mọi ca Task 1; phá thử từng chiều đỏ trong bản sao rồi hoàn lại (MEASURE-BIRTH).
- [ ] **Step 5: Commit** `feat(data-api): PB28 đường /v1/me cho khách — route và test (data-api-v1-me)`.

### Task 2: Ngoại lệ hạn mức theo khoá bảng

`independent: true` · phục vụ E3 · verify: `config:executors.test.pb28_me` (ca E3) + `test/han-muc.test.ts`

**Files:**
- Modify: `data-api/src/contract/route-layers.ts` (thêm `ACCOUNT_ROUTES`; CHƯA thêm dòng `ROUTE_LAYERS` — để Task 3)
- Modify: `data-api/src/middleware/route-layer.ts` (ghi `routeKey` = `khoaRoute(r.method, r.path)` của route xử lý đầu tiên)
- Modify: `data-api/src/middleware/quota.ts` (đầu middleware: `if (ACCOUNT_ROUTES.has(c.get("routeKey"))) return next()`)
- Test: `data-api/test/v1-me.test.ts` (ca `PB28-AC-3`, ca bảng và ca lối né của điểm 2)

**Interfaces:**
- Produces: `ACCOUNT_ROUTES: ReadonlySet<string>`; biến ngữ cảnh `routeKey: string`.

- [ ] **Step 1: Test đỏ** — `PB28-AC-3`: trần 5, đã dùng 5; 10 lời gọi `/v1/me` → 200, `callsRemaining` 0, `api_usage_daily` không đổi; `/v1/markets` → 429; ô vượt trần (trần 10 → 5 khi đã dùng 8) → 0/0; ca bảng; ca lối né; mọi đường mang lớp → 429.
- [ ] **Step 2: Chạy đỏ** — FAIL «PB28 /v1/me bị tính hạn mức: 429».
- [ ] **Step 3: Cài** ba sửa ở trên.
- [ ] **Step 4: Chạy xanh** — PASS; `test/han-muc.test.ts` vẫn PASS (PB15 không đổi); phá thử: so `c.req.path` thay khoá bảng → ca lối né đỏ với thông điệp ghim.
- [ ] **Step 5: Commit** `feat(data-api): PB28 /v1/me không trừ lượt, khai ở bảng đường (data-api-v1-me)`.

### Task 3: Mount và bảng đường (chờ PB27, PB29 vào main)

`independent: false` (sau Task 1, 2; sau PB27 và PB29 gộp) · phục vụ E7, E9 · verify: `config:executors.test.pb28_dapi_all`

**Files:**
- Modify: `data-api/src/app.ts` (`app.route("/v1/me", meRoute)` cạnh các route `/v1/*`, sau middleware)
- Modify: `data-api/src/contract/route-layers.ts` (`"GET /v1/me": "none"` vào `ROUTE_LAYERS`)
- Modify: `data-api/test/bang-duong-lop.test.ts` (`MONG`, `GOI` thêm `/v1/me` → 401 ở chế độ mở; 21 → 22)
- Modify: `data-api/test/khoa-khach.test.ts` (tập `DUONG_TAI_KHOAN = new Set(["GET /v1/me"])` so nguyên chuỗi, lọc cạnh `DUONG_TAI_LIEU` của PB29; 32/96 không đổi)
- Modify: `data-api/CLAUDE.md` (một dòng `/v1/me` ở Cấu trúc)

- [ ] **Step 1:** Lấy main bằng merge (chỉ khi giám sát gọi), xác nhận main có `contract/openapi.ts` và `DUONG_TAI_LIEU`.
- [ ] **Step 2:** Sửa năm tệp; `npm run typecheck`.
- [ ] **Step 2b (giám sát phán 12/12):** sửa `khoa-khach.test.ts` là sửa test của hồ sơ PB14 đã ký → ghi MỘT dòng sổ `fix`, stage `S3`, nêu đúng dòng đổi (tập `DUONG_TAI_KHOAN` và chỗ lọc) và «không đổi số kỳ vọng 16/32/96»; dòng này sau niêm phong nên hiện «Treo» trên thẻ Cổng Bằng chứng của PB28. Ca thay thế cho ma trận PB14 đã nằm ở `PB28-AC-4` của `v1-me.test.ts` (Task 1): không khoá, khoá lạ, thu hồi, hết hạn, khách bị owner tắt → 401 thân y như đường dữ liệu, kèm đối chứng cùng lời gọi tới `/v1/markets` cho mỗi ô — `/v1/me` không bao giờ là đường không ai kiểm khoá.
- [ ] **Step 3:** Chạy `pb28_dapi_all` → mọi test data-api PASS (kể cả PB12, PB14, PB15, PB18, PB27, PB29).
- [ ] **Step 4: Commit** `feat(data-api): PB28 gắn /v1/me vào app và bảng đường (data-api-v1-me)`.

### Task 4: Tài liệu (chờ PB27 vào main)

`independent: false` (sau Task 3) · phục vụ E7 · verify: `config:executors.test.pb28_dapi_all`

**Files:**
- Modify: `data-api/src/contract/openapi.ts` (path `/v1/me` với schema `Me` 11 đường lá; `hoanThien`: phần tử của `ACCOUNT_ROUTES` giữ security toàn cục, nhận 401 + 503, không 403/429 — thay cho luật «`none` thì `security: []`» ở đúng phần tử đó)
- Modify: `data-api/test/openapi-tai-lieu.test.ts` (ca PB27-AC-5: đường `none` thuộc `ACCOUNT_ROUTES` phải đòi khoá; còn lại như cũ; chiều đỏ: gắn `security: []` cho `/v1/me` → «PB28 /v1/me trong tài liệu không đòi khoá»)
- Modify: `data-api/README.md` (dòng bảng API Endpoints + một đoạn ví dụ phản hồi), `docs/api/openapi.yaml` (path `/v1/me`, schema `Me`)

- [ ] **Step 1:** Test đỏ E7 (schema `Me` đúng 11 đường lá, 200/401/503, không 403/429, không `security: []`; README và openapi.yaml có `/v1/me`).
- [ ] **Step 2:** Sửa bốn tệp.
- [ ] **Step 3:** `pb28_dapi_all` PASS; phá thử chiều đỏ.
- [ ] **Step 4: Commit** `docs(data-api): PB28 /v1/me trong tài liệu (data-api-v1-me)`.

## Ngoài kế hoạch (không làm ở PB28)

- Không đổi `auth.ts`, không đổi đệm 30 s, không giới hạn tần suất riêng cho `/v1/me` (OOS-4, OOS-6).
- Không thêm trang `/docs` nào cho `/v1/me` — trang Xác thực, Tra cứu của PB29/PB30 tự đọc `/openapi.json`.
