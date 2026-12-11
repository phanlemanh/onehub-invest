---
schema_version: 2
feature_slug: dong-chuan-auth-fail
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: f132689d638ce59409921c1d69672a47038260fb
human_signoff: Mạnh 2026-12-10
---

# Evidence Report: dong-chuan-auth-fail

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4, AC-6 | script | PASS |
| E5 | AC-5 | script | PASS |
| E6 | AC-7 | script | PASS |

E6 chạy ở máy thu (Mac mini), không chạy trên M5: xem khối Evidence của E6.

## Evidence

- eval: E1
  run_id: minted-dong-chuan-auth-fail-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.collector
  verified_at: 2026-12-08T06:04:24Z
  output: |
    cd collector && npm run build && node --test dist/test/auth-fail.test.js
    Ma trận ba mã × đồng hồ giả, bốn mã sai dạng, ghi mặc định vào stderr: đạt.
    ℹ duration_ms 147.061417

- eval: E2
  run_id: minted-dong-chuan-auth-fail-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.collector
  verified_at: 2026-12-08T06:04:24Z
  output: |
    cd collector && npm run build && node --test dist/test/s08-auth-fail.test.js
    Bảng 13 ca S08 (401, envelope, 403, 429, lỗi mạng, lượt thành công): đạt.
    ℹ duration_ms 328.365334

- eval: E3
  run_id: minted-dong-chuan-auth-fail-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.collector
  verified_at: 2026-12-08T06:04:24Z
  output: |
    cd collector && npm run build && node --test dist/test/s10-s16-auth-fail.test.js
    Ma trận S10 × {4,5,6,1,0} và S16 × {4,5,1,0}: đạt.
    ℹ duration_ms 3113.255291

- eval: E4
  run_id: minted-dong-chuan-auth-fail-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/dong-chuan-auth-fail/probes/vh1-doc.mjs
  verified_at: 2026-12-08T06:04:24Z
  output: |
    Probe chạy CLI thật năm lượt (S08 401, S10 và S16 thoát 4, S10 và S16 thoát 5), rồi docTinHieu + xet thật.
    KẾT: đạt mọi kỳ vọng

- eval: E5
  run_id: minted-dong-chuan-auth-fail-E5-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/dong-chuan-auth-fail/probes/khong-lo.mjs
  verified_at: 2026-12-08T06:04:24Z
  output: |
    Probe chuỗi canh (token, cookie, mã tài khoản, gốc nguồn) trên dòng AUTH FAIL và toàn bộ đầu ra CLI.
    KẾT: đạt mọi kỳ vọng

- eval: E6
  run_id: tay-r1-E6-maythu-20261208T060334Z
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/dong-chuan-auth-fail/probes/log-job-may-thu.mjs
  verified_at: 2026-12-08T06:03:34Z
  status: PASS — chạy ở máy thu (Mac mini, P3, chỉ đọc plist, không launchctl); M5 không đọc được plist thật nên chép kết quả
  output: |
    gốc checkout chính: /Users/manhphan/dev/onehub-invest
    timLogJob: 30 log job
    com.oneinvest.s08-danh-muc · …/pipeline/logs/s08-weekly.log · có trong timLogJob
    com.oneinvest.s10-bang-hang · …/pipeline/logs/s10-bang-hang.log · có trong timLogJob
    đối chứng: thư mục chỉ có plist S08 → thiếu …/pipeline/logs/s10-bang-hang.log (đúng)
    E6 xanh

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-dong-chuan-auth-fail-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  status: bỏ qua (suite-neu-doi: nhánh không đổi tệp trong vùng của agent) — không phải «đạt»
  verified_at: 2026-12-08T06:04:24Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-dong-chuan-auth-fail-SUITE-lint-r1
  exit_code: 0
  status: bỏ qua (suite-neu-doi: nhánh không đổi tệp trong vùng của app) — không phải «đạt»
  verified_at: 2026-12-08T06:04:24Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-dong-chuan-auth-fail-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 0
  status: bỏ qua (suite-neu-doi: nhánh không đổi tệp trong vùng của app_ui) — không phải «đạt»
  verified_at: 2026-12-08T06:04:24Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-dong-chuan-auth-fail-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2026-12-08T06:04:24Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-dong-chuan-auth-fail-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-12-08T06:04:24Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-dong-chuan-auth-fail-SUITE-test_that-r1
  exit_code: 0
  status: bỏ qua (suite-neu-doi: nhánh không đổi tệp trong vùng của pipeline_that) — không phải «đạt»
  verified_at: 2026-12-08T06:04:24Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-dong-chuan-auth-fail-SUITE-test_lint_rules-r1
  exit_code: 0
  status: bỏ qua (suite-neu-doi: nhánh không đổi tệp trong vùng của ui_lint_rules) — không phải «đạt»
  verified_at: 2026-12-08T06:04:24Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-dong-chuan-auth-fail-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  status: bỏ qua (suite-neu-doi: nhánh không đổi tệp trong vùng của portal_static) — không phải «đạt»
  verified_at: 2026-12-08T06:04:24Z

## Bàn đo trên M5

- Chấm trên M5 ở mã 2060eb8e2e78dd6bc266609f78d4dd007885229a, lượt kit `wf_14cf63dc-e2f` (vòng 1, --no-carry), mở 07:20Z ngày 08/12 lúc tải 1′ là 8,05, song song lượt chấm GT2; diffBase là điểm tách khỏi main 73d009f85.
- Lượt kit chạy E1–E5 và tám lệnh suite. E6 đọc plist launchd thật nên không chạy trên M5: P3 chạy trên Mac mini lúc 06:03:34Z ở cùng mã, thoát 0; dòng eval-tay ghi `may: Mac-mini`.
- Suite: pipeline_a và pipeline_b chạy thật (nhánh đổi LO-TRINH.html nằm trong vùng của hai suite này) và xanh; agent, app, app_ui, pipeline_that, ui_lint_rules, portal_static bị suite-neu-doi bỏ qua vì nhánh chỉ đổi collector/, tài liệu và hồ sơ.
- Kho không khai suite riêng cho collector/; mã collector được kiểm qua `npm run build` (tsc) trong E1–E5 và ba tệp test của nhánh, không chạy toàn bộ `collector npm test`.

## Known limits

## Ngoài hợp đồng

## Analyst

none — moi eval feature deu red tren baseline (co phan biet)

Baseline khong do:
- cd collector && npm run build >/dev/null && node --test dist/test/auth-fail.test.js: exit 127 — lenh/script khong ton tai o cho dung (command not found) — HA TANG CHAM, khong phai san pham do
- cd collector && npm run build >/dev/null && node --test dist/test/s08-auth-fail.test.js: exit 127 — lenh/script khong ton tai o cho dung (command not found) — HA TANG CHAM, khong phai san pham do
- cd collector && npm run build >/dev/null && node --test dist/test/s10-s16-auth-fail.test.js: exit 127 — lenh/script khong ton tai o cho dung (command not found) — HA TANG CHAM, khong phai san pham do
- cd collector && npm run build >/dev/null && cd .. && node _acceptance/dong-chuan-auth-fail/probes/vh1-doc.mjs: bo qua baseline: tep _acceptance/dong-chuan-auth-fail/probes/vh1-doc.mjs co o cay dang kiem nhung chua co o merge-base 73d009f85782d89c83cac6784ea4121f2320e424 — eval moi, chay tren code cu khong phan biet gi
- cd collector && npm run build >/dev/null && cd .. && node _acceptance/dong-chuan-auth-fail/probes/khong-lo.mjs: bo qua baseline: tep _acceptance/dong-chuan-auth-fail/probes/khong-lo.mjs co o cay dang kiem nhung chua co o merge-base 73d009f85782d89c83cac6784ea4121f2320e424 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: E1, E2, E3, E4, E5 đều đạt; không eval nào hỏng. Không có judgment item nên không có panel giám khảo cần người chốt.

### Re-pin lần 1 — 2026-12-10, do ghim lại sau lấy main 759eda607, lượt 2 sau khi nối node_modules (giải xung đột S10, S16; E3 đổi theo hành vi main, chờ Mạnh duyệt)
run_id: repin-20261210T110254Z-64809
sha: f132689d638ce59409921c1d69672a47038260fb · suites: 9 lệnh exit 0 · evals: 6/6 eval máy đạt kỳ vọng
