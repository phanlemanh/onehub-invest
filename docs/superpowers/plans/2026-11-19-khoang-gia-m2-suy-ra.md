# Khoảng giá/m² và nhãn «Giá tốt · suy ra» (CG16) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Tin thiếu m² trên Ops hiện «Khoảng giá/m²» có nhãn «suy ra» dựng từ dải diện tích dự án × số phòng ngủ, và tin bán mang
«Giá tốt · suy ra» chỉ khi đầu đắt của khoảng đạt ngưỡng giá tốt của nhóm m² thật.

**Architecture:** Bước pipeline mới `pipeline/sql/425_khoang_gia_suy_ra.sql` chạy trong `xepHangGia` sau 421, 422, 423 (cùng giao
dịch, xoá trọn rồi chèn), ghi bảng mới chỉ ở máy thu `offer_inferred_price_range` và sổ `inferred_label_backtest`; không ghi
`offer_price_rank`, `project_area_band`, `area_m2`. App đọc bảng mới khi có (máy thu), bỏ qua lặng khi thiếu bảng (cloud), hợp tin bán
có nhãn suy ra vào bước đọc nhẹ của `/ops/deals`, và hiện khoảng ở danh sách, sheet, trang một căn.

**Tech Stack:** PostgreSQL (PostGIS :5433), Node .mjs (pipeline, `node:test`), Next.js 16 + TypeScript strict (app, test jsdom qua
`node --import tsx --test`), ReUI/shadcn.

**Spec:** `docs/superpowers/specs/2026-11-19-khoang-gia-m2-suy-ra-design.md` · hợp đồng `_acceptance/khoang-gia-m2-suy-ra/contract.md`
(đã duyệt Cổng Phạm vi, commit 3a1d8ad35, Mạnh nhận cả 7 khuyến nghị) · evals `_acceptance/khoang-gia-m2-suy-ra/evals.yaml`.

## Global Constraints

- Tên bước SQL là **425** — giám sát cấp số 19/11 (`423_project_source_baseline.sql` là của CG15; 424 giữ cho DA41). Không đặt tên 423, 424.
- **Số migration: 121** — giám sát cấp 19/11 từ sổ số (112, 115–117, 119, 120 đã có chủ; trống kế 122).
- Chỉ tin `kind = 'sale'` mang nhãn; tin `rent_lt` thiếu m² chỉ có khoảng (Hỏi-2 nền QĐ4 14/11).
- Tin vào bảng mới: tin bán mà 422 ghi `ly_do = 'thieu-gia'`, hoặc tin `rent_lt` không có m² thật; cộng: `property_type = 'apartment'`,
  `offer_project.status = 'mot_du_an'`, `bedrooms IS NOT NULL`, `price_vnd > 0`, có dòng `project_area_band(project_node_id, bedrooms)`.
  Tin có `area_m2 > 0` không bao giờ có dòng (Hỏi-6).
- Khoảng: `price_perm2_low = price_vnd / p90`, `price_perm2_high = price_vnd / p10`.
- Nhóm so: dòng `offer_price_rank` có `cap = 'du_an'`, `thuoc = 'gia-m2'`, `kind = 'sale'`, `nut = project_node_id::text`, cùng
  `property_type`, `pn_nhom = bedrooms`; lấy `n`, `trung_vi`, `p20`. Không có nhóm × PN thì `ly_do = 'nhom-pn-duoi-10'`, KHÔNG lùi về
  nhóm cả dự án (Hỏi-6).
- `dat_nguong` = `n >= 10 AND price_perm2_high <= p20 AND round((1 - price_perm2_high / trung_vi) * 100, 1) >= 5 AND price_perm2_low >=
  5000000 AND price_perm2_high <= 500000000` (ngưỡng CONTEXT.md «Căn giá tốt»; khoảng 5–500 tr/m² cả hai đầu — Hỏi-7).
  `ly_do` khi không đạt: `nhom-pn-duoi-10` · `ngoai-khoang` · `khoang-chua-dat`.
- `duoi_trung_vi_pct` = `round((1 - price_perm2_high / trung_vi) * 100, 1)` (đầu đắt); `can_xac_minh` = `duoi_trung_vi_pct > 35`.
- Công tắc (Hỏi-3): mỗi lượt một dòng `inferred_label_backtest`; mẫu = tin bán S03 căn hộ có m² thật, dòng `offer_price_rank` có
  `cap = 'du_an'`, `thuoc = 'gia-m2'`, `n >= 10`, `pn_nhom = bedrooms`, có dải; «gắn» = luật `dat_nguong` áp với `price_vnd / p10`;
  «đúng» = gắn và `nhan = 'gia-tot'`. `bat = (n_gan >= 30 AND n_dung::numeric / n_gan >= 0.90)`. `nhan = 'gia-tot-suy-ra'` khi
  `kind = 'sale' AND dat_nguong AND bat`; `dat_nguong AND NOT bat` → `ly_do = 'nhan-tat-kiem-nguoc'`.
- Bảng mới và bảng sổ KHÔNG vào `FILL` của `pipeline/sync-cloud.mjs`.
- Chữ UI: nhãn «Giá tốt · suy ra», ô «Khoảng giá/m²», hậu tố «· suy ra», câu tắt «Nhãn suy ra đang tắt: kiểm ngược x% < 90%» (x phẩy
  thập phân, `fmtPct`). Badge `reui/badge` `variant="success-outline"`, mặc định cỡ. Luật ReUI của AGENTS.md áp đủ.
- **Mọi bước áp lên DB máy thu (migration, lượt chấm ghi bảng mới) chờ chữ ký Cổng Bằng chứng và chạy sau khi PR gộp, từ `main`**, theo
  `_acceptance/khoang-gia-m2-suy-ra/ap-may-thu.md` (Task 8). Trong S3/S4 chỉ dùng DB của riêng lượt và DB thử chép.
- Không DDL, không ghi gì lên cloud (Supabase).

## Review Focus

- Lượt kiểm ngược ra đúng 90,0% hay mẫu đúng 30 tin: nhãn phải BẬT (≥, không >) — Task 3 ghim cả hai biên.
- Dải có `p10 = 0` hay `NULL` trên dữ liệu bẩn: không chia cho 0, tin không có dòng — Task 2 thêm ca dải hỏng.
- Một căn có hai tin, một tin có m² thật và một tin thiếu: danh sách mỗi căn một dòng, tin đại diện theo luật CG10 (thấy sau cùng);
  tin suy ra không được đẩy căn có hạng thật ra — Task 5 thêm ca hai tin.
- Tin thuê thiếu m² có dải mở ở trang một căn khi bảng hạng thuê có hạng giá tháng: khối chứng minh vẫn theo giá tháng, khoảng giá/m²
  chỉ là dòng phụ — Task 6.
- Lượt chấm đêm chạy trên DB đã áp 104–107 mà CHƯA áp migration 121: bước 425 bỏ lặng với một dòng log, các bước khác như cũ — Task 2.

---

## Thứ tự và độc lập

```
Task 1 (migration) ─┬─ Task 2 (425: khoảng, dat_nguong) ── Task 3 (kiểm ngược, công tắc) ─┬─ Task 4 (đo máy thu)
                    │                                                                     └─ Task 5 (app: dữ liệu) ── Task 6 (app: màn)
Task 7 (chữ, luật) — độc lập          Task 8 (hồ sơ áp máy thu) — sau Task 3, độc lập với 4–7
```

| Task | independent | Phục vụ |
|---|---|---|
| 1 | false (nền) | E1, E2, E3 |
| 2 | false (cần 1) | E1, E2, E13 |
| 3 | false (cần 2) | E3 |
| 4 | false (cần 3) | E4 |
| 5 | false (cần 3: fixture dựng bằng writer thật) | E5, E7 |
| 6 | false (cần 5) | E6, E8, E9, E10, E11 |
| 7 | **true** | E12 |
| 8 | **true** (sau 3, song song 4–7) | lời áp ở Cổng Bằng chứng |

---

### Task 1: Migration bảng khoảng suy ra và sổ kiểm ngược

**Files:**
- Create: `db/migrations/121_offer_inferred_price_range.sql`
- Test: `pipeline/scripts/khoang-gia-suy-ra.test.mjs` (tệp mới; thêm vào nửa nhẹ hơn của `pipeline/test-nua.json`)

**Interfaces:**
- Produces: bảng `offer_inferred_price_range(offer_id text PK, kind text NOT NULL, project_node_id bigint NOT NULL, bedrooms int NOT NULL,
  area_p10 numeric, area_p90 numeric, area_n int, price_perm2_low numeric, price_perm2_high numeric, pn_nhom int, n int, trung_vi numeric,
  p20 numeric, duoi_trung_vi_pct numeric, dat_nguong boolean NOT NULL, nhan text, can_xac_minh boolean NOT NULL DEFAULT false, ly_do text,
  run_id text NOT NULL, computed_at timestamptz NOT NULL DEFAULT now())`; bảng `inferred_label_backtest(run_id text PK, at timestamptz
  NOT NULL DEFAULT now(), n_mau int NOT NULL, n_gan int NOT NULL, n_dung int NOT NULL, do_dung_pct numeric, bat boolean NOT NULL)`.
  Header theo mẫu 106: «chỉ máy thu, không sync cloud, không chia giá khi chấm», lùi `DROP TABLE IF EXISTS …` hai bảng.

- [ ] **Step 1: Số migration 121** đã cấp (giám sát 19/11); kiểm `db/migrations/121_*` chưa có trên main trước khi tạo.
- [ ] **Step 2: Viết ca hỏng** `test("CG16-HT-1 migration 121 áp hai lần sạch, đủ cột, không đổi bảng cũ")`: áp 104, view 105 (`sqlView105`
  của `gia-tot-du-an-fixture.itest.mjs`), 106, 107, rồi 121 hai lần; assert `to_regclass` hai bảng, danh sách cột đúng như trên, và
  `information_schema.columns` của `offer_price_rank`, `project_area_band` không đổi so với trước khi áp 121.
- [ ] **Step 3:** `cd pipeline && bash ../db/db-thu.sh oneinvest_suite_cg16 --chay node --test --test-name-pattern="CG16-HT" scripts/khoang-gia-suy-ra.test.mjs` → FAIL (tệp migration chưa có).
- [ ] **Step 4:** Viết migration (`CREATE TABLE IF NOT EXISTS`, `COMMENT ON TABLE`). Chạy lại lệnh Step 3 → PASS.
- [ ] **Step 5:** `cd pipeline && node --test scripts/chia-nua.test.mjs` → PASS (tệp test mới đã vào một nửa). Commit `feat(db): bảng khoảng giá/m² suy ra và sổ kiểm ngược (CG16)`.

### Task 2: Bước 425 — khoảng giá/m², đạt ngưỡng, lý do

**Files:**
- Create: `pipeline/sql/425_khoang_gia_suy_ra.sql` (CTE `ung_vien`, `nhom`, `khoang`; tham số `$1 = run_id`, `$2 = bat boolean` — Task 3 thay `$2` bằng kết quả kiểm ngược)
- Modify: `pipeline/xep-hang-gia.mjs` (hằng `SQL_425`; dò `to_regclass('offer_inferred_price_range')`; `DELETE` trong cùng giao dịch sau các DELETE cũ; chạy sau 421/422/423 khi có view 105, bảng 106 và bảng 121; thêm khoá trả `khoangSuyRa: number | null`, `nhanSuyRa: number | null`; tuỳ chọn `sql425?: string`, `boDo121?: boolean` cho ca đột biến; log «chưa áp 121 — bỏ khoảng giá suy ra»)
- Create: `pipeline/scripts/khoang-gia-suy-ra-fixture.itest.mjs` (dựng 17 tin của E1 + nhóm m² thật đủ 10/9 căn, xuất `dungFixtureCg16(c)` trả map mã tin → kỳ vọng viết tay)
- Test: `pipeline/scripts/khoang-gia-suy-ra.test.mjs`

**Interfaces:**
- Consumes: bảng của Task 1; `xepHangGia(c, opts)` hiện có.
- Produces: `SQL_425` (export), `xepHangGia` trả thêm `{ khoangSuyRa, nhanSuyRa }`; `dungFixtureCg16(c): Promise<Map<string, KyVong>>`
  với `KyVong = { coDong: boolean, low?: number, high?: number, datNguong?: boolean, nhan?: string | null, lyDo?: string | null }`.

- [ ] **Step 1: Ca hỏng AC-1** `test("CG16-AC-1 ma trận 17 tin: có dòng, khoảng, dat_nguong, nhãn, lý do")` — gọi `xepHangGia(c, { savepoint: true })`
  (công tắc ép bật bằng mẫu kiểm ngược đủ ≥ 30 tin đúng trong fixture), mỗi tin một `assert.deepEqual` với kỳ vọng viết tay; tin
  `p20` đúng biên và 5,0% có nhãn; 4,9%, `p20 + 1`, nhóm 9 căn (`nhom-pn-duoi-10`), đầu rẻ 4,9 tr/m² và đầu đắt 501 tr/m²
  (`ngoai-khoang`) không nhãn; tin thuê có dòng, `nhan` NULL; tin có m² thật, nhà phố, `xung_dot`, thiếu PN, `thieu-phuong`,
  `chua-ro-loai`, phi lý, không dải, dải `p10 = 0` không có dòng.
- [ ] **Step 2: Năm ca đột biến AC-1** `test("CG16-AC-1 đột biến (a)…(e) đỏ")` — chạy `xepHangGia` với `sql425` là bản sao đã sửa chuỗi
  (điểm giữa thay p10 · so p20 bằng đầu rẻ · bỏ `area_m2` · bỏ `ly_do = 'thieu-gia'` · lùi nhóm cả dự án), mỗi đột biến assert hàm so
  ma trận ném lỗi có thông điệp chứa mã tin lệch và giá trị mong đợi.
- [ ] **Step 3: Ca hỏng AC-2** `test("CG16-AC-2 hạng không đổi")` — chấm với `boDo121`-ngược (bảng 121 bị DROP trong savepoint) rồi chấm có
  bảng; `md5(string_agg(… ORDER BY offer_id))` của `offer_price_rank` bỏ `run_id`, `computed_at` bằng nhau; `project_area_band` và
  `sale_offer_records.area_m2` bằng nhau; `n, trung_vi, p20` của từng dòng suy ra bằng nhóm viết tay; chấm lần hai cùng md5 bảng mới.
  Hai đột biến: 425 ghi `area_m2` (đỏ, nêu số dòng đổi), 422 đọc dải chia giá (đỏ, nêu md5 lệch).
- [ ] **Step 4:** chạy `bash _acceptance/khoang-gia-m2-suy-ra/probes/doc.sh AC-1` và `… AC-2` → FAIL.
- [ ] **Step 5:** Viết 425 và nối vào `xepHangGia`. Thêm ca Review Focus «chưa áp 121»: DB không có bảng 121 → `khoangSuyRa === null`,
  log đúng một dòng, `offer_price_rank` như cũ.
- [ ] **Step 6:** `doc.sh AC-1`, `doc.sh AC-2` → PASS; `cd pipeline && npm run test:a && npm run test:b` → PASS (CG9, CG10, CG15 xanh — E13).
- [ ] **Step 7:** Commit `feat(pipeline): bước 425 khoảng giá/m² suy ra (CG16)`.

### Task 3: Kiểm ngược mỗi lượt và công tắc nhãn

**Files:**
- Modify: `pipeline/sql/425_khoang_gia_suy_ra.sql` (thêm câu thứ hai `425` phần kiểm ngược — hoặc tệp `pipeline/sql/425a_kiem_nguoc_suy_ra.sql` nếu tách câu rõ hơn; ghi dòng sổ trước, đọc `bat` rồi chạy câu chèn với `$2 = bat`)
- Modify: `pipeline/xep-hang-gia.mjs` (thứ tự: kiểm ngược → `INSERT inferred_label_backtest` → `INSERT offer_inferred_price_range`; trả thêm `kiemNguoc: { nMau, nGan, nDung, doDungPct, bat } | null`; log một dòng «kiểm ngược suy ra: gắn x, đúng y (z%) — nhãn bật/tắt»)
- Test: `pipeline/scripts/khoang-gia-suy-ra.test.mjs`

**Interfaces:**
- Produces: `xepHangGia(...).kiemNguoc`; hằng `NGUONG_KIEM_NGUOC = 0.90`, `MAU_TOI_THIEU = 30` (export từ `xep-hang-gia.mjs`, app đọc lại số qua bảng sổ chứ không import).

- [ ] **Step 1: Ca hỏng AC-3** `test("CG16-AC-3 ba mẫu kiểm ngược")` — ba fixture mẫu (50 gắn/46 đúng · 100/89 · 29/29) cộng biên Review Focus
  (100/90 → bật; 30/30 → bật); mỗi mẫu assert dòng `inferred_label_backtest` (n_gan, n_dung, do_dung_pct, bat) và số dòng `nhan` khác NULL;
  mẫu tắt: mọi dòng `dat_nguong` có `ly_do = 'nhan-tat-kiem-nguoc'`, khoảng vẫn có. Đột biến so `>= 0.89` đỏ ở mẫu 89%, thông điệp nêu
  độ đúng và số nhãn lọt.
- [ ] **Step 2:** `doc.sh AC-3` → FAIL. **Step 3:** cài đặt. **Step 4:** `doc.sh AC-3`, `doc.sh AC-1`, `doc.sh AC-2` → PASS.
- [ ] **Step 5:** Commit `feat(pipeline): kiểm ngược nhãn suy ra mỗi lượt chấm, tự tắt dưới 90% (CG16)`.

### Task 4: Phép đo trên bản chép DB máy thu

**Files:**
- Create: `pipeline/scripts/khoang-gia-suy-ra-do.mjs` (đọc `DATABASE_URL`, thoát 2 nếu tên DB không phải `oneinvest_cg16_do_*`; áp 121; chấm hai lần — có và không có bảng 121 — bằng `xepHangGia`; SQL đếm độc lập viết riêng, KHÔNG import `SQL_425`; cờ `--doi-chung-diem-giua`)
- Đã có: `_acceptance/khoang-gia-m2-suy-ra/probes/do-may-thu.sh` (dựng/xoá DB thử qua `db/db-thu.sh`)
- Create: `_acceptance/khoang-gia-m2-suy-ra/do-may-thu.md` (S4 ghi số)

**Interfaces:**
- Consumes: `xepHangGia`, `SQL_420_DU_AN`; không dùng `SQL_425`.

- [ ] **Step 1:** Viết lệnh đếm độc lập «đạt ngưỡng trước công tắc» (CTE riêng từ `offer_price_rank` + `project_area_band` + `sale_offers` +
  `offer_project`) và so TỪNG MÃ với `offer_inferred_price_range.dat_nguong` của tin bán S03; in mã lệch; thoát 1 khi lệch.
- [ ] **Step 2:** Hai nhánh công tắc: `bat = true` → số `nhan` = số đạt ngưỡng; `bat = false` → 0; tính lại `bat` độc lập từ `n_gan`, `n_dung`;
  nhánh không xảy ra lượt này in «nhánh bat=<x> không chạy lượt này».
- [ ] **Step 3:** md5 `offer_price_rank` hai lượt bằng nhau; in số «Giá tốt» bán S03, dòng kiểm ngược, thời gian 425 so 422 (< 20%).
- [ ] **Step 4:** `bash _acceptance/khoang-gia-m2-suy-ra/probes/do-may-thu.sh` → thoát 0, số đạt ngưỡng S03 quanh 58 (19/11);
  `… --doi-chung-diem-giua` → thoát khác 0, in hai số. Chép đầu ra vào `do-may-thu.md`.
- [ ] **Step 5:** Commit `test(pipeline): đo khoảng giá suy ra trên bản chép máy thu (CG16)`.

### Task 5: App — dữ liệu: bước đọc nhẹ, loader, cloud

**Files:**
- Modify: `app/src/lib/deals.ts` — `tinNheSql({ cloud })`: khi `!cloud` thêm `UNION ALL` các tin `kind = 'sale'` từ `offer_inferred_price_range r`
  có `r.nhan = 'gia-tot-suy-ra'` (cột: `thuoc = 'gia-m2-suy-ra'`, `trung_vi = r.trung_vi`, `suspect = r.can_xac_minh`, `cap = 'du_an'`,
  `nut = r.project_node_id::text`, `hang_pct = NULL`, `discount_pct = r.duoi_trung_vi_pct`), cùng điều kiện 45 ngày, 5–50%, `$3` loại hình;
  thứ tự hiện có của `dealsNheSql` giữ nguyên (`hang_pct NULLS LAST` đẩy dòng suy ra sau căn có hạng). Hàm mới
  `khoangSuyRaCho(ids: string[]): Promise<Record<string, KhoangSuyRa>>` (thiếu bảng 42P01 → `{}`; lỗi khác ném), `trangThaiSuyRa(): Promise<TrangThaiSuyRa | null>` đọc dòng sổ mới nhất; gắn vào `getDealsTrang`, `getDeal` như `ganMatBang`.
- Modify: `app/src/lib/deals-chi-tiet.ts` — type `KhoangSuyRa = { low: number; high: number; areaP10: number; areaP90: number; areaN: number; pnNhom: number | null; n: number | null; trungVi: number | null; duoiPct: number | null; nhan: string | null; lyDo: string | null }`, `TrangThaiSuyRa = { bat: boolean; doDungPct: number | null; nGan: number; at: string }`; `DealChiTiet.khoangSuyRa?: KhoangSuyRa | null`; `NHAN_HANG["gia-tot-suy-ra"] = "Giá tốt · suy ra"`.
- Test: `app/tests/khoang-gia-m2-suy-ra.test.tsx` (DB riêng của tệp dựng từ `db/migrations`, chấm bằng `xepHangGia` thật của pipeline — không chèn tay vào bảng mới); `pipeline/sync-cloud.test.mjs` (thêm assert FILL)

**Interfaces:**
- Consumes: bảng Task 1 do Task 2–3 ghi.
- Produces: `khoangSuyRaCho`, `trangThaiSuyRa`, `DealRow.khoangSuyRa`, `TrangThai` cho Task 6.

- [ ] **Step 1: Ca hỏng AC-5 (dữ liệu)** `test("CG16-AC-5 danh sách theo trang cỡ 15 qua ranh giới")` — 40 căn (27 có hạng thật, 8 suy ra có
  nhãn, 3 suy ra không nhãn, 2 m² thật sau ngưỡng, thêm một căn hai tin: một m² thật có hạng, một thiếu m² có nhãn); ma trận tab × lọc
  (không lọc, phường, dự án): số tab, tập mã, hợp các trang = tab, giao rỗng, số trang = ⌈N/15⌉, dòng suy ra nằm sau căn có hạng cuối.
  Đột biến: bỏ phép hợp · cắt trang trước khi nối dòng suy ra · xếp theo đầu rẻ — mỗi cái đỏ, thông điệp nêu trang và mã.
- [ ] **Step 2: Ca hỏng AC-7** `test("CG16-AC-7 cloud, bảng rỗng, nhãn tắt, lỗi khác")` — lược đồ cloud không bảng: `getDealsTrang`, `getDeal` chạy,
  không `khoangSuyRa`; bảng rỗng như cloud; dòng sổ `bat = false, 87` → `trangThaiSuyRa` trả đúng; lỗi `40001` khi đọc bảng mới ném lên;
  `FILL` không chứa hai bảng mới (ở `pipeline/sync-cloud.test.mjs`, tên ca `CG16-AC-7 FILL`). Đột biến nuốt mọi lỗi đỏ.
- [ ] **Step 3:** `bash _acceptance/khoang-gia-m2-suy-ra/probes/doc.sh AC-5`, `… AC-7` → FAIL. **Step 4:** cài đặt.
- [ ] **Step 5:** `doc.sh AC-5`, `doc.sh AC-7` → PASS; `cd app && npm test -- tests/can-cung-tieu-chi*.test.tsx tests/deals-loc-xep-hang*.test.tsx` → PASS (CG3, CG17 xanh).
- [ ] **Step 6:** Commit `feat(ops): tin «Giá tốt · suy ra» vào danh sách Căn giá tốt (CG16)`.

### Task 6: App — màn: nhãn, ô khoảng, khối chứng minh, nhãn tắt

**Files:**
- Modify: `app/src/app/ops/deals/deals-cells.tsx` — `DealHangNhom`: badge `success-outline` cho `gia-tot-suy-ra`; `DiscountBar`: dòng phụ
  «Thước dự án × n PN …» cho dòng suy ra; ô giá/m² (nơi bảng đang in giá/m²) in `chuKhoangGiaM2(k)` khi có `khoangSuyRa`, không thì như cũ.
- Modify: `app/src/lib/deals-chi-tiet.ts` — `chuKhoangGiaM2(k: KhoangSuyRa): string` («45–60 tr/m² · suy ra»; dưới một triệu dùng «nghìn/m²»);
  `chuDaiSuyRa(k): string` («≈ 68–92 m² · suy ra · dự án × 2 PN, 40 căn»); `cauSuyRa(k): string` («Kể cả khi căn rộng nhất trong dải,
  giá/m² vẫn trong 20% thấp nhất của dự án»); `chuNhanTat(t: TrangThaiSuyRa): string`.
- Modify: `app/src/components/ops/deal-body.tsx` — khối «Vì sao giá tốt»: dòng «Khoảng giá/m²», dải, thước dự án, «Mức giảm ở đầu đắt»; tin
  thuê: chỉ dòng khoảng dưới khối giá tháng; nhãn tắt: `reui/alert` với `chuNhanTat`; tin có m² thật không đổi một byte HTML.
- Modify: `app/src/app/ops/deals/page.tsx` — chữ định nghĩa trang thêm một câu về «Giá tốt · suy ra» khớp CONTEXT.md.
- Test: `app/tests/khoang-gia-m2-suy-ra.test.tsx`

- [ ] **Step 1: Ca hỏng AC-6** `test("CG16-AC-6 bốn tin trên trang một căn và sheet")` — bán có nhãn, bán không đạt, thuê có dải, bán m² thật; assert
  chữ khối đủ năm ý / có-không badge; tin m² thật: HTML khối bằng bản chụp viết tay trước sửa. Đột biến hiện mức ở đầu rẻ đỏ.
- [ ] **Step 2: Ca hỏng AC-8** `test("CG16-AC-8 ST-khoang-gia-*")` — bảy trạng thái của bảng trạng thái thiết kế, mỗi cái một ca HTML: đúng chữ,
  `data-variant`/class của badge (success-outline vs success-light), `Skeleton` lúc tải, «Thử lại» khi lỗi; đối chứng m² thật không có «suy ra».
- [ ] **Step 3:** `doc.sh AC-6`, `doc.sh AC-8` → FAIL. **Step 4:** cài đặt (luật ReUI: `gap-*`, `text-xs` tối thiểu, không `transition-all`).
- [ ] **Step 5:** `doc.sh AC-5..AC-8` → PASS; `cd app && npx tsc --noEmit && npm run lint` (E10) → sạch;
  `node "$(node ~/.claude/plugins/marketplaces/acceptance-gate-kit/feature-loop/scripts/resolve-plugin.mjs --plugin acceptance-gate --require scripts/design-floor-s4.mjs)/scripts/design-floor-s4.mjs" --root .` (E11) → 0;
  tự kiểm ReUI (`.agents/skills/reui/SKILL.md` self-check) trên tệp đã đổi, sửa hết.
- [ ] **Step 6:** Commit `feat(ops): khoảng giá/m² và nhãn suy ra trên màn Căn giá tốt (CG16)`.
- [ ] **Step 7 (S4 chuẩn bị E8):** giám sát dựng dev :3461 trỏ DB thử giữ lại có bảng 121 đã chấm — ghi lệnh dựng vào `do-may-thu.md`.

### Task 7: Chữ và luật — CONTEXT.md, ROADMAP §3 mục 50, GC3

**Files:**
- Modify: `CONTEXT.md` — hai mục «Khoảng giá/m²» (code `price_perm2_low/high`, slug: không có, định nghĩa: giá ÷ dải dự án × PN, chỉ tin
  thiếu m², tin có m² thật vẫn một giá/m²; `_Avoid_`: «giá/m² ước», «giá/m² trung bình») và «Giá tốt · suy ra» (code `gia-tot-suy-ra`,
  định nghĩa: đầu đắt của khoảng đạt ngưỡng Căn giá tốt của nhóm dự án × PN dựng từ m² thật, tự tắt khi kiểm ngược < 90%;
  `_Avoid_`: «có thể rẻ», «giá tốt ước»); sửa mục «Giá/m²» trỏ sang «Khoảng giá/m²» cho tin thiếu m².
- Modify: `docs/ROADMAP.md` §3 mục 50 — thêm đoạn «Sửa 19/11 (CG16)»: nhãn «Giá tốt · suy ra» là ngoại lệ có tên của câu «không dùng
  để chia giá khi chấm giá tốt»; dải vẫn không vào thước, hạng phần trăm, `area_m2`; Invest đi theo GC3. Cập nhật §2 as-built, §4 trạng thái.
- KHÔNG sửa `docs/plan/lo-trinh.json` (tệp «không chạm» của mọi dãy, lời giám sát 19/11). Gửi giám sát danh sách đổi để gom vào PR tài liệu:
  hàng GC3 — `cau_giao` thay «không có giá/m²» bằng «hiện Khoảng giá/m² có nhãn suy ra»; `ghi_chu` thêm phần Invest và đồng bộ dải
  chuyển từ CG16 (Hỏi-1, Mạnh duyệt 19/11). Trước S4 nhận main có PR ấy để E12 đọc được GC3 mới.
- ROADMAP: chỉ thêm đoạn vào mục 50 có sẵn; nếu cần mục §3 MỚI thì dùng số 58 và báo giám sát.
- Test: không có test máy; E12 (judgment) đọc bốn tệp.

- [ ] **Step 1:** Sửa CONTEXT.md, ROADMAP; gửi giám sát dòng đổi GC3. **Step 2:** `cd app && npm run test:lint-rules` → PASS.
- [ ] **Step 3:** Tự soát bốn câu hỏi của E12 trên chính các tệp; sửa đến khi bốn ý «có». Commit `docs: Khoảng giá/m², Giá tốt · suy ra; mục 50 và GC3 (CG16)`.

### Task 8: Hồ sơ áp lên DB máy thu (chỉ viết, không áp)

**Files:**
- Create: `_acceptance/khoang-gia-m2-suy-ra/ap-may-thu.md` theo khuôn `_acceptance/gia-tot-cap-du-an/ap-may-thu.md`, đủ năm thứ:
  1. Lệnh áp: kiểm trước `offer_project`, `project_area_band`, `offer_price_rank` có; áp `121` hai lần (lần hai phải sạch); `cd ~/dev/onehub-invest/pipeline && node xep-hang-gia.mjs`.
  2. Số chạy thử: trỏ `do-may-thu.md` (số đạt ngưỡng, `bat`, md5, thời gian).
  3. Sao lưu trước: `pg_dump -Fc -t offer_price_rank -t project_area_band` ra `research-local/` kèm băm.
  4. Cách lùi: `DROP TABLE IF EXISTS offer_inferred_price_range, inferred_label_backtest;` — bước chấm tự bỏ 425 khi thiếu bảng.
  5. Lệnh kiểm sau: SQL đếm `dat_nguong`, `nhan`, dòng sổ mới nhất; so số chạy thử, lệch thì DỪNG và báo, không tự sửa.
- Ghi đầu tệp: **áp chỉ sau chữ ký Cổng Bằng chứng, sau khi PR gộp, từ `main`; cloud không đổi.**

- [ ] **Step 1:** Viết tệp. **Step 2:** Chạy thử phần «lệnh kiểm sau» trên DB thử của Task 4 (chỉ đọc) để chắc câu chạy. Commit `docs(acceptance): hồ sơ áp CG16 lên máy thu`.
