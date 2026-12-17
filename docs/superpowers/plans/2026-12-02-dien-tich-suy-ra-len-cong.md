# GC3 dien-tich-suy-ra-len-cong Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Tin S03 thiếu m² có dải (GC2) hiện trên Invest Bán, Cho thuê với «≈ a–b m² · suy ra» (tin bán kèm Khoảng giá/m² · suy ra), không vào lọc diện tích; dải lên cloud qua bảng `offer_area_band`.

**Architecture:** Máy thu: view `offer_area_band` (migration 158) gom phát biểu `dtsr-*` theo tin, bỏ tin có nhãn ý định khác `offer`. `sync-cloud` chép như bảng con của tin sống. App: `VISIBLE` nhận tin có dòng dải khi bảng có mặt; `toPublicOffer` thêm `areaBand`; thẻ và trang tin đổi chuỗi diện tích, giá/m².

**Tech Stack:** PostgreSQL 16, Node ESM, Next.js 16 (React server components), `node --test` + `tsx`, `db/db-thu.sh` (`--chay`, `--chay-trong`).

**Spec:** `docs/superpowers/specs/2026-12-02-dien-tich-suy-ra-len-cong-design.md` · `_acceptance/dien-tich-suy-ra-len-cong/contract.md` (approved 02/12, Hỏi-1…6 theo khuyến nghị) · `evals.yaml` E1–E10, E2b.

## Global Constraints

- Nhánh đứng trên GC2: gộp `origin/feat/dien-tich-suy-ra-toa-truc` vào nhánh trước Task 1 (merge, không rebase); GC3 chỉ gộp main sau GC2.
- Migration số **158** (GS cấp): `db/migrations/158_offer_area_band.sql`, view, idempotent; lùi `_acceptance/dien-tich-suy-ra-len-cong/lui/lui-158.sql`.
- Cloud: `docs/ops/cloud-schema-catchup-2026-12-02-offer-area-band.sql` (bảng, không khoá ngoại, REVOKE anon/authenticated), `docs/ops/cloud-grant-2026-12-02-offer-area-band-sync-swap.sql` (SELECT, INSERT, DELETE). Áp chỉ sau gộp theo `ap.md` (Hỏi-5).
- Loại nhãn ý định: `inquiry`, `not_listing`, `unknown`; tin không nhãn đi qua.
- B1 không đổi (Hỏi-2): `data-level.ts`, `data-flow-queries.ts` giữ nguyên điều kiện m²; test ghim khớp.
- Chữ: «≈ {thấp}–{cao} m² · suy ra», mức «theo trục» | «theo toà» | «theo phân khu», «{a}–{b} tr/m² · suy ra» (tin bán). Tin có m² không đổi.
- Luật ReUI và onehub-ui cho mọi sửa UI; `reuse-plan.md` là kế hoạch dùng lại.
- Test chạm DB chỉ chạy trên M5 hay dưới khoá s4.

## Review Focus

- `VISIBLE` khi bảng vắng phải là chuỗi cũ từng byte (E3 vế bảng vắng).
- `DEAL_GROUP` của tin dải không dồn chung (E8).
- Lọc m² và sắp `perm2-asc` không đổi thứ tự tin có m² (E5).
- Nhãn khác `offer` của BẤT KỲ bài nào của tin loại tin (E1, E4).
- Bộ đồ thử sync nhận view nguồn (E2b).

---

### Task 1: Gộp GC2, view 158, tệp lùi (E1)

**Files:** Create `db/migrations/158_offer_area_band.sql`, `_acceptance/dien-tich-suy-ra-len-cong/lui/lui-158.sql`, `pipeline/tests/offer-area-band.itest.mjs`.

**Interfaces:** view `offer_area_band(offer_id text, area_low numeric, area_high numeric, muc text, n int, rule_id text)`.

- [ ] Gộp `origin/feat/dien-tich-suy-ra-toa-truc`.
- [ ] Test viết trước (cụm dùng một lần, dữ liệu cấy như itest GC2, dải do `ghiDai` thật): một dòng mỗi tin có dải; 0 dòng cho tin có m², tin nghỉ, tin có bài nhãn `inquiry`/`not_listing`/`unknown`; đếm độc lập trên `field_assertions`; chiều đỏ bỏ điều kiện nhãn.
- [ ] Viết 158 + lùi. Chạy trên M5. Commit `feat(db): GC3 view offer_area_band (158)`.

### Task 2: Đồng bộ cloud (E2, E2b)

**Files:** Modify `pipeline/sync-cloud.mjs` (`FILL` sau `offer_price_rank`, `CHILD_OF_LIVE`, `BANG_TUY_CHON`); Create hai tệp `docs/ops/cloud-*offer-area-band*.sql`, `pipeline/sync-cloud-dai.test.mjs`, `pipeline/tests/offer-area-band-sync.itest.mjs` (bộ đồ thử HT47: DB lượt có view, DB «cloud» có bảng theo tệp DDL); thêm `scripts/suite-neu-doi.mjs` vùng cho tệp DDL nếu test vùng đòi.

- [ ] Test viết trước: E2 (thuần: FILL, CHILD_OF_LIVE, BANG_TUY_CHON, cột DDL = cột view, REVOKE, không GRANT trong tệp DDL; chiều đỏ bỏ CHILD_OF_LIVE), E2b (đếm + băm hai phía, tin nghỉ rời, bảng vắng → cảnh báo ghim, anon từ chối).
- [ ] Viết; E2 xanh trên Mac mini, E2b trên M5. Commit `feat(pipeline): GC3 offer_area_band lên cloud`.

### Task 3: Điều kiện hiện và dữ liệu tin (E3, E4, E5, E8, E9)

**Files:** Modify `app/src/lib/offers-public.ts` (`VISIBLE` theo cờ bảng có mặt, `toPublicOffer` → `areaM2: number | null`, `areaBand`, `DEAL_GROUP`, comps); kiểu `PublicOffer` nơi khai; Create `app/tests/dien-tich-suy-ra-cong.test.tsx`.

**Interfaces:** `PublicOffer.areaBand: { low: number; high: number; muc: "truc" | "toa" | "phan_khu" } | null`; `PublicOffer.areaM2: number | null`.

- [ ] Test viết trước trên bản chép DB máy thu (áp 154, `ghiDai`, 158 trong lượt): E3 (số thêm = đếm thẳng trên `field_assertions` + `silver_labels`; đổi tên bảng → bằng trước từng `offer_id`; chiều đỏ bỏ hẳn điều kiện m²), E4 (giao ba nhãn = ∅, mỗi nhãn đối chứng dương), E5 (ma trận bốn ô × hai loại), E8, E9.
- [ ] Viết; sửa mọi chỗ dùng `areaM2` như số (tsc chặn). Chạy trên M5. Commit `feat(invest): GC3 tin có dải diện tích suy ra hiện trên Bán, Cho thuê`.

### Task 4: Chữ trên thẻ và trang tin, từ điển (E6, E7, E10)

**Files:** Modify `app/src/components/listing/offer-card.tsx`, `offer-body.tsx`; dời `chuDaiSuyRa`, `chuKhoangGiaM2` sang `app/src/lib/format.ts` (giữ re-export ở `deals-chi-tiet.ts`); `CONTEXT.md` (mục «Diện tích · suy ra», sửa «Khoảng giá/m²»).

- [ ] Viết theo `reuse-plan.md`; `cd app && npx tsc --noEmit && npm run lint` xanh; tự chụp 1280/375 sáng/tối trên dev :3456 với DB có dải trước khi giao chấm.
- [ ] Commit `feat(invest): GC3 chữ «≈ a–b m² · suy ra» và Khoảng giá/m² suy ra`.

### Task 5: Hồ sơ áp

**Files:** Create `_acceptance/dien-tich-suy-ra-len-cong/ap.md`.

- [ ] Năm mục: lệnh áp (158 máy thu; DDL cloud; GRANT; lượt sync kế) — cloud chạy SAU gộp theo lời Hỏi-5; số chạy thử (tin thêm dự kiến bán ≤ 388, thuê ≤ 2.066; số trên Invest cloud X → Y với câu đếm chỉ đọc qua mgmt); sao lưu trước (danh sách bảng cloud, quyền `sync_swap`); cách lùi (REVOKE, DROP TABLE, `lui-158.sql`); lệnh kiểm sau (E2b-style đếm hai phía, `--kiem-anon`, số trên màn).
- [ ] Commit `docs(acceptance): GC3 hồ sơ áp`.
