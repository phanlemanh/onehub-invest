---
schema_version: 2
feature_slug: chin-phep-do-cu-do-san
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 037cadc6ed77efd18a7dbf58aac06c587c931f38
human_signoff: Mạnh 2026-12-29
---

# Evidence Report: chin-phep-do-cu-do-san

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS (mang từ vòng 1) |
| E2 | AC-2 | script | PASS (mang từ vòng 1) |
| E3 | AC-3 | script | PASS (mang từ vòng 1) |
| E4 | AC-4 | script | PASS (mang từ vòng 1) |
| E5 | AC-4 | script | PASS (mang từ vòng 1) |
| E6 | AC-5 | script | PASS (mang từ vòng 1) |
| E7 | AC-6 | script | PASS (mang từ vòng 1) |
| E8 | AC-6 | script | PASS (mang từ vòng 1) |
| E9 | AC-7 | script | PASS (mang từ vòng 1) |
| E10 | AC-7 | script | PASS (mang từ vòng 1) |
| E11 | AC-8 | script | PASS |
| E12 | AC-9 | script | PASS (mang từ vòng 1) |
| E13 | AC-7 | script | PASS (mang từ vòng 1) |
| E14 | AC-10 | script | PASS (mang từ vòng 1) |

## Analyst

none — không eval nào được ghi nhận là xanh trên cả nhánh lẫn baseline.

Vòng này chỉ E11 chạy lại, và nó không đo được baseline (lý do ở dưới). Các eval còn lại mang từ round 1 sang; báo cáo round 1 ghi E4, E5, E7, E9 đỏ trên baseline.

Baseline khong do

- node _acceptance/chin-phep-do-cu-do-san/probes/ranh-gioi-hang.mjs: bo qua baseline: tep _acceptance/chin-phep-do-cu-do-san/probes/ranh-gioi-hang.mjs co o cay dang kiem nhung chua co o merge-base 80a754b1da6acf34782096c66526a0c9f5603882 — eval moi, chay tren code cu khong phan biet gi

## Evidence

- eval: E1
  run_id: minted-chin-phep-do-cu-do-san-E1-r1
  exit_code: 0
  verifier: _acceptance/chin-phep-do-cu-do-san/probes/sau-phep.sh
  verified_at: 2026-12-29T08:52:39Z
  carried_from_round: 1
  output: |
    carry-forward tu round 1 — delta khong cham paths cua eval
    SAU-PHEP OK

- eval: E2
  run_id: minted-chin-phep-do-cu-do-san-E2-r1
  exit_code: 0
  verifier: _acceptance/chin-phep-do-cu-do-san/probes/gai-loi-pham-vi.mjs
  verified_at: 2026-12-29T08:52:39Z
  carried_from_round: 1
  output: |
    carry-forward tu round 1 — delta khong cham paths cua eval
    GAI LOI OK: 6 phép, 17 ca đỏ đúng chỗ

- eval: E3
  run_id: minted-chin-phep-do-cu-do-san-E3-r1
  exit_code: 0
  verifier: _acceptance/chin-phep-do-cu-do-san/probes/lich-khong-doi.mjs
  verified_at: 2026-12-29T08:52:39Z
  carried_from_round: 1
  output: |
    carry-forward tu round 1 — delta khong cham paths cua eval
    LICH OK

- eval: E4
  run_id: minted-chin-phep-do-cu-do-san-E4-r1
  exit_code: 0
  verifier: db/db-thu.sh
  verified_at: 2026-12-29T08:52:39Z
  carried_from_round: 1
  output: |
    carry-forward tu round 1 — delta khong cham paths cua eval
    CHON-NAP OK

- eval: E5
  run_id: r1-l5-1-20261229085239
  exit_code: 0
  verifier: db/db-thu.sh
  verified_at: 2026-12-29T08:52:39Z
  carried_from_round: 1
  output: |
    carry-forward tu round 1 — delta khong cham paths cua eval
    BO-QUA-HONG OK

- eval: E6
  run_id: minted-chin-phep-do-cu-do-san-E6-r1
  exit_code: 0
  verifier: db/db-thu.sh
  verified_at: 2026-12-29T08:52:39Z
  carried_from_round: 1
  output: |
    carry-forward tu round 1 — delta khong cham paths cua eval
    DOT BIEN CHON NAP OK

- eval: E7
  run_id: minted-chin-phep-do-cu-do-san-E7-r1
  exit_code: 0
  verifier: config:executors.test.ht46_soat
  verified_at: 2026-12-29T08:52:39Z
  carried_from_round: 1
  output: |
    carry-forward tu round 1 — delta khong cham paths cua eval
    SOAT OK

- eval: E8
  run_id: minted-chin-phep-do-cu-do-san-E8-r1
  exit_code: 0
  verifier: _acceptance/chin-phep-do-cu-do-san/probes/gai-bang-soat.mjs
  verified_at: 2026-12-29T08:52:39Z
  carried_from_round: 1
  output: |
    carry-forward tu round 1 — delta khong cham paths cua eval
    BANG SOAT OK

- eval: E9
  run_id: r1-l9-1-20261229085239
  exit_code: 0
  verifier: config:executors.test.ht46_e2e
  verified_at: 2026-12-29T08:52:39Z
  carried_from_round: 1
  output: |
    carry-forward tu round 1 — delta khong cham paths cua eval
    E2E-CACH-LY OK

- eval: E10
  run_id: minted-chin-phep-do-cu-do-san-E10-r1
  exit_code: 0
  verifier: db/db-thu.sh
  verified_at: 2026-12-29T08:52:39Z
  carried_from_round: 1
  output: |
    carry-forward tu round 1 — delta khong cham paths cua eval
    DOT BIEN E2E OK

- eval: E11
  run_id: minted-chin-phep-do-cu-do-san-E11-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/chin-phep-do-cu-do-san/probes/ranh-gioi-hang.mjs
  verified_at: 2026-12-29T09:36:25Z
  output: |
    RANH GIOI HANG OK

- eval: E12
  run_id: minted-chin-phep-do-cu-do-san-E12-r1
  exit_code: 0
  verifier: _acceptance/chin-phep-do-cu-do-san/probes/sau-ho-so-moi.sh
  verified_at: 2026-12-29T08:52:39Z
  carried_from_round: 1
  output: |
    carry-forward tu round 1 — delta khong cham paths cua eval
    SAU HO SO OK

- eval: E13
  run_id: minted-chin-phep-do-cu-do-san-E13-r1
  exit_code: 0
  verifier: _acceptance/chin-phep-do-cu-do-san/probes/do-truoc-hai-chieu.mjs
  verified_at: 2026-12-29T08:52:39Z
  carried_from_round: 1
  output: |
    carry-forward tu round 1 — delta khong cham paths cua eval
    DO TRUOC HAI CHIEU OK

- eval: E14
  run_id: minted-chin-phep-do-cu-do-san-E14-r1
  exit_code: 0
  verifier: _acceptance/chin-phep-do-cu-do-san/probes/do-lai-hai-chieu.mjs
  verified_at: 2026-12-29T08:52:39Z
  carried_from_round: 1
  output: |
    carry-forward tu round 1 — delta khong cham paths cua eval
    DO LAI OK: 6 ca

### Lệnh suite (hồi quy)

Đầu ra thu được của các lệnh dưới đây chỉ còn dòng xuất xứ máy chấm (M5 phụ). Nó không cho biết `suite-neu-doi` đã chạy hay bỏ qua từng bộ, nên báo cáo không khẳng định điều đó.

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-chin-phep-do-cu-do-san-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r2
  exit_code: 0
  verified_at: 2026-12-29T09:36:25Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-chin-phep-do-cu-do-san-SUITE-lint-r2
  exit_code: 0
  verified_at: 2026-12-29T09:36:25Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-chin-phep-do-cu-do-san-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r2
  exit_code: 0
  verified_at: 2026-12-29T09:36:25Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-chin-phep-do-cu-do-san-SUITE-test_a-r2
  exit_code: 0
  verified_at: 2026-12-29T09:36:25Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-chin-phep-do-cu-do-san-SUITE-test_b-r2
  exit_code: 0
  verified_at: 2026-12-29T09:36:25Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: r2-l7-1-20261229093625
  exit_code: 0
  verified_at: 2026-12-29T09:36:25Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-chin-phep-do-cu-do-san-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2026-12-29T09:36:25Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-chin-phep-do-cu-do-san-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2026-12-29T09:36:25Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-chin-phep-do-cu-do-san-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r2
  exit_code: 0
  verified_at: 2026-12-29T09:36:25Z

## Known limits

## Ngoài hợp đồng

13 mục ngoài hợp đồng từ round 1 chờ người quyết ở Cổng Bằng chứng, ghi trong `review-findings.md`. Round 2 không thêm mục mới.

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: mọi eval đạt, không eval nào hỏng hay bị chặn (cây a13f90d767ffed5df7fb3659e65a6297d33b47a3).

Round 2: E11 và các lệnh suite chạy lại trên cây 037cadc6ed77efd18a7dbf58aac06c587c931f38, đều đạt; 13 eval còn lại mang từ round 1 sang. Giữa hai vòng, phép ranh giới (E11) được sửa để nhận sổ giới hạn máy sinh, chỉ cho thêm dòng của hàng này.

Ghi chú về giờ: `verified_at` của round 2 lấy theo dấu giờ trong run_id của lệnh `pipeline_that` (20261229093625), của các khối mang sang theo giờ round 1; không phải giờ đo riêng từng lệnh.
