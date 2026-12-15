# HT64 sync không kẹt vì dải — kế hoạch thi công

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Bước dải ghi sổ `ops_audit` mỗi lượt, rào tụt của sync tin sổ ấy cho `offer_area_band`, luật chặn có vùng đệm 2 điểm và bỏ vế cả loại (Hỏi-1 = B).

**Architecture:** Một hàm thuần `phanChan` thay cho phép phán ô chặn lúc chạy (giữ `oChan` nguyên nghĩa luật A cho ca GC2 cũ). `ghiDai` đọc dòng `dtsr:dai` mới nhất làm trạng thái lượt trước và ghi dòng mới trong cùng giao dịch. `sync-cloud.mjs` khai `SHRINK_AUDIT.offer_area_band = "dtsr:dai"` với sai lệch 10 %, chỉ dòng mới nhất, và tách hàm chặn xoá tăng dần để miễn cùng điều kiện.

**Tech Stack:** Node ESM `.mjs`, `node:test`, PostgreSQL (cụm dùng một lần `db/db-thu.sh`, bản chép `dien-tich-suy-ra-db.sh`).

**Spec:** `docs/superpowers/specs/2026-12-11-sync-khong-ket-vi-dai-design.md` + `_acceptance/sync-khong-ket-vi-dai/contract.md` (đã duyệt 11/12: Hỏi-1 = B, Hỏi-2 = 2 điểm) + `evals.yaml`.

## Global Constraints

- Không migration, không DDL cloud, không đổi cấu hình máy; `ops_audit` có sẵn (018/091), không lên cloud.
- Ngưỡng 80 %, mốc 30 tin thử, nhóm ≥ 5, dải p10–p90 giữ nguyên (OOS-1).
- Vùng đệm h = 0,02 (2 điểm); luật đang chạy = `"B"`; sai lệch sổ 0,9; cửa sổ sổ = `SHRINK_AUDIT_HOURS` (24 giờ) có sẵn.
- Bảng khác giữ `SHRINK_MIN` 0,5 và cách so `remaining === local` cũ (AC-9; ma trận AC-10 cũ không đổi).
- Mac mini chỉ chạy test thuần gọi đích danh (`ht64_ham`, `ht64_sync`); mọi lệnh chạm DB (`ht64_db`, `ht64_man`, `gc2_*`) chạy trên M5 hay dưới khoá s4.
- `detail` của dòng sổ chỉ mang số đếm và mã ô — không tên nguồn thật, không chữ bài.

## Review Focus

1. Hai dòng sổ trong cửa sổ, dòng cũ khớp, dòng mới không khớp → phải dừng (Task 3, ca (8) của E2).
2. Lượt `--write` không đổi dòng nào vẫn phải ghi sổ (giữ trạng thái vùng đệm) — Task 2, ca HT64-AC-1/khong-doi.
3. Dòng sổ cũ mang ô đã chặn theo luật cũ (`caLoai`) khi luật đổi sang B: ô ấy chỉ còn giữ khi tự nó < 82 %, không giữ vì «cả loại» — Task 1, ca HT64-AC-4/doi-luat.
4. Lượt ghi lỗi giữa chừng (khoá advisory bận, hết 60 s) → không có dòng sổ nào, sync dùng dòng trước (Task 2, ca HT64-AC-1/rollback).
5. `kiemPhat` phải phán theo luật đang chạy cùng vùng đệm, không theo A, nếu không E5 (`--kiem-phat`) đỏ oan ở ô thuê · trục 1 tin (Task 2).

## Điểm lấy main

HT64 gộp sau HT50 (cùng chạm `pipeline/sync-cloud.mjs` với DA13 và HT50). Lấy main bằng merge **chỉ khi GS gọi**, dự kiến hai lần:
(1) sau khi HT50 vào main, trước lượt chấm S4 — vùng chạm: quanh `shrinkVerdict` (dòng ~146–175), câu tải sổ (~1188–1196), chặn xoá tăng dần (~1326–1333);
(2) nếu main đổi tiếp trước khi gộp, theo lời GS và luật «gate CI trên merge ref». Xung đột chỉ ở PRODUCT-MAP/LO-TRINH thì vẽ lại; xung đột ở tệp mã thì báo GS.

---

### Task 1: Hàm phán ô chặn có luật và vùng đệm

`independent: true` · phục vụ E4, E6 · verify: `node --test pipeline/lib/dien-tich-suy-ra-chan.test.mjs` (`ht64_ham`)

**Files:**
- Modify: `pipeline/lib/dien-tich-suy-ra.mjs` (cạnh `oChan`, dòng ~26–52)
- Create: `pipeline/lib/dien-tich-suy-ra-chan.test.mjs`

**Interfaces — Produces:**
- `export const LUAT = Object.freeze({ A: "A", B: "B", C: "C" })`, `export const LUAT_DANG_CHAY = "B"`, `export const VUNG_DEM = 0.02`
- `export const LY_DO_CHAN = Object.freeze({ duoi: "duoi-nguong", dem: "vung-dem", caLoai: "ca-loai" })`
- `export function phanChan(bang, { luat = LUAT_DANG_CHAY, truoc = [], h = VUNG_DEM, nguong = NGUONG.trung, toiThieuMuc = NGUONG.toiThieuMuc } = {}) → [{ o, trung, n, ly_do }]`
  - `truoc`: mảng `{ o }` hoặc chuỗi `kind:muc` (từ `detail.chan` lượt trước).
  - Ô ≥ `toiThieuMuc` tin thử: tỉ lệ < `nguong` → `duoi-nguong`; ô có trong `truoc` và `nguong ≤ tỉ lệ < nguong + h` → `vung-dem`.
  - `A`: thêm vế cả loại y như `oChan`; `C`: cả loại tính trên MỌI tin thử của loại (kể cả ô đã chặn) < `nguong` → mọi mức chưa chặn của loại, lý do `ca-loai`; `B`: không vế cả loại.
  - Ô < `toiThieuMuc` tin thử không phán riêng (giữ như hôm nay).
- `export function oNho(bang, { toiThieuMuc }) → ["kind:muc"]` — ô không phán được, cho dòng log AC-7.
- `oChan` GIỮ NGUYÊN (nghĩa luật A, ca `GC2-AC-6/o-chan` của `pipeline/scripts/dien-tich-suy-ra-db.test.mjs` không đổi).

- [ ] **Step 1: Viết test đỏ** — `HT64-AC-6/ma-tran`: bảng 11/12 (rent_lt truc 0/2, toa 149/192, phan_khu 174/216; sale truc 411/456, toa 971/1137, phan_khu 500/570) → A `{rent_lt:truc, rent_lt:toa, rent_lt:phan_khu}`, B `{rent_lt:toa}`, C `{rent_lt:truc, rent_lt:toa, rent_lt:phan_khu}`; đổi truc thành 2/2 → A, B `{rent_lt:toa}`, C ba ô thuê (325/410). `HT64-AC-4/chuoi`: một ô n = 1000, trúng 792, 806, 798, 809, 815, 821 qua sáu lượt, `truoc` = kết quả lượt liền trước → đếm số lần đổi trạng thái: h 0,01 → 1 (lượt 5); 0,02 → 1 (lượt 6), lượt 2, 4, 5 `ly_do = "vung-dem"`; 0,03 → 0; h 0 → 3 (lượt 2, 3, 4). `HT64-AC-4/hang`: `assert.equal(VUNG_DEM, 0.02)`, `assert.equal(LUAT_DANG_CHAY, "B")`. `HT64-AC-4/doi-luat`: `truoc` có `rent_lt:phan_khu` (từ cả loại cũ), luật B, phân khu 82,5 % → không chặn; 81 % → `vung-dem`.
- [ ] **Step 2:** chạy verify → FAIL «phanChan is not a function».
- [ ] **Step 3:** viết `phanChan`, `oNho`, các hằng.
- [ ] **Step 4:** chạy verify → PASS; chạy thêm `node --test pipeline/scripts/dien-tich-suy-ra-db.test.mjs` → ca GC2-AC-6/o-chan vẫn xanh.
- [ ] **Step 5:** commit `feat(pipeline): HT64 phán ô chặn theo luật và vùng đệm`.

### Task 2: Bước dải ghi sổ, đọc sổ, phán theo luật đang chạy

`independent: false` (cần Task 1) · phục vụ E1, E5, E7, E11 · verify: `bash db/db-thu.sh oneinvest_suite_ht64 --chay-trong node --test --test-concurrency=1 pipeline/tests/dien-tich-suy-ra-so.itest.mjs pipeline/tests/dien-tich-suy-ra.itest.mjs` (`ht64_db`, chạy trên M5)

**Files:**
- Modify: `pipeline/lib/dien-tich-suy-ra.mjs` (`ghiDai` ~79–135, `kiemPhat` ~178–188, `buocDienTichSuyRa` ~238–249)
- Create: `pipeline/tests/dien-tich-suy-ra-so.itest.mjs`

**Interfaces:**
- Consumes: `phanChan`, `oNho`, `LUAT_DANG_CHAY`, `VUNG_DEM` (Task 1).
- Produces:
  - `export const HANH_DONG_SO = "dtsr:dai"`
  - `export async function docSoDai(client) → { at, detail } | null` — dòng `ops_audit` mới nhất `action = 'dtsr:dai'`; bảng vắng → `null`.
  - `ghiDai(...)` trả thêm `{ remaining, luat, h, nho }`; mỗi ô `chan` có `ly_do`. Khi `write`: luôn mở giao dịch (kể cả không đổi dòng nào), sau rút/chèn đếm `SELECT count(*) FROM offer_area_band` trong cùng giao dịch, rồi `INSERT INTO ops_audit (actor, action, env, detail) VALUES ('machine:dien-tich-suy-ra', 'dtsr:dai', 'local', $1)` với `detail = { remaining, chan, bang, luat, h, nho, run_id }`. Không `write` → không ghi sổ. `chan` truyền tay và `khongChan` giữ nguyên lối thử; `truoc` lấy từ `docSoDai` khi không truyền.
  - `kiemPhat` phán bằng `phanChan` với `truoc` từ sổ, chỉ xét ô ≥ `toiThieuMuc` tin thử.
  - Dòng log `buocDienTichSuyRa`: `dien-tich-suy-ra: luật B, vùng đệm 2 điểm; <ô kind:muc lý do trúng/thử; …|không ô nào bị chặn>; ô chưa đủ mẫu: <…|không>; còn N dòng offer_area_band`.

- [ ] **Step 1: Viết test đỏ** trong `dien-tich-suy-ra-so.itest.mjs` (cấy tin S03 qua đường ghi thật như ca GC2-AC-1 của `dien-tich-suy-ra.itest.mjs`): `HT64-AC-1/mot-dong` (một dòng mới, `remaining` = `count(*)` đọc bằng câu độc lập sau commit, `detail.chan[*].ly_do` thuộc ba giá trị, `detail.luat = "B"`); `HT64-AC-1/kho` (không `write` → 0 dòng); `HT64-AC-1/khong-doi` (write lần hai không đổi dải → vẫn thêm đúng một dòng); `HT64-AC-1/rollback` (giữ khoá advisory ở phiên khác → ghiDai ném, 0 dòng mới); `HT64-AC-7/*` (log bắt được có tên luật, ô, lý do, trúng/thử, «còn N dòng offer_area_band», N = count view; không ô chặn → «không ô nào bị chặn»); `HT64-AC-4/dau-cuoi` (E11: lượt một ô dưới 80 % → sổ có ô; đổi mẫu cho ô lên 80–82 % → lượt hai ô vẫn chặn `vung-dem`, view không có dải của ô; lượt ba ≥ 82 % → ô phát; chiều đỏ: xoá dòng sổ lượt một trước lượt hai → ô phát).
- [ ] **Step 2:** nhờ M5 chạy verify → FAIL ở các ca HT64.
- [ ] **Step 3:** viết `docSoDai`, sửa `ghiDai`, `kiemPhat`, `buocDienTichSuyRa`.
- [ ] **Step 4:** M5 chạy verify → PASS cả ca HT64 lẫn ca GC2 cũ (E9b).
- [ ] **Step 5:** commit `feat(pipeline): HT64 bước dải ghi sổ dtsr:dai và giữ vùng đệm`.

### Task 3: Rào tụt và chặn xoá của sync tin sổ dải

`independent: true` (chỉ cần tên `"dtsr:dai"`) · phục vụ E2, E3, E9, E10 · verify: `node --test pipeline/sync-cloud-dai.test.mjs pipeline/sync-cloud.test.mjs` (`ht64_sync`)

**Files:**
- Modify: `pipeline/sync-cloud.mjs` (~146–175, ~1188–1196, ~1326–1333)
- Modify: `pipeline/sync-cloud-dai.test.mjs` (thêm ca HT64-AC-2/*, HT64-AC-3/*)
- Modify: `pipeline/tests/dien-tich-suy-ra-so.itest.mjs` (ca `HT64-AC-2/dau-cuoi`, E10)

**Interfaces — Produces:**
- `SHRINK_AUDIT = { offer_area_band: "dtsr:dai" }`; `export const SHRINK_AUDIT_LECH = { "dtsr:dai": 0.9 }`.
- `shrinkVerdict({ table, local, cloud, audits, now, auditMap = SHRINK_AUDIT, lech = SHRINK_AUDIT_LECH })`: action có trong `lech` → chỉ xét dòng có `at` lớn nhất của action ấy, trong cửa sổ, đạt khi `local ≥ lech × remaining`; reason khi đạt nêu `dtsr:dai`, `at` và `remaining` của dòng đã dùng. Action không có trong `lech` → y như cũ (`some`, so bằng).
- `export async function docSoCo(local) → rows` — tách nguyên câu tải sổ ở ~1190–1195 (giữ `to_regclass`), thân lượt gọi lại hàm này.
- `export function chanXoaTangDan({ bangSo, so, audits, now }) ` — tách vòng ~1327–1333; bảng có trong `SHRINK_AUDIT` mà `shrinkVerdict({ table, local: nSo - xoa + them, cloud: nSo, audits, now })` đạt thì đi tiếp, còn lại ném `PhaseError("shrink", "xoá <t>: … không tráo …")` như cũ.

- [ ] **Step 1: Viết test đỏ** — `HT64-AC-2/ma-tran` tám ca của E2 (cloud 2.948: (1) local 460 sổ 2 giờ remaining 460 → ok; (2) 450 → ok; (3) 400 → dừng «local tụt offer_area_band»; (4) sổ 25 giờ → dừng; (5) không sổ → dừng; (6) sổ `dtsr:dai` với bảng `sale_offers` tụt → dừng; (7) local 1.600 không sổ → ok; (8) cũ 20 giờ remaining 460 + mới 1 giờ remaining 2.948, local 420 → dừng). `HT64-AC-3/*` ba ca E3 trên `chanXoaTangDan`. `HT64-AC-2/dau-cuoi` (E10) trong itest: hai lượt `ghiDai` thật rồi `docSoCo` + `shrinkVerdict` → ok; xoá dòng sổ lượt hai → dừng.
- [ ] **Step 2:** chạy verify → FAIL.
- [ ] **Step 3:** sửa `sync-cloud.mjs` như Interfaces; ca `SD3 SHRINK_AUDIT thôi khai sellers` và ma trận AC-10 không sửa.
- [ ] **Step 4:** chạy verify → PASS (E9 trọn tệp `sync-cloud.test.mjs`).
- [ ] **Step 5:** commit `fix(sync): HT64 rào tụt tin sổ dải của offer_area_band`.

### Task 4: Lệnh đếm tin trên màn và chế độ bản chép

`independent: false` (chạy cuối, cần Task 2 để số «có dải» đúng luật B) · phục vụ E5, E8 · verify: `bash pipeline/scripts/dien-tich-suy-ra-db.sh dem-man` (`ht64_man`, M5) và `bash pipeline/scripts/dien-tich-suy-ra-db.sh thu-nguoc` (`gc2_thu_nguoc`, M5)

**Files:**
- Modify: `pipeline/lib/dien-tich-suy-ra.mjs` — `export async function demMan(client, { boDai = false } = {}) → { coSo, coDai }`
- Modify: `pipeline/scripts/dien-tich-suy-ra.mjs` — cờ `--dem-man` (in `thuê dài hạn S03 trên danh sách công khai: có số X · có dải Y · tổng X+Y`), `--bo-dai` chỉ cho chiều đỏ
- Modify: `pipeline/scripts/dien-tich-suy-ra-db.sh` — chế độ `dem-man`; `pipeline/scripts/dien-tich-suy-ra-db.test.mjs` nếu ca kiểm danh sách chế độ
- Test thuần: thêm ca `HT64-AC-8/cau-dem` vào `pipeline/scripts/dien-tich-suy-ra-db.test.mjs`: câu đếm chứa đủ vế VISIBLE (giá thuê ≥ 500 nghìn và < 500 triệu, `last_seen` 30 ngày, `area_id` có, `property_type` có và khác unknown, loại S02/S08, `o.area_m2 > 0 OR EXISTS offer_area_band`) — so từng vế với chuỗi trong `app/src/lib/offers-public.ts`.

`demMan` đếm `kind = 'rent_lt' AND source = 'S03'` theo vế VISIBLE; `coSo` = `area_m2 > 0`, `coDai` = không có số mà có dòng `offer_area_band`; `boDai` bỏ vế dải → `coDai = 0`. Chế độ `dem-man` của `.sh`: chép, áp 154, `--write`, `--dem-man` (in số), rồi chiều đỏ: `--write --khong-chan`, `--dem-man` phải có Y > 0 (thoát 1 nếu 0), `--dem-man --bo-dai` phải ra Y = 0 (thoát 1 nếu khác).

- [ ] **Step 1:** test đỏ `HT64-AC-8/cau-dem` → FAIL.
- [ ] **Step 2:** viết `demMan`, cờ CLI, chế độ `.sh`.
- [ ] **Step 3:** `node --test pipeline/scripts/dien-tich-suy-ra-db.test.mjs` → PASS; `bash -n pipeline/scripts/dien-tich-suy-ra-db.sh`.
- [ ] **Step 4:** M5 chạy `dem-man` và `thu-nguoc` → exit 0; ghi số «có số», «có dải» vào hồ sơ áp làm số chạy thử.
- [ ] **Step 5:** commit `feat(pipeline): HT64 lệnh đếm tin thuê trên danh sách công khai`.

### Task 5: Hồ sơ áp

`independent: false` (cần số của Task 4) · phục vụ AC-8 và chữ ký Cổng Bằng chứng · verify: đọc lại đủ năm mục

**Files:** Create `_acceptance/sync-khong-ket-vi-dai/ho-so-ap.md`

Năm mục:
1. **Lệnh áp** — áp là gộp PR vào main; launchd chạy mã từ checkout chính, lượt nạp S03 kế (15 phút) chạy `buocDienTichSuyRa` với luật B. Muốn áp ngay: `cd ~/dev/onehub-invest/pipeline && node scripts/dien-tich-suy-ra.mjs --write` (từ main, trên DB máy thu).
2. **Số chạy thử** — từ Task 4 trên bản chép: «có số» X, «có dải» Y (11/12 đo 714 + khoảng 1.700); ô bị chặn sau luật B kèm lý do.
3. **Sao lưu trước** — `pg_dump` dạng `COPY` các dòng `field_assertions` có `rule_id` `dtsr-%` và các dòng `ops_audit` `dtsr:dai` ra `~/.local/share/onehub/sao-luu/ht64-<giờ>.sql`; ghi số dòng.
4. **Cách lùi** — revert PR trên main; lượt nạp kế tự ghi lại dải theo luật A (không cần khôi phục tay). Cần ngay: chạy lệnh ghi dải từ main đã revert. Sync sau đó co bảng cloud: rào đi theo dòng sổ của lượt lùi.
5. **Lệnh kiểm sau** — `node pipeline/scripts/dien-tich-suy-ra.mjs --dem-man` (khớp số chạy thử ± 10 %), `--kiem-phat` (thoát 0), một dòng `dtsr:dai` mới trong `ops_audit`, và dòng «sync xong» kế tiếp trong `cloud-sync.log` không dừng ở `offer_area_band`.

Phần chạm cloud: không DDL, không ghi tay. Lượt sync định kỳ (đã chạy 15 phút một lần) chép khoảng 1.700 dòng `offer_area_band` mới lên bảng cloud đã có; cổng Invest đọc chúng, số tin thuê trên màn đổi 714 → khoảng 2.414. Hồ sơ ghi rõ để Mạnh xác nhận ở Cổng 1.5: chữ ký Hỏi-1 = B có phủ lượt sync này hay cần lời riêng.

- [ ] **Step 1:** viết `ho-so-ap.md` với số thật của Task 4.
- [ ] **Step 2:** commit `docs(acceptance): HT64 hồ sơ áp`.

---

Thứ tự chạy: Task 1 → Task 2 → Task 3 (song song được với 1–2) → Task 4 → Task 5. Lệnh chạm DB (verify Task 2, 3-itest, 4) gom thành một lần nhờ M5 sau Task 3 để không chiếm máy nhiều lượt.
