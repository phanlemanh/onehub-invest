---
schema_version: 2
feature_slug: s05-tam-dung-cong-tac
verdict: REJECT
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 71018d2cd60cf4fd042c1d41c96b6ffb4829405b
human_signoff:
---

# Evidence Report: s05-tam-dung-cong-tac

Vòng 1 bị trả lại: mười một eval đều đạt, nhưng lệnh suite hồi quy `pipeline_a` đỏ. Lệnh này không gắn eval nào nên `failed_evals` rỗng.

Ca đỏ là `CN-1` trong `pipeline/scripts/chia-nua.test.mjs`: tệp test mới `scripts/s05-ma-tam-dung.test.mjs` chưa được xếp vào nửa nào của `pipeline/test-nua.json`.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | script | PASS |
| E3 | AC-3 | script | PASS |
| E4 | AC-1 | test | PASS |
| E5 | AC-4 | test | PASS |
| E6 | AC-5 | test | PASS |
| E7 | AC-4 | test | PASS |
| E8 | AC-4 | test | PASS |
| E9 | AC-6 | script | PASS |
| E11 | AC-1 | test | PASS |
| E10 | AC-1 (eval hạ tầng, không chấm tiêu chí) | test | PASS |

## Evidence

Giờ ghi ở `verified_at` là giờ khởi lượt chấm (`invokedAt` trong `s4-args.json`), không phải giờ riêng của từng lệnh.

- eval: E1
  run_id: minted-s05-tam-dung-cong-tac-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/s05-tam-dung-cong-tac/probes/lich.mjs
  verified_at: 2026-12-22T13:55:54Z
  output: |
    ZC33-AC-1 đạt
    __EXIT=0

- eval: E2
  run_id: minted-s05-tam-dung-cong-tac-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/s05-tam-dung-cong-tac/probes/lich.mjs
  verified_at: 2026-12-22T13:55:54Z
  output: |
    ZC33-AC-2 đạt
    __EXIT=0

- eval: E3
  run_id: minted-s05-tam-dung-cong-tac-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/s05-tam-dung-cong-tac/probes/lich.mjs
  verified_at: 2026-12-22T13:55:54Z
  output: |
    ZC33-AC-3 đạt
    __EXIT=0

- eval: E4
  run_id: minted-s05-tam-dung-cong-tac-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: scripts/apify-facebook-daily.test.mjs
  verified_at: 2026-12-22T13:55:54Z
  output: |
    ℹ duration_ms 1758.849834
    __EXIT=0

- eval: E5
  run_id: minted-s05-tam-dung-cong-tac-E5-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/s05-tam-dung-cong-tac/probes/bo-thu.sh
  verified_at: 2026-12-22T13:55:54Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2
    __EXIT=0

- eval: E6
  run_id: minted-s05-tam-dung-cong-tac-E6-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/s05-tam-dung-cong-tac/probes/bo-thu.sh
  verified_at: 2026-12-22T13:55:54Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2
    __EXIT=0

- eval: E7
  run_id: minted-s05-tam-dung-cong-tac-E7-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/s05-tam-dung-cong-tac/probes/bo-thu.sh
  verified_at: 2026-12-22T13:55:54Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2
    __EXIT=0

- eval: E8
  run_id: minted-s05-tam-dung-cong-tac-E8-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/s05-tam-dung-cong-tac/probes/bo-thu.sh
  verified_at: 2026-12-22T13:55:54Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2
    __EXIT=0

- eval: E9
  run_id: minted-s05-tam-dung-cong-tac-E9-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/s05-tam-dung-cong-tac/probes/pham-vi.sh
  verified_at: 2026-12-22T13:55:54Z
  output: |
    ZC33-AC-6 đạt: đúng 4 tệp mã, không job khác, không lịch, không migration
    __EXIT=0

- eval: E11
  run_id: minted-s05-tam-dung-cong-tac-E11-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/s05-tam-dung-cong-tac/probes/bo-thu.sh
  verified_at: 2026-12-22T13:55:54Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2
    __EXIT=0

- eval: E10
  run_id: minted-s05-tam-dung-cong-tac-E10-r1
  exit_code: 0
  baseline: red
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-12-22T13:55:54Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2
    __EXIT=0

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-s05-tam-dung-cong-tac-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-12-22T13:55:54Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-s05-tam-dung-cong-tac-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-12-22T13:55:54Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-s05-tam-dung-cong-tac-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 0
  verified_at: 2026-12-22T13:55:54Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-s05-tam-dung-cong-tac-SUITE-test_a-r1
  exit_code: 1
  verified_at: 2026-12-22T13:55:54Z

Đuôi đầu ra của `pipeline_a`: 941 ca, 919 đạt, 1 đỏ, 21 bỏ qua.

    ✖ CN-1 hợp hai nửa bằng đúng tập tệp npm test chạy, không sót, không trùng
      tệp npm test chạy mà chưa xếp vào nửa nào (thêm vào test-nua.json): scripts/s05-ma-tam-dung.test.mjs

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-s05-tam-dung-cong-tac-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-12-22T13:55:54Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-s05-tam-dung-cong-tac-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-22T13:55:54Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-s05-tam-dung-cong-tac-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-22T13:55:54Z

Lượt này `suite-neu-doi` đã bỏ qua suite `portal_static` (diff không đổi `app/**`, `db/**` hay `scripts/check-portal-compliance.mjs`). `check-portal-compliance.mjs` không được chạy; mã thoát ở trên chỉ phản ánh việc bỏ qua.

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-s05-tam-dung-cong-tac-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r1
  exit_code: 0
  verified_at: 2026-12-22T13:55:54Z

## Known limits

## Ngoài hợp đồng

Tám phát hiện ngoài hợp đồng, chi tiết ở `review-findings.md`. Đáng chú ý trước khi gộp: `scripts/s05-khoa-nap.test.mjs` ca (5) đỏ do bước thu đổi sang hàm `thu_may`. Nguồn là bộ rà mã; không lệnh nào trong bảng trên chạy tệp này.

## Analyst

Eval không phân biệt (đạt trên cả nhánh lẫn baseline): none — không eval nào được đo là xanh ở cả hai phía. Chỉ E10 đo được baseline (red), và E10 là eval hạ tầng không chấm tiêu chí nào. Các eval còn lại là n-a, nên lượt này không có số đo baseline cho tính phân biệt của chúng.

### Baseline khong do

- node _acceptance/s05-tam-dung-cong-tac/probes/lich.mjs ZC33-AC-1: bo qua baseline: tep _acceptance/s05-tam-dung-cong-tac/probes/lich.mjs co o cay dang kiem nhung chua co o merge-base 3c1ecd97d2a44f97d338b52d2edaced9b1517b49 — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/s05-tam-dung-cong-tac/probes/lich.mjs ZC33-AC-2: bo qua baseline: tep _acceptance/s05-tam-dung-cong-tac/probes/lich.mjs co o cay dang kiem nhung chua co o merge-base 3c1ecd97d2a44f97d338b52d2edaced9b1517b49 — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/s05-tam-dung-cong-tac/probes/lich.mjs ZC33-AC-3: bo qua baseline: tep _acceptance/s05-tam-dung-cong-tac/probes/lich.mjs co o cay dang kiem nhung chua co o merge-base 3c1ecd97d2a44f97d338b52d2edaced9b1517b49 — eval moi, chay tren code cu khong phan biet gi
- node --test scripts/apify-facebook-daily.test.mjs: bo qua baseline: tep scripts/apify-facebook-daily.test.mjs co o cay dang kiem nhung chua co o merge-base 3c1ecd97d2a44f97d338b52d2edaced9b1517b49 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/s05-tam-dung-cong-tac/probes/bo-thu.sh xanh: bo qua baseline: tep _acceptance/s05-tam-dung-cong-tac/probes/bo-thu.sh co o cay dang kiem nhung chua co o merge-base 3c1ecd97d2a44f97d338b52d2edaced9b1517b49 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/s05-tam-dung-cong-tac/probes/bo-thu.sh do: bo qua baseline: tep _acceptance/s05-tam-dung-cong-tac/probes/bo-thu.sh co o cay dang kiem nhung chua co o merge-base 3c1ecd97d2a44f97d338b52d2edaced9b1517b49 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/s05-tam-dung-cong-tac/probes/bo-thu.sh hoi-quy: bo qua baseline: tep _acceptance/s05-tam-dung-cong-tac/probes/bo-thu.sh co o cay dang kiem nhung chua co o merge-base 3c1ecd97d2a44f97d338b52d2edaced9b1517b49 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/s05-tam-dung-cong-tac/probes/pham-vi.sh: bo qua baseline: tep _acceptance/s05-tam-dung-cong-tac/probes/pham-vi.sh co o cay dang kiem nhung chua co o merge-base 3c1ecd97d2a44f97d338b52d2edaced9b1517b49 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/s05-tam-dung-cong-tac/probes/bo-thu.sh noi: bo qua baseline: tep _acceptance/s05-tam-dung-cong-tac/probes/bo-thu.sh co o cay dang kiem nhung chua co o merge-base 3c1ecd97d2a44f97d338b52d2edaced9b1517b49 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — mọi eval đều chạy một lần, không có kết quả lẫn.

## Iterations

Round 1: không eval nào trượt; lệnh suite `pipeline_a` đỏ ở ca `CN-1` vì `scripts/s05-ma-tam-dung.test.mjs` chưa khai trong `pipeline/test-nua.json`. Trả về implementation.
