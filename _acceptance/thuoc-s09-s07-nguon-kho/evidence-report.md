---
schema_version: 2
feature_slug: thuoc-s09-s07-nguon-kho
verdict: PASS
failed_evals: []
reason:
verified_by: phiên M5.MSA (8 suite trên M5, cây sạch, tuần tự) + lượt nk_db trên Mac mini (máy thu, khoá s4, theo lệnh giám sát đợt) + soát mã và phân loại ngữ cảnh mới (tác tử riêng)
enforcement_mode: strict
bypass_used: false
verified_commit: afae5ed734e437bd05bf7524461e762367ac715e
human_signoff: Mạnh 2026-12-05
---

# Evidence Report: thuoc-s09-s07-nguon-kho

Round 2. Mười một eval xanh ở 9936d1250 (đã gộp nhánh chính, có dòng gcq1 làm E11 đỏ ở vòng 1). E1–E7 cùng một lệnh `nk_db`
chạy trên Mac mini: DB `oneinvest` của M5 chưa áp migration 140 nên lượt `nk_db` trên M5 dừng ở «áp migration 140» và KHÔNG
tính (`evidence/r3/m5/thoi-gian-ma-thoat.md`). E8–E11 là bốn suite chạy trên M5. Thư mục bằng chứng tên `r3` theo cách giám sát
đợt đánh số lượt chạy; sổ chạy tính đây là vòng 2.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | test | PASS |
| E6 | AC-6 | test | PASS |
| E7 | AC-7 | test | PASS |
| E8 | AC-7 | test | PASS |
| E9 | AC-7 | test | PASS |
| E10 | AC-7 | test | PASS |
| E11 | AC-7 | test | PASS |

## Evidence

Lệnh chung của E1–E7 (Mac mini, sha 9936d1250, worktree cây sạch): `export DBV_PG_SERVER=postgres://oneinvest:oneinvest@127.0.0.1:5433;
bash db/db-thu.sh oneinvest_suite_nk --chay node --test --test-concurrency=1 scripts/so-nguon-kho.test.mjs scripts/check-freshness.test.mjs
scripts/freshness-parity.test.mjs` — một lượt, `# bắt đầu 2026-12-04T18:00:28Z`, `# kết thúc 2026-12-04T18:00:50Z exit 0`, tests 129 ·
pass 129 · fail 0 · skipped 0 (log: `evidence/r3/mac-mini/nk_db.txt`; giờ do `date -u` ghi trong lượt). Lượt này do P4 chạy khi giữ
khoá s4, theo lệnh giám sát đợt; người chấm đối chiếu từng dòng ca trong log với `expected` của evals.yaml.

- eval: E1
  run_id: macmini-thuoc-s09-s07-nguon-kho-nk_db-r2
  exit_code: 0
  baseline: red
  verifier: config:executors.test.nk_db
  verified_at: 2026-12-04T18:00:50Z
  output: |
    ✔ NK5-AC-1 S09 stg_tables thêm stg_s09_danh_ba, áp lần hai không đổi ô nào, mã khác giữ nguyên
    ✔ chiều đỏ NK5-AC-1: bỏ điều kiện chưa có bảng thì áp hai lần lặp
    (log: evidence/r3/mac-mini/nk_db.txt)

- eval: E2
  run_id: macmini-thuoc-s09-s07-nguon-kho-nk_db-r2
  exit_code: 0
  baseline: red
  verifier: config:executors.test.nk_db
  verified_at: 2026-12-04T18:00:50Z
  output: |
    ✔ NK5-AC-2 S09/vn tuổi 103 fresh sau 149, 428 stale trước 149 — CLI và app
    (log: evidence/r3/mac-mini/nk_db.txt)

- eval: E3
  run_id: macmini-thuoc-s09-s07-nguon-kho-nk_db-r2
  exit_code: 0
  baseline: red
  verifier: config:executors.test.nk_db
  verified_at: 2026-12-04T18:00:50Z
  output: |
    ✔ NK5-AC-3 source_ids cộng nguồn bản thu của chính bảng nạp, giữ id cũ, không lặp, mã khác không đổi
    ✔ NK5-AC-3 nguồn có ở bảng nạp của hai mã không được cộng, NOTICE chỉ nêu mã
    ✔ chiều đỏ NK5-AC-3: bỏ lọc stg_tables thì ca gọi S16 và số đếm
    ✔ chiều đỏ NK5-AC-3: bỏ chặn dùng chung thì ca gọi hai mã
    (log: evidence/r3/mac-mini/nk_db.txt)

- eval: E4
  run_id: macmini-thuoc-s09-s07-nguon-kho-nk_db-r2
  exit_code: 0
  baseline: red
  verifier: config:executors.test.nk_db
  verified_at: 2026-12-04T18:00:50Z
  output: |
    ✔ NK5-AC-4 149 chỉ có chuỗi trong danh sách cho phép
    ✔ chiều đỏ NK5-AC-4: cấy chuỗi lạ thì ca gọi tên chuỗi
    ✔ NK5-AC-4 toàn văn 149 (kể cả chú thích) không chứa giá trị nào của sổ
    ✔ chiều đỏ NK5-AC-4: chú thích mang một giá trị sổ thì ca gọi số dòng, không in giá trị
    (log: evidence/r3/mac-mini/nk_db.txt)

- eval: E5
  run_id: macmini-thuoc-s09-s07-nguon-kho-nk_db-r2
  exit_code: 0
  baseline: red
  verifier: config:executors.test.nk_db
  verified_at: 2026-12-04T18:00:50Z
  output: |
    ✔ NK5-AC-5 S07 active nhịp 48: 47 giờ fresh, 49 giờ stale kèm dòng CLI, trước 149 không có hàng — CLI và app
    (log: evidence/r3/mac-mini/nk_db.txt)

- eval: E6
  run_id: macmini-thuoc-s09-s07-nguon-kho-nk_db-r2
  exit_code: 0
  baseline: red
  verifier: config:executors.test.nk_db
  verified_at: 2026-12-04T18:00:50Z
  output: |
    ✔ NK5-AC-6 S07 paused hay active giữ nguyên trạng thái, lý do, nhịp
    ✔ NK5-AC-6 lược đồ không có source_registry: 149 không lỗi, không tạo bảng
    (log: evidence/r3/mac-mini/nk_db.txt)

- eval: E7
  run_id: macmini-thuoc-s09-s07-nguon-kho-nk_db-r2
  exit_code: 0
  baseline: red
  verifier: config:executors.test.nk_db
  verified_at: 2026-12-04T18:00:50Z
  output: |
    ✔ NK5-AC-7 dữ liệu thật: sổ chép áp 149 khớp đo độc lập trên bản thu thật, public không bị ghi
    ✔ chiều đỏ NK5-AC-7: bản 149 ghi nhầm vào public thì ca gọi «sổ public bị ghi»
    ✔ chiều đỏ NK5-AC-7: bản 149 không đưa S07 vào thu thì ca gọi S07
    0 dòng «NK5-AC-7: DB không có bản thu S09»
    (log: evidence/r3/mac-mini/nk_db.txt)

- eval: E8
  run_id: m5-thuoc-s09-s07-nguon-kho-pipeline_a-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.suite.pipeline_a
  verified_at: 2026-12-04T10:04:36Z
  output: |
    ℹ tests 495 · pass 474 · fail 0 · skipped 21
    __EXIT=0 (dòng tổng kết: evidence/r3/m5/suite-tong-ket.txt mục 04-executors_suite_pipeline_a; giờ, mã thoát: evidence/r3/m5/thoi-gian-ma-thoat.md)

- eval: E9
  run_id: m5-thuoc-s09-s07-nguon-kho-pipeline_b-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.suite.pipeline_b
  verified_at: 2026-12-04T10:06:42Z
  output: |
    ℹ tests 962 · pass 960 · fail 0 · skipped 2
    __EXIT=0 (dòng tổng kết: evidence/r3/m5/suite-tong-ket.txt mục 05-executors_suite_pipeline_b; giờ, mã thoát: evidence/r3/m5/thoi-gian-ma-thoat.md)

- eval: E10
  run_id: m5-thuoc-s09-s07-nguon-kho-pipeline_that-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-12-04T10:45:05Z
  output: |
    ℹ tests 37 · pass 37 · fail 0 · skipped 0 (một ca chỉ-máy-thu ON22-AC-10 bị bộ chạy loại khỏi danh sách trên M5)
    __EXIT=0 (dòng tổng kết: evidence/r3/m5/suite-tong-ket.txt mục 06-executors_suite_pipeline_that; giờ, mã thoát: evidence/r3/m5/thoi-gian-ma-thoat.md)

- eval: E11
  run_id: m5-thuoc-s09-s07-nguon-kho-app_ui-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.suite.app_ui
  verified_at: 2026-12-04T09:59:07Z
  output: |
    ℹ tests 1406 · pass 1392 · fail 0 · skipped 14
    __EXIT=0 (dòng tổng kết: evidence/r3/m5/suite-tong-ket.txt mục 03-executors_suite_app_ui; giờ, mã thoát: evidence/r3/m5/thoi-gian-ma-thoat.md)

Suite không gắn eval ở cùng lượt M5 (thoát 0): agent 432 · 431 đạt · 1 bỏ qua; app (tsc + lint, 0 lỗi, 5 cảnh báo); ui_lint_rules 165/165;
portal_static ĐẠT.

## Known limits

Ba mục mức thấp trong hợp đồng do soát mã vòng 2 chỉ ra (chi tiết `review-findings.md` mục «Trong hợp đồng»); phân loại ngữ cảnh mới xếp
chúng là giới hạn đã biết, không phải lỗi làm AC xanh sai:
- NK5-AC-7 bỏ qua lặng phần so S07 khi DB lượt không có bản thu S07, và phần «S09 trước áp» khi bảng item S09 không có bản thu. Ở lượt
  này cả hai phần CÓ chạy: DB máy thu có bản thu S07 (2026-11-11 tới 2026-12-03) và S09 item (2026-11-13) từ trước 18:00Z — đọc chỉ-đọc
  trên DB máy thu lúc 18:02Z.
- Quét AC-4 phần (a) chỉ quét chuỗi nháy đơn; chuỗi nháy đô-la trong 149 lọt qua. 149 hiện tại không có chuỗi nào như vậy mang giá trị sổ.
- Ca đỏ «bỏ lọc stg_tables» của AC-3 đỏ vì lý do khác tên ca (mọi nguồn thành dùng chung); ca chính vẫn bắt bẫy qua phép đếm «thừa».
- pipeline_that trên M5 bỏ một ca chỉ-máy-thu (ON22-AC-10), ngoài vùng NK5.

## Ngoài hợp đồng

Năm mục của vòng 1 vẫn mở, chờ người quyết ở Cổng 2 (`review-findings.md`). Soát mã vòng 2 thêm hai biến thể của chính hai mục ấy
(source_ids không đặt lại về trước 149; bảng mong đợi tự điều theo sổ), ghi gộp vào mục cũ.

## Analyst

Không đo A/B trên baseline ở vòng này; vòng 1 ghi mọi eval feature đỏ trên baseline. Chiều đỏ chạy trong cùng lượt `nk_db`: AC-1, AC-3,
AC-4, AC-7 có ca «chiều đỏ» xanh (cấy lỗi thì ca gọi đúng tên).

## Variance

none — mỗi eval một lượt tính ở vòng 2.

## Iterations

Round 1: E9, E11 đỏ ở 4c8a3edf8 vì môi trường (E9: tệp `du-an-tren-tin-s03.test.mjs` treo, giám sát đợt dừng; E11: nhánh thiếu dòng
gcq1 của nhánh chính). Giám sát đợt tính là một vòng: REJECT vì môi trường, không vì NK5.
Round 2: xanh ở 9936d1250 (gộp nhánh chính). 8 suite trên M5 09:44–10:45Z; lượt nk_db trên M5 dừng vì DB M5 chưa áp 140 — không tính;
E1–E7 từ lượt Mac mini 18:00:28–18:00:50Z.

### Re-pin lần 1 — 2026-12-09, do ghim lại lần ba sau làn đỏ do tệp đột biến HG1 sót khi ngắt mềm (GS duyệt 09/12, trần 100′)
run_id: repin-20261209T185023Z-96560
sha: afae5ed734e437bd05bf7524461e762367ac715e · suites: 9 lệnh exit 0 · evals: 11/11 eval máy đạt kỳ vọng
