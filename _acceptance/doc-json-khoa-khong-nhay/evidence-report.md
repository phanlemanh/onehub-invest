---
schema_version: 2
feature_slug: doc-json-khoa-khong-nhay
verdict: BLOCKED
failed_evals: []
reason: "Hai lệnh suite chạy quá 30 phút chưa xong (long_running: 30, ngưỡng vàng mặc định): (1) node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test' — tiến trình 99142 còn chạy lúc dừng chờ, không kill, không chạy lại; có thêm một tiến trình suite-neu-doi (PID 4710) không thuộc lần này, không đụng vào. (2) node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that' — chuyển nền, còn chạy, không kill, không chạy lại. Cách xử lý: chạy lại với timeout công cụ dài hơn, không phải sửa mã. Bảy eval E1–E7 đều xanh."
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: efcc63296e10a37b10b07be84702e036e84d6a53
human_signoff:
---

# Evidence Report: doc-json-khoa-khong-nhay

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | test | PASS |
| E6 | AC-6 | test | PASS |
| E7 | AC-6 | script | PASS |

## Evidence

- eval: E1
  run_id: minted-doc-json-khoa-khong-nhay-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ac6_thuan
  verified_at: 2026-12-17T03:42:07Z
  output: |
    cmd: cd agent && node --import tsx --test tests/cong-anh-ac6.test.ts
    ℹ duration_ms 895.603333
    __EXIT=0

- eval: E2
  run_id: minted-doc-json-khoa-khong-nhay-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ac6_thuan
  verified_at: 2026-12-17T03:42:07Z
  output: |
    cmd: cd agent && node --import tsx --test tests/cong-anh-ac6.test.ts
    ℹ duration_ms 895.603333
    __EXIT=0

- eval: E3
  run_id: minted-doc-json-khoa-khong-nhay-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ac6_thuan
  verified_at: 2026-12-17T03:42:07Z
  output: |
    cmd: cd agent && node --import tsx --test tests/cong-anh-ac6.test.ts
    ℹ duration_ms 895.603333
    __EXIT=0

- eval: E4
  run_id: minted-doc-json-khoa-khong-nhay-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ac6_thuan
  verified_at: 2026-12-17T03:42:07Z
  output: |
    cmd: cd agent && node --import tsx --test tests/cong-anh-ac6.test.ts
    ℹ duration_ms 895.603333
    __EXIT=0

- eval: E5
  run_id: minted-doc-json-khoa-khong-nhay-E5-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ac6_thuan
  verified_at: 2026-12-17T03:42:07Z
  output: |
    cmd: cd agent && node --import tsx --test tests/cong-anh-ac6.test.ts
    ℹ duration_ms 895.603333
    __EXIT=0

- eval: E6
  run_id: minted-doc-json-khoa-khong-nhay-E6-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ac5_thuan
  verified_at: 2026-12-17T03:42:07Z
  output: |
    cmd: node --test pipeline/lib/anh-cong-khai.test.mjs pipeline/lib/anh-cong-khai-khuon.test.mjs && cd agent && node --import tsx --test tests/cong-anh.test.ts tests/cong-anh-khuon.test.ts
    ℹ duration_ms 416.78875
    __EXIT=0

- eval: E7
  run_id: minted-doc-json-khoa-khong-nhay-E7-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ac6_test_cu_khong_doi
  verified_at: 2026-12-17T03:42:07Z
  output: |
    cmd: git diff --exit-code --stat 91de1e894864c9345ce58b1874d8bee204d5085b -- agent/tests/cong-anh.test.ts agent/tests/cong-anh-khuon.test.ts pipeline/lib/anh-cong-khai.test.mjs pipeline/lib/anh-cong-khai-khuon.test.mjs
    __EXIT=0

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-doc-json-khoa-khong-nhay-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  status: CHƯA XONG — chạy quá 30 phút (long_running: 30), tiến trình 99142 còn chạy, không kill, không chạy lại; tệp đầu ra còn rỗng, chưa có dòng tổng kết nên không có mã thoát để báo
  verified_at: 2026-12-17T03:42:07Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-doc-json-khoa-khong-nhay-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-12-17T03:42:07Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-doc-json-khoa-khong-nhay-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 0
  verified_at: 2026-12-17T03:42:07Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-doc-json-khoa-khong-nhay-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2026-12-17T03:42:07Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-doc-json-khoa-khong-nhay-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-12-17T03:42:07Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-doc-json-khoa-khong-nhay-SUITE-test_that-r1
  status: CHƯA XONG — chạy nền quá 30 phút (long_running: 30, giả định ngưỡng vàng mặc định), tiến trình còn sống, không kill, không chạy lại; chưa có dòng tổng kết
  verified_at: 2026-12-17T03:42:07Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-doc-json-khoa-khong-nhay-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-17T03:42:07Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-doc-json-khoa-khong-nhay-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-17T03:42:07Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-doc-json-khoa-khong-nhay-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r1
  exit_code: 0
  verified_at: 2026-12-17T03:42:07Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — mọi eval feature đều red trên baseline (có phân biệt)? Không áp dụng: không eval nào đo được baseline.

Baseline không đo:
- cd agent && node --import tsx --test tests/cong-anh-ac6.test.ts: bo qua baseline: tep agent/tests/cong-anh-ac6.test.ts co o cay dang kiem nhung chua co o merge-base 6e0bf0a348d14d14e6063abb7a11c4896cdc29ff — eval moi, chay tren code cu khong phan biet gi
- node --test pipeline/lib/anh-cong-khai.test.mjs pipeline/lib/anh-cong-khai-khuon.test.mjs && cd agent && node --import tsx --test tests/cong-anh.test.ts tests/cong-anh-khuon.test.ts: bo qua baseline: tep pipeline/lib/anh-cong-khai-khuon.test.mjs co o cay dang kiem nhung chua co o merge-base 6e0bf0a348d14d14e6063abb7a11c4896cdc29ff — eval moi, chay tren code cu khong phan biet gi
- git diff --exit-code --stat 91de1e894864c9345ce58b1874d8bee204d5085b -- agent/tests/cong-anh.test.ts agent/tests/cong-anh-khuon.test.ts pipeline/lib/anh-cong-khai.test.mjs pipeline/lib/anh-cong-khai-khuon.test.mjs: bo qua baseline: tep agent/tests/cong-anh-khuon.test.ts co o cay dang kiem nhung chua co o merge-base 6e0bf0a348d14d14e6063abb7a11c4896cdc29ff — eval moi, chay tren code cu khong phan biet gi

Eval không phân biệt (xanh cả HEAD lẫn baseline): none.

## Variance

none — mọi eval multi-run đều đồng đều (mọi eval chạy một lần, deterministic)

## Iterations

Round 1: E1–E7 đều xanh; hai lệnh suite (agent npm test, pipeline test:that) chạy quá 30 phút chưa xong nên verdict BLOCKED. Cần chạy lại hai lệnh đó với timeout công cụ dài hơn.
