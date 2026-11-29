# PB20 — kế hoạch thi công (listings-kiem-tham-so-o-bien)

Hợp đồng đã duyệt 29/11 (Hỏi-1: gồm limit, offset; Hỏi-2: giữ kẹp). Design §2.

| Task | Files | Verify | Phục vụ | independent |
|---|---|---|---|---|
| T1 — kiểm `bedroomsTotal`, `minBelowMedianPct`, `limit`, `offset` ở đầu handler, trước giải mã khu vực và mọi truy vấn; biểu thức `^[0-9]{1,9}$` và `^-?[0-9]+(\.[0-9]+)?$`; giữ kẹp | `data-api/src/routes/listings.ts` | `cd data-api && npm run typecheck` | E1–E3 | false |
| T2 — test ba ma trận viết trước (22 + 18 + 14 ô), gom lệch rồi fail một lần, đối chứng dương ≥ 1 phần tử | `data-api/test/listings-tham-so.test.ts` | khoá `dapi_pb20`; lượt phá-thử trên bản chép: bỏ kiểm bedroomsTotal → PB20-AC-1 đỏ | E1–E3 | false |
| T3 — probe `pha.mjs` (5 ô), `pham-vi.mjs` (ranh giới, khoá, typecheck, 2 ô đỏ) | `_acceptance/listings-kiem-tham-so-o-bien/probes/*` | `node …/pha.mjs` → «pha: đủ 5 ô»; `node …/pham-vi.mjs` | E4, E6 | false |
| T4 — soát M5 `scripts/ci-test-local.mjs`, `dapi_pb20_all`, `dapi_smp_route` | — | thoát 0 (app QV-AC-5 là ca đã biết) | E5, E5b | false |
