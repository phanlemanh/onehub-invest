# PB29 tài liệu bốn trang vào việc — kế hoạch thi công

**Goal:** bốn trang `/docs` của data-api (Tổng quan, Bắt đầu nhanh, Xác thực, Tra cứu API) phục vụ trước tầng khoá.
**Spec:** `docs/superpowers/specs/2026-12-12-tai-lieu-data-api-bon-trang-vao-viec-design.md` + `_acceptance/tai-lieu-data-api-bon-trang-vao-viec/{contract.md,evals.yaml}`.
Cổng Phạm vi duyệt 12/12 (Mạnh): Hỏi-1 Scalar, Hỏi-2 tiếng Việt cho ba trang viết.

## Global Constraints

- Không sửa `data-api/src/middleware/**` (đường T3). Chỉ test thuần trên Mac mini; E7, E10 chạy ở M5.
- Ví dụ khoá luôn `YOUR_API_KEY`; không tên nguồn thật, không từ cấm của AC-8.
- Scalar ghim `@scalar/api-reference@1.88.0` (`dist/browser/standalone.js`, kèm SRI sha384); tắt thử gọi bằng `hideTestRequestButton`
  và `hideClientButton` (hai khoá có trong `@scalar/types` 0.36.0 mà 1.88.0 dùng).
- Phiên bản trên trang truyền từ `API_VERSION` của `app.ts` qua tham số (không import vòng).

## Review Focus

1. Host header lạ → gốc in ra trang phải được thoát HTML (ca trong AC-5).
2. `/docs/` có gạch chéo cuối → 404 như mọi đường lạ (không phục vụ nửa vời).
3. `DATA_API_AUTH` sai cấu hình → trang tài liệu vẫn 200 (tĩnh), đường dữ liệu vẫn 503 — không đổi `auth-dong`.
4. Kết quả mẫu lệch thân thật khi `/v1/markets` đổi khoá → E7 bắt.
5. Thêm đường vào app mà quên bảng lớp → `bang-duong-lop` đỏ (bảng duyệt cập nhật 16 → 20).

## Task 1 — trang và đăng ký (một task, phụ thuộc chặt)

**Files:** Create `data-api/src/docs/khung.ts`, `data-api/src/docs/pages.ts`, `data-api/test/docs.test.ts`;
Modify `data-api/src/app.ts` (gọi `ganTrangDocs(app, API_VERSION)` sau `cors`, trước `auth`), `data-api/src/contract/route-layers.ts`
(bốn dòng `none`), `data-api/test/bang-duong-lop.test.ts` (bảng duyệt + lời gọi đại diện thêm bốn dòng, 16 → 20).

**Interfaces:**
- `khung.ts`: `TRANG_DOCS` (bốn `{duong, nhan}`), `thoat(s)`, `khung(duong, tieuDe, than, version)`, `trangTraCuu(version)`,
  `SCALAR_URL`, `SCALAR_SRI`, `CAU_HINH_TRA_CUU`.
- `pages.ts`: `trangTongQuan(goc, version)`, `trangBatDauNhanh(goc, version)`, `trangXacThuc(goc, version)`, `MA_LOI_TRANG`,
  `ganTrangDocs(app, version)`.
- Test ca mang tên đúng như evals: «PB29-AC-1 bốn trang», «PB29-AC-2 không qua khoá», «PB29-AC-3 trang tra cứu»,
  «PB29-AC-4 nguồn tra cứu», «PB29-AC-5 gốc theo lời gọi», «PB29-AC-7 mã lỗi khớp mã», «PB29-AC-8 chữ cấm»,
  «PB29-AC-9 openapi không có /docs»; mỗi ca có chiều đỏ cùng hàm soát. Mã 401/503 lấy từ thân trả thật của auth.

Verify: `cd data-api && npm run typecheck && node --import tsx --test test/docs.test.ts` (thuần) · bộ đầy đủ ở M5.

## Task 2 — hai script đo (E7, E10)

**Files:** Create `scripts/data-api-docs-bat-dau-nhanh.sh` (PostGIS + node:24 dùng một lần như `data-api-ten-nguon-db.sh`; cài phụ
thuộc data-api trong container), `scripts/data-api-docs-ten-nguon.mjs` (dựng bốn trang qua `tsx` với DB chết, đọc `source_registry`
của `DATABASE_URL`, chỉ in số đếm).

Verify trên Mac mini: `bash -n`, `node --check`. Chạy thật ở M5 trong lượt chấm.
