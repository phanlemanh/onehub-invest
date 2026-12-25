---
schema_version: 2
feature_slug: hang-viec-chay-bong-s06
verdict: PENDING-JUDGMENT
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 52158b844ecd2bccd6cdf3c8a6c65121939e4d72
human_signoff:
---

# Evidence Report: hang-viec-chay-bong-s06

còn 3 mục trong hợp đồng chưa định đoạt — người quyết ở Cổng Bằng chứng

Vòng 2: 13 eval của hợp đồng và 9 lệnh suite đều đạt, chờ người quyết ở Cổng Bằng chứng. Máy đạt hết chưa có nghĩa là hết lỗi: bước soát mã còn nêu lỗi trong hợp đồng (có lỗi chạm AC-6 và AC-9) và lỗi ngoài hợp đồng, đọc `review-findings.md` trước khi ký.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | script | PASS |
| E5 | AC-5 | test | PASS |
| E6 | AC-6 | test | PASS |
| E7 | AC-7 | script | PASS |
| E8 | AC-7 | test | PASS |
| E9 | AC-8 | test | PASS |
| E10 | AC-8 | test | PASS |
| E11 | AC-9 | test | PASS |
| E12 | AC-9 | script | PASS |
| E13 | AC-8 | script | PASS |

## Evidence

Ghi chú về giờ: giờ riêng của từng lệnh không được ghi lại. `verified_at` dưới đây là một mốc chung của vòng, lấy từ dấu giờ trong tên nhật ký lệnh dài của vòng 2 (`r2-l13-1-20261225220609`), tức lúc làn lệnh bắt đầu, không phải lúc từng lệnh xong.

Các eval E1, E3, E5, E6, E8, E9, E11 chung một lệnh, nên đoạn output của chúng giống nhau.

- eval: E1
  run_id: minted-hang-viec-chay-bong-s06-E1-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.hvb_db
  verified_at: 2026-12-25T22:06:09Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

    __EXIT=0

- eval: E2
  run_id: minted-hang-viec-chay-bong-s06-E2-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.hvb_thuan
  verified_at: 2026-12-25T22:06:09Z
  output: |
    ℹ duration_ms 269.757208

    __EXIT=0

- eval: E3
  run_id: minted-hang-viec-chay-bong-s06-E3-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.hvb_db
  verified_at: 2026-12-25T22:06:09Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

    __EXIT=0

- eval: E4
  run_id: minted-hang-viec-chay-bong-s06-E4-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.hvb_lich_su
  verified_at: 2026-12-25T22:06:09Z
  output: |
    HVB-AC-4 đạt: ba pha nhịp cùng số với bộ đếm riêng · {"snapshots":746,"batches":354,"runs":116,"runsByRegions":{"2":10,"3":24,"5":10,"6":72},"loadMatch":115,"loadFailed":1,"stepRuns":73,"stepMatch":73,"unclear":0,"outOfSche

    __EXIT=0

- eval: E5
  run_id: minted-hang-viec-chay-bong-s06-E5-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.hvb_db
  verified_at: 2026-12-25T22:06:09Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

    __EXIT=0

- eval: E6
  run_id: minted-hang-viec-chay-bong-s06-E6-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.hvb_db
  verified_at: 2026-12-25T22:06:09Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

    __EXIT=0

- eval: E7
  run_id: minted-hang-viec-chay-bong-s06-E7-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.hvb_diff
  verified_at: 2026-12-25T22:06:09Z
  output: |
    HVB-AC-7 đạt: 44 tệp đổi, 0 tệp trong scripts/, collector/, pipeline/cron/ · bốn tệp thử BT5, BT6 nguyên · 4101 dòng thêm, 0 dòng mang tên của 6 nguồn · kho tạm đạt

    __EXIT=0

- eval: E8
  run_id: minted-hang-viec-chay-bong-s06-E8-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.hvb_db
  verified_at: 2026-12-25T22:06:09Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

    __EXIT=0

- eval: E9
  run_id: minted-hang-viec-chay-bong-s06-E9-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.hvb_db
  verified_at: 2026-12-25T22:06:09Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

    __EXIT=0

- eval: E10
  run_id: minted-hang-viec-chay-bong-s06-E10-r2
  exit_code: 0
  baseline: green
  verifier: config:executors.test.slm_db
  verified_at: 2026-12-25T22:06:09Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

    __EXIT=0

- eval: E11
  run_id: minted-hang-viec-chay-bong-s06-E11-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.hvb_db
  verified_at: 2026-12-25T22:06:09Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

    __EXIT=0

- eval: E12
  run_id: minted-hang-viec-chay-bong-s06-E12-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.hvb_ho_so_ap
  verified_at: 2026-12-25T22:06:09Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

    __EXIT=0

- eval: E13
  run_id: minted-hang-viec-chay-bong-s06-E13-r2
  exit_code: 0
  baseline: green
  verifier: config:executors.script.slm_bt5
  verified_at: 2026-12-25T22:06:09Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

    __EXIT=0

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-hang-viec-chay-bong-s06-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r2
  exit_code: 0
  verified_at: 2026-12-25T22:06:09Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-hang-viec-chay-bong-s06-SUITE-lint-r2
  exit_code: 0
  verified_at: 2026-12-25T22:06:09Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-hang-viec-chay-bong-s06-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r2
  exit_code: 0
  verified_at: 2026-12-25T22:06:09Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-hang-viec-chay-bong-s06-SUITE-test_a-r2
  exit_code: 0
  verified_at: 2026-12-25T22:06:09Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-hang-viec-chay-bong-s06-SUITE-test_b-r2
  exit_code: 0
  verified_at: 2026-12-25T22:06:09Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: r2-l13-1-20261225220609
  exit_code: 0
  verified_at: 2026-12-25T22:06:09Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-hang-viec-chay-bong-s06-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2026-12-25T22:06:09Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-hang-viec-chay-bong-s06-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2026-12-25T22:06:09Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-hang-viec-chay-bong-s06-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r2
  exit_code: 0
  verified_at: 2026-12-25T22:06:09Z

Lệnh `pipeline_that` chạy trên máy phụ và tự bỏ qua một ca chỉ dành cho máy thu (ON22-AC-10, tệp `pipeline/scripts/ops-facts-so-tong-hop.test.mjs`). Nhật ký: `.acceptance-runs/hang-viec-chay-bong-s06/s4-lenh-dai/r2-l13-1-20261225220609.log`.

## Known limits

## Ngoài hợp đồng

## Analyst

Eval không phân biệt (đạt cả trên nhánh lẫn trên mốc so sánh):

- E10 (`bash db/db-thu.sh oneinvest_suite_slm --chay-trong node --test --test-concurrency=1 pipeline/scripts/so-luot-chay-moi-job.test.mjs`): lính canh hồi quy có chủ ý cho bộ thử BT6.
- E13 (`bash _acceptance/so-luot-chay-moi-job/probes/bo-thu-bt5.sh`): lính canh hồi quy có chủ ý cho bộ thử BT5.

Baseline khong do:

- bash db/db-thu.sh oneinvest_suite_hvb --chay-trong node --test --test-concurrency=1 pipeline/scripts/hang-viec-bong.test.mjs: bo qua baseline: tep pipeline/scripts/hang-viec-bong.test.mjs co o cay dang kiem nhung chua co o merge-base 073e497105ba95dc8f1e633f087dc44d630576dd — eval moi, chay tren code cu khong phan biet gi
- node --test pipeline/scripts/hang-viec-bong-thuan.test.mjs: bo qua baseline: tep pipeline/scripts/hang-viec-bong-thuan.test.mjs co o cay dang kiem nhung chua co o merge-base 073e497105ba95dc8f1e633f087dc44d630576dd — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/hang-viec-chay-bong-s06/probes/lich-su.sh: bo qua baseline: tep _acceptance/hang-viec-chay-bong-s06/probes/lich-su.sh co o cay dang kiem nhung chua co o merge-base 073e497105ba95dc8f1e633f087dc44d630576dd — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/hang-viec-chay-bong-s06/probes/diff-vong.mjs: bo qua baseline: tep _acceptance/hang-viec-chay-bong-s06/probes/diff-vong.mjs co o cay dang kiem nhung chua co o merge-base 073e497105ba95dc8f1e633f087dc44d630576dd — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/hang-viec-chay-bong-s06/probes/ho-so-ap.sh: bo qua baseline: tep _acceptance/hang-viec-chay-bong-s06/probes/ho-so-ap.sh co o cay dang kiem nhung chua co o merge-base 073e497105ba95dc8f1e633f087dc44d630576dd — eval moi, chay tren code cu khong phan biet gi

## Variance

none — mọi eval chạy một lần, không có eval ngẫu nhiên.

## Iterations

Round 1: BLOCKED — 13 eval đạt; lệnh suite `pipeline_that` chưa xong khi bên chấm dừng chờ; bốn lệnh suite `agent`, `app_ui`, `pipeline_a`, `pipeline_b` đỏ.
Round 2: PENDING-JUDGMENT — 13 eval và 9 lệnh suite đạt trên commit 52158b844ecd2bccd6cdf3c8a6c65121939e4d72 (có bản sửa AC-6: lượt hỏng khi đang ghi được xếp là nạp hỏng).
