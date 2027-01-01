---
schema_version: 2
feature_slug: sua-phep-do-e11
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: e20b445007f5d560020837ed125e98635aa7e6d0
human_signoff:
---

# Evidence Report: sua-phep-do-e11

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | script | PASS |

## Evidence

- eval: E1
  run_id: r1-l1-1-20261230063333
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/sua-phep-do-e11/rang/chay.sh
  verified_at: 2026-12-30T06:33:33Z
  output: |
    may-phu-xuat-xu: M5 phu

    __EXIT=0

- eval: E2
  run_id: r1-l1-1-20261230063333
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/sua-phep-do-e11/rang/chay.sh
  verified_at: 2026-12-30T06:33:33Z
  output: |
    may-phu-xuat-xu: M5 phu

    __EXIT=0

- eval: E3
  run_id: minted-sua-phep-do-e11-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/sua-phep-do-e11/rang/chay.sh
  verified_at: 2026-12-30T06:33:33Z
  output: |
    may-phu-xuat-xu: M5 phu

    __EXIT=0

- eval: E4
  run_id: minted-sua-phep-do-e11-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/sua-phep-do-e11/rang/chay.sh
  verified_at: 2026-12-30T06:33:33Z
  output: |
    pham-vi đạt

    __EXIT=0

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-sua-phep-do-e11-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-12-30T06:33:33Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-sua-phep-do-e11-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-12-30T06:33:33Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-sua-phep-do-e11-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 0
  verified_at: 2026-12-30T06:33:33Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-sua-phep-do-e11-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2026-12-30T06:33:33Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-sua-phep-do-e11-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-12-30T06:33:33Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-sua-phep-do-e11-SUITE-test_that-r1
  exit_code: 0
  verified_at: 2026-12-30T06:33:33Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-sua-phep-do-e11-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-30T06:33:33Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-sua-phep-do-e11-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-30T06:33:33Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-sua-phep-do-e11-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r1
  exit_code: 0
  verified_at: 2026-12-30T06:33:33Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — không có eval nào được ghi là xanh trên cả nhánh lẫn bản cũ. Lưu ý: cả bốn eval đều có baseline n-a (không đo), nên lượt này không có số A/B chứng rằng eval phân biệt được code cũ với code mới.

Baseline khong do

- bash _acceptance/sua-phep-do-e11/rang/chay.sh chuoi: bo qua baseline: tep _acceptance/sua-phep-do-e11/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 80a754b1da6acf34782096c66526a0c9f5603882 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/sua-phep-do-e11/rang/chay.sh da-biet: bo qua baseline: tep _acceptance/sua-phep-do-e11/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 80a754b1da6acf34782096c66526a0c9f5603882 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/sua-phep-do-e11/rang/chay.sh pham-vi: bo qua baseline: tep _acceptance/sua-phep-do-e11/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 80a754b1da6acf34782096c66526a0c9f5603882 — eval moi, chay tren code cu khong phan biet gi

Ghi chú về bằng chứng

- E1 và E2 dùng chung một lượt chạy lệnh `chay.sh chuoi`, nên chung run_id.
- Đuôi đầu ra được giữ lại chỉ có dòng xuất xứ máy và mã kết thúc (E4 thêm dòng «pham-vi đạt»). Các dòng ĐẠT từng mục mà câu kỳ vọng của E1, E2, E3 nêu không nằm trong báo cáo này.
- Lệnh suite đi qua `suite-neu-doi.mjs` có thể tự bỏ qua khi diff không chạm vùng của nó; đuôi đầu ra không cho biết suite nào đã chạy thật.
- Giờ verified_at lấy từ dấu giờ trong run_id r1-l1-1-20261230063333, dùng chung cho mọi khối; không có giờ riêng cho từng lệnh.

## Variance

none — không eval nào chạy nhiều lần.

## Iterations

Round 1: cả bốn eval và các lệnh suite đều đạt.

### Re-pin lần 1 — 2026-12-30, do BT36 sửa phép đo E11 và ba ca test của C2, Mạnh duyệt phạm vi 29/12
run_id: repin-20261230T101028Z-88322
sha: e20b445007f5d560020837ed125e98635aa7e6d0 · suites: 9 lệnh exit 0 · evals: 4/4 eval máy đạt kỳ vọng · giữ theo phần đổi từ 41471a2 (paths không giao phần đổi, không chạy lại): E4←minted-sua-phep-do-e11-E4-r1 · chạy lại theo phần đổi: E1 (vùng bị chạm: scripts/chuan-dau-ra/ban-thu.mjs), E2 (vùng bị chạm: scripts/chuan-dau-ra/ban-thu.mjs), E3 (vùng bị chạm: scripts/chuan-dau-ra/ban-thu.mjs)
