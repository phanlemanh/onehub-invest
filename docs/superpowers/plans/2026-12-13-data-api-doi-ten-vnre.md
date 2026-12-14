# PB36 đổi tên VNRE Data API — kế hoạch thi công

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Mọi chỗ khách đọc của data-api mang tên «VNRE Data API», khoá mới mang họ `vnre_live_` / `vnre_test_`, khoá họ `ohk_` bị từ chối, và kho công khai `phanlemanh/vnre-data-api` nhận bản ảnh chụp không mang lịch sử cũ.

**Architecture:** Đổi chữ và hằng khuôn khoá tại chỗ, không đổi route, mã lỗi hay tên đầu header. Một test mới `data-api/test/ten-vnre.test.ts` quét cả cây `git ls-files data-api` với danh sách miễn viết trong test (chỉ chuỗi `urn:onehub:upi:` theo Hỏi-1). `tools/sync-public.sh` thôi `git subtree push`, đổi sang dựng một commit ảnh chụp (`git commit-tree` trên cây `HEAD:data-api`) đặt lên đầu `main` của kho công khai; lần đầu là commit mồ côi, đẩy ép — lượt ấy cần lời riêng của Mạnh.

**Tech Stack:** Node 22 + TypeScript strict, Hono, `node:test` qua `tsx`; bash cho `tools/sync-public.sh`; probe `.mjs` dưới `_acceptance/data-api-doi-ten-vnre/probes/`.

**Spec:** `docs/superpowers/specs/2026-12-13-data-api-doi-ten-vnre-design.md` · `_acceptance/data-api-doi-ten-vnre/contract.md` (đã duyệt 13/12 08:40Z) · `evals.yaml` (E1–E14).

## Global Constraints

- Tên sản phẩm: «VNRE Data API». Gói npm `vnre-data-api`. Kho công khai `https://github.com/phanlemanh/vnre-data-api.git`.
- Khoá thật `^vnre_live_[A-Za-z0-9_-]{43}$` (53 ký tự), khoá thử `^vnre_test_[A-Za-z0-9_-]{43}$` (53 ký tự); `key_prefix` = 16 ký tự đầu cho CẢ HAI loại (migration 141: `length BETWEEN 8 AND 16`); `key_hash` = sha256 hex của khoá đầy đủ. Câu nói độ dài khoá lấy từ `taoKhoa().length`, không gõ số tay ở test.
- Khoá họ `ohk_` và `ohk_test_` → 401 `UNAUTHORIZED`, không đọc DB, không tính lượt (Hỏi-2).
- Giữ nguyên (Hỏi-1, AC-8): chuỗi `urn:onehub:upi:` (đổi ở PB37), role `onehub_data_api`, mọi thứ dưới `db/` gốc kho, chữ app Invest. Phía app chỉ chạm `app/src/lib/khoa-khach.ts` và `app/tests/khach-api-ops.test.tsx`.
- Dưới `data-api/src` chỉ đổi: chú thích, chuỗi mà bản cũ khớp `/onehub|ohk_/i`, hằng khuôn khoá của `src/lib/khoa-khach.ts`, họ khoá ở middleware (AC-6). Không đổi đường route, mã lỗi, tên header.
- Test không được viết liền `ohk_`: chuỗi họ cũ ghép lúc chạy (`"oh" + "k_"`).
- Không tự đẩy ép, không chạy `/sync-public`, không ghi cloud: lần đẩy đầu cần lời riêng của Mạnh; E13 trên cloud do giám sát chạy, chỉ đọc.
- Chạy test chạm DB (E5 `pb16`, E6 `pb14`) chỉ trên M5 qua giám sát; trên Mac mini chỉ chạy test thuần gọi tên (`pb36_ten`, `pb29_docs`, `pb30_docs`, probe).

## Review Focus

1. Khoá `vnre_live_` gửi tới bản mẫu và `vnre_test_` gửi tới bản thật → vẫn 401 `KEY_ENVIRONMENT_MISMATCH` với lời mới nêu `vnre_test_…`; khoá `ohk_test_…` gửi tới bản mẫu → 401 `UNAUTHORIZED` (không phải MISMATCH). Ca nằm ở Task 2.
2. Chuỗi gần giống họ mới (`vnre_`, `vnre_live`, `VNRE_LIVE_…` hoa) → 401 `UNAUTHORIZED`, không đọc DB. Ca nằm ở Task 2.
3. Một dòng mang cả `urn:onehub:upi:` lẫn «OneHub» (chú thích `schema.sql`, `seed.sql`) → test quét đỏ đúng dòng ấy; miễn chỉ cắt chuỗi, không bỏ dòng. Ca nằm ở Task 1.
4. Chạy khô `sync-public.sh` hai lần khi kho công khai không tới được (mạng tắt) → báo lỗi rõ, không đẩy gì, không để ref rác. Ca nằm ở Task 5.
5. Bản app và bản data-api của khuôn khoá lệch nhau (app vẫn `ohk_`) → test PB16 đỏ gọi tên bên lệch. Ca nằm ở Task 2.

---

### Task 1: Test tên VNRE (đỏ trước)

`independent: false` (mọi task sau làm nó xanh) · phục vụ E1, E2, E3, E4

**Files:**
- Create: `data-api/test/ten-vnre.test.ts`

**Interfaces:**
- Produces: bốn ca `PB36-AC-1 …`, `PB36-AC-2 …`, `PB36-AC-3 …`, `PB36-AC-4 …` đúng tên trong `evals.yaml`; hằng `DANH_SACH_MIEN: { chuoi: string; ly_do: string }[]` với đúng một mục `urn:onehub:upi:` (lý do: Hỏi-1, đổi ở PB37).
- Consumes: `TRANG_DOCS` và `app.routes` (như `docs.test.ts` của PB29), `taoKhoa`, `loaiKhoa`, `tienToKhoa`, `bamKhoa`, `KHUON_KHOA` của `src/lib/khoa-khach.ts`.

- [ ] **Step 1: Viết bốn ca và các chiều đỏ của từng ca**
  - AC-1: dựng mọi trang `TRANG_DOCS`; `<title>`, đầu trang, chân trang chứa «VNRE Data API»; HTML sạch `/onehub|ohk_/i` sau khi cắt mục miễn; rào chống lộ khoá PB29 bắt được khoá `vnre_live_`+43 và `vnre_test_`+43 cấy vào HTML. Chiều đỏ: cấy «OneHub» vào một trang → thông điệp gọi tên trang.
  - AC-2: `info.title === "VNRE Data API"`; `JSON.stringify(spec)` sạch sau khi cắt miễn. Chiều đỏ: bản sao spec với `info.title = "OneHub Data API"` → «PB36 tên cũ trong openapi: info.title».
  - AC-3: `git ls-files data-api` (không chép tay); quét từng dòng; mục miễn cắt chuỗi rồi quét phần còn lại; mục miễn không còn khớp chỗ nào → đỏ «miễn thừa»; `package.json` tên `vnre-data-api`; README có `git clone https://github.com/phanlemanh/vnre-data-api`; không còn «47 characters». Chiều đỏ: tệp chép tạm mang «onehub» → gọi tên tệp:dòng; dòng có cả `urn:onehub:upi:` và «OneHub» → đỏ.
  - AC-4: 50 khoá thật khớp `^vnre_live_[A-Za-z0-9_-]{43}$`, 50 khoá thử khớp `^vnre_test_[A-Za-z0-9_-]{43}$`; `tienToKhoa(k).length === 16`; `bamKhoa(k)` = sha256 hex. Chiều đỏ: khuôn cũ `^oh`+`k_…` → đỏ.
- [ ] **Step 2: Chạy để thấy đỏ**
  Run: `cd data-api && node --import tsx --test --test-concurrency=1 test/ten-vnre.test.ts`
  Expected: FAIL ở cả bốn ca (tên cũ, khuôn cũ).
- [ ] **Step 3: Commit** `test(data-api): PB36 test tên VNRE (đỏ)`

### Task 2: Khuôn khoá vnre_ ở data-api, middleware và app

`independent: false` (sau Task 1) · phục vụ E4, E5, E6

**Files:**
- Modify: `data-api/src/lib/khoa-khach.ts` (hằng và chú thích dòng 1–45, 60)
- Modify: `data-api/src/middleware/auth.ts` (hai lời `KEY_ENVIRONMENT_MISMATCH` dòng 30–34, chú thích dòng 221)
- Modify: `data-api/scripts/tao-khoa.ts` (chữ in ra)
- Modify: `app/src/lib/khoa-khach.ts` (`TIEN_TO_KHOA = "vnre_live_"`, `DO_DAI_TIEN_TO_LUU = 16`, `KHUON_KHOA`)
- Modify (chuỗi khoá mẫu trong test đã ký — ghi dòng sổ revisit, xem Task 7): `data-api/test/khoa-khach.test.ts`, `auth-dong.test.ts`, `khoa-thu.test.ts`, `pb31-con.ts`, `app/tests/khach-api-ops.test.tsx`

**Interfaces:**
- Produces (giữ tên export, đổi giá trị): `TIEN_TO_KHOA = "vnre_live_"`, `TIEN_TO_KHOA_THU = "vnre_test_"`, `DO_DAI_TIEN_TO_LUU = 16`, `DO_DAI_TIEN_TO_LUU_THU = 16`, `KHUON_KHOA_THAT`, `KHUON_KHOA_THU`, `KHUON_KHOA = /^vnre_(?:live|test)_[A-Za-z0-9_-]{43}$/`; `loaiKhoa(k)` → `"test"` khi mở bằng `vnre_test_`, `"live"` khi mở bằng `vnre_live_`, còn lại `null` (cả `ohk_…`).
- Consumes: không đổi chữ ký `taoKhoa(thu?)`, `tienToKhoa`, `bamKhoa`, `taoAuth(..., loai)`.

- [ ] **Step 1: Thêm ca Review Focus 1, 2, 5** vào `khoa-thu.test.ts` / `khoa-khach.test.ts` (họ cũ ghép lúc chạy): `ohk_test_…` ở bản mẫu → 401 `UNAUTHORIZED`; `vnre_`, `VNRE_LIVE_…` → 401 không đọc DB; app và data-api cho cùng băm và tiền tố với cùng một khoá.
- [ ] **Step 2: Đổi hằng và lời** theo Interfaces; lời MISMATCH đổi đúng `ohk_test_…` → `vnre_test_…`, giữ nguyên mã lỗi.
- [ ] **Step 3: Đổi chuỗi khoá mẫu trong các test đã ký** sang họ mới (chỉ tiền tố, giữ ý của ca).
- [ ] **Step 4: Chạy test thuần trên Mac mini**
  Run: `cd data-api && npm run typecheck && node --import tsx --test --test-concurrency=1 test/ten-vnre.test.ts`
  Expected: ca AC-4 xanh; AC-1–3 còn đỏ.
- [ ] **Step 5: Commit** `feat(data-api): PB36 khoá họ vnre_live_/vnre_test_, tiền tố lưu 16`
- E5 (`pb16`), E6 (`pb14`) chạy trên M5 ở S4.

### Task 3: Tên VNRE trên tài liệu và /openapi.json

`independent: true` (không chung tệp với Task 2, 4, 5, 6) · phục vụ E1, E2, E12

**Files:**
- Modify: `data-api/src/docs/pages.ts`, `khung.ts`, `tham-chieu.ts` (mọi «OneHub» → «VNRE Data API» hoặc «VNRE» theo câu; «báo OneHub» → «báo VNRE»; câu độ dài khoá đọc từ hằng)
- Modify: `data-api/src/contract/openapi.ts` (`info.title`, mô tả `securitySchemes`), `listing.ts`, `property.ts` (chú thích)
- Modify: `data-api/src/index.ts` (dòng log), `src/routes/markets.ts`, `src/lib/ma-thi-truong.ts` (chú thích: «Migration 064 của kho nội bộ»)
- Modify (chuỗi trong test đã ký — dòng sổ revisit ở Task 7): `data-api/test/docs.test.ts` (PB29), `docs-tham-chieu.test.ts` (PB30), `khoa-thu-tai-lieu.test.ts` (PB31)

- [ ] **Step 1: Đổi chữ** theo danh sách trên; không đổi `code`, `status`, đường route.
- [ ] **Step 2: Chạy**
  Run: `cd data-api && npm run typecheck && node --import tsx --test --test-concurrency=1 test/ten-vnre.test.ts test/docs.test.ts test/docs-tham-chieu.test.ts test/khoa-thu-tai-lieu.test.ts`
  Expected: AC-1, AC-2 xanh; ba test tài liệu đã ký xanh.
- [ ] **Step 3: Commit** `feat(data-api): PB36 tên VNRE Data API trên /docs và /openapi.json`

### Task 4: Tệp đi kho công khai

`independent: true` · phục vụ E3

**Files:**
- Modify: `data-api/README.md` (tên, `git clone` kho mới, «53 characters», tiền tố 16, `vnre_live_…`/`vnre_test_…`), `data-api/CLAUDE.md` (đúng chữ Mạnh đã duyệt ở Cổng 1), `package.json` + `package-lock.json` (`vnre-data-api`), `docker-compose.yml` (`POSTGRES_DB: vnre`, kèm `DATABASE_URL` mẫu ở README và `.env.example`), `seed.sql` (dòng 1, 197), `.env.example` (dòng 15)
- Giữ: `db/schema.sql` dòng 548–549 và `seed.sql` dòng 173, 194 (chuỗi `urn:onehub:upi:`, miễn Hỏi-1)

- [ ] **Step 1: Đổi chữ**; `npm install --package-lock-only` để khoá tên gói, không đổi phụ thuộc.
- [ ] **Step 2: Chạy** `node --import tsx --test --test-concurrency=1 test/ten-vnre.test.ts` → cả bốn ca xanh.
- [ ] **Step 3: Commit** `docs(data-api): PB36 README, gói và tệp mẫu mang tên VNRE`

### Task 5: Đường đẩy ảnh chụp sang vnre-data-api

`independent: true` · phục vụ E9, E14

**Files:**
- Modify: `tools/sync-public.sh` (khối 1), `scripts/data-api-ten-nguon.mjs` (chỉ chú thích dòng 3)
- Create: `_acceptance/data-api-doi-ten-vnre/probes/duong-day.mjs`, `probes/lich-su.mjs`

**Interfaces:**
- `tools/sync-public.sh [--chay-kho] [--lan-dau]`: dựng `C = git commit-tree HEAD:data-api [-p <đầu main công khai>] -m "VNRE Data API <version> — <YYYY-MM-DD>"`. `--chay-kho`: không fetch, không đẩy; cha là ref cục bộ `refs/sync-public/chay-kho` (vắng thì mồ côi), cập nhật ref ấy, in sha. `--lan-dau`: mồ côi + `git push --force` (chỉ chạy khi có lời riêng của Mạnh). Mặc định: `git fetch` đầu `main` công khai, đẩy fast-forward, không `--force`. Khối 2 (app) giữ nguyên.

- [ ] **Step 1: Viết `lich-su.mjs`** — chạy khô hai lần trong một bản sao tạm của kho; lần một mồ côi, lần hai đúng một commit lên đầu; `git log -p` của nhánh sạch `/onehub|ohk_/i` sau khi cắt miễn AC-3; lời commit không khớp `/PB\d+|Gate|signoff|Mạnh/`. Chiều đỏ: bản sao script dùng `subtree split` → đỏ. Ca Review Focus 4: URL không tới được ở chế độ mặc định → thoát ≠ 0, không tạo ref.
- [ ] **Step 2: Viết `duong-day.mjs`** — `sync-public.sh` có đúng một địa chỉ đẩy data-api, là kho mới; `git grep onehub-data-api -- tools scripts` rỗng; chiều đỏ trên bản chép mang địa chỉ cũ.
- [ ] **Step 3: Sửa `sync-public.sh`** theo Interfaces.
- [ ] **Step 4: Chạy** `node _acceptance/data-api-doi-ten-vnre/probes/lich-su.mjs && node _acceptance/data-api-doi-ten-vnre/probes/duong-day.mjs` → exit 0.
- [ ] **Step 5: Commit** `feat(tools): PB36 đẩy data-api sang vnre-data-api bằng commit ảnh chụp`

### Task 6: Từ vựng

`independent: true` · phục vụ E11

**Files:**
- Modify: `CONTEXT.md` (thêm mục **VNRE Data API**: nhãn · code `vnre-data-api` · định nghĩa · `_Avoid_`: OneHub Data API, onehub-data-api; sửa **Khoá khách** dòng 1062 và **Khoá thử** dòng 1066 sang `vnre_live_…`/`vnre_test_…`, 16 ký tự đầu)
- Create: `_acceptance/data-api-doi-ten-vnre/probes/tu-vung.mjs`

- [ ] **Step 1: Viết probe** (chiều đỏ: bản chép giữ «ohk_…» ở Khoá khách → đỏ) → chạy thấy đỏ.
- [ ] **Step 2: Sửa `CONTEXT.md`** → probe xanh.
- [ ] **Step 3: Commit** `docs(context): PB36 thuật ngữ VNRE Data API, họ khoá vnre_`

### Task 7: Probe phạm vi, probe đếm khoá cũ, sổ quyết định

`independent: false` (chạy sau Task 2–6) · phục vụ E7, E10, E13

**Files:**
- Create: `_acceptance/data-api-doi-ten-vnre/probes/pham-vi.mjs` (so diff với gốc cắt nhánh `bc04c7ba` cộng các commit main đã lấy: dòng đổi dưới `data-api/src` phải là chú thích, chuỗi cũ khớp `/onehub|ohk_/i`, hằng khuôn khoá hoặc họ khoá ở middleware; phần AC-8 in «AC-8 tên nội bộ giữ nguyên: 0 tệp chạm»)
- Create: `_acceptance/data-api-doi-ten-vnre/probes/dem-khoa-cu.mjs` (một câu SQL chỉ đọc đếm khoá còn hiệu lực có `key_prefix` họ `ohk_`; chạy DB máy thu bằng `docker exec`, cloud do giám sát chạy; in hai số + giờ UTC; không in khoá)
- Modify: `_acceptance/data-api-doi-ten-vnre/decisions.jsonl` (dòng revisit cho từng test đã ký bị sửa chuỗi: PB14, PB16, PB29, PB30, PB31), `evals.yaml` (E13: chép câu SQL vào, theo lời giám sát)

- [ ] **Step 1: Viết `pham-vi.mjs`** với chiều đỏ (một chuỗi route bị sửa → gọi tên tệp:dòng) → chạy, exit 0 trên nhánh.
- [ ] **Step 2: Viết `dem-khoa-cu.mjs`**; chạy phần máy thu chỉ khi giám sát xếp lượt; nhắn giám sát câu SQL cho phần cloud.
- [ ] **Step 3: Ghi dòng sổ revisit** (khối `DEC-ID-RECIPE`, mỗi dòng một lần chạy).
- [ ] **Step 4: Commit** `test(acceptance): PB36 probe phạm vi, đếm khoá cũ`

### Thứ tự và chỗ chạy

Task 1 → Task 2 → (Task 3, 4, 5, 6 song song được) → Task 7 → S4 trên M5 (E5, E6 và bộ suite qua giám sát). Mac mini chỉ chạy test thuần gọi tên và probe; không chạy `db-thu.sh --chay`.
