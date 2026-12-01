# Căn giá tốt trên Invest (CG7) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Trang Bán, Cho thuê và Trang tin của Invest hiện căn «Giá tốt» cấp dự án (S03, S06) kèm lý do, dấu «Chưa xác minh», công
tắc «Chỉ căn giá tốt (N)», tin «Cần xác minh» xếp cuối và ẩn được, gom «+N tin tương tự»; mọi tin có hạng cấp dự án hiện tên dự án.

**Architecture:** Chỉ đọc `offer_price_rank` (đã có trên cloud) và `asset_nodes`; loader `app/src/lib/offers-public.ts` nối bảng hạng
vào truy vấn trang, chế độ giá tốt dùng CTE gom `row_number() OVER (PARTITION BY khoá gom)`. Không DDL, không `sync-cloud`. Nguyên mẫu
S1 (commit `57ae0878`) đã có loader, công tắc, Badge, Popover; kế hoạch này viết test trước cho từng AC, sửa nguyên mẫu cho khớp,
thêm AC-11 và các phép đo.

**Tech Stack:** Next.js 16 (Turbopack), React server render, `pg`, node:test + tsx, ReUI Badge/Popover/Switch/Empty.

**Spec:** `docs/superpowers/specs/2026-11-30-can-gia-tot-tren-invest-design.md` · hợp đồng `_acceptance/can-gia-tot-tren-invest/contract.md`
(AC-1..AC-11, đã duyệt 30/11) · `evals.yaml` E1–E18.

## Global Constraints

- Nhãn giá tốt: `cap = 'du_an' AND nhan = 'gia-tot' AND duoi_trung_vi_pct <= 50` (`OFFER_DEAL_MAX_PCT = 50`); «Cần xác minh» khi `can_xac_minh` (quá 35%, `OFFER_DEAL_SUSPECT_PCT = 35`).
- Dòng lý do nguyên văn: «So với {n} căn ở {tên dự án} · thấp hơn trung vị {X}%», X một chữ số thập phân, dấu phẩy (`12,0%`).
- Badge: «Giá tốt» `success-light`, «Chưa xác minh» `warning-light`, «Cần xác minh» `destructive-light` (`@/components/reui/badge`, cỡ mặc định).
- Khoá gom: `coalesce(seller_phone_hash, nullif(seller_ref,''), offer_id)`, `nut`, `kind`, `bedrooms`, `round(area_m2)`; Popover tối đa 10 dòng (`OFFER_SIMILAR_MAX = 10`) rồi «và M tin khác».
- Query string: `deal=1`, `hide_suspect=1` (chỉ có tác dụng khi `deal=1`), sort `best-deal` chỉ hợp lệ khi `deal=1`; bật/tắt về trang 1.
- Tên dự án (AC-11): «{tên dự án} · {phường}» cho mọi tin có dòng hạng `cap = 'du_an'` (mọi nhãn); nút không tên → dòng vị trí như cũ.
- Không lộ: SĐT, `seller_phone_hash`, `seller_ref`, `run_id`, mã `S0x`, tên nguồn thật; S02, S08 không bao giờ hiện.
- Chế độ thường: thứ tự và tổng không đổi so với `origin/main`.
- Chữ UI theo CONTEXT.md; ReUI rules (AGENTS.md); không sửa `components/ui`, `components/reui`.
- Test chạy trên DB của riêng lượt: `executors.test.cg7_app` (`db/db-thu.sh oneinvest_suite_cg7 --chay`); fixture qua bên ghi thật `pipeline/scripts/gia-tot-du-an-fixture.itest.mjs` + `xepHangGia`.

## Review Focus

1. Nút dự án đã xoá hay tên rỗng → tin không mang tên, không vỡ trang (Task 1, ca «nút không tên»).
2. Tin không có cả `seller_phone_hash` lẫn `seller_ref` → khoá rơi về `offer_id`, không bao giờ gom với tin khác (Task 3).
3. Nhiều tin cùng mức dưới trung vị qua ranh trang → không trùng, không sót giữa trang 1 và 2 (Task 3, ca đi hết trang).
4. Thị trường có bảng hạng nhưng 0 tin giá tốt (Hải Phòng) với `deal=1` → trống có «Xem tất cả tin», không lỗi (Task 5).
5. Truy vấn đếm chế độ giá tốt trên ô lớn nhất (HCM thuê ~52k tin) đủ nhanh cho trang công khai: probe in thời gian, đỏ khi > 2 s trên bản chép M5 (Task 7).

---

### Task 1: Khung test + nhãn giá tốt và tên dự án trên thẻ (AC-1, AC-11)

**Files:**
- Create: `app/tests/can-gia-tot-invest.test.tsx`
- Modify: `app/src/lib/offers-filters.ts` (thêm `projectName`), `app/src/lib/offers-public.ts` (nối tên dự án cho mọi tin), `app/src/components/listing/offer-card.tsx` (dòng vị trí)
- Verify: `cd app && bash ../db/db-thu.sh oneinvest_suite_cg7 --chay node --import tsx --test --test-concurrency=1 tests/can-gia-tot-invest.test.tsx`
- Phục vụ: E1, E17 · `independent: false` (mọi task sau dùng chung tệp test và fixture)

**Interfaces:**
- Produces: `PublicOffer.projectName: string | null`; trong test: `dungTap(c: pg.Client, tin: TinMau[]): Promise<void>` (nạp tin + chạy `xepHangGia`), `trangDanhSach(f: Partial<OfferFilters>): Promise<string>` (HTML dựng thật của `OffersRegion`), `quaClient(c, fn)` như `gia-tot-du-an-doc.test.tsx`.

- [ ] **Step 1: Viết ca đỏ** `CG7-AC-1 nhãn theo ô` — 9 tin một ô mỗi tin (du_an gia-tot 12% · 40% · 55% · du_an không nhãn · phuong re-trong-phuong · phuong không nhãn · không hạng · S03 gia-tot · thuê gia-tot); assert Badge «Giá tốt» và «So với 14 căn ở Dự án Thử · thấp hơn trung vị 12,0%» đúng ở 4 tin đạt, vắng ở 5 tin; thứ tự mã chế độ thường bằng danh sách viết tay. Ca `CG7-AC-11 tên dự án` — 6 tin theo E17; «Dự án Thử · Phường Một» ở đúng 3 tin, ở cả chế độ thường lẫn `deal=1`.
- [ ] **Step 2: Chạy, xác nhận đỏ** ở AC-11 (nguyên mẫu chưa có `projectName`); AC-1 có thể đã xanh.
- [ ] **Step 3: Cài** `LEFT JOIN offer_price_rank hp ON hp.offer_id = o.offer_id AND hp.cap = 'du_an' LEFT JOIN asset_nodes pn ON pn.id::text = hp.nut` trên các dòng của trang (mọi chế độ), `projectName = nullif(btrim(pn.name), '')`; giữ `DEAL_JOIN` cho nhãn. Thẻ: `{projectName ? `${projectName} · ` : ""}` trước phường.
- [ ] **Step 4: Ca đột biến** — bản sao câu nối bỏ `cap = 'du_an'` làm ca AC-11 đỏ, bỏ trần 50 làm ca AC-1 đỏ (chạy trong cùng tệp qua hàm dựng câu có tham số).
- [ ] **Step 5: Chạy xanh, commit** `feat(invest): CG7 nhãn giá tốt và tên dự án trên thẻ tin (AC-1, AC-11)`.

### Task 2: Chế độ «Chỉ căn giá tốt», sắp xếp, ẩn tin cần xác minh (AC-2, AC-3, AC-4)

**Files:**
- Modify: `app/src/lib/offers-public.ts` (`countDealOffers`, `dealSetSql`, `ORDER`), `app/src/lib/offers-filters.ts` (`parseOfferFilters`), `app/src/components/listing/offers-explorer.tsx`
- Test: `app/tests/can-gia-tot-invest.test.tsx`
- Verify: như Task 1 · Phục vụ: E2, E3, E4 · `independent: false`

**Interfaces:**
- Consumes: `dungTap`, `trangDanhSach` (Task 1).
- Produces: `countDealOffers(marketId: string, f: OfferFilters): Promise<number>`; `getPublicOffers(marketId, f, ranks: boolean)`; `OfferFilters.deal`, `OfferFilters.hideSuspect`.

- [ ] **Step 1: Ca đỏ** `CG7-AC-2` ma trận deal ∈ {1, 0, true, rỗng} × 7 bộ lọc (mỗi ô một assert tập mã + số công tắc; `page=3&deal=1` về trang 1); `CG7-AC-3` 8 tin (5 dưới 35%, 3 cần xác minh, hai tin cùng mức) × 5 kiểu sắp; `CG7-AC-4` `hide_suspect=1` → 5 mã, không deal → tập thường.
- [ ] **Step 2: Chạy đỏ**, sửa nguyên mẫu tới xanh; đột biến: đếm trong trang thay vì toàn tập, đảo ưu tiên `can_xac_minh`, bỏ điều kiện hide — mỗi đột biến đỏ.
- [ ] **Step 3: Commit** `feat(invest): CG7 công tắc chỉ căn giá tốt, xếp và ẩn tin cần xác minh (AC-2..AC-4)`.

### Task 3: Gom «+N tin tương tự» (AC-5)

**Files:**
- Modify: `app/src/lib/offers-public.ts` (`DEAL_GROUP`, json_agg `similar`), `app/src/components/listing/offer-deal.tsx` (`OfferSimilar`)
- Verify: như Task 1 · Phục vụ: E5 · `independent: false`

**Interfaces:**
- Consumes: Task 2 `dealSetSql`. Produces: `OfferDeal.similar: OfferSimilar[]`, `OfferDeal.similarCount: number`.

- [ ] **Step 1: Ca đỏ** `CG7-AC-5` — nhóm 3 tin đủ năm khoá → một thẻ «+2 tin tương tự», đại diện đúng mã; 5 cặp lệch đúng một khoá → hai thẻ; tin chỉ có `seller_ref`; tin không hash, không ref (Review Focus 2) → không gom; nhóm lẫn 12% và 40% → đại diện 12% đứng trước tin cần xác minh, `hide_suspect=1` còn tin 12%, không «+0»; nhóm 12 tin → 10 dòng + «và 1 tin khác»; 30 dòng sau gom, cỡ trang 24 → hợp hai trang bằng tập trước gom, không trùng, không sót (Review Focus 3).
- [ ] **Step 2: Chạy đỏ, sửa tới xanh**; đột biến bỏ `round(area_m2)` khỏi PARTITION và bỏ ưu tiên `can_xac_minh` khi chọn đại diện → đỏ.
- [ ] **Step 3: Commit** `feat(invest): CG7 gom tin tương tự (AC-5)`.

### Task 4: Trang tin và chặn lộ (AC-6, AC-7)

**Files:**
- Modify: `app/src/components/listing/offer-body.tsx` (khối giá tốt + tên dự án, «Block» giữ nguyên — đổi chữ là việc PL37), `app/src/lib/offers-public.ts` (`getPublicOffer`)
- Verify: như Task 1 · Phục vụ: E6, E7 · `independent: false`

- [ ] **Step 1: Ca đỏ** `CG7-AC-6` — bốn Trang tin (đại diện, tin trong nhóm, cần xác minh, không giá tốt) + đối chứng đổi nhãn sang `re-trong-phuong`; `CG7-AC-7` — cấy giá trị dò (SĐT, hash, seller_ref, run_id, S03/S06, tên nguồn giả) + tin S02, S08 có `gia-tot`; HTML và props của Bán/Cho thuê (thường, deal, trang 1, 2) và Trang tin không chứa giá trị dò nào; đối chứng dương route Xem số trả số.
- [ ] **Step 2: Chạy, sửa tới xanh**; đột biến thêm `seller_ref` vào `similar` → đỏ, thông điệp nêu trường lộ.
- [ ] **Step 3: Commit** `feat(invest): CG7 khối giá tốt trên Trang tin, chặn lộ (AC-6, AC-7)`.

### Task 5: Trạng thái vùng và chữ (AC-8, AC-9)

**Files:**
- Modify: `app/src/components/listing/offers-explorer.tsx`, `app/src/components/listing/offers-region.tsx`, `app/src/components/listing/offer-label-help.tsx`, `app/src/components/marketing/methodology-definitions.tsx` (mục `id="gia-tot"`), `CONTEXT.md` (thêm «Chỉ căn giá tốt», «+N tin tương tự»; sửa «Căn giá tốt», «Tin cần xác minh»)
- Verify: như Task 1, cộng `cd app && npm run lint` · Phục vụ: E8, E9, E12, E13, E14 · `independent: false`

- [ ] **Step 1: Ca đỏ** `CG7-AC-8` — deal trống (thị trường có bảng hạng, 0 tin giá tốt; Review Focus 4) có «Chưa có căn giá tốt ở» + «Xem tất cả tin»; lọc rỗng có «Xoá bộ lọc»; lược đồ không có `offer_price_rank` → không công tắc, `deal=1` cho tập thường; truy vấn lỗi → «Thử lại». `CG7-AC-9` — nhãn đọc từ CONTEXT.md bằng bộ đọc của test; `/methodology#gia-tot` có id; một Badge «Chưa xác minh» mỗi thẻ S03; HTML không khớp `/thước|S0\d/`.
- [ ] **Step 2: Viết CONTEXT.md + mục Phương pháp**, chạy tới xanh; chạy design gate `config:executors.design.cg7_gate` và lint; tự kiểm ReUI C1–C4 trên các tệp đổi.
- [ ] **Step 3: Commit** `feat(invest): CG7 trạng thái vùng, thuật ngữ và mục phương pháp (AC-8, AC-9)`.

### Task 6: Probe số trên màn (AC-10, AC-11)

**Files:**
- Create: `_acceptance/can-gia-tot-tren-invest/probes/do-may-thu.mts`, `_acceptance/can-gia-tot-tren-invest/probes/do-cloud.mjs`
- Đã có: `probes/dem-gia-tot.sql`, `probes/dem-ten-du-an.sql`
- Verify: `node --import ./app/node_modules/tsx/dist/esm/index.mjs _acceptance/can-gia-tot-tren-invest/probes/do-may-thu.mts`
- Phục vụ: E10, E18, E16 (cloud, chạy sau triển khai) · `independent: true` (chỉ gọi loader qua interface Task 1–3)

- [ ] **Step 1: `do-may-thu.mts`** — `BEGIN TRANSACTION READ ONLY` trên bản chép M5; mỗi ô năm thị trường × Bán, Cho thuê: `countDealOffers` so `dem-gia-tot.sql` (cột `dong`), số tin có `projectName` (đi hết trang `getPublicOffers`) so `dem-ten-du-an.sql`; in bảng, tổng và thời gian truy vấn đếm từng ô; exit 1 khi lệch ≠ 0, tổng = 0, hay ô nào > 2.000 ms (Review Focus 5); đối chứng đỏ: câu đếm bỏ gom phải báo lệch.
- [ ] **Step 2: `do-cloud.mjs`** — bóc số trên công tắc từ HTML trang Invest thật (không đăng nhập, `?deal=1`) và đếm tên dự án; so câu đếm chỉ đọc qua Management API; ghi hồ sơ áp; KHÔNG chạy trong lượt chấm (E16 `status: not-run`).
- [ ] **Step 3: Chạy `do-may-thu.mts`**, kỳ vọng exit 0 (lệch 0 với câu đếm chạy cùng lúc; tham chiếu S1 trên bản chép 28/11: 1.553 dòng sau gom, 10.143 tin có tên dự án — số trôi theo cửa sổ 30 ngày); commit `test(acceptance): CG7 probe số trên màn (AC-10, AC-11)`.

### Task 7: Hoà nhánh và lượt nền

**Files:** không đổi mã
- Verify: `node "$WORKFLOWS_DIR/../scripts/duong-nen.mjs" …` (đường nền trên cây sạch), `config:executors.suite.app`, `config:executors.suite.app_ui`
- Phục vụ: E12, E15 · `independent: false` (cuối cùng)

- [ ] **Step 1:** CG16 `khoang-gia-m2-suy-ra` đã vào main → `git fetch && git rebase origin/main` (giải đụng ở CONTEXT.md, giữ cả hai thuật ngữ); chưa vào → ghi dòng sổ «chấm trên base cũ» rồi đi tiếp.
- [ ] **Step 2:** Chạy lại đường nền trên cây sạch (lượt S1 không tin được vì cây đổi giữa chừng); hai bộ app đỏ sẵn thì ghi đúng ca đỏ, so với `origin/main`.
- [ ] **Step 3:** Hạ `status: implemented`, sang S4.
