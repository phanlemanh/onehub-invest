---
schema_version: 2
feature_slug: bo-phong-ngu-giu-cho
verdict: REJECT
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 4134f5adf0826981920c80d15f08a549983df97f
human_signoff:
---

# Evidence Report: bo-phong-ngu-giu-cho

Vòng 2 bị từ chối vì lệnh suite `pipeline_that` đỏ (37 ca, 35 đạt, 2 hỏng). Lệnh này không gắn eval nào nên `failed_evals` để rỗng. Cả 13 eval đều đạt.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | script | PASS |
| E3 | AC-3 | script | PASS |
| E4 | AC-4 | script | PASS |
| E5 | AC-5 | script | PASS |
| E6 | AC-5 | script | PASS |
| E7 | AC-6 | script | PASS |
| E8 | AC-7 | script | PASS |
| E9 | AC-7 | script | PASS |
| E10 | AC-8 | script | PASS |
| E11 | AC-9 | script | PASS |
| E12 | AC-10 | test | PASS |
| E13 | AC-10 | script | PASS |

## Evidence

- eval: E1
  run_id: minted-bo-phong-ngu-giu-cho-E1-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bo-phong-ngu-giu-cho/probes/luat.sh
  verified_at: 2026-12-26T23:15:44Z
  output: |
    ℹ duration_ms 114.870334

    __EXIT=0

- eval: E2
  run_id: r2-l2-1-20261226231544
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bo-phong-ngu-giu-cho/probes/may-thu.sh
  verified_at: 2026-12-26T23:15:44Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

    __EXIT=0

- eval: E3
  run_id: minted-bo-phong-ngu-giu-cho-E3-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bo-phong-ngu-giu-cho/probes/db.sh
  verified_at: 2026-12-26T23:15:44Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

    __EXIT=0

- eval: E4
  run_id: minted-bo-phong-ngu-giu-cho-E4-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bo-phong-ngu-giu-cho/probes/db.sh
  verified_at: 2026-12-26T23:15:44Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

    __EXIT=0

- eval: E5
  run_id: r2-l2-1-20261226231544
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bo-phong-ngu-giu-cho/probes/may-thu.sh
  verified_at: 2026-12-26T23:15:44Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

    __EXIT=0

- eval: E6
  run_id: minted-bo-phong-ngu-giu-cho-E6-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bo-phong-ngu-giu-cho/probes/api.sh
  verified_at: 2026-12-26T23:15:44Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

    __EXIT=0

- eval: E7
  run_id: minted-bo-phong-ngu-giu-cho-E7-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bo-phong-ngu-giu-cho/probes/db.sh
  verified_at: 2026-12-26T23:15:44Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

    __EXIT=0

- eval: E8
  run_id: r2-l2-1-20261226231544
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bo-phong-ngu-giu-cho/probes/may-thu.sh
  verified_at: 2026-12-26T23:15:44Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

    __EXIT=0

- eval: E9
  run_id: minted-bo-phong-ngu-giu-cho-E9-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bo-phong-ngu-giu-cho/probes/tai-lieu.sh
  verified_at: 2026-12-26T23:15:44Z
  output: |
    tai-lieu: ap.md đủ năm mục, số khớp lệnh áp

    __EXIT=0

- eval: E10
  run_id: minted-bo-phong-ngu-giu-cho-E10-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bo-phong-ngu-giu-cho/probes/tai-lieu.sh
  verified_at: 2026-12-26T23:15:44Z
  output: |
    tai-lieu: quy ước nêu luật, bảng ví dụ khớp luật trong mã

    __EXIT=0

- eval: E11
  run_id: minted-bo-phong-ngu-giu-cho-E11-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bo-phong-ngu-giu-cho/probes/db.sh
  verified_at: 2026-12-26T23:15:44Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

    __EXIT=0

- eval: E12
  run_id: minted-bo-phong-ngu-giu-cho-E12-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bo-phong-ngu-giu-cho/probes/app.sh
  verified_at: 2026-12-26T23:15:44Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

    __EXIT=0

- eval: E13
  run_id: r2-l2-1-20261226231544
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bo-phong-ngu-giu-cho/probes/may-thu.sh
  verified_at: 2026-12-26T23:15:44Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

    __EXIT=0

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-bo-phong-ngu-giu-cho-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r2
  exit_code: 0
  verified_at: 2026-12-26T23:15:44Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-bo-phong-ngu-giu-cho-SUITE-lint-r2
  exit_code: 0
  verified_at: 2026-12-26T23:15:44Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-bo-phong-ngu-giu-cho-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r2
  exit_code: 0
  verified_at: 2026-12-26T23:15:44Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-bo-phong-ngu-giu-cho-SUITE-test_a-r2
  exit_code: 0
  verified_at: 2026-12-26T23:15:44Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-bo-phong-ngu-giu-cho-SUITE-test_b-r2
  exit_code: 0
  verified_at: 2026-12-26T23:15:44Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-bo-phong-ngu-giu-cho-SUITE-test_that-r2
  exit_code: 1
  verified_at: 2026-12-26T23:15:44Z
  output: |
    ── tổng 15 đơn vị trên 1 thợ · 8697 s
    ✖ SLT-DC-7, SLT-DC-9: tắt rồi bật suy loại, rồi tắt lại — cùng một transaction (2062809.018ms)
    ℹ tests 37
    ℹ suites 3
    ℹ pass 35
    ℹ fail 2
    ℹ cancelled 0
    ℹ skipped 0
    ℹ duration_ms 8697479
    dung-cay: {"ma":1,"dung":null,"lan":null}
    may-phu-xuat-xu: M5-2 phu-2

    __EXIT=1

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-bo-phong-ngu-giu-cho-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2026-12-26T23:15:44Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-bo-phong-ngu-giu-cho-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2026-12-26T23:15:44Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-bo-phong-ngu-giu-cho-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r2
  exit_code: 0
  verified_at: 2026-12-26T23:15:44Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — mọi eval feature đều không có lượt nào xanh trên cả HEAD lẫn baseline. Baseline không đo được cho các lệnh eval (n-a), nên khả năng phân biệt của chúng chưa được chứng bằng phép so A/B.

Giờ ở các dòng verified_at lấy từ dấu giờ trong mã lượt của lệnh may-thu.sh; giờ xong của từng lệnh không được ghi lại.

Lệnh suite `pipeline_that` đỏ: đầu ra cắt đuôi chỉ nêu tên một dòng hỏng (SLT-DC-7, SLT-DC-9) trong khi đếm 2 ca hỏng, và không cho thấy nguyên nhân. Chưa xác định được lỗi này do nhánh hay do môi trường chạy.

### Baseline khong do

- bash _acceptance/bo-phong-ngu-giu-cho/probes/luat.sh: bo qua baseline: tep _acceptance/bo-phong-ngu-giu-cho/probes/luat.sh co o cay dang kiem nhung chua co o merge-base df5dabcc13965653b1489500b583ccba4a94ecda — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/bo-phong-ngu-giu-cho/probes/may-thu.sh: bo qua baseline: tep _acceptance/bo-phong-ngu-giu-cho/probes/may-thu.sh co o cay dang kiem nhung chua co o merge-base df5dabcc13965653b1489500b583ccba4a94ecda — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/bo-phong-ngu-giu-cho/probes/db.sh DA84-AC-3: bo qua baseline: tep _acceptance/bo-phong-ngu-giu-cho/probes/db.sh co o cay dang kiem nhung chua co o merge-base df5dabcc13965653b1489500b583ccba4a94ecda — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/bo-phong-ngu-giu-cho/probes/db.sh DA84-AC-4: bo qua baseline: tep _acceptance/bo-phong-ngu-giu-cho/probes/db.sh co o cay dang kiem nhung chua co o merge-base df5dabcc13965653b1489500b583ccba4a94ecda — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/bo-phong-ngu-giu-cho/probes/api.sh: bo qua baseline: tep _acceptance/bo-phong-ngu-giu-cho/probes/api.sh co o cay dang kiem nhung chua co o merge-base df5dabcc13965653b1489500b583ccba4a94ecda — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/bo-phong-ngu-giu-cho/probes/db.sh DA84-AC-6: bo qua baseline: tep _acceptance/bo-phong-ngu-giu-cho/probes/db.sh co o cay dang kiem nhung chua co o merge-base df5dabcc13965653b1489500b583ccba4a94ecda — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/bo-phong-ngu-giu-cho/probes/tai-lieu.sh ap: bo qua baseline: tep _acceptance/bo-phong-ngu-giu-cho/probes/tai-lieu.sh co o cay dang kiem nhung chua co o merge-base df5dabcc13965653b1489500b583ccba4a94ecda — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/bo-phong-ngu-giu-cho/probes/tai-lieu.sh quy-uoc: bo qua baseline: tep _acceptance/bo-phong-ngu-giu-cho/probes/tai-lieu.sh co o cay dang kiem nhung chua co o merge-base df5dabcc13965653b1489500b583ccba4a94ecda — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/bo-phong-ngu-giu-cho/probes/db.sh DA84-AC-9: bo qua baseline: tep _acceptance/bo-phong-ngu-giu-cho/probes/db.sh co o cay dang kiem nhung chua co o merge-base df5dabcc13965653b1489500b583ccba4a94ecda — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/bo-phong-ngu-giu-cho/probes/app.sh DA84-AC-10: bo qua baseline: tep _acceptance/bo-phong-ngu-giu-cho/probes/app.sh co o cay dang kiem nhung chua co o merge-base df5dabcc13965653b1489500b583ccba4a94ecda — eval moi, chay tren code cu khong phan biet gi

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: không eval nào đỏ, verdict PENDING-JUDGMENT, còn 2 mục trong hợp đồng (bảng nghĩa cột ở AC-8, số lượt chạy thử ở AC-7). Trả về phần viết mã.
Round 2: 13 eval đạt, không còn lỗi nào trong hợp đồng; lệnh suite `pipeline_that` đỏ (2 ca hỏng). Verdict REJECT.
