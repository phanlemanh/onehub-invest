# CG11 Giá tốt cấp toà — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Tin S03 gắn toà hay phân khu có hạng giá trong nhóm toà (lùi phân khu) ở bảng riêng `offer_price_rank_toa`;
`/ops/deals` lọc theo toà, phân khu, dải tầng; ô «Có hạng cấp toà» của mốc MS3 đếm toà + phân khu.

**Architecture:** Migration 147 dựng bảng; `pipeline/sql/424_offer-price-rank-toa.sql` chép luật nhóm/phiếu/PN của 422 cho
nút toà và subzone; `xep-hang-gia.mjs` chạy 424 sau 422 trong cùng giao dịch, bỏ qua có báo khi thiếu view hay bảng.
`600_data_flow.sql` đếm `building_ranked` từ bảng mới. App đọc bảng mới qua hai hàm lib, bảng vắng thì rỗng.

**Tech Stack:** PostgreSQL 16 + PostGIS, Node `.mjs` + `node:test`, Next.js 16 (App Router, server component), ReUI.

**Spec:** `_acceptance/gia-tot-cap-toa/design.md` + `contract.md` (AC-1…AC-10) + `evals.yaml` (E1–E10).

## Global Constraints

- «Giá tốt» (ROADMAP §3 mục 42): nhóm từ 10 phiếu; nhãn `gia-tot` khi giá ≤ p20 **và** dưới trung vị từ 5%; mỗi căn một
  phiếu; tầng, hướng, nội thất là bộ lọc, không chia nhóm.
- `offer_price_rank` không đổi từng cột (trừ `computed_at`, `run_id`); không chạm `420_*`, `422_*`, `423_*`, `425_*`,
  `sync-cloud.mjs`, `data-api/**`, `app/src/app/api/v1/deals/**`.
- Dò view/bảng bằng `to_regclass('<tên>')` theo `search_path`, không ghi `public.`.
- Hai dòng bỏ qua in đúng chữ: «chưa có offer_building — bỏ hạng cấp toà» · «chưa áp 147 — bỏ hạng cấp toà».
- `ly_do` ∈ {`toa-duoi-10`, `toa-pk-duoi-10`}; `cap` ∈ {`toa`, `phan_khu`} hoặc NULL; `tang_nguon` ∈ {`danh-ba`, `tin`}.
- Chữ UI tiếng Việt, nhãn lấy từ `CONTEXT.md`; luật ReUI của `AGENTS.md` (component có sẵn, token màu, Badge, empty/skeleton).
- Không tên nguồn thật trong tệp kho; test chạy trên DB của riêng lượt (`db/db-thu.sh … --chay`), không DB chung.
- Mọi phép đo mới kèm cặp hai chiều trên cùng fixture, thông điệp đỏ ghim (khuôn MEASURE-BIRTH).

## Review Focus

1. Căn có hai tin ở hai toà khác nhau (môi giới ghi nhầm toà) — mỗi toà một phiếu, như căn ở hai dự án của 422; ca ở Task 2.
2. Toà mà nút vùng nằm dưới hai tầng subzone lồng nhau — phân khu là subzone **gần nhất**; ca ở Task 2.
3. `floor_raw` = `'05'`, `'0'`, `'100'` — `'05'` → 5, `'0'` → 0, `'100'` → NULL (quá 2 chữ số); ca ở Task 2.
4. `?floor=20-10` (a > b) và `?floor=-1` — sai dạng, không lọc, cờ «Dải tầng không hợp lệ»; ca ở Task 4.
5. Tin rời phân khu (toà đổi nút vùng) giữa hai lượt chấm — dòng đổi theo, không giữ dòng cũ; ca ở Task 2.

---

### Task 1: Migration 147 + bước 424 trong xep-hang-gia

**Files:**
- Create: `db/migrations/147_offer_price_rank_toa.sql`
- Create: `pipeline/sql/424_offer-price-rank-toa.sql` (khung INSERT, chọn cấp hoàn chỉnh ở Task 2)
- Modify: `pipeline/xep-hang-gia.mjs` (hằng `SQL_424`, bước sau 423/425 trong cùng giao dịch, tham số `sql424`)
- Create: `pipeline/scripts/gia-tot-toa-fixture.itest.mjs`, `pipeline/scripts/gia-tot-toa.test.mjs`

**Interfaces:**
- Consumes: views `offer_building` (117), `offer_unit` (131/138), `v_toa_nut_vung` (097/114); `property_offers`; khung `loc`/`phieu` của 422.
- Produces: bảng `offer_price_rank_toa(offer_id PK FK sale_offer_records ON DELETE CASCADE, kind, property_type, bedrooms,
  thuoc, gia_tri, cap, nut text, building_key, subzone_node_id, pn_nhom, pn_lui bool, n, trung_vi, p20, hang_pct,
  duoi_trung_vi_pct, nhan, ly_do, tang int, tang_nguon, computed_at, run_id)`, index `(cap, nut)`;
  `xepHangGia(c, { …, sql424?: string })` trả thêm `toa: number` (số dòng 424) hoặc `toa: null` khi bỏ qua.
- Fixture exports: `dbCa()`, `donHet(c)`, `toaTin(c, {offer, toa, loai, kind, pn, m2, gia, tang?, floorRaw?, can?})`,
  `vungTin(c, {offer, nut, …})`, `kyVongToa(rows)` (tính n/trung_vi/p20/hang_pct/duoi_trung_vi_pct độc lập bằng JS).

- [ ] **Step 1:** Test `CG11-AC-4 môi trường` — bốn ca (không view → đúng dòng in, thoát 0; có view chưa 147 → đúng dòng in;
  view dưới lược đồ khác trong search_path → có dòng; đủ hai → có dòng) + `offer_price_rank` bằng lượt chạy bản `SQL_420_DU_AN`
  không 424 (so từng cột trừ `computed_at`, `run_id`) + chạy hai lần bằng nhau + đột biến `sql424` ném sau DELETE → cả hai bảng
  giữ dòng cũ + áp 147 hai lần không lỗi + đột biến dò `public.offer_building` đỏ, thông điệp nêu «lược đồ khác».
- [ ] **Step 2:** Chạy `cd pipeline && bash ../db/db-thu.sh oneinvest_suite_cg11 --chay node --test --test-concurrency=1 scripts/gia-tot-toa.test.mjs` → FAIL (bảng chưa có).
- [ ] **Step 3:** Viết 147 (idempotent, header theo `.claude/rules/migrations.md`, dòng «không sync cloud», cách lùi `DROP TABLE IF EXISTS offer_price_rank_toa`) và khung 424 + bước trong `xep-hang-gia.mjs` (DELETE FROM offer_price_rank_toa rồi INSERT, sau 422/423/425).
- [ ] **Step 4:** Chạy lại lệnh Step 2 → PASS.
- [ ] **Step 5:** Commit `feat(pipeline): CG11 bảng offer_price_rank_toa (147) và bước 424 trong xep-hang-gia`.

### Task 2: Luật chọn cấp, nhóm phân khu, tầng (424)

**Files:**
- Modify: `pipeline/sql/424_offer-price-rank-toa.sql`
- Modify: `pipeline/scripts/gia-tot-toa.test.mjs`, `pipeline/scripts/gia-tot-toa-fixture.itest.mjs`

**Interfaces:**
- Consumes: Task 1 bảng + fixture.
- Produces: dòng đúng D2–D5 của design; không đổi chữ ký.

- [ ] **Step 1:** Test `CG11-AC-1` — toà 12 căn bán căn hộ (2PN 10, 1PN 2; hai tin một căn) + thuê có m² + thuê 2PN thiếu m² từ 10
  căn: `cap = 'toa'`, `nut = building_key`, số khớp `kyVongToa` (lệch ≤ 0,1), nhãn đúng tập ≤ p20 ∧ ≥ 5%, 2PN `pn_nhom = 2`, 1PN
  `pn_lui = true`, thiếu m² `thuoc = 'gia-thang-pn'`. Bốn đột biến đỏ nêu mã tin: bỏ 5%; nhóm theo dự án; mỗi tin một phiếu; bỏ
  PN khỏi nhóm giá tháng.
- [ ] **Step 2:** Test `CG11-AC-2` — ma trận 9 ô của contract, mỗi ô một assert; ô «toà A 12 + toà B 4 cùng phân khu» → B
  `cap = 'phan_khu'`, `n = 16`; đột biến chỉ gom tin lùi đỏ. Thêm ca Review Focus 1, 2, 5.
- [ ] **Step 3:** Test `CG11-AC-3` — `offer_unit` gắn floor → `danh-ba`; `floor_raw '15'` → 15/`tin`; `'tầng trung'` → NULL;
  thêm `'05'` → 5, `'0'` → 0, `'100'` → NULL (Review Focus 3); `n`, `trung_vi` không đổi khi thêm tầng; đột biến chia nhóm
  theo tầng đỏ với thông điệp «tầng không chia nhóm».
- [ ] **Step 4:** Chạy lệnh Task 1 Step 2 → FAIL các ca mới.
- [ ] **Step 5:** Hoàn thiện 424: phân khu = subzone gần nhất đi lên từ `v_toa_nut_vung.region_node_id` (tin toà) hoặc
  `offer_building.subzone_node_id` (tin vùng) qua `registry` cha (CTE đệ quy); nhóm toà và nhóm phân khu dựng song song từ cùng
  `loc`; chọn cấp: toà ≥ 10 → `toa`; không thì phân khu ≥ 10 → `phan_khu` + `toa-duoi-10` (với tin toà); không thì dòng không
  số `toa-pk-duoi-10`; `xung_dot`, không `offer_building`, `loai_ra` khác NULL → không dòng; tầng theo D5 (`^[0-9]{1,2}$`).
- [ ] **Step 6:** Chạy lại → PASS.
- [ ] **Step 7:** Commit `feat(pipeline): CG11 424 chọn cấp toà/phân khu, nhóm phân khu gom mọi phiếu, tầng làm bộ lọc`.

### Task 3: Ô mốc MS3 `building_ranked`

**Files:**
- Modify: `pipeline/sql/600_data_flow.sql` (CTE `moc_hom_nay`, dòng `building_ranked`)
- Modify: `pipeline/tests/so-moc-s03.itest.mjs` (ca `CG11-AC-5`)

**Interfaces:**
- Consumes: Task 1–2 bảng.
- Produces: `building_ranked` = DISTINCT tin S03 căn hộ, `offer_building.status = 'gan'`, có `hang_pct` trong
  `offer_price_rank_toa`; bảng vắng (dò `to_regclass`) → 0, không lỗi. `project_ranked` không đổi.

- [ ] **Step 1:** Test `CG11-AC-5` — fixture tin toà, phân khu, lùi không số, chỉ hạng dự án, shophouse có hạng toà, `xung_dot`
  → `building_ranked` bằng đếm độc lập; `project_ranked` bằng lượt không bảng; DB không bảng → 0; hai đột biến đỏ: chỉ
  `cap = 'toa'`; bỏ lọc căn hộ.
- [ ] **Step 2:** `cd pipeline && bash ../db/db-thu.sh oneinvest_suite_cg11 --chay node --test --test-concurrency=1 tests/so-moc-s03.itest.mjs` → FAIL.
- [ ] **Step 3:** Sửa câu 600 (đếm qua subquery DISTINCT trên bảng mới, bọc dò bảng bằng hàm/CASE `to_regclass` để câu chạy khi bảng vắng).
- [ ] **Step 4:** Chạy lại → PASS; ca SM1 cũ của tệp xanh không sửa.
- [ ] **Step 5:** Commit `feat(pipeline): CG11 ô Có hạng cấp toà của mốc S03 đếm toà và phân khu`.

### Task 4: Lib đọc hạng cấp toà (app)

**Files:**
- Modify: `app/src/lib/deals.ts`, `app/src/lib/deals-chi-tiet.ts`
- Create: `app/tests/gia-tot-toa-doc.test.tsx`

**Interfaces:**
- Consumes: Task 1–2 bảng; `getDuAn`, `SO_CAN_DU_AN`, `DealRow`, `dealHang` sẵn có.
- Produces:
  - `type HangToa = { cap: "toa" | "phan_khu" | null; tenNut: string; tenDuAn: string | null; n: number | null; pnNhom: number | null; thuoc: string; nhan: string | null; lyDo: "toa-duoi-10" | "toa-pk-duoi-10" | null; hangPct: number | null }` (deals-chi-tiet.ts)
  - `cauHangToa(h: HangToa, d: Pick<DealChiTiet, "propertyType">): string` — năm câu của AC-6 nguyên văn (deals-chi-tiet.ts)
  - `parseFloor(v: string | string[] | undefined | null): { tu: number; den: number } | "sai" | null` — `a-b` hay `a`, 0–99, a ≤ b
  - `getHangToa(offerId: string): Promise<HangToa | null>` — bảng vắng → null
  - `getDealsToa({ building?: string; subzone?: string; floor?: { tu: number; den: number } | null }): Promise<{ ten: string | null; rows: DealRow[]; anVi: number; mayThu: boolean }>` — mỗi căn một dòng (`soTin`), xếp `hang_pct`, giới hạn `SO_CAN_DU_AN`; `anVi` = số căn ẩn vì chưa rõ tầng; khoá lạ → `ten: null`, rows rỗng; bảng vắng → rỗng không ném.

- [ ] **Step 1:** Test `CG11-AC-6` năm câu + cặp dương/âm + câu cấp dự án CG10 không đổi + lược đồ không bảng → `getHangToa` null.
- [ ] **Step 2:** Test `CG11-AC-7` bảy ý của contract + Review Focus 4 (`'20-10'`, `'-1'` → `"sai"`); đột biến lọc tầng giữ tin
  chưa rõ tầng đỏ.
- [ ] **Step 3:** `cd app && bash ../db/db-thu.sh oneinvest_suite_cg11_doc --chay node --import tsx --test --test-concurrency=1 tests/gia-tot-toa-doc.test.tsx` → FAIL.
- [ ] **Step 4:** Viết các hàm trên (SQL đọc bảng mới nối `buildings`/`registry` lấy tên; dò bảng bằng `to_regclass`).
- [ ] **Step 5:** Chạy lại → PASS; `cd app && npx tsc --noEmit`.
- [ ] **Step 6:** Commit `feat(app): CG11 lib hạng cấp toà, danh sách theo toà/phân khu, lọc dải tầng`.

### Task 5: Màn /ops/deals chế độ toà + khối trang một căn + từ vựng

**Files:**
- Modify: `app/src/app/ops/deals/page.tsx`, `app/src/app/ops/deals/[offerId]/page.tsx`
- Modify: `CONTEXT.md` (ba thuật ngữ «Hạng cấp toà», «Hạng cấp phân khu», «Dải tầng»: nhãn · code · slug · định nghĩa · _Avoid_)

**Interfaces:**
- Consumes: Task 4 hàm + `cauHangToa`.
- Produces: `?building=<key>`, `?subzone=<id>`, `&floor=a-b`; chín trạng thái của bảng UX-STATE-TABLE trong design.

- [ ] **Step 1:** Viết kế hoạch ReUI theo `.agents/skills/reui/SKILL.md` (component sẵn: DealsGrid, Badge reui, Empty, Button, Input trong form GET).
- [ ] **Step 2:** Thêm nhánh chế độ toà/phân khu trong `page.tsx` (bản sao `DealsDuAnContent` CG10), ô nhập dải tầng, các trạng thái trống có hành động.
- [ ] **Step 3:** Thêm khối «Hạng cấp toà/phân khu» ở trang một căn: câu, Badge «Giá tốt», link tới danh sách toà; không có dòng thì không khối.
- [ ] **Step 4:** `cd app && npx tsc --noEmit && npm run lint`; chạy `node app/eslint-plugin-onehub-ui/tests/route-slugs.test.mjs` (không thêm route mới, chỉ tham số).
- [ ] **Step 5:** Tự soát ReUI trên tệp đổi (2 vòng tối đa); commit `feat(ops): CG11 /ops/deals theo toà, phân khu, dải tầng; khối hạng cấp toà trên trang một căn`.

### Task 6: Rà ranh giới (AC-8) — `independent: true`

**Files:**
- Create: `pipeline/scripts/gia-tot-toa-ranh-gioi.mjs` (khuôn `hang-gia-ranh-gioi.mjs`)

**Interfaces:**
- Produces: `--base <ref>` thoát 0 khi diff không chạm danh sách cấm của AC-8 và 0 dòng thêm mang tên nguồn thật (đọc danh
  sách tên từ `source_registry` local như bản CG9, không ghi tên vào tệp); `--doi-chung` dựng cây tạm sửa `423_*` và thêm dòng
  mang tên nguồn giả → mỗi luật đỏ đúng tên.

- [ ] **Step 1:** Viết script + `--doi-chung`.
- [ ] **Step 2:** Chạy `node pipeline/scripts/gia-tot-toa-ranh-gioi.mjs --doi-chung && node pipeline/scripts/gia-tot-toa-ranh-gioi.mjs --base origin/main` → thoát 0.
- [ ] **Step 3:** Chạy ca CG10 không sửa: lệnh `config:executors.script.cg11_ranh` → thoát 0.
- [ ] **Step 4:** Commit `test(pipeline): CG11 rà ranh giới hạng cấp toà`.

### Task 7: Thước dữ liệu thật + hồ sơ áp (AC-9)

**Files:**
- Create: `pipeline/scripts/gia-tot-toa-db.sh` (khuôn `gia-tot-du-an-db.sh`), `pipeline/scripts/gia-tot-toa-do.mjs`
- Create: `_acceptance/gia-tot-cap-toa/ap-may-thu.md` (năm thứ: lệnh áp 147 + chấm, số chạy thử, sao lưu trước, cách lùi `DROP TABLE`, lệnh kiểm sau — đọc `building_ranked` bằng câu 600)

**Interfaces:**
- Consumes: Task 1–3.
- Produces: `bash pipeline/scripts/gia-tot-toa-db.sh do` — DB thử chép từ DB máy thu, áp 147, chấm hai lần, đếm SQL viết riêng,
  in bảng cấp × bán/thuê × thước × (nhãn · số · lùi theo lý do), ô 1, ô 2, tỉ lệ, ô «có hạng ngoài ô 1» = 0, ghi `do-may-thu.md`;
  hai đối chứng đỏ (nhóm theo dự án, mỗi tin một phiếu). DB đích không phải `oneinvest_*` → thoát 2.

- [ ] **Step 1:** Viết hai tệp; chạy `do` trên M5 (soát qua giám sát, Mac mini không chạy suite dữ liệu thật) → ô 2 ≥ 50% ô 1.
- [ ] **Step 2:** Viết `ap-may-thu.md` với số chạy thử thật.
- [ ] **Step 3:** Commit `test(pipeline): CG11 thước bản chép máy thu và hồ sơ áp 147`.

## Thứ tự và song song

Task 1 → 2 → 3 → 4 → 5 → 7 nối tiếp (mỗi bước đọc kết quả bước trước). Task 6 độc lập, chạy bất kỳ lúc nào. Một task độc lập
duy nhất nên không dùng execute-parallel; cả vòng chạy tuần tự trong phiên.

Phục vụ eval: Task 1 → E4 · Task 2 → E1, E2, E3 · Task 3 → E5 · Task 4 → E6, E7 · Task 5 → E10 · Task 6 → E8 · Task 7 → E9.
