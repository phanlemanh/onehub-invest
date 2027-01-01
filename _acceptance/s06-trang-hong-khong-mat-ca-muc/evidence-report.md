---
schema_version: 2
feature_slug: s06-trang-hong-khong-mat-ca-muc
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 55d02b3236e525d042bdd1b4535c3caf28e937df
human_signoff: Mạnh 2027-01-02
---

# Evidence Report: s06-trang-hong-khong-mat-ca-muc

lệnh eval chạy với môi trường của phiên chấm — kho chưa khai feature_loop.eval_blank_env


Vòng 2: mười eval E1–E10 và chín lệnh suite đều đạt trên cây `55d02b323`.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | test | PASS |
| E6 | AC-1 | script | PASS |
| E7 | AC-2 | test | PASS |
| E8 | AC-5 | test | PASS |
| E9 | AC-5 | test | PASS |
| E10 | AC-5 | test | PASS |

## Evidence

`verified_at` của mọi khối là giờ gọi vòng 2 (`invokedAt` trong `s4-args-r2.json`), không phải giờ xong của từng lệnh. `output` là đuôi nhật ký do bước chạy máy trả về.

- eval: E1
  run_id: minted-s06-trang-hong-khong-mat-ca-muc-E1-r2
  exit_code: 0
  baseline: n-a
  verifier: pipeline/scripts/quet-muc-s06.test.mjs
  verified_at: 2027-01-01T16:31:34Z
  output: |
    ℹ duration_ms 529.927167

    __EXIT=0

- eval: E2
  run_id: minted-s06-trang-hong-khong-mat-ca-muc-E2-r2
  exit_code: 0
  baseline: n-a
  verifier: pipeline/scripts/quet-muc-s06.test.mjs
  verified_at: 2027-01-01T16:31:34Z
  output: |
    ℹ duration_ms 598.320042

    __EXIT=0

- eval: E3
  run_id: minted-s06-trang-hong-khong-mat-ca-muc-E3-r2
  exit_code: 0
  baseline: n-a
  verifier: pipeline/scripts/quet-muc-s06.test.mjs
  verified_at: 2027-01-01T16:31:34Z
  output: |
    ℹ duration_ms 5191.3135

    __EXIT=0

- eval: E4
  run_id: minted-s06-trang-hong-khong-mat-ca-muc-E4-r2
  exit_code: 0
  baseline: n-a
  verifier: pipeline/scripts/s06-thu-do-ca-luot.test.mjs
  verified_at: 2027-01-01T16:31:34Z
  output: |
    ℹ duration_ms 1118.094916

    __EXIT=0

- eval: E5
  run_id: minted-s06-trang-hong-khong-mat-ca-muc-E5-r2
  exit_code: 0
  baseline: n-a
  verifier: pipeline/scripts/quet-muc-s06.test.mjs
  verified_at: 2027-01-01T16:31:34Z
  output: |
    ℹ duration_ms 237.555583

    __EXIT=0

- eval: E6
  run_id: minted-s06-trang-hong-khong-mat-ca-muc-E6-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/s06-trang-hong-khong-mat-ca-muc/probes/ban-pha.mjs
  verified_at: 2027-01-01T16:31:34Z
  output: |
    BẢN PHÁ ĐẠT: 24/24

    __EXIT=0

- eval: E7
  run_id: minted-s06-trang-hong-khong-mat-ca-muc-E7-r2
  exit_code: 0
  baseline: n-a
  verifier: db/db-thu.sh
  verified_at: 2027-01-01T16:31:34Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3

    __EXIT=0

- eval: E8
  run_id: minted-s06-trang-hong-khong-mat-ca-muc-E8-r2
  exit_code: 0
  baseline: n-a
  verifier: pipeline/scripts/hang-viec-bong-thuan.test.mjs
  verified_at: 2027-01-01T16:31:34Z
  output: |
    ℹ duration_ms 672.816083

    __EXIT=0

- eval: E9
  run_id: minted-s06-trang-hong-khong-mat-ca-muc-E9-r2
  exit_code: 0
  baseline: n-a
  verifier: db/db-thu.sh
  verified_at: 2027-01-01T16:31:34Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3

    __EXIT=0

- eval: E10
  run_id: minted-s06-trang-hong-khong-mat-ca-muc-E10-r2
  exit_code: 0
  baseline: n-a
  verifier: db/db-thu.sh
  verified_at: 2027-01-01T16:31:34Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3

    __EXIT=0

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-s06-trang-hong-khong-mat-ca-muc-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r2
  exit_code: 0
  verified_at: 2027-01-01T16:31:34Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-s06-trang-hong-khong-mat-ca-muc-SUITE-lint-r2
  exit_code: 0
  verified_at: 2027-01-01T16:31:34Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-s06-trang-hong-khong-mat-ca-muc-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r2
  exit_code: 0
  verified_at: 2027-01-01T16:31:34Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-s06-trang-hong-khong-mat-ca-muc-SUITE-test_a-r2
  exit_code: 0
  verified_at: 2027-01-01T16:31:34Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-s06-trang-hong-khong-mat-ca-muc-SUITE-test_b-r2
  exit_code: 0
  verified_at: 2027-01-01T16:31:34Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-s06-trang-hong-khong-mat-ca-muc-SUITE-test_that-r2
  exit_code: 0
  verified_at: 2027-01-01T16:31:34Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-s06-trang-hong-khong-mat-ca-muc-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2027-01-01T16:31:34Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-s06-trang-hong-khong-mat-ca-muc-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2027-01-01T16:31:34Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-s06-trang-hong-khong-mat-ca-muc-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r2
  exit_code: 0
  verified_at: 2027-01-01T16:31:34Z

Ghi chú về suite `pipeline_that` (lệnh đã chặn vòng 1): nhật ký `.acceptance-runs/s06-trang-hong-khong-mat-ca-muc/s4-lenh-dai/r2-l16-1-20270101163134.log` cho thấy suite chạy thật trên M5-3, 37 ca đạt. Bộ chạy bỏ qua một ca chỉ dành cho máy thu (`ops-facts-so-tong-hop.test.mjs`, ON22-AC-10), vì máy chấm mang vai máy phát triển.

## Known limits

## Ngoài hợp đồng

## Analyst

carried tu round 1 — baseline khong do lai round nay

Baseline khong do: `evals.yaml` không đổi từ vòng 1 nên vòng này không đo lại, mọi khối ghi `baseline: n-a`. Danh sách eval không phân biệt mang sang từ vòng 1 là rỗng. Vòng 1 cũng ghi `n-a` cho mọi eval, nên danh sách rỗng này không chứng minh rằng eval nào cũng phân biệt được bản cũ với bản mới bằng A/B. Chiều đỏ của E1–E5 dựa vào các bản phá của E6.

## Variance

none — không eval nào chạy nhiều lần.

## Iterations

Round 1: BLOCKED — E1–E10 đạt; lệnh suite `pipeline_that` bị bước chờ dừng ở khoảng 35 phút dù `_acceptance/config.yaml` khai 180 phút. Vòng soát nêu một lỗi trong hợp đồng (AC-5: phần chạy bóng phân loại sai lượt bị chặn khi đang chia nhỏ trang đầu), sửa ở commit `e06a54dd3`.

Round 2: PASS — E1–E10 và chín lệnh suite đạt trên `55d02b323`.
