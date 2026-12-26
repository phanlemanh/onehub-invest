# DO2 đo Một Căn Nhà — kế hoạch thi công

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Mỗi đêm `do-hang-ngay.mjs --write` ghi bốn nhóm dòng `do2-*` (gắn đúng theo mức, tách nhầm, gộp nhầm, độ trễ ngừng
rao) có lát, rút mẫu soát tin–căn và thẻ cặp; `/ops/quality` hiện khối «Một Căn Nhà».

**Architecture:** Một tệp `pipeline/do-mot-can-nha.mjs` (hàm thuần + hàm đọc/ghi DB) do `pipeline/do-hang-ngay.mjs` gọi sau
DO1, trong cùng giao dịch và khoá 56083, bọc bằng SAVEPOINT để lỗi DO2 chỉ in `JOB WARN [do2]`. Số ghi `dq_check_results`; mẫu
soát ghi `eval_label_items` lát `do2-tin-can`; thẻ cặp ghi `review_queue`. App đọc qua loader mới
`app/src/lib/ops/quality-mot-can-nha.ts` và khối `components/ops/quality/mot-can-nha*.tsx`.

**Tech Stack:** Node .mjs + `pg` (pipeline), Next.js 16 + ReUI (app), `node:test`, `db/db-thu.sh` (DB dùng một lần).

**Spec:** `docs/superpowers/specs/2026-12-20-do-mot-can-nha-design.md` · hợp đồng `_acceptance/do-mot-can-nha/contract.md`
(đã duyệt 21/12) · `_acceptance/do-mot-can-nha/evals.yaml` E1–E16.

## Global Constraints

- Không migration; không sửa `scripts/cloud-sync.sh`; không ghi `sale_offer_records`, `field_assertions`, bảng danh bạ (luật 7).
- Ngưỡng nghi tách (Hỏi-1, người chọn 21/12): cùng `building_key`, cùng `kind`, cùng `bedrooms` (NULL = NULL), |Δ`area_m2`| ≤ 1,
  |Δ`price_vnd`| ≤ 0,03 × max, không cùng `unit_key` (cả hai khác NULL và bằng nhau thì loại). Một hằng `NGUONG_TACH = {m2: 1, gia: 0.03}`.
- Mẫu soát: ≤ 8 tin/ngày, căn ≤ 2, trục ≤ 3, toà phần còn lại; thứ tự `md5(offer_id || D)`; lát `do2-tin-can`; `stratum` = D.
- Thẻ cặp: ≤ 2 `do2-nghi-tach` + ≤ 2 `do2-nghi-gop` mỗi ngày; `item_id` = `gom:do2-<tuần ISO>:<offerA>|<offerB>` (A < B).
- Tồn đọng ngừng rao: tin sống `last_seen` cũ hơn 21 ngày (`NGUONG_TON_DONG_NGAY = 21`).
- Lát: chiều `thi_truong`, `phuong`, `du_an`, `toa` (+ `truc` cho mức truc, can); ô `chua-gan`; trần 30 ô + `khac` (dùng `phanRa`).
- Ngày = giờ VN (`ngayVn`), tuần = `tuanIso`/`tuanTruoc`; Wilson 95 % = `wilson` của `pipeline/lib/do-hang-ngay.mjs`.
- Chặn rò bằng `chanLo` + `gopOCam` của `pipeline/lib/do-hang-ngay.mjs`; không in SĐT, băm SĐT, tên người đăng, tên nguồn thật.
- Chữ UI tiếng Việt, ReUI (Frame, Badge/Alert variant, `gap-*`); chuỗi thông điệp ghim của từng eval (cột «Chiều đỏ» của E1–E15)
  phải xuất hiện đúng nguyên văn trong assert của test.
- Test chạm DB chỉ qua `bash _acceptance/do-mot-can-nha/rang/chay.sh <ca>` (DB dùng một lần) — không chạy trên :5433.

## Review Focus

1. Tin thiếu `area_m2` hay `price_vnd` (0/NULL) → không vào cặp nghi tách; test DO2-AC-5 thêm một tin `area_m2 = NULL` cùng toà.
2. Cùng cặp được rút lại ngày sau trong cùng tuần → `NOT EXISTS` theo `item_id`, không thẻ lặp (ca chạy lại của DO2-AC-4 thêm ngày D+1).
3. Nút «Không biết» (trạng thái khác `approved`/`rejected`) → không vào k/n (ca DO2-AC-5 thêm một thẻ `skipped`).
4. Tin rời chào có `retired_at` nhưng không có `last_seen` → bỏ khỏi p50/p90, vẫn đếm n riêng `thieu_moc` (ca DO2-AC-6).
5. Người lưu nhãn toà có dấu/khoảng trắng khác máy («Toà OP1» vs «op1») → khớp nhờ `chuanTen` (ca DO2-AC-3 đã có).

---

### Task 1: Mẫu soát tin–căn và gắn đúng theo mức (AC-1, AC-3)

**Files:**
- Create: `pipeline/do-mot-can-nha.mjs`
- Test: `pipeline/do-mot-can-nha.test.mjs` (ca `DO2-AC-1`, `DO2-AC-3`)
- Create: `_acceptance/do-mot-can-nha/rang/fixture.mjs` — hàm dựng tin + gắn bằng bảng gốc (`sale_offers`/`sale_offer_records`,
  `offer_building`, `offer_unit`, `buildings`, `registry_aliases`, `units`, `stg_zalo_posts`) dùng chung cho mọi ca.

**Interfaces:**
- Produces: `export const LAT_DO2 = "do2-tin-can"`; `export const TRAN_MAU = {can: 2, truc: 3, tong: 8}`;
  `export async function rutMau(client, ngay, {write, dotBien}) -> {them: number, the: {item_id, offer_id, muc}[]}`;
  `export function dungTheoMuc(nhap: {building, stack, floor}, nguoi: {building, stack, floor}, muc) -> boolean`;
  `export async function ganDung(client, ngay, {dotBien}) -> DqRow[]` (3 dòng, entity `can`/`truc`/`toa`);
  `DqRow = {check_name, entity, status, detail}`.

- [ ] **Step 1:** Viết ca `DO2-AC-1` theo E1 (3 can, 5 truc, 6 toa → 8 thẻ 2/3/3; chạy lại vẫn 8; DB rỗng → 0) với ghim
  `TRAN MUC`, `THE LAP`, `NHAP SAI KHUON`; ca `DO2-AC-3` theo E4 (toa 4/3, truc 3/2, can 2/1; mức không thẻ → skip `chua-soat`,
  không khoá `ti_le`) với ghim `TRONG LA DUNG`, `CHUA SOAT GHI 0`, `TOA KHONG CHUAN`.
- [ ] **Step 2:** `bash _acceptance/do-mot-can-nha/rang/chay.sh pipeline` → FAIL (module chưa có).
- [ ] **Step 3:** Viết `rutMau`: ứng viên từ `offer_registry_link` mức can/truc/toa join `sale_offers` (source S03, sống), tên toà
  qua `registry_buildings.building_name`, trục `stack_key` (phần sau dấu `:` cuối), tầng `unit_floor_location`; `ref_id` =
  `post_ids[1]` của `sale_offer_records`; bỏ tin đã có thẻ lát; chèn `ON CONFLICT DO NOTHING` với `seed` `do2-<D>`. `draft` đúng
  khuôn AC-1. `dungTheoMuc`: toa = `chuanTen` khớp; truc = (toà người ghi rỗng hoặc khớp) ∧ `chuanTruc` khớp, trục người rỗng mà máy
  có = sai; can = truc ∧ tầng khớp (`chuanTang`). `ganDung`: nhãn từ `eval_labels` (bản mới nhất mỗi item × field) của thẻ lát,
  gom theo tuần ISO của `stratum`; tuần này + tuần trước; `wilson`, `chenh`, `co_y_nghia` = hai khoảng Wilson không chồng nhau.
- [ ] **Step 4:** Chạy lại → PASS hai ca.
- [ ] **Step 5:** Commit `feat(pipeline): DO2 đo Một Căn Nhà (do-mot-can-nha) — mẫu soát và gắn đúng`.

### Task 2: Cặp nghi tách, nghi gộp và thẻ cặp (AC-4, AC-5)

**Files:** Modify `pipeline/do-mot-can-nha.mjs`; Test `pipeline/do-mot-can-nha.test.mjs` (ca `DO2-AC-4`, `DO2-AC-5`).

**Interfaces:**
- Consumes: `fixture.mjs` của Task 1.
- Produces: `export const NGUONG_TACH = {m2: 1, gia: 0.03}`; `export function cheChuThe(chu, entries) -> string` (che SĐT như
  `cheSdt` của `agent/src/enrich/gom-mu-s03/thuan.ts`, che URL thành `[URL]`, rồi `cheGiaTri` của
  `pipeline/lib/che-ten-nguon-gia-tri.mjs`); `export async function capNghiTach(client) -> {a, b, building_key, nguoi: "cung"|"khac"|"chua-ro"}[]`;
  `export async function capCungCan(client) -> {a, b, unit_key}[]`; `export async function dungTheCap(client, ngay, {write, dotBien}) -> {them}`;
  `export async function tachGop(client, ngay, {dotBien}) -> DqRow[]` (`do2-tach-nham`, `do2-gop-nham`, entity `tat-ca`).

- [ ] **Step 1:** Viết ca `DO2-AC-4` theo E5 (4 thẻ 2+2, mã `gom:do2-…`, chạy lại ngày D và D+1 → 0 thẻ mới, thẻ GT4 không đổi,
  băm ba bảng trước = sau) với ghim `TRAN THE`, `SDT TREN THE`, `LAN THE GT4`; ca `DO2-AC-5` theo E7 (cặp ví dụ đếm 1 ở
  `cung_nguoi`; ba phần cộng bằng tổng; k/n Wilson; GT4 chép kèm nguồn hoặc `null` + lý do; tin `area_m2 = NULL` và thẻ `skipped`
  của Review Focus 1, 3).
- [ ] **Step 2:** Chạy → FAIL.
- [ ] **Step 3:** SQL cặp lấy từ câu đã đo ở S1 (`offer_registry_link` ⋈ `sale_offers`, `building_key` không NULL, `area_m2 > 0`,
  `price_vnd > 0`, điều kiện `NGUONG_TACH`); `nguoi` theo `seller_phone_hash` (cả hai có và bằng → cung; một bên NULL → chua-ro).
  Rút thẻ: hai cặp đầu theo `md5(a||b||D)`, chưa có `item_id`; evidence `{tuan, phia, a, b}` với `BanTheEv` từ bài đầu của mỗi tin.
  k/n từ `review_queue` `item_id LIKE 'gom:do2-<tuần>:%'` theo `phia` (evidence), chỉ `approved` (Cùng căn) / `rejected` (Khác căn).
  GT4: dòng `gt4-gom-mu` entity `gop-nham` mới nhất của tuần → `{gt4: {k, n, nguon: "gt4-gom-mu:<tuần>"}}`, vắng → `{gt4: null, ly_do_gt4: "chua-co-dong-gt4"}`.
- [ ] **Step 4:** Chạy → PASS.
- [ ] **Step 5:** Commit `feat(pipeline): DO2 đo Một Căn Nhà (do-mot-can-nha) — tách, gộp nhầm`.

### Task 3: Độ trễ ngừng rao (AC-6)

**Files:** Modify `pipeline/do-mot-can-nha.mjs`; Test ca `DO2-AC-6`.

**Interfaces:** Produces `export const NGUONG_TON_DONG_NGAY = 21`; `export async function treNgungRao(client, ngay, {dotBien}) -> DqRow[]`
(một dòng mỗi nguồn S03, S05, S06; `detail.roi_chao {n, p50, p90, thieu_moc}`, `ton_dong {n, p50, p90}`, `luat_v6`).

- [ ] **Step 1:** Ca `DO2-AC-6` theo E8 + Review Focus 4; ghim `P50 0 KHI RONG`, `TON DONG SAI NGUONG`.
- [ ] **Step 2:** Chạy → FAIL. **Step 3:** rời chào = `sale_offer_records.retired_at` trong tuần ISO của D; p50/p90 bằng
  `percentile_cont` trên `retired_at − last_seen` (ngày); rỗng → `null`; `luat_v6` = `to_regproc('ghi_khong_thay_lai') IS NOT NULL`.
- [ ] **Step 4:** PASS. **Step 5:** Commit `… — độ trễ ngừng rao`.

### Task 4: Lát, chặn rò, nối vào bước đêm (AC-7, AC-9, AC-10)

**Files:** Modify `pipeline/do-mot-can-nha.mjs`, `pipeline/do-hang-ngay.mjs` (gọi DO2, `sqlXoaNgay` thêm `do2-*`, cờ `--thu`);
Create `_acceptance/do-mot-can-nha/rang/duong-do.sql`; Test ca `DO2-AC-7`, `DO2-AC-9`, `DO2-AC-10`.

**Interfaces:**
- Consumes: `rutMau`, `ganDung`, `dungTheCap`, `tachGop`, `treNgungRao`.
- Produces: `export function soatLat(detail) -> string | null` (tên phép soát lệch, vd `lat-lech`);
  `export async function doMotCanNha(client, ngay, {write, dotBien, cam}) -> DqRow[]` — gắn `lat` cho từng nhóm số bằng `phanRa`,
  soát tổng, `gopOCam` + `chanLo` (lỗi rò ném `Error("LO DO2: …")`), ghi khi `write`.
- `do-hang-ngay.mjs`: sau phần DO1 (trước khi ghi), `SAVEPOINT do2` → `doMotCanNha` → lỗi: `ROLLBACK TO SAVEPOINT do2`, in
  đúng một dòng `JOB WARN [do2] <message>`, mã thoát không đổi. `--thu` = chạy không ghi (như thiếu `--write`).

- [ ] **Step 1:** Ca `DO2-AC-7` (ma trận E9, 35 toà → 30 + `khac`), `DO2-AC-9` (E12), `DO2-AC-10` (E13: chuỗi 9 ngày, ngày D-4
  chưa soát → 4 và 9; tiêm lỗi; `--thu`; `git diff origin/main -- scripts/cloud-sync.sh` rỗng) với mọi ghim của ba eval
  (`lat-lech`, `LO DO2`, `SDT TREN THE`, `DO2 CHAN DO1`, …).
- [ ] **Step 2:** FAIL. **Step 3:** Cài; `duong-do.sql` theo mục «Đường đo» của hợp đồng (tham số không có; đọc mọi dòng `do2-*`).
- [ ] **Step 4:** Cả bộ `chay.sh pipeline` PASS. **Step 5:** Commit `… — lát, chặn rò, bước đêm`.

### Task 5: Màn soát và thẻ cặp phía app (AC-2, AC-4 UI)

**Files:** Modify `app/src/lib/labels-normalize.ts` (`O_THEO_LAT["do2-tin-can"] = ["building", "stack", "floor"]`,
`LAT_KHAI_O_CO_NHAP` thêm lát, `NHAN_THEO_LAT` nhãn «Toà», «Trục», «Tầng»; `nhapTuDraft` đọc mã cách đọc `gan-can` nếu chưa đọc);
`app/src/components/ops/review-card-gom.tsx` (`GomEvidence.phia` thêm `do2-nghi-tach` «Nghi tách — có thể cùng căn»,
`do2-nghi-gop` «Nghi gộp — có thể khác căn»; phía lạ hiện «Phía khác» thay mã thô); `app/src/lib/dq-checks.ts` (lọc thêm
`do2-%`); `app/src/lib/dq-labels.ts` (nhãn bốn `do2-*`). Test `app/tests/mot-can-nha-quality.test.tsx` ca `DO2-AC-2`, `DO2-AC-4-THE`.

- [ ] **Step 1:** Ca theo E2 (ghim `NHAP AN`, `O THUA`) và E6 (ghim `PHIA THO`). **Step 2:** `chay.sh app` → FAIL.
- [ ] **Step 3:** Sửa. **Step 4:** PASS + `cd app && npm run lint` sạch. **Step 5:** Commit `… — màn soát, thẻ cặp`.

### Task 6: Khối «Một Căn Nhà» trên /ops/quality (AC-8)

**Files:** Create `app/src/lib/ops/quality-mot-can-nha.ts` (`loadMotCanNha(q) -> MotCanNha | null`, đọc dòng `do2-*` của ngày
mới nhất); `app/src/components/ops/quality/mot-can-nha.tsx` (`MotCanNha`, `MotCanNhaSkeleton`) và `mot-can-nha-bang.tsx`
(bảng bốn hàng + bảng lát + bảng trục khi lát Toà); Modify `app/src/app/ops/quality/page.tsx` (khối dưới «Làm giàu», bọc
`RegionError what="số Một Căn Nhà"` + `Suspense`). Test ca `DO2-AC-8` trong `app/tests/mot-can-nha-quality.test.tsx`.

**Interfaces:** `MotCanNha = {ngay, tuanNay, ganDung: Record<"can"|"truc"|"toa", Hang>, tachNham: Hang, gopNham: Hang, tre: Record<string, Tre>, lat}`;
`Hang = {nay: {k, n, ti_le, thap, cao} | null, truoc: … | null, chenh: number|null, co_y_nghia: boolean, ly_do?: "chua-soat"}`.

- [ ] **Step 1:** Ca theo E10 (chữ «chưa soát», liên kết `/ops/labels?lat=do2-tin-can`, Alert «Luật ngừng rao chưa chạy», Empty có
  lệnh `node pipeline/do-hang-ngay.mjs --write`, bảng trục ở lát toa, «Thử lại», dq-checks không trả `do2-*`).
- [ ] **Step 2:** FAIL. **Step 3:** Dựng theo `reuse-plan.md` (Frame, Tabs, Table, Badge `secondary`/`info-light`, Alert `warning`,
  Skeleton, Empty); lát qua `?lat-do=` sẵn có. **Step 4:** PASS + lint. **Step 5:** Commit `… — khối Một Căn Nhà`.

### Task 7: Khứ hồi, dữ liệu thật, dữ liệu ui-check, tài liệu (AC-11, AC-12)

**Files:** Create `_acceptance/do-mot-can-nha/rang/khu-hoi.mts` (E15: fixture một tin mức truc → `doHangNgay --write` →
`ghiNhan` của `app/src/lib/labels-queries.ts` → `--write` → `loadMotCanNha`; ghim `NHAN KHONG TOI DO2`, `LOADER LECH KHOA`);
`rang/do-that.sh` (E14: chép DB máy thu vào `oneinvest_p4_do2_that`, từ chối đích sai dạng thoát 2, in số đếm, xoá khi xong);
`rang/dung-thu.mjs` (dựng `oneinvest_p4_do2` cho E3, E11, E16 bằng fixture + `do-hang-ngay.mjs --write` thật).
Modify `CONTEXT.md` (thuật ngữ «Tách nhầm», «Gộp nhầm», «Độ trễ ngừng rao» nếu chưa có), `docs/ROADMAP.md` §2, §4.

- [ ] **Step 1:** `chay.sh khu-hoi` → FAIL trước, PASS sau khi viết. **Step 2:** `bash -n rang/do-that.sh`; chạy thật ở S4 (khe phụ M5).
- [ ] **Step 3:** Commit `… — khứ hồi, dữ liệu thật, tài liệu`.
