# Kế hoạch thi công — ON26 `ops-gan-can-s03-doc-offer-unit`

Hồ sơ: `_acceptance/ops-gan-can-s03-doc-offer-unit/` (duyệt Cổng Phạm vi 2026-11-27, Mạnh: Hỏi-1 hai số mốc mới, Hỏi-2 «Khớp trục»
cộng dồn 550). Nhánh chồng trên ON25 (`feat/ops-hien-dung-chang-s03`), gộp sau ON25. Mọi task tuần tự (`independent: false`) — cùng
chạm `600_data_flow.sql` và hai tệp test dùng chung.

### T1 — «Gắn căn» đọc `offer_unit`; số mốc thêm hai khoá
- Files: `pipeline/sql/600_data_flow.sql`, `pipeline/lib/than-600.mjs`, `pipeline/refresh-data-flow.mjs`
- Làm: `gan_can_link AS MATERIALIZED (SELECT offer_id FROM offer_unit WHERE status = 'gan' AND muc = 'can')`; CTE mới
  `truc_link` (`muc IN ('truc', 'can')`); `muc.truc_khop`; `moc_hom_nay` thêm `stack_linked`, `unit_linked`. `than-600.mjs`: `DONG_GAN_CAN`,
  `DONG_KHOP_TRUC` + `canKhiCoView` (DB chưa có `offer_unit` → cả hai dòng về CTE rỗng + một dòng stderr); `chayLamTuoi` gọi.
- Verify: `node --check`; `than600(SQL600)` không ném; hai regex khớp.
- Phục vụ: E1–E4, E6.

### T2 — Lược đồ tạm có `offer_unit`
- Files: `app/tests/ops-dong-chay-fixture.ts`, `app/tests/dong-chay-cloud.test.tsx`
- Làm: bảng rỗng `offer_unit` bảy cột như view 131/138; DC-AC-1 đi qua `canKhiCoView`.
- Verify: `npx tsc --noEmit`.

### T3 — App: hai ô số mốc, khoá vắng → null
- Files: `app/src/lib/data-flow-queries.ts`, `app/src/components/ops/data-flow/milestone-trend-data.ts`, `CONTEXT.md`
- Làm: `Milestone` thêm `stack_linked?`, `unit_linked?`; `MILESTONES` thêm «Khớp trục», «Gắn căn»; `milestoneTiles` đọc khoá vắng thành
  `null` (value, share, delta, series); ô in «—» khi value null. `CONTEXT.md` mục Số mốc S03: sáu con số, hai khoá code.
- Verify: tsc; test app tĩnh.
- Phục vụ: E5, E7.

### T4 — Test và probe
- Files: `pipeline/tests/so-moc-s03.itest.mjs`, `app/tests/so-moc-s03.test.tsx`, `_acceptance/ops-gan-can-s03-doc-offer-unit/probes/*`
- Làm: lược đồ `sm1_<pid>` có bảng `offer_unit`; SM1 «sáu khoá» thành tám; ON26-AC-1 (sáu ô + chuỗi ngày + hai đột biến), AC-2 (năm ô +
  hai đột biến), AC-3 (không view), AC-4 (tám khoá, ô truc/can + đột biến); app ON26-AC-5 (chuỗi ba ngày, khoá vắng, bản tin cũ, đột biến
  delta). Probe `moc.sh`, `app-moc.sh`, `may-thu.sh` (bản chép DB máy thu, so khuôn view thật).
- Verify: probe trên cụm dùng một lần; `may-thu.sh` để S4 dưới khoá.
