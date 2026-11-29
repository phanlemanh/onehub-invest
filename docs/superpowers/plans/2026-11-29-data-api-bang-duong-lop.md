# Kế hoạch PB12 — data-api-bang-duong-lop

Hợp đồng: `_acceptance/data-api-bang-duong-lop/contract.md` (duyệt 29/11, Hỏi-1: lối A).

| Task | Files | Verify | Phục vụ | independent |
|---|---|---|---|---|
| T1 bảng lớp | `data-api/src/contract/route-layers.ts` (`DataLayer`, `DATA_LAYERS` mô tả L0–L3, `ROUTE_LAYERS` 16 dòng lối A, `ROUTE_LAYER_NOT_DECLARED`, `lopCuaRoute`, `khoaOpenapi`) | typecheck | E1, E3 | false |
| T2 middleware + gắn | `data-api/src/middleware/route-layer.ts` (`routeLayer`: route xử lý cuối của `c.req.matchedRoutes`, `handler.length < 2`, không có trong bảng → 503), `data-api/src/app.ts` (gắn sau `auth`; `/openapi.json` in `x-data-layer` từ bảng + `x-data-layers`) | typecheck + test data-api cũ xanh | E2, E3, E5 | false |
| T3 test | `data-api/test/bang-duong-lop.test.ts` (AC-1 ma trận 16, AC-2 hai đường cấy + 401 + đối chứng 16 đường + 404, AC-3 13 path, AC-5 bảng mã 16 đường viết trước) | db-thu + test | E1, E2, E3, E5 | false |
| T4 tài liệu | `data-api/README.md`, `data-api/CLAUDE.md` | probe pham-vi | E6 | false |
| T5 probe | `_acceptance/<slug>/probes/pha.mjs` (8 ô trên bản chép tạm), `probes/pham-vi.mjs` (ranh giới, lớp một chỗ, tài liệu, typecheck + 3 ô cấy) | chạy probe, cây sạch | E4, E6 | false |

Các task chung `app.ts` và bảng → làm tuần tự. Trước S4: tự soát trên M5 bằng `scripts/ci-test-local.mjs`.
Lựa chọn load-bearing: bảng khoá theo chuỗi `"<method> <path>"` của `app.routes`; openapi khớp path bằng chuẩn hoá tham số
(`:x` và `{x}` → `{}`).
