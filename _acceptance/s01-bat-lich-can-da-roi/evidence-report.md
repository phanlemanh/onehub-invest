---
schema_version: 2
feature_slug: s01-bat-lich-can-da-roi
verdict: BLOCKED
failed_evals: [E9c]
reason: "cd pipeline && npm test (E9b) vượt thời lượng khai (long_running) — lệnh chờ trả __QUA_HAN, chưa có dòng __EXIT=; cần chạy lại với thời gian chờ dài hơn, không phải sửa mã"
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 61a97ef433fb12426eaaf54c90c8bae83d270563
human_signoff:
---

# Evidence Report: s01-bat-lich-can-da-roi

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E2b | AC-2 | script | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | script | PASS |
| E5 | AC-5 | test | PASS |
| E6 | AC-6 | script | PASS |
| E8 | AC-8 | script | PASS |
| E9a | AC-9 | test | PASS |
| E9b | AC-9 | test | BLOCKED |
| E9c | AC-9 | test | FAIL |

không chạy theo hồ sơ: E7

## Evidence

- eval: E1
  run_id: minted-s01-bat-lich-can-da-roi-E1-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.zc28_collector
  verified_at: 2026-12-08T08:33:44Z
  output: |
    cd collector && npm run check && npm test
    ℹ duration_ms 75394.585833

- eval: E3
  run_id: minted-s01-bat-lich-can-da-roi-E3-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.zc28_collector
  verified_at: 2026-12-08T08:33:44Z
  output: |
    cùng lượt chạy collector với E1 (npm run check && npm test)
    ℹ duration_ms 75394.585833

- eval: E5
  run_id: minted-s01-bat-lich-can-da-roi-E5-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.zc28_collector
  verified_at: 2026-12-08T08:33:44Z
  output: |
    cùng lượt chạy collector với E1 (npm run check && npm test)
    ℹ duration_ms 75394.585833

- eval: E9a
  run_id: minted-s01-bat-lich-can-da-roi-E9a-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.zc28_collector
  verified_at: 2026-12-08T08:33:44Z
  output: |
    cùng lượt chạy collector với E1 (npm run check && npm test)
    ℹ duration_ms 75394.585833

- eval: E2
  run_id: minted-s01-bat-lich-can-da-roi-E2-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.zc28_nap_lich
  verified_at: 2026-12-08T08:33:44Z
  output: |
    node --test pipeline/tests/import-s01-lich.test.mjs
    ℹ duration_ms 85.620917

- eval: E2b
  run_id: minted-s01-bat-lich-can-da-roi-E2b-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.zc28_ban_tho
  verified_at: 2026-12-08T08:33:44Z
  output: |
    BAN-THO OK

- eval: E4
  run_id: minted-s01-bat-lich-can-da-roi-E4-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.zc28_ban_tho
  verified_at: 2026-12-08T08:33:44Z
  output: |
    cùng lượt chạy probe ban-tho.mjs với E2b
    BAN-THO OK

- eval: E6
  run_id: minted-s01-bat-lich-can-da-roi-E6-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.zc28_dot_bien
  verified_at: 2026-12-08T08:33:44Z
  output: |
    DOT-BIEN-ZC28 OK

- eval: E8
  run_id: minted-s01-bat-lich-can-da-roi-E8-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.zc28_pham_vi
  verified_at: 2026-12-08T08:33:44Z
  output: |
    PHAM-VI OK

- eval: E9b
  run_id: minted-s01-bat-lich-can-da-roi-E9b-r2
  exit_code: 1
  baseline: red
  verifier: config:executors.test.zc28_pipeline
  verified_at: 2026-12-08T08:33:44Z
  output: |
    cd pipeline && npm test — vượt thời lượng khai (long_running), lệnh chờ trả __QUA_HAN, chưa có dòng __EXIT=
    test at tests/s08-danh-muc-nap.test.mjs:1:1
    ✖ tests/s08-danh-muc-nap.test.mjs
      'Promise resolution is still pending but the event loop has already resolved'
    __QUA_HAN

- eval: E9c
  run_id: minted-s01-bat-lich-can-da-roi-E9c-r2
  exit_code: 1
  baseline: red
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-12-08T08:33:44Z
  output: |
    ✔ SLT-DC-9 tập Yêu cầu mẫu không bài nào thành tin
    ✖ SLT-DC-7, SLT-DC-9: tắt rồi bật suy loại, rồi tắt lại — cùng một transaction (900010.9 ms)
      'test timed out after 900000ms'
    ✖ SLT-DC đối chiếu trên DB máy thu (ROLLBACK)
    ℹ tests 37
    ℹ pass 36
    ℹ fail 0
    ℹ cancelled 1
    ℹ duration_ms 5022605.811375

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-s01-bat-lich-can-da-roi-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r2
  exit_code: 0
  verified_at: 2026-12-08T08:33:44Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-s01-bat-lich-can-da-roi-SUITE-lint-r2
  exit_code: 0
  verified_at: 2026-12-08T08:33:44Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-s01-bat-lich-can-da-roi-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r2
  exit_code: 0
  verified_at: 2026-12-08T08:33:44Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-s01-bat-lich-can-da-roi-SUITE-test_a-r2
  exit_code: 0
  verified_at: 2026-12-08T08:33:44Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-s01-bat-lich-can-da-roi-SUITE-test_b-r2
  exit_code: 0
  verified_at: 2026-12-08T08:33:44Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-s01-bat-lich-can-da-roi-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2026-12-08T08:33:44Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-s01-bat-lich-can-da-roi-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2026-12-08T08:33:44Z

Lệnh fail không gắn riêng một eval: không có. Lệnh `node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'` trượt (mã thoát 1), đã gắn với E9c ở trên.

## Known limits

## Ngoài hợp đồng

## Analyst

none — mọi eval feature đều red trên baseline (có phân biệt), ngoại trừ các eval không đo được baseline ở dưới.

Baseline không đo:
- cd collector && npm run check && npm test: exit 127 — lệnh/script không tồn tại ở chỗ đúng (command not found) — HẠ TẦNG CHẬM, không phải sản phẩm đo
- node --test pipeline/tests/import-s01-lich.test.mjs: bỏ qua baseline: tệp pipeline/tests/import-s01-lich.test.mjs có ở cây đang kiểm nhưng chưa có ở merge-base b53155a3bf4163f9a25d9ab8dd1410fa7aed1950 — eval mới, chạy trên code cũ không phân biệt gì
- node _acceptance/s01-bat-lich-can-da-roi/probes/ban-tho.mjs: bỏ qua baseline: tệp _acceptance/s01-bat-lich-can-da-roi/probes/ban-tho.mjs có ở cây đang kiểm nhưng chưa có ở merge-base b53155a3bf4163f9a25d9ab8dd1410fa7aed1950 — eval mới, chạy trên code cũ không phân biệt gì
- node _acceptance/s01-bat-lich-can-da-roi/probes/dot-bien.mjs: bỏ qua baseline: tệp _acceptance/s01-bat-lich-can-da-roi/probes/dot-bien.mjs có ở cây đang kiểm nhưng chưa có ở merge-base b53155a3bf4163f9a25d9ab8dd1410fa7aed1950 — eval mới, chạy trên code cũ không phân biệt gì
- node _acceptance/s01-bat-lich-can-da-roi/probes/pham-vi.mjs: bỏ qua baseline: tệp _acceptance/s01-bat-lich-can-da-roi/probes/pham-vi.mjs có ở cây đang kiểm nhưng chưa có ở merge-base b53155a3bf4163f9a25d9ab8dd1410fa7aed1950 — eval mới, chạy trên code cũ không phân biệt gì

## Variance

none — mọi eval nhiều lượt đều đồng nhất (không eval nào chạy nhiều hơn một lượt)

## Iterations

Round 1: E9c (lệnh trùng chuỗi suite pipeline_that) chạy quá 30 phút, BLOCKED; thêm eval E9c để khai long_running.
Round 2: E9c vẫn trượt — ca SLT-DC-7/SLT-DC-9 quá hạn 900 giây trên DB máy thu và một ca bị huỷ; E9b (cd pipeline && npm test) vượt thời lượng khai nên BLOCKED. Các eval AC-1 đến AC-8 và E9a xanh. Trả về để đối chứng tập ca trượt với origin/main cùng DB lượt, rồi chạy lại với thời gian chờ dài hơn.

