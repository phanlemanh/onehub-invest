---
schema_version: 2
feature_slug: chin-phep-do-cu-do-san
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: a13f90d767ffed5df7fb3659e65a6297d33b47a3
human_signoff:
---

# Evidence Report: chin-phep-do-cu-do-san

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | script | PASS |
| E3 | AC-3 | script | PASS |
| E4 | AC-4 | script | PASS |
| E5 | AC-4 | script | PASS |
| E6 | AC-5 | script | PASS |
| E7 | AC-6 | script | PASS |
| E8 | AC-6 | script | PASS |
| E9 | AC-7 | script | PASS |
| E10 | AC-7 | script | PASS |
| E11 | AC-8 | script | PASS |
| E12 | AC-9 | script | PASS |
| E13 | AC-7 | script | PASS |
| E14 | AC-10 | script | PASS |

## Evidence

- eval: E1
  run_id: minted-chin-phep-do-cu-do-san-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/chin-phep-do-cu-do-san/probes/sau-phep.sh
  verified_at: 2026-12-29T08:52:39Z
  output: |
    SAU-PHEP OK

- eval: E2
  run_id: minted-chin-phep-do-cu-do-san-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/chin-phep-do-cu-do-san/probes/gai-loi-pham-vi.mjs
  verified_at: 2026-12-29T08:52:39Z
  output: |
    GAI LOI OK: 6 phép, 17 ca đỏ đúng chỗ

- eval: E3
  run_id: minted-chin-phep-do-cu-do-san-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/chin-phep-do-cu-do-san/probes/lich-khong-doi.mjs
  verified_at: 2026-12-29T08:52:39Z
  output: |
    LICH OK

- eval: E4
  run_id: minted-chin-phep-do-cu-do-san-E4-r1
  exit_code: 0
  baseline: red
  verifier: db/db-thu.sh
  verified_at: 2026-12-29T08:52:39Z
  output: |
    CHON-NAP OK

- eval: E5
  run_id: r1-l5-1-20261229085239
  exit_code: 0
  baseline: red
  verifier: db/db-thu.sh
  verified_at: 2026-12-29T08:52:39Z
  output: |
    BO-QUA-HONG OK

- eval: E6
  run_id: minted-chin-phep-do-cu-do-san-E6-r1
  exit_code: 0
  baseline: n-a
  verifier: db/db-thu.sh
  verified_at: 2026-12-29T08:52:39Z
  output: |
    DOT BIEN CHON NAP OK

- eval: E7
  run_id: minted-chin-phep-do-cu-do-san-E7-r1
  exit_code: 0
  baseline: red
  verifier: config:executors.test.ht46_soat
  verified_at: 2026-12-29T08:52:39Z
  output: |
    SOAT OK

- eval: E8
  run_id: minted-chin-phep-do-cu-do-san-E8-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/chin-phep-do-cu-do-san/probes/gai-bang-soat.mjs
  verified_at: 2026-12-29T08:52:39Z
  output: |
    BANG SOAT OK

- eval: E9
  run_id: r1-l9-1-20261229085239
  exit_code: 0
  baseline: red
  verifier: config:executors.test.ht46_e2e
  verified_at: 2026-12-29T08:52:39Z
  output: |
    E2E-CACH-LY OK

- eval: E10
  run_id: minted-chin-phep-do-cu-do-san-E10-r1
  exit_code: 0
  baseline: n-a
  verifier: db/db-thu.sh
  verified_at: 2026-12-29T08:52:39Z
  output: |
    DOT BIEN E2E OK

- eval: E11
  run_id: minted-chin-phep-do-cu-do-san-E11-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/chin-phep-do-cu-do-san/probes/ranh-gioi-hang.mjs
  verified_at: 2026-12-29T08:52:39Z
  output: |
    RANH GIOI HANG OK

- eval: E12
  run_id: minted-chin-phep-do-cu-do-san-E12-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/chin-phep-do-cu-do-san/probes/sau-ho-so-moi.sh
  verified_at: 2026-12-29T08:52:39Z
  output: |
    SAU HO SO OK

- eval: E13
  run_id: minted-chin-phep-do-cu-do-san-E13-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/chin-phep-do-cu-do-san/probes/do-truoc-hai-chieu.mjs
  verified_at: 2026-12-29T08:52:39Z
  output: |
    DO TRUOC HAI CHIEU OK

- eval: E14
  run_id: minted-chin-phep-do-cu-do-san-E14-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/chin-phep-do-cu-do-san/probes/do-lai-hai-chieu.mjs
  verified_at: 2026-12-29T08:52:39Z
  output: |
    DO LAI OK: 6 ca

### Lệnh suite (hồi quy)

Chỉ `pipeline_a`, `pipeline_b` và lệnh `dc1` chạy thật. Các lệnh `agent`, `app`, `app_ui`, `pipeline_that`, `ui_lint_rules`, `portal_static` được `suite-neu-doi` bỏ qua vì không có tệp đổi trong vùng của chúng, nên không chứng gì về mã ở các vùng đó.

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-chin-phep-do-cu-do-san-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-12-29T08:52:39Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-chin-phep-do-cu-do-san-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-12-29T08:52:39Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-chin-phep-do-cu-do-san-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 0
  verified_at: 2026-12-29T08:52:39Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-chin-phep-do-cu-do-san-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2026-12-29T08:52:39Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-chin-phep-do-cu-do-san-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-12-29T08:52:39Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-chin-phep-do-cu-do-san-SUITE-test_that-r1
  exit_code: 0
  verified_at: 2026-12-29T08:52:39Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-chin-phep-do-cu-do-san-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-29T08:52:39Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-chin-phep-do-cu-do-san-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-29T08:52:39Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-chin-phep-do-cu-do-san-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r1
  exit_code: 0
  verified_at: 2026-12-29T08:52:39Z

## Known limits

## Ngoài hợp đồng

13 mục ngoài hợp đồng chờ người quyết ở Cổng Bằng chứng, ghi trong `review-findings.md`.

## Analyst

none — không eval nào xanh trên cả nhánh lẫn baseline. E4, E5, E7, E9 đỏ trên baseline (có phân biệt); các eval còn lại không đo được baseline, lý do ở dưới.

Baseline khong do

- bash _acceptance/chin-phep-do-cu-do-san/probes/sau-phep.sh: bo qua baseline: tep _acceptance/chin-phep-do-cu-do-san/probes/sau-phep.sh co o cay dang kiem nhung chua co o merge-base 80a754b1da6acf34782096c66526a0c9f5603882 — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/chin-phep-do-cu-do-san/probes/gai-loi-pham-vi.mjs: bo qua baseline: tep _acceptance/chin-phep-do-cu-do-san/probes/gai-loi-pham-vi.mjs co o cay dang kiem nhung chua co o merge-base 80a754b1da6acf34782096c66526a0c9f5603882 — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/chin-phep-do-cu-do-san/probes/lich-khong-doi.mjs: bo qua baseline: tep _acceptance/chin-phep-do-cu-do-san/probes/lich-khong-doi.mjs co o cay dang kiem nhung chua co o merge-base 80a754b1da6acf34782096c66526a0c9f5603882 — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_ht99 --chay-trong node _acceptance/chin-phep-do-cu-do-san/probes/dot-bien-chon-nap.mjs: bo qua baseline: tep _acceptance/chin-phep-do-cu-do-san/probes/dot-bien-chon-nap.mjs co o cay dang kiem nhung chua co o merge-base 80a754b1da6acf34782096c66526a0c9f5603882 — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/chin-phep-do-cu-do-san/probes/gai-bang-soat.mjs: bo qua baseline: tep _acceptance/chin-phep-do-cu-do-san/probes/gai-bang-soat.mjs co o cay dang kiem nhung chua co o merge-base 80a754b1da6acf34782096c66526a0c9f5603882 — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_ht99b --chay-trong node _acceptance/chin-phep-do-cu-do-san/probes/dot-bien-e2e.mjs: bo qua baseline: tep _acceptance/chin-phep-do-cu-do-san/probes/dot-bien-e2e.mjs co o cay dang kiem nhung chua co o merge-base 80a754b1da6acf34782096c66526a0c9f5603882 — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/chin-phep-do-cu-do-san/probes/do-truoc-hai-chieu.mjs: bo qua baseline: tep _acceptance/chin-phep-do-cu-do-san/probes/do-truoc-hai-chieu.mjs co o cay dang kiem nhung chua co o merge-base 80a754b1da6acf34782096c66526a0c9f5603882 — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/chin-phep-do-cu-do-san/probes/do-lai-hai-chieu.mjs: bo qua baseline: tep _acceptance/chin-phep-do-cu-do-san/probes/do-lai-hai-chieu.mjs co o cay dang kiem nhung chua co o merge-base 80a754b1da6acf34782096c66526a0c9f5603882 — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/chin-phep-do-cu-do-san/probes/ranh-gioi-hang.mjs: bo qua baseline: tep _acceptance/chin-phep-do-cu-do-san/probes/ranh-gioi-hang.mjs co o cay dang kiem nhung chua co o merge-base 80a754b1da6acf34782096c66526a0c9f5603882 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/chin-phep-do-cu-do-san/probes/sau-ho-so-moi.sh: bo qua baseline: tep _acceptance/chin-phep-do-cu-do-san/probes/sau-ho-so-moi.sh co o cay dang kiem nhung chua co o merge-base 80a754b1da6acf34782096c66526a0c9f5603882 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: mọi eval đạt, không eval nào hỏng hay bị chặn.

Ghi chú về giờ: `verified_at` lấy theo dấu giờ của lượt chấm nằm trong run_id của E5 và E9 (20261229085239), dùng chung cho mọi khối; không phải giờ đo riêng từng lệnh.
