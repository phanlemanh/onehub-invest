# PB30 tài liệu tham chiếu chính sách — kế hoạch thi công

**Goal:** năm trang tham chiếu và chính sách ở `/docs` (Lớp dữ liệu và hạn mức, Mã lỗi, Nhật ký thay đổi, Điều khoản, Trạng thái)
cùng phép đo của hồ sơ `_acceptance/tai-lieu-data-api-tham-chieu-chinh-sach/`.

**Spec:** `docs/superpowers/specs/2026-12-12-tai-lieu-data-api-tham-chieu-chinh-sach-design.md` (Cổng Phạm vi duyệt 13/12: lối 1,
theo mã, điều khoản nguyên văn, bộ quét đọc `TRANG_DOCS`).

## Global Constraints

- Không sửa `data-api/src/app.ts`, `src/contract/route-layers.ts`, `src/contract/openapi.ts`, `test/bang-duong-lop.test.ts`,
  `test/khoa-khach.test.ts` (tệp của PB28; AC-10, E13).
- Không sửa ca đã ký trong `data-api/test/docs.test.ts`.
- Trang không đọc DB, không đọc tham số truy vấn, chuỗi HTML dựng trong mã; chữ tiếng Việt; không tên nguồn thật.
- Phần trỏ `/v1/me` (AC-5) chỉ viết sau khi PB28 vào main (lấy main một lần khi GS báo).

## Review Focus

- Địa chỉ `/docs/<slug>/` có dấu gạch chéo cuối hay chữ hoa → 404, không trả nhầm trang.
- Mã lỗi phát bằng hằng (`DAILY_QUOTA_EXCEEDED`, `USAGE_UNAVAILABLE`, `LAYER_NOT_GRANTED`, `ROUTE_LAYER_NOT_DECLARED`,
  `HIDDEN_SOURCES_NOT_CONFIGURED`) vẫn được bộ rút giải ra HTTP đúng.
- Trang Trạng thái khi `/health` trả JSON thiếu trường hay mã khác 200 → trạng thái lỗi, không hiện «undefined».
- Chữ điều khoản có ký tự đặc biệt (`«»`, `—`) được thoát HTML mà so khớp vẫn đúng sau khi bỏ thẻ.
- Nhật ký: ngày của mục so theo giờ Việt Nam, không UTC.

---

### Task 1: năm trang và danh sách cho phép (E1, E2, E4, E6, E7, E8, E10, E14) — independent: false

**Files:** Create `data-api/src/docs/tham-chieu.ts`; Modify `data-api/src/docs/khung.ts` (TRANG_DOCS thêm năm mục),
`data-api/src/docs/pages.ts` (handler `/docs/*` tra danh sách cho phép; trang Xác thực dẫn sang Mã lỗi), `CONTEXT.md` (năm thuật ngữ).

**Interfaces — Produces:**
- `TRANG_THAM_CHIEU: ReadonlyMap<string, (goc: string, version: string) => string>` — đường → hàm dựng trang (danh sách cho phép).
- `MA_LOI_DAY_DU: readonly { code: string; status: number[]; nghia: string; viec: string }[]`.
- `NHAT_KY: readonly { version: string; ngay: string; commit: string; thay_doi: string[] }[]`.
- `DAU_HAN_MUC: readonly string[]` — năm tên đầu trả lời.

Verify: `cd data-api && npm run typecheck`.

### Task 2: test `data-api/test/docs-tham-chieu.test.ts` (E1–E8, E10) — independent: false (đọc Task 1)

Ca: «PB30-AC-1 năm trang», «PB30-AC-2 không qua khoá», «PB30-AC-3 mã lỗi», «PB30-AC-4 lớp và hạn mức», «PB30-AC-6 nhật ký»,
«PB30-AC-7 điều khoản», «PB30-AC-8 trạng thái», «PB30-AC-9 chữ cấm» — mỗi ca có chiều đỏ cùng fixture với thông điệp ghim như
`evals.yaml`. «PB30-AC-5 trỏ /v1/me» viết ở Task 5.

Verify: `cd data-api && node --import tsx --test test/docs-tham-chieu.test.ts`.

### Task 3: bộ quét tên nguồn đọc `TRANG_DOCS` (E11) — independent: true

**Files:** Modify `scripts/data-api-docs-ten-nguon.mjs`: danh sách trang = `TRANG_DOCS` + `/openapi.json`, in «quét N trang + /openapi.json».

Verify: `node --check scripts/data-api-docs-ten-nguon.mjs`; chạy thật trên M5 ở lượt chấm (cần DB).

### Task 4: lệnh kiểm bản dựng Vercel đọc `API_VERSION` (việc GS giao 12/12) — independent: true

**Files:** Modify `data-api/scripts/kiem-vercel-build.mjs` dòng đọc `API_VERSION`: tìm khai báo `export const API_VERSION = "…"`
DUY NHẤT trong cả `src/` — hằng dời tệp nào cũng đọc được, thiếu hay khai hai chỗ thì đỏ có tên. Ghi dòng sổ revisit (Treo).

Verify: `cd data-api && node scripts/kiem-vercel-build.mjs` ra đủ 8 ô ĐẠT; chiều đỏ ô do-phien-ban như cũ.

### Task 5: phần `/v1/me` (E5) — sau khi PB28 vào main

Lấy main một lần; trang Lớp dữ liệu thêm đoạn dẫn `GET /v1/me`; ca «PB30-AC-5 trỏ /v1/me» với tiền điều kiện và hai chiều đỏ.
