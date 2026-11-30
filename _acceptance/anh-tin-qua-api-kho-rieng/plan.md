# PB4 — kế hoạch thi công (anh-tin-qua-api-kho-rieng)

Hợp đồng đã duyệt 30/11 (Hỏi-1: chấm trên bảng ánh xạ giả lập; Hỏi-2: tin ngắn hạn S01 cũng trả ảnh kho riêng). Design §2.
Nhánh đứng trên `main` 14a852d3f (đã có PB20), GS gộp ở Mac mini.

| Task | Files | Verify | Phục vụ | independent |
|---|---|---|---|---|
| T1 — mô-đun `goc()` (https, không query/fragment, kết thúc `/`), `coBangAnh()` (`to_regclass('media_public')`), `khoaHopLe()` (mẫu viết trước), `dungUrl()` (host phải bằng host gốc), `soAnh(dong)` (một truy vấn theo cặp nguồn × khoá, sắp `media_order`) | `data-api/src/lib/anh-kho-rieng.ts` | `cd data-api && npm run typecheck` | E1–E3 | false |
| T2 — `dungTrang` gọi `soAnh`; `phanTu` nhận mảng ảnh (rỗng → null); bỏ chú thích «media luôn null» | `data-api/src/routes/listings.ts` | typecheck | E1–E3 | false |
| T3 — `LISTING_KEYS.media` đổi `why`; hằng `MEDIA_KEYS`; `schemaListing()` khai `media.items` | `data-api/src/contract/listing.ts` | typecheck | E4 | false |
| T4 — `MEDIA_PUBLIC_BASE_URL` trong `.env.example` | `data-api/.env.example` | — | E3 | true |
| T5 — test bốn ca PB4-AC-1..4: tự dựng/dọn `media_public`, đổi env theo ô, gom lệch rồi fail một lần, thông điệp ghim | `data-api/test/anh-kho-rieng.test.ts` | khoá `dapi_pb4` | E1–E4 | false |
| T6 — probe `pha.mjs` (8 ô), `pham-vi.mjs` (ranh giới, khoá, lược đồ mẫu, typecheck, 3 ô đỏ) | `_acceptance/anh-tin-qua-api-kho-rieng/probes/*` | «pha: đủ 8 ô»; «pham-vi: nền …» | E5, E7 | false |
| T7 — soát M5 `scripts/ci-test-local.mjs`, `dapi_pb4_all`, `dapi_smp_route` | — | thoát 0 (app QV-AC-5 là ca đã biết) | E6, E6b | false |
