# Hàng nền data-api-test-khong-troi-theo-gio — kế hoạch thi công

Hợp đồng đã duyệt 30/11 (không câu hỏi; hai câu cách làm GS phán). Design §2, §3. Nhánh trên `origin/main` 14a852d3f.

| Task | Files | Verify | Phục vụ | independent |
|---|---|---|---|---|
| T1 — ca `PB20-DB đóng băng dải sát mốc 45 ngày` chạy đầu tệp: đo ba số trước (tin trước mốc, tin trong cửa sổ, băm `offer_id`+`last_seen` của tin ngoài dải), dời dải 6 giờ tới mốc + 12 giờ, in số đã dời, khẳng định dải 0 và ba số không đổi | `data-api/test/listings-tham-so.test.ts` | khoá `dapi_ktg` | E1 | false |
| T2 — probe `pha.mjs` năm ô (cu · moi · bo-dong-bang · bo-can-duoi · khoa-db), bốn ô đầu cấy 1.200 tin sát mốc; `pham-vi.mjs` (ranh giới, khoá `dapi_ktg*`, `data-api/src` không đổi, typecheck, hai ô đỏ) | `_acceptance/data-api-test-khong-troi-theo-gio/probes/*` | khoá `dapi_ktg_pha`, `dapi_ktg_pham_vi` | E2, E4 | false |
| T3 — cả bộ test data-api hai lượt liền; soát M5 | — | khoá `dapi_ktg_all`; `scripts/ci-test-local.mjs` | E3 | false |
