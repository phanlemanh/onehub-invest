# PB14 data-api-kiem-khoa-khach-tu-db Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** data-api tra khoá khách trong bốn bảng PB13 (`api_clients`, `api_agreements`, `api_keys`, `api_usage_daily`), thay cho so
chuỗi `DATA_API_KEYS`. Khoá thu hồi hết tác dụng ≤ 60 s, khoá thiếu lớp bị 403 ở đúng lớp, kho khoá hỏng thì đóng 503.

**Architecture:** `auth.ts` nhận khoá (Bearer hay `X-API-Key`), băm SHA-256, tra MỘT câu nối khoá → khách → thoả thuận đang hiệu
lực. Kết quả đệm 30 s, tối đa 1.000 mục. `layer-grant.ts` (sau `route-layer`) so lớp của đường với `layers` của thoả thuận. Chế độ
xác thực theo `DATA_API_AUTH`: vắng thì `db` ngoài dev/test; đặt `DATA_API_KEYS` là cấu hình sai → 503. `index.ts` không khởi động
khi cấu hình sai hay kho khoá thiếu. Khuôn khoá `ohk_` nằm ở MỘT tệp `lib/khoa-khach.ts`, cho lệnh `npm run khoa:tao`, test và trang
Ops (PB16).

**Tech Stack:** Hono, `pg`, Node `crypto`, `node --test` + `tsx`, `db/db-thu.sh --chay-trong` (cụm PostGIS dùng một lần có 141).

**Spec:** `docs/superpowers/specs/2026-12-02-data-api-kiem-khoa-khach-tu-db-design.md` · `_acceptance/data-api-kiem-khoa-khach-tu-db/contract.md`
(approved 02/12 09:51Z) · `evals.yaml`.

## Global Constraints

- Không migration mới: bốn bảng đã có ở 141 (PB13). Không DDL cloud, không cấp khoá thật (lời riêng của Mạnh, ROADMAP §3 mục 65).
- Khoá thô không bao giờ lưu, không ghi log, không vào thân lỗi; DB chỉ giữ băm SHA-256 hex và tiền tố 12 ký tự.
- 401 cho mọi lối khoá hỏng (lạ, thu hồi, hết hạn, khách tắt, không thoả thuận) dùng CÙNG một thân, không lộ lý do.
- Kho khoá lỗi (42P01, 42703) → 503 `AUTH_NOT_CONFIGURED`; lỗi khác → 503 `AUTH_UNAVAILABLE`. Không bao giờ mở cửa khi lỗi.
- Tương thích PB3: test và probe đã ký dùng `delete DATA_API_KEYS` vẫn chạy (dev/test vắng `DATA_API_AUTH` = mở).
- Nhánh đứng trên PB13 (`ef56eeddf`, chưa gộp); gộp sau PB13. PB15, PB16 đứng trên nhánh này.
- Suite chạm DB chỉ chạy trên M5 hay dưới lượt S4 GS xếp; M5 chỉ chạy test một tệp khi tải ≤ 8 (GS 02/12).

## Review Focus

- Đệm khoá: khoá thu hồi phải chết ≤ 60 s kể cả khi đã đệm (E4); đệm không được giữ mục «không có khoá» làm khoá mới cấp bị chặn lâu.
- Ma trận `NODE_ENV` × `VERCEL` × `DATA_API_AUTH` × `DATA_API_KEYS` (64 ô): không ô nào mở cửa ở production (E6).
- Chuỗi canh của khoá không lọt vào thân, header hay log (E7).
- Thứ tự middleware: `auth` → `route-layer` → `layer-grant`; đường `none` (health, openapi) không đòi lớp.

---

### Task 1: Khuôn khoá dùng chung (E1, E5 một phần) — ĐÃ XONG ở 563b9448e

**Files:** Create `data-api/src/lib/khoa-khach.ts`, `data-api/scripts/tao-khoa.ts`; Modify `data-api/package.json` (`khoa:tao`).

- [x] `TIEN_TO_KHOA`, `KHUON_KHOA`, `taoKhoa()`, `bamKhoa()`, `tienToKhoa()`, `HAN_MUC_MAC_DINH`, `LOP_MAC_DINH`, `taoKhachVaKhoa(db, …)` (một giao dịch, một kết nối).
- [x] `npm run khoa:tao` in khoá MỘT lần ra stdout, không ghi tệp.

### Task 2: Tra khoá từ DB, đệm, đóng khi hỏng (E1–E7) — ĐÃ XONG ở 563b9448e

**Files:** Modify `data-api/src/middleware/auth.ts`, `data-api/src/index.ts`.

- [x] `authMode(env)` bốn chế độ; `MISCONFIGURED_MESSAGE`, `KEY_STORE_*_MESSAGE`, `UNAUTHORIZED_MESSAGE`.
- [x] `traKhoa(db, keyHash)` một câu: `revoked_at IS NULL`, hạn, `status = 'active'`, thoả thuận hiệu lực mới nhất.
- [x] `taoDemKhoa(30 s, 1.000)`; `taoAuth(layDb, dem)` gắn `apiKey` vào context.
- [x] `index.ts`: không khởi động khi cấu hình sai, thiếu `LISTING_KEY_SECRET`, hay (chế độ `db`) `SELECT 1 FROM api_keys LIMIT 0` lỗi.

### Task 3: Chặn theo lớp (E2) — ĐÃ XONG ở 563b9448e

**Files:** Create `data-api/src/middleware/layer-grant.ts`; Modify `data-api/src/app.ts`.

- [x] 403 `LAYER_NOT_GRANTED` khi lớp của đường ∈ {L0, L1, L2} không nằm trong `apiKey.layers`; chế độ mở bỏ qua.

### Task 4: Test và tài liệu (E1–E8e) — ĐÃ XONG ở 563b9448e

**Files:** Create `data-api/test/khoa-khach.test.ts`; Modify `test/auth-dong.test.ts`, `test/bang-duong-lop.test.ts`, `test/listing-reso.test.ts`, `README.md`, `.env.example`, `docker-compose.yml`, `CLAUDE.md`.

- [x] `khoa-khach.test.ts` ca PB14-AC-1..5, 7, 8; `auth-dong.test.ts` ma trận 64 ô, 6b–6d, rò AC-7.
- [x] Một tệp trên M5 (cụm dùng một lần có 141): 12/12 xanh.

### Task 5: Phép đo chiều đỏ (E9) — ĐÃ VIẾT, CHƯA CHẠY TRỌN

**Files:** `_acceptance/data-api-kiem-khoa-khach-tu-db/probes/pha.mjs` (11 ô), `probes/tai-lieu.mjs`.

- [ ] Chạy `pb14_pha` trọn 11 ô trong lượt S4 do GS xếp (lượt 02/12 dừng ở 5/11 vì M5 quá tải, không phải vì đỏ).

### Task 6: S4

- [ ] Lượt S4 trên M5 theo cách chấm-2: suite + E1–E9, chờ tải ≤ 10; đường nền chung với PB15 (cùng tệp `auth.ts`).
- [ ] Gộp sau PB13; PB15, PB16 merge nhánh này khi nó đổi.
