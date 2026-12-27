---
schema_version: 2
feature_slug: bo-lich-s16-khoi-canh-bao
verdict: REJECT
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 6ce125234c43ffa600c0def80765dedb7bb66e51
human_signoff:
---

# Evidence Report: bo-lich-s16-khoi-canh-bao

Bốn eval của hợp đồng đều đạt. Vòng này vẫn REJECT vì lệnh suite `pipeline_that` chạy trượt. Lệnh này không gắn eval nào, nên `failed_evals` để trống.

- Lệnh trượt: `node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'`.
- Số ca: 37 ca, 35 đạt, 2 trượt. Đoạn cuối đầu ra chỉ gọi tên một mục trượt là «SLT-DC-7, SLT-DC-9: tắt rồi bật suy loại, rồi tắt lại — cùng một transaction» (`pipeline/scripts/transform-zalo-loai-tin-doi-chieu.test.mjs`). Mục trượt còn lại không hiện trong đoạn này.
- Nguyên nhân: chưa xác định. E4 đạt, tức là nhánh không sửa tệp nào trong `pipeline/`. Lệnh này không có số đối chứng trên code cũ.

Review mã ghi 2 mục trong hợp đồng (AC-3, mức thấp) và 2 mục ngoài hợp đồng. Chi tiết ở review-findings.md.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | script | PASS |
| E3 | AC-3 | script | PASS |
| E4 | AC-4 | script | PASS |

## Evidence

- eval: E1
  run_id: minted-bo-lich-s16-khoi-canh-bao-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bo-lich-s16-khoi-canh-bao/rang/ca.sh
  verified_at: 2026-12-27T02:16:17Z
  output: |
    ĐẠT bang

    __EXIT=0

- eval: E2
  run_id: minted-bo-lich-s16-khoi-canh-bao-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bo-lich-s16-khoi-canh-bao/rang/may-thu.sh
  verified_at: 2026-12-27T02:16:17Z
  output: |
    ĐẠT may-thu

    __EXIT=0

- eval: E3
  run_id: minted-bo-lich-s16-khoi-canh-bao-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bo-lich-s16-khoi-canh-bao/rang/ca.sh
  verified_at: 2026-12-27T02:16:17Z
  output: |
    ĐẠT bat-lai

    __EXIT=0

- eval: E4
  run_id: minted-bo-lich-s16-khoi-canh-bao-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bo-lich-s16-khoi-canh-bao/rang/pham-vi.sh
  verified_at: 2026-12-27T02:16:17Z
  output: |
    ĐẠT pham-vi

    __EXIT=0

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-bo-lich-s16-khoi-canh-bao-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-12-27T02:16:17Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-bo-lich-s16-khoi-canh-bao-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-12-27T02:16:17Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-bo-lich-s16-khoi-canh-bao-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 0
  verified_at: 2026-12-27T02:16:17Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-bo-lich-s16-khoi-canh-bao-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2026-12-27T02:16:17Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-bo-lich-s16-khoi-canh-bao-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-12-27T02:16:17Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-bo-lich-s16-khoi-canh-bao-SUITE-test_that-r1
  exit_code: 1
  verified_at: 2026-12-27T02:16:17Z
  output: |
    ── tổng 15 đơn vị trên 1 thợ · 7687 s
    ✖ SLT-DC-7, SLT-DC-9: tắt rồi bật suy loại, rồi tắt lại — cùng một transaction (1962752.439958ms)
    ℹ tests 37
    ℹ suites 3
    ℹ pass 35
    ℹ fail 2
    ℹ cancelled 0
    ℹ skipped 0
    may-phu-xuat-xu: M5-4 phu-4
    __EXIT=1

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-bo-lich-s16-khoi-canh-bao-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-27T02:16:17Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-bo-lich-s16-khoi-canh-bao-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-27T02:16:17Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-bo-lich-s16-khoi-canh-bao-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r1
  exit_code: 0
  verified_at: 2026-12-27T02:16:17Z

## Known limits

## Ngoài hợp đồng

Có 2 mục ngoài hợp đồng (mức thấp) chờ người quyết, chi tiết ở review-findings.md.

## Analyst

carried tu round 1 — baseline khong do lai round nay

Danh sách eval không phân biệt (xanh ở cả hai phía): none. Baseline của E1–E4 không đo (n-a), nên chưa chứng được bằng so sánh A/B rằng các eval phân biệt được code cũ với code mới.

### Baseline khong do

- E1, E3 (`rang/ca.sh`), E2 (`rang/may-thu.sh`), E4 (`rang/pham-vi.sh`): tệp lệnh chưa có ở merge-base 56a1c7958199e4345d1198a6449b819466f4817c. Đây là eval mới, chạy trên code cũ không phân biệt gì.

## Variance

none — không eval nào chạy nhiều lần.

## Iterations

Round 1 (lượt trước, cây 27f01cf128a3ff7d040668120eabebc898beee9b): BLOCKED — E1–E4 đạt, lệnh suite `pipeline_that` chưa chạy xong.

Round 1 (lượt này): REJECT — E1–E4 đạt, lệnh suite `pipeline_that` chạy xong và trượt 2 trong 37 ca. Trả về bước làm.

Ghi chú về giờ: `verified_at` chỉ ghi ngày, vì giờ chạy của từng lệnh trong lượt này không ghi được.
