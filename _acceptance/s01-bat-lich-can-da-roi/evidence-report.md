---
schema_version: 2
feature_slug: s01-bat-lich-can-da-roi
verdict: BLOCKED
failed_evals: []
reason: "Ba lệnh không có kết quả: (1) E7 — lệnh ghim là chữ mô tả «đo sau gộp — lệnh SQL ở contract.md §Đường đo, trên snapshot của lượt đo thật», không phải lệnh chạy được, shell báo command not found; cần người giao cung cấp lệnh đo thật hoặc sửa phần ghim rồi chạy lại. (2) E9b — `cd pipeline && npm test` chạy quá 30 phút chưa xong (đã chuyển sang nền, tiến trình còn sống, không có kết quả); evals.yaml không khai long_running nên ngưỡng mặc định 30 phút; cần chạy lại với timeout dài hơn. (3) lệnh suite pipeline_that chạy quá 30 phút chưa xong (30m47s, đã chuyển sang nền, còn sống); cần chạy lại với timeout dài hơn hoặc khai long_running. Không eval nào xác định là trượt."
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: dbb8a878047fe2bef5950320ef9b17420b3ce4d8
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
| E7 | AC-7 | script | BLOCKED (lệnh ghim không chạy được, chưa đo) |
| E8 | AC-8 | script | PASS |
| E9a | AC-9 | test | PASS |
| E9b | AC-9 | test | BLOCKED (quá 30 phút chưa xong, không có kết quả) |

## Evidence

- eval: E1
  run_id: minted-s01-bat-lich-can-da-roi-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.zc28_collector
  verified_at: 2026-12-08T02:44:39Z
  output: |
    ℹ duration_ms 75541.011875
    (lệnh `cd collector && npm run check && npm test` xong, mã thoát 0)

- eval: E2
  run_id: minted-s01-bat-lich-can-da-roi-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.zc28_nap_lich
  verified_at: 2026-12-08T02:44:39Z
  output: |
    ℹ duration_ms 87.690292
    (lệnh `node --test pipeline/tests/import-s01-lich.test.mjs` xong, mã thoát 0)

- eval: E2b
  run_id: minted-s01-bat-lich-can-da-roi-E2b-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.zc28_ban_tho
  verified_at: 2026-12-08T02:44:39Z
  output: |
    BAN-THO OK

- eval: E3
  run_id: minted-s01-bat-lich-can-da-roi-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.zc28_collector
  verified_at: 2026-12-08T02:44:39Z
  output: |
    ℹ duration_ms 75541.011875
    (cùng lượt chạy collector với E1)

- eval: E4
  run_id: minted-s01-bat-lich-can-da-roi-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.zc28_ban_tho
  verified_at: 2026-12-08T02:44:39Z
  output: |
    BAN-THO OK

- eval: E5
  run_id: minted-s01-bat-lich-can-da-roi-E5-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.zc28_collector
  verified_at: 2026-12-08T02:44:39Z
  output: |
    ℹ duration_ms 75541.011875
    (cùng lượt chạy collector với E1)

- eval: E6
  run_id: minted-s01-bat-lich-can-da-roi-E6-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.zc28_dot_bien
  verified_at: 2026-12-08T02:44:39Z
  output: |
    DOT-BIEN-ZC28 OK

- eval: E7
  run_id: minted-s01-bat-lich-can-da-roi-E7-r1
  baseline: n-a
  verifier: không khai ref (eval không có config: ref hay script path)
  verified_at: 2026-12-08T02:44:39Z
  output: |
    Không chạy được: lệnh ghim là chữ mô tả, shell báo «command not found». Chưa có số đo AC-7.

- eval: E8
  run_id: minted-s01-bat-lich-can-da-roi-E8-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.zc28_pham_vi
  verified_at: 2026-12-08T02:44:39Z
  output: |
    PHAM-VI OK

- eval: E9a
  run_id: minted-s01-bat-lich-can-da-roi-E9a-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.zc28_collector
  verified_at: 2026-12-08T02:44:39Z
  output: |
    ℹ duration_ms 75541.011875
    (cùng lượt chạy collector với E1)

- eval: E9b
  run_id: minted-s01-bat-lich-can-da-roi-E9b-r1
  baseline: red
  verifier: config:executors.test.zc28_pipeline
  verified_at: 2026-12-08T02:44:39Z
  output: |
    Chưa có kết quả: `cd pipeline && npm test` chạy quá 30 phút (bắt đầu 09:45, đến 10:17 +07 chưa có dòng kết thúc), tiến trình còn sống ở nền. Không có PASS hay trượt.

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-s01-bat-lich-can-da-roi-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-12-08T02:44:39Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-s01-bat-lich-can-da-roi-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-12-08T02:44:39Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-s01-bat-lich-can-da-roi-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 0
  verified_at: 2026-12-08T02:44:39Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-s01-bat-lich-can-da-roi-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2026-12-08T02:44:39Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-s01-bat-lich-can-da-roi-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-12-08T02:44:39Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-s01-bat-lich-can-da-roi-SUITE-test_that-r1
  verified_at: 2026-12-08T02:44:39Z
  ghi chú: chưa có kết quả, chạy quá 30 phút (30m47s), tiến trình còn sống ở nền.

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-s01-bat-lich-can-da-roi-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-08T02:44:39Z
  ghi chú: suite bị bỏ qua vì diff không đổi vùng liên quan (10 tệp đổi ngoài vùng).

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-s01-bat-lich-can-da-roi-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-08T02:44:39Z
  ghi chú: suite bị bỏ qua vì diff không đổi vùng liên quan (10 tệp đổi ngoài vùng).

## Known limits

## Ngoài hợp đồng

## Analyst

none — moi eval feature deu red tren baseline (co phan biet)

Ghi chú: ngoài E9b, các eval feature không đo được baseline (xem dưới), nên «red trên baseline» chỉ xác nhận cho E9b.

Baseline khong do:
- cd collector && npm run check && npm test: exit 127 — lenh/script khong ton tai o cho dung (command not found) — HA TANG CHAM, khong phai san pham do
- node --test pipeline/tests/import-s01-lich.test.mjs: bo qua baseline: tep pipeline/tests/import-s01-lich.test.mjs co o cay dang kiem nhung chua co o merge-base b53155a3bf4163f9a25d9ab8dd1410fa7aed1950 — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/s01-bat-lich-can-da-roi/probes/ban-tho.mjs: bo qua baseline: tep _acceptance/s01-bat-lich-can-da-roi/probes/ban-tho.mjs co o cay dang kiem nhung chua co o merge-base b53155a3bf4163f9a25d9ab8dd1410fa7aed1950 — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/s01-bat-lich-can-da-roi/probes/dot-bien.mjs: bo qua baseline: tep _acceptance/s01-bat-lich-can-da-roi/probes/dot-bien.mjs co o cay dang kiem nhung chua co o merge-base b53155a3bf4163f9a25d9ab8dd1410fa7aed1950 — eval moi, chay tren code cu khong phan biet gi
- "đo sau gộp — lệnh SQL ở contract.md §Đường đo, trên snapshot của lượt đo thật": exit 127 — lenh/script khong ton tai o cho dung (command not found) — HA TANG CHAM, khong phai san pham do
- node _acceptance/s01-bat-lich-can-da-roi/probes/pham-vi.mjs: bo qua baseline: tep _acceptance/s01-bat-lich-can-da-roi/probes/pham-vi.mjs co o cay dang kiem nhung chua co o merge-base b53155a3bf4163f9a25d9ab8dd1410fa7aed1950 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: BLOCKED — E7 (lệnh ghim không chạy được), E9b và suite pipeline_that (quá 30 phút chưa xong). Không eval nào trượt; cần lệnh đo E7 thật và chạy lại hai lệnh dài với timeout lớn hơn.

