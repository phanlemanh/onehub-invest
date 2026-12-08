---
schema_version: 2
feature_slug: kho-thuoc-tinh-du-an
verdict: REJECT
failed_evals: ["E1","E2","E3","E4","E5","E6","E7","E8"]
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 9312bc1248fcd6d4ced859bb23cc6ff33f65c7b0
human_signoff:
---

# Evidence Report: kho-thuoc-tinh-du-an

Vòng 2. Verdict REJECT: tám eval E1 đến E8 cùng chạy qua một lệnh `test-hang.sh` và lệnh này thoát khác 0. Lệnh có 61 ca, 60 xanh, 1 đỏ. Ca đỏ là KTT-AC-2 «khoá nút sai dạng hay nút không có bị từ chối». Với khoá node:0 ở Subdivision, thông báo thật là «field_assertions: không có nút node:0», không phải lời từ chối đúng dạng mà ca ghim. Đột biến «bỏ kiểm dạng khoá nút» cũng không làm đỏ ca node:abc. Vì tám eval dùng chung một lệnh, máy gán trạng thái đỏ cho cả tám; chỉ E2 (AC-2) có ca đỏ cụ thể.

Lượt bị loại vì hạ tầng (không giấu): trước lượt này có một lượt vòng 2 ở d5a15243 bị loại, hồ sơ ở `.acceptance-runs/kho-thuoc-tinh-du-an/r2-wf_ff820c12/`. Ba dấu hỏng hạ tầng: data-api nạp module thiếu `pg`, ca GTA-AC-8 đỏ, suite agent đỏ ở mức tệp. Gốc là worktree chấm thiếu node_modules của agent và data-api; GS phán không tính vòng (lệ HT58 05/12).

Đính chính nguyên nhân đỏ (đọc từ nhật ký `.acceptance-runs/kho-thuoc-tinh-du-an/s4-lenh-dai/r2-l1-1-20261208060154.log`): lượt mã thật của test-hang.sh XANH — tests 61, pass 61, fail 0, skipped 0, đủ ca ✔ KTT-AC-1 đến KTT-AC-8; bốn bộ đúc nút S08, S09, S16 xanh, S06 chỉ đỏ ca MS6-AC-1 đỏ sẵn như bản gốc. Lệnh thoát 1 ở đột biến thứ sáu «bỏ kiểm dạng khoá nút»: đột biến CÓ làm ca «KTT-AC-2 khoá nút sai dạng hay nút không có bị từ chối» đỏ, nhưng đỏ ở khoá đầu vòng node:0 (lời «không có nút node:0»), còn probe ghim tên ca có «node:abc» nên báo không khớp. Lệnh dừng ở đó, 19 đột biến sau chưa chạy, gồm hai đột biến mới «giấy tờ nút theo chín mã của tin» và «kiểm đêm xét giấy tờ ở tin theo trục dự án». Sửa nằm ở chuỗi ca ghim trong test-hang.sh hoặc cách test lặp khoá, không ở migration.

Lệnh fail không gắn eval riêng: `bash _acceptance/kho-thuoc-tinh-du-an/probes/test-hang.sh` (gắn chung E1 đến E8).

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | FAIL |
| E2 | AC-2 | test | FAIL |
| E3 | AC-3 | test | FAIL |
| E4 | AC-4 | test | FAIL |
| E5 | AC-5 | test | FAIL |
| E6 | AC-6 | test | FAIL |
| E7 | AC-7 | test | FAIL |
| E8 | AC-8 | test | FAIL |
| E9 | AC-9 | script | PASS |
| E10 | AC-3 | script | PASS |
| E10b | AC-3 | script | PASS |
| E11 | AC-3 | script | PASS |

## Evidence

- eval: E1
  run_id: minted-kho-thuoc-tinh-du-an-E1-r2
  exit_code: 1
  baseline: n-a
  verifier: _acceptance/kho-thuoc-tinh-du-an/probes/test-hang.sh
  verified_at: 2026-12-08T06:01:54Z
  output: |
    Lệnh chung E1 đến E8: tests 61, pass 60, fail 1.
    Ca đỏ duy nhất nằm ở KTT-AC-2 (xem E2); các ca KTT-AC-1 không đỏ riêng nhưng lệnh chung thoát khác 0.

- eval: E2
  run_id: minted-kho-thuoc-tinh-du-an-E2-r2
  exit_code: 1
  baseline: n-a
  verifier: _acceptance/kho-thuoc-tinh-du-an/probes/test-hang.sh
  verified_at: 2026-12-08T06:01:54Z
  output: |
    test at scripts/kho-thuoc-tinh-du-an.test.mjs:216:1
    KTT-AC-2 khoá nút sai dạng hay nút không có bị từ chối
    AssertionError: khoá node:0 ở Subdivision không bị từ chối đúng lời: field_assertions: không có nút node:0
    ĐỎ: đột biến «bỏ kiểm dạng khoá nút» không làm đỏ «KTT-AC-2 khoá node:abc ở Subdivision không bị từ chối đúng lời»

- eval: E3
  run_id: minted-kho-thuoc-tinh-du-an-E3-r2
  exit_code: 1
  baseline: n-a
  verifier: _acceptance/kho-thuoc-tinh-du-an/probes/test-hang.sh
  verified_at: 2026-12-08T06:01:54Z
  output: |
    Lệnh chung E1 đến E8 thoát khác 0 do ca KTT-AC-2; ca KTT-AC-3 không đỏ riêng trong đuôi log.

- eval: E4
  run_id: minted-kho-thuoc-tinh-du-an-E4-r2
  exit_code: 1
  baseline: n-a
  verifier: _acceptance/kho-thuoc-tinh-du-an/probes/test-hang.sh
  verified_at: 2026-12-08T06:01:54Z
  output: |
    Lệnh chung E1 đến E8 thoát khác 0 do ca KTT-AC-2; ca KTT-AC-4 không đỏ riêng trong đuôi log.

- eval: E5
  run_id: minted-kho-thuoc-tinh-du-an-E5-r2
  exit_code: 1
  baseline: n-a
  verifier: _acceptance/kho-thuoc-tinh-du-an/probes/test-hang.sh
  verified_at: 2026-12-08T06:01:54Z
  output: |
    Lệnh chung E1 đến E8 thoát khác 0 do ca KTT-AC-2; ca KTT-AC-5 không đỏ riêng trong đuôi log.

- eval: E6
  run_id: minted-kho-thuoc-tinh-du-an-E6-r2
  exit_code: 1
  baseline: n-a
  verifier: _acceptance/kho-thuoc-tinh-du-an/probes/test-hang.sh
  verified_at: 2026-12-08T06:01:54Z
  output: |
    KTT-AC-6 hai lượt --ghi cùng lúc không nhân dòng: xanh.
    Lệnh chung E1 đến E8 thoát khác 0 do ca KTT-AC-2.

- eval: E7
  run_id: minted-kho-thuoc-tinh-du-an-E7-r2
  exit_code: 1
  baseline: n-a
  verifier: _acceptance/kho-thuoc-tinh-du-an/probes/test-hang.sh
  verified_at: 2026-12-08T06:01:54Z
  output: |
    Sáu ca KTT-AC-7 (Ecopark mất legal_note, giá trị khác thì dừng, rào khoá trùng tên, nút mang khoá cấm, meta không phải object, chạy lại 026): xanh.
    Lệnh chung E1 đến E8 thoát khác 0 do ca KTT-AC-2.

- eval: E8
  run_id: minted-kho-thuoc-tinh-du-an-E8-r2
  exit_code: 1
  baseline: n-a
  verifier: _acceptance/kho-thuoc-tinh-du-an/probes/test-hang.sh
  verified_at: 2026-12-08T06:01:54Z
  output: |
    Bốn ca KTT-AC-8 (sổ khớp RESO, sáu điều kiện, DB thử khớp sổ, kiểm đêm): xanh.
    Lệnh chung E1 đến E8 thoát khác 0 do ca KTT-AC-2.

- eval: E9
  run_id: minted-kho-thuoc-tinh-du-an-E9-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/kho-thuoc-tinh-du-an/probes/ap-thu-ban-chep.sh
  verified_at: 2026-12-08T06:01:54Z
  output: |
    ap-thu-ban-chep: xanh

- eval: E10
  run_id: minted-kho-thuoc-tinh-du-an-E10-r2
  exit_code: 0
  baseline: red
  verifier: config:executors.suite.pipeline_a
  verified_at: 2026-12-08T06:01:54Z
  output: |
    nửa A bộ test pipeline xanh, duration_ms 591733

- eval: E10b
  run_id: minted-kho-thuoc-tinh-du-an-E10b-r2
  exit_code: 0
  baseline: red
  verifier: config:executors.suite.pipeline_b
  verified_at: 2026-12-08T06:01:54Z
  output: |
    nửa B bộ test pipeline xanh, duration_ms 140120

- eval: E11
  run_id: minted-kho-thuoc-tinh-du-an-E11-r2
  exit_code: 0
  baseline: red
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-12-08T06:01:54Z
  output: |
    suite pipeline_that xanh, duration_ms 3283179

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-kho-thuoc-tinh-du-an-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r2
  exit_code: 0
  verified_at: 2026-12-08T06:01:54Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-kho-thuoc-tinh-du-an-SUITE-lint-r2
  exit_code: 0
  verified_at: 2026-12-08T06:01:54Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-kho-thuoc-tinh-du-an-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r2
  exit_code: 0
  verified_at: 2026-12-08T06:01:54Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-kho-thuoc-tinh-du-an-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2026-12-08T06:01:54Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-kho-thuoc-tinh-du-an-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2026-12-08T06:01:54Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-kho-thuoc-tinh-du-an-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r2
  exit_code: 0
  verified_at: 2026-12-08T06:01:54Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — mọi eval feature đều red trên baseline (có phân biệt) hoặc không đo được baseline (xem dưới).

Baseline không đo:
- bash _acceptance/kho-thuoc-tinh-du-an/probes/test-hang.sh: bỏ qua baseline: tệp _acceptance/kho-thuoc-tinh-du-an/probes/test-hang.sh có ở cây đang kiểm nhưng chưa có ở merge-base 79d487fa4c51881eec50a7854b2ad5eccfe7da4e — eval mới, chạy trên code cũ không phân biệt gì
- bash _acceptance/kho-thuoc-tinh-du-an/probes/ap-thu-ban-chep.sh: bỏ qua baseline: tệp _acceptance/kho-thuoc-tinh-du-an/probes/ap-thu-ban-chep.sh có ở cây đang kiểm nhưng chưa có ở merge-base 79d487fa4c51881eec50a7854b2ad5eccfe7da4e — eval mới, chạy trên code cũ không phân biệt gì

Hội đồng judge: không có eval judgment nào trong hợp đồng này; không có panel để chấm.

## Variance

none — mọi eval nhiều lượt đều đồng nhất (mọi eval chạy một lượt, deterministic).

## Iterations

Round 2: E1 đến E8 đỏ — lệnh chung test-hang.sh có 1 ca đỏ KTT-AC-2 (khoá node:0 ở Subdivision bị từ chối bằng lời «không có nút node:0» thay vì lời kiểm dạng khoá; đột biến bỏ kiểm dạng khoá không làm đỏ ca node:abc). Trả về triển khai. Lịch sử round 1 không được truyền vào vòng này.
