---
schema_version: 2
feature_slug: bo-phong-ngu-giu-cho
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 8a8576661d48dc4c40e1281500c20f005463efd4
human_signoff: Mạnh 2026-12-27
---

# Evidence Report: bo-phong-ngu-giu-cho

Vòng 3: cả 13 eval đạt và mọi lệnh suite đều xanh. Còn ba lỗi ngoài hợp đồng và vài giới hạn đã biết để người ký xem ở Cổng Bằng chứng.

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
  run_id: minted-bo-phong-ngu-giu-cho-E1-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bo-phong-ngu-giu-cho/probes/luat.sh
  verified_at: 2026-12-27T04:16:18Z
  output: |
    ℹ duration_ms 100.669333

    __EXIT=0

- eval: E2
  run_id: r3-l2-1-20261227041618
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bo-phong-ngu-giu-cho/probes/may-thu.sh
  verified_at: 2026-12-27T04:16:18Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

    __EXIT=0

- eval: E3
  run_id: minted-bo-phong-ngu-giu-cho-E3-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bo-phong-ngu-giu-cho/probes/db.sh
  verified_at: 2026-12-27T04:16:18Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

    __EXIT=0

- eval: E4
  run_id: minted-bo-phong-ngu-giu-cho-E4-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bo-phong-ngu-giu-cho/probes/db.sh
  verified_at: 2026-12-27T04:16:18Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

    __EXIT=0

- eval: E5
  run_id: r3-l2-1-20261227041618
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bo-phong-ngu-giu-cho/probes/may-thu.sh
  verified_at: 2026-12-27T04:16:18Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

    __EXIT=0

- eval: E6
  run_id: minted-bo-phong-ngu-giu-cho-E6-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bo-phong-ngu-giu-cho/probes/api.sh
  verified_at: 2026-12-27T04:16:18Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

    __EXIT=0

- eval: E7
  run_id: minted-bo-phong-ngu-giu-cho-E7-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bo-phong-ngu-giu-cho/probes/db.sh
  verified_at: 2026-12-27T04:16:18Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

    __EXIT=0

- eval: E8
  run_id: r3-l2-1-20261227041618
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bo-phong-ngu-giu-cho/probes/may-thu.sh
  verified_at: 2026-12-27T04:16:18Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

    __EXIT=0

- eval: E9
  run_id: minted-bo-phong-ngu-giu-cho-E9-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bo-phong-ngu-giu-cho/probes/tai-lieu.sh
  verified_at: 2026-12-27T04:16:18Z
  output: |
    tai-lieu: ap.md đủ năm mục, số khớp lệnh áp

    __EXIT=0

- eval: E10
  run_id: minted-bo-phong-ngu-giu-cho-E10-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bo-phong-ngu-giu-cho/probes/tai-lieu.sh
  verified_at: 2026-12-27T04:16:18Z
  output: |
    tai-lieu: quy ước nêu luật, bảng ví dụ khớp luật trong mã

    __EXIT=0

- eval: E11
  run_id: minted-bo-phong-ngu-giu-cho-E11-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bo-phong-ngu-giu-cho/probes/db.sh
  verified_at: 2026-12-27T04:16:18Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

    __EXIT=0

- eval: E12
  run_id: minted-bo-phong-ngu-giu-cho-E12-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bo-phong-ngu-giu-cho/probes/app.sh
  verified_at: 2026-12-27T04:16:18Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

    __EXIT=0

- eval: E13
  run_id: r3-l2-1-20261227041618
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bo-phong-ngu-giu-cho/probes/may-thu.sh
  verified_at: 2026-12-27T04:16:18Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

    __EXIT=0

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-bo-phong-ngu-giu-cho-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r3
  exit_code: 0
  verified_at: 2026-12-27T04:16:18Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-bo-phong-ngu-giu-cho-SUITE-lint-r3
  exit_code: 0
  verified_at: 2026-12-27T04:16:18Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-bo-phong-ngu-giu-cho-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r3
  exit_code: 0
  verified_at: 2026-12-27T04:16:18Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-bo-phong-ngu-giu-cho-SUITE-test_a-r3
  exit_code: 0
  verified_at: 2026-12-27T04:16:18Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-bo-phong-ngu-giu-cho-SUITE-test_b-r3
  exit_code: 0
  verified_at: 2026-12-27T04:16:18Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-bo-phong-ngu-giu-cho-SUITE-test_that-r3
  exit_code: 0
  verified_at: 2026-12-27T04:16:18Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-bo-phong-ngu-giu-cho-SUITE-test_lint_rules-r3
  exit_code: 0
  verified_at: 2026-12-27T04:16:18Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-bo-phong-ngu-giu-cho-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r3
  exit_code: 0
  verified_at: 2026-12-27T04:16:18Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-bo-phong-ngu-giu-cho-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r3
  exit_code: 0
  verified_at: 2026-12-27T04:16:18Z

## Known limits

- Bộ dữ liệu giả của ba hồ sơ đã ký DA40, DA81, DA80 không được sửa: dựng lại ảnh chứng cũ thì căn hộ mẫu không còn số phòng ngủ và không có báo lỗi; dữ liệu thật không đổi (sổ quyết định d-20261227T033741Z-30).
- Phép đo trên bản chép DB của hai hồ sơ đã ký DA81 và DA80 không chạy lại xanh được nữa; sổ ghi là kết luận từ đọc mã, chưa chạy lại (d-20261227T033030Z-23).
- Bốn ca test của hồ sơ DA81 đã ký đổi kỳ vọng ở phần phòng ngủ (d-20261226T200816Z-16).
- Ca SLT-DC-7 của hồ sơ đã ký s03-nhan-loai-tin-rong đổi phép đo (d-20261227T033030Z-22).
- Ba câu kỳ vọng ở evals.yaml (E2, E8, E12) nói hơi khác việc phép đo làm; giữ nguyên chữ đã duyệt (d-20261227T033030Z-24).

## Ngoài hợp đồng

- E11 (AC-9) không khai trong paths hai tệp DDL mà phép đo đồng bộ đọc và chạy để dựng DB đích (mức thấp, đề xuất known-limits).
- Khối finally dọn bản sao lệnh bị phá không chạy khi lệnh lỗi, vì lenh() gọi process.exit (mức thấp, đề xuất known-limits).
- Hai cột «Nhà thấp tầng» và «Gian hàng» của bảng SQL trong ap.md không được phép đo nào so (mức thấp, đề xuất known-limits).

## Analyst

none — không eval nào xanh trên cả HEAD lẫn baseline. Baseline không đo được cho mọi lệnh eval (n-a), nên khả năng phân biệt của các eval chưa được chứng bằng phép so A/B.

Giờ ở các dòng verified_at lấy từ dấu giờ trong mã lượt của lệnh may-thu.sh; giờ xong của từng lệnh không được ghi lại.

### Baseline khong do

- bash _acceptance/bo-phong-ngu-giu-cho/probes/luat.sh: bo qua baseline: tep _acceptance/bo-phong-ngu-giu-cho/probes/luat.sh co o cay dang kiem nhung chua co o merge-base 56a1c7958199e4345d1198a6449b819466f4817c — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/bo-phong-ngu-giu-cho/probes/may-thu.sh: bo qua baseline: tep _acceptance/bo-phong-ngu-giu-cho/probes/may-thu.sh co o cay dang kiem nhung chua co o merge-base 56a1c7958199e4345d1198a6449b819466f4817c — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/bo-phong-ngu-giu-cho/probes/db.sh DA84-AC-3: bo qua baseline: tep _acceptance/bo-phong-ngu-giu-cho/probes/db.sh co o cay dang kiem nhung chua co o merge-base 56a1c7958199e4345d1198a6449b819466f4817c — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/bo-phong-ngu-giu-cho/probes/db.sh DA84-AC-4: bo qua baseline: tep _acceptance/bo-phong-ngu-giu-cho/probes/db.sh co o cay dang kiem nhung chua co o merge-base 56a1c7958199e4345d1198a6449b819466f4817c — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/bo-phong-ngu-giu-cho/probes/api.sh: bo qua baseline: tep _acceptance/bo-phong-ngu-giu-cho/probes/api.sh co o cay dang kiem nhung chua co o merge-base 56a1c7958199e4345d1198a6449b819466f4817c — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/bo-phong-ngu-giu-cho/probes/db.sh DA84-AC-6: bo qua baseline: tep _acceptance/bo-phong-ngu-giu-cho/probes/db.sh co o cay dang kiem nhung chua co o merge-base 56a1c7958199e4345d1198a6449b819466f4817c — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/bo-phong-ngu-giu-cho/probes/tai-lieu.sh ap: bo qua baseline: tep _acceptance/bo-phong-ngu-giu-cho/probes/tai-lieu.sh co o cay dang kiem nhung chua co o merge-base 56a1c7958199e4345d1198a6449b819466f4817c — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/bo-phong-ngu-giu-cho/probes/tai-lieu.sh quy-uoc: bo qua baseline: tep _acceptance/bo-phong-ngu-giu-cho/probes/tai-lieu.sh co o cay dang kiem nhung chua co o merge-base 56a1c7958199e4345d1198a6449b819466f4817c — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/bo-phong-ngu-giu-cho/probes/db.sh DA84-AC-9: bo qua baseline: tep _acceptance/bo-phong-ngu-giu-cho/probes/db.sh co o cay dang kiem nhung chua co o merge-base 56a1c7958199e4345d1198a6449b819466f4817c — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/bo-phong-ngu-giu-cho/probes/app.sh DA84-AC-10: bo qua baseline: tep _acceptance/bo-phong-ngu-giu-cho/probes/app.sh co o cay dang kiem nhung chua co o merge-base 56a1c7958199e4345d1198a6449b819466f4817c — eval moi, chay tren code cu khong phan biet gi

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: không eval nào đỏ, kết luận PENDING-JUDGMENT vì còn 2 mục trong hợp đồng (bảng nghĩa cột ở AC-8, số lượt chạy thử ở AC-7). Trả về phần viết mã.
Round 2: 13 eval đạt, không còn lỗi trong hợp đồng; lệnh suite `pipeline_that` đỏ (2 ca hỏng). Kết luận REJECT.
Round 3: 13 eval đạt, mọi lệnh suite xanh, không còn lỗi trong hợp đồng; 3 lỗi ngoài hợp đồng chờ người quyết. Kết luận PASS.
