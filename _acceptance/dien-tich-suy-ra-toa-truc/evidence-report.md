---
schema_version: 2
feature_slug: dien-tich-suy-ra-toa-truc
verdict: PASS
failed_evals: []
verified_by: M5.chấm-2 (phiên chấm trên máy M5, làn tay theo phán của GS; soát bằng tác tử context sạch)
enforcement_mode: strict
bypass_used: false
verified_commit: 9c12b6c19ef882ac4cd0aa5340e78587620b43ae
human_signoff: Mạnh 2026-12-05
---

# Evidence — dien-tich-suy-ra-toa-truc (GC2), vòng 5 (S4-r5)

Chấm tại `7a5cb6e964b87eff964ddea0c3f81f0623aedd91` trên M5, 2026-12-04 12:45Z–22:56Z. Mọi eval máy đạt. Verdict để
PENDING-JUDGMENT vì: hồ sơ T3; ba phán của GS (d-26, d-30, d-31) chưa có lời Mạnh; soát còn hai mục vừa ở AC-6 và một lỗ
`paths` lớn. Bảng dưới là kết quả máy; Mạnh quyết ở Cổng Bằng chứng.

| Eval | AC | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script (gc2_test) | PASS |
| E2 | AC-2 | script (gc2_test) | PASS |
| E3 | AC-3 | script (gc2_khong_doi) | PASS |
| E4 | AC-4 | script (gc2_test) | PASS |
| E5 | AC-5 | script (gc2_test) | PASS |
| E6 | AC-6 | script (gc2_thu_nguoc) | PASS |
| E7 | AC-7 | script (gc2_test) | PASS |
| E8 | AC-8 | script (gc2_test) | PASS |
| E9 | AC-9 | script (gc2_vocab) | PASS |
| E10 | AC-3 | test (suite pipeline_that) | PASS |

## Vòng 6 (chấm bù sau lấy main, 06/12)

Mã chấm `faab21f9db2e5c5ad3513a4f31aa29a04ad60262`: nhánh lấy main `7180644e2` (GS gọi 06/12) cộng commit vẽ lại bản đồ. Mã của hàng
không đổi. `git diff --name-only 0ca22acc faab21f9` ngoài `_acceptance/` có 50 tệp; soát theo `paths` từng eval: chỉ
`pipeline/mappings.yaml` trúng, thuộc `paths` của E9 và E10. E1–E8 không có tệp nào trong `paths` đổi, nên mang sang kết quả lượt
ghim `repin-20261206T074249Z-77394` (mã thoát 0 trong `evals_exit`). Chạy lại E9, E10 trên M5, worktree `ghim-gc2` ở đúng
`faab21f9`, mỗi lệnh một dòng run-log ghi lúc chạy; chữ ký người không đổi.

- E9 (`…E9-20261206T114241Z-r6`): 16/16.
- E10 lượt r6 (`…E10-20261206T114251Z-r6`) vượt trần 67′ của kịch bản khi M5 tải khoảng 7, có app_ui và DB lượt chạy cùng: 36/37
  đạt, một ca bị huỷ khi dừng, không ca nào hỏng. Dòng này giữ nguyên trong run-log.
- GS đồng ý chạy lại riêng E10, trần 90′, có `git fetch origin main` trước lượt. Lượt r6b (`…E10-20261206T130153Z-r6b`):
  13:01:53Z → 13:52:48Z, 3.055 giây, 37/37 đạt, 0 hỏng, 0 huỷ.

Log E9 ở `evidence/cham-bu-0612/E9.log`, đã quét tên nguồn: 0 chỗ trúng. Log `pipeline_that` của E10 ở lại M5 (`~/gc2-e10b/`), không
đưa vào evidence (luật GS 06/12).

## Evidence

- eval: E1
  run_id: dien-tich-suy-ra-toa-truc-E1-20261204
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.gc2_test
  verified_at: 2026-12-04T22:55:55Z
  output: |
    gc2_test chạy hai lần, cùng commit: 19:13:52Z (11 giây) và 22:55:46Z (9 giây) — cả hai tests 12 · pass 12 · fail 0.
    Ca GC2-AC-1/muc-va-dai: toà 7 mẫu, trục 5 mẫu, trục 4 lên toà, toà 4 lên phân khu; chiều đỏ mẫu chỉ đúng mức.

- eval: E2
  run_id: dien-tich-suy-ra-toa-truc-E2-20261204
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.gc2_test
  verified_at: 2026-12-04T22:55:55Z
  output: |
    cùng lượt gc2_test: GC2-AC-2/loai-tru — năm lớp không có dải, mỗi lớp bỏ lý do thì có; mẫu không lấy danh mục hay nguồn khác.

- eval: E3
  run_id: dien-tich-suy-ra-toa-truc-E3-20261204
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.gc2_khong_doi
  verified_at: 2026-12-04T19:16:15Z
  output: |
    131 giây trên bản chép DB máy thu. Chiều đỏ --thu-pha đỏ đúng (area_m2 và ít nhất một bảng thước lệch): LỆCH
    project_area_band, offer_inferred_price_range, sale_offers.area_m2/price_perm2, sale_offer_records.

- eval: E4
  run_id: dien-tich-suy-ra-toa-truc-E4-20261204
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.gc2_test
  verified_at: 2026-12-04T22:55:55Z
  output: |
    cùng lượt gc2_test: GC2-AC-4/vong-doi — lượt lặp 0/0; dải đổi, tin có số, rời gắn, tin nghỉ → rút có lý do; ≤ 1 sống mỗi post.

- eval: E5
  run_id: dien-tich-suy-ra-toa-truc-E5-20261204
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.gc2_test
  verified_at: 2026-12-04T22:55:55Z
  output: |
    cùng lượt gc2_test: GC2-AC-5/trigger — value_low chỉ cho living_area inferred e1_rule, số dương, ≤ value; áp lại 154 không lỗi; lùi được.

- eval: E6
  run_id: dien-tich-suy-ra-toa-truc-E6-20261204
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.gc2_thu_nguoc
  verified_at: 2026-12-04T19:17:56Z
  output: |
    101 giây trên bản chép DB máy thu: «đạt ngưỡng» · «mọi ô đang phát đạt ngưỡng» · «dữ liệu này không có ô dưới ngưỡng —
    chiều đỏ chặn ô không áp dụng (test thuần oChan giữ chiều đỏ)». Ca GC2-AC-6/chan-that (gc2_test) giữ chiều đỏ trên DB thử.

- eval: E7
  run_id: dien-tich-suy-ra-toa-truc-E7-20261204
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.gc2_test
  verified_at: 2026-12-04T22:55:55Z
  output: |
    cùng lượt gc2_test: GC2-AC-7/danh-muc — trung vị danh mục ngoài dải → một thẻ; chạy lại vẫn một; trong dải hay < 3 căn → không.

- eval: E8
  run_id: dien-tich-suy-ra-toa-truc-E8-20261204
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.gc2_test
  verified_at: 2026-12-04T22:55:55Z
  output: |
    cùng lượt gc2_test: GC2-AC-8/luot-nap — bước ghi một dòng số đếm; lỗi chỉ JOB WARN, không ném, phát biểu cũ còn.

- eval: E9
  run_id: dien-tich-suy-ra-toa-truc-E9-20261206T114241Z-r6
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.gc2_vocab
  verified_at: 2026-12-06T11:42:51Z
  output: |
    vòng 6 ở faab21f9 (log evidence/cham-bu-0612/E9.log): tests 16 · pass 16 · fail 0.

- eval: E10
  run_id: dien-tich-suy-ra-toa-truc-E10-20261206T130153Z-r6b
  exit_code: 0
  baseline: n-a
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-12-06T13:52:48Z
  output: |
    vòng 6 ở faab21f9, lượt chạy lại trên M5 (trần 90′): 3055 giây, tests 37 · pass 37 · fail 0 · cancelled 0.

### Lệnh suite (hồi quy)

| Suite | Kết quả | Giây |
|---|---|---|
| agent | 432 ca, 431 pass, 0 fail — mã 0 | 357 |
| app | mã 0 (lint 0 lỗi, 5 cảnh báo) | 20 |
| app_ui | 1400 ca, 1386 pass, 0 fail — mã 0 | 683 |
| pipeline_a | 496 ca, 475 pass, 0 fail — mã 0 | 328 |
| pipeline_b | 923 ca, 921 pass, 0 fail — mã 0 | 152 |
| pipeline_that | 37/37 (lượt chạy lại) | 3914 |
| ui_lint_rules | 165/165 — mã 0 | 0 |
| portal_static | ĐẠT — mã 0 | 1 |

### Hạ tầng (không tính vòng)

Lượt đầu 13:18Z–13:25Z: pipeline_that, E1, E3, E6 đỏ cùng lúc do container DB sập giữa lượt (pipeline_that 10/33). Ghi «hạ
tầng», chạy lại một lần như trên; mọi lần chạy lại xanh.

## Known limits

- Diện tích tin môi giới lẫn thông thuỷ và tim tường (lệch khoảng 8–10 %); dải kế thừa độ lệch này.
- Không lọc theo số WC.
- Độ chính xác của tin lùi lên phân khu chưa đo (xem mục Ngoài hợp đồng thứ ba).
- Đối chiếu danh mục dùng Unit của S16.
- Số đếm trên bản chép trôi theo ngày chép; số trong ap.md phải đo lại lúc áp.
- Thẻ bị từ chối mở lại ở lượt sau (lib:227, AC-7).
- Trước khi 154 áp trên DB máy thu, bước lượt nạp chỉ in JOB WARN.
- AC yếu: AC-3 (chiều đỏ E3 ghi thẳng area_m2, không qua đường sửa thật); AC-6 (dữ liệu thật chỉ cho chiều xanh — chiều đỏ
  chỉ có ở DB thử).
- Baseline A/B không đo (làn tay).

## Ngoài hợp đồng

1. **Lỗ `paths` của evals.yaml** — khuyến nghị: nâng phạm vi, sửa ngay (chỉ sửa `paths`, không đổi lệnh, ngưỡng, expected).
   Tệp các eval chạy tới mà `paths` chưa khai:
   - E1, E2, E4, E5, E7, E8: `db/db-thu.sh`, `ci-db-init.mjs`, `lib/ghep-tin-*-ghi.mjs`, migration 113, 114, 117, 131, 138,
     154 và `lui-154`, `pipeline/transform-zalo.mjs`. E1 khai thừa `scripts/dien-tich-suy-ra.mjs`.
   - E2, E5, E6: `pipeline/lib/dien-tich-suy-ra.mjs`.
   - E3: `pipeline/scripts/dien-tich-suy-ra.mjs`, migration 154, `xep-hang-gia.mjs` và sql 420–425, deal-plausibility,
     vocab.generated.
   - E9: `vocab.mjs`, vocab-core, `CONTEXT.md`, `data-api` vocab.generated.ts.
   - E10: `suite-neu-doi.mjs`, `ci-bo-qua.json`, `pipeline/package.json`, `chay-that.mjs`.
   Để nguyên thì: re-pin và vòng delta sau không biết eval nào phải chạy lại khi các tệp trên đổi.
2. **`dien-tich-suy-ra-db.sh:57` nuốt thoát 1 của `--thu-nguoc`** (AC-6; theo phán lối A ở d-26, chưa có lời Mạnh). Để
   nguyên thì: một lượt thử ngược dưới ngưỡng vẫn cho E6 thoát 0, nên E6 không đỏ khi một ô rơi dưới 80 % trên dữ liệu thật.
3. **Thử ngược không đo tin bị lùi lên phân khu** (`pipeline/lib/dien-tich-suy-ra.mjs:31-49`, `:178-186`; AC-6). Để nguyên
   thì: dải phát cho tin lùi (thuê · toà → phân khu, khoảng 496 tin) không có số độ chính xác nào chống lưng.
4. Thấp: `lib:83-111` so khác trước khoá advisory (AC-4); `lib:72` khoá so không gồm n/nhóm (AC-1); migration `154:34`
   trigger chỉ BEFORE INSERT; `ap.md` đòi `--thu-nguoc` thoát 0.

### Treo — phán của GS chưa có lời Mạnh (nguyên văn sổ quyết định)

- d-20261202T112043Z-26: «AC-6 thêm một vế (phán của GS 02/12, lối A — chờ Mạnh phê ở Cổng Bằng chứng): mỗi lượt chỉ phát
  dải ở ô loại × mức mà thử ngược của chính lượt đạt ngưỡng 80 % (ngưỡng Hỏi-1 giữ nguyên); ô dưới ngưỡng lùi lên mức kế còn
  đủ mẫu (thuê toà → phân khu), hết mức thì không phát; lượt in danh sách ô bị chặn kèm số; E6 đo thêm «mọi ô đang phát đều
  ≥ 80 %» có chiều đỏ ghi không chặn.»
- d-20261202T174341Z-30: «Đối chiếu danh mục (AC-7) đọc giá trị căn từ view chung v_unit_thuoc_tinh (113) thay vì tự chọn
  phát biểu — phán của GS 03/12, chờ Mạnh phê ở Cổng Bằng chứng. Đây là đổi số: số thẻ dự kiến 25 trong ap.md đo theo cách
  cũ, đo lại trên bản chép M5 và cập nhật ap.md trước vòng 5.»
- d-20261203T022056Z-31: «Thêm layer: backend-effect vào E1 và E3 — phán của GS 03/12, chờ Mạnh phê ở Cổng Bằng chứng.
  Lệnh, ngưỡng, expected, lời tiêu chí giữ nguyên.»

## Analyst

Baseline khong do: làn tay theo phán GS (không Workflow); không dựng cây diffBase. Tầng A: soát không thấy lộ.
evals.yaml không sửa ở vòng này (theo phán GS).

## Variance

Không có eval ngẫu nhiên. gc2_test chạy hai lần cùng commit, 12/12 cả hai lần.

## Iterations

- r1–r4: xem decisions.jsonl (S4-r1 … S4-r4).
- r5 (7a5cb6e96): mọi eval máy đạt; PENDING-JUDGMENT chờ Cổng Bằng chứng (T3, d-26/d-30/d-31, Ngoài hợp đồng 1–3).
- r6 (faab21f9, sau lấy main): E9 16/16; E10 lượt đầu vượt trần kịch bản, lượt chạy lại 37/37; E1–E8 mang sang lượt ghim 06/12 vì diff không chạm paths.

### Re-pin lần 1 — 2026-12-06, do hoá cũ do gộp main 961c68c2 (năm tệp từ vựng, mappings, transform-zalo)
run_id: repin-20261206T074249Z-77394
sha: 0ca22accddc3d8292e4fa3ea6ead1e4300b391bc · suites: 8 lệnh exit 0 · evals: 10/10 eval máy đạt kỳ vọng

### Re-pin lần 2 — 2026-12-06, do hoá cũ do lấy main lần hai (pipeline/mappings.yaml trong paths E9, E10); chạy trên M5, khởi theo lời GS 06/12
run_id: repin-20261206T135859Z-24545
sha: faab21f9db2e5c5ad3513a4f31aa29a04ad60262 · suites: 8 lệnh exit 0 · evals: 10/10 eval máy đạt kỳ vọng

### Re-pin lần 3 — 2026-12-06, do hoá cũ do TS1 #717 đổi pipeline/mappings.yaml và vocab.generated.* (paths E9, E10); ghim ở đầu PR #723 sửa tờ áp, chạy trên M5 theo lời GS 06/12
run_id: repin-20261206T184617Z-96749
sha: 9c12b6c19ef882ac4cd0aa5340e78587620b43ae · suites: 8 lệnh exit 0 · evals: 10/10 eval máy đạt kỳ vọng
