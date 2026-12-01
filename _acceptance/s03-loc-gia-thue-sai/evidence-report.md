---
schema_version: 2
feature_slug: s03-loc-gia-thue-sai
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 3ffe2499e095ef992696c112063531b3243bc877
human_signoff: Mạnh 2026-11-29
---

# Evidence Report: s03-loc-gia-thue-sai

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | test | PASS |
| E6 | AC-6 | script | PASS |
| E7 | AC-7 | test | PASS |
| E8 | AC-7 | test | PASS |
| E9 | AC-7 | test | PASS |
| E10 | AC-7 | test | PASS |

## Evidence

- eval: E1
  run_id: minted-s03-loc-gia-thue-sai-E1-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pl44_unit
  verified_at: 2026-11-28T17:41:25Z
  output: |
    node --test pipeline/scripts/s03-loc-gia-thue-sai.test.mjs
    ℹ duration_ms 178.5745

- eval: E2
  run_id: minted-s03-loc-gia-thue-sai-E2-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pl44_unit
  verified_at: 2026-11-28T17:41:25Z
  output: |
    node --test pipeline/scripts/s03-loc-gia-thue-sai.test.mjs
    ℹ duration_ms 178.5745

- eval: E3
  run_id: minted-s03-loc-gia-thue-sai-E3-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pl44_unit
  verified_at: 2026-11-28T17:41:25Z
  output: |
    node --test pipeline/scripts/s03-loc-gia-thue-sai.test.mjs
    ℹ duration_ms 178.5745

- eval: E4
  run_id: minted-s03-loc-gia-thue-sai-E4-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pl44_unit
  verified_at: 2026-11-28T17:41:25Z
  output: |
    node --test pipeline/scripts/s03-loc-gia-thue-sai.test.mjs
    ℹ duration_ms 178.5745

- eval: E5
  run_id: minted-s03-loc-gia-thue-sai-E5-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pl44_ac5
  verified_at: 2026-11-28T17:41:25Z
  output: |
    ca PL44-AC-5 trên DB riêng oneinvest_suite_pl44
    ℹ duration_ms 63096.957708

- eval: E6
  run_id: minted-s03-loc-gia-thue-sai-E6-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.pl44_do_that
  verified_at: 2026-11-28T17:41:25Z
  output: |
    do-gia-thue-sai.test xanh; do-gia-thue-sai.mjs --kiem trên bản chép
    KẾT: đạt

- eval: E7
  run_id: minted-s03-loc-gia-thue-sai-E7-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pl44_hoi_quy
  verified_at: 2026-11-28T17:41:25Z
  output: |
    diff so với edb8a9cb9 chỉ thêm dòng; tám tệp test hồi quy xanh
    ℹ duration_ms 595813.455458

- eval: E8
  run_id: minted-s03-loc-gia-thue-sai-E8-r3
  exit_code: 0
  baseline: red
  verifier: config:executors.suite.pipeline_a
  verified_at: 2026-11-28T17:41:25Z
  output: |
    npm run test:a
    ℹ duration_ms 236226.835916

- eval: E9
  run_id: minted-s03-loc-gia-thue-sai-E9-r3
  exit_code: 0
  baseline: red
  verifier: config:executors.suite.pipeline_b
  verified_at: 2026-11-28T17:41:25Z
  output: |
    npm run test:b
    ℹ duration_ms 121829.515708

- eval: E10
  run_id: minted-s03-loc-gia-thue-sai-E10-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-11-28T17:41:25Z
  output: |
    npm run test:that
    ℹ duration_ms 2585038.849958

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-s03-loc-gia-thue-sai-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r3
  exit_code: 0
  verified_at: 2026-11-28T17:41:25Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-s03-loc-gia-thue-sai-SUITE-lint-r3
  exit_code: 0
  verified_at: 2026-11-28T17:41:25Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-s03-loc-gia-thue-sai-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r3
  exit_code: 0
  verified_at: 2026-11-28T17:41:25Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-s03-loc-gia-thue-sai-SUITE-test_lint_rules-r3
  exit_code: 0
  verified_at: 2026-11-28T17:41:25Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-s03-loc-gia-thue-sai-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r3
  exit_code: 0
  verified_at: 2026-11-28T17:41:25Z

Ghi chú phiên chấm M5 (sau lượt, không đổi verdict của kit): vòng 3 (vòng cuối trong trần) trên 4401d08ec4b8fa6bb09a7f805ace6780d6e90325 bằng kit 2.37.0; soát 4401d08ec-20261129T002116 chỉ đỏ QV-AC-5. Trước vòng, chạy thử riêng lệnh E6 trên bản chép 08:58Z (không tính vòng): ô một 43 → 0, ô hai 6 → 6, ô ba 0, dòng thông tin «số offer_id thuê có tháng đổi vì gom lại: 1» (bài 68758fbd…), KẾT đạt; do-gia-thue-sai.test 9/9 gồm ca đối chứng âm (bài thuê có tháng rời kho hay gom vào tin bán → thước đỏ gọi tên bài). Mọi eval E1–E10 PASS, mọi suite trong vòng thoát 0; E10 là pipeline_that trong vòng (long_running 90), vai máy phát triển bỏ qua có tên ON22-AC-10 (HT33). Phép đo ô ba đổi sang đếm theo BÀI theo lời GS phán sau Cổng Phạm vi (decisions.jsonl), chữ AC-6 không đổi. Kit báo runLogWriteFailed — run-log do phiên chấm ghi.

## Known limits

## Ngoài hợp đồng

## Analyst

none — moi eval feature deu red tren baseline (co phan biet)

Ghi chú: E8 và E9 có baseline red. Các eval khác có baseline n-a, lý do ở mục dưới.

Baseline khong do
- node --test pipeline/scripts/s03-loc-gia-thue-sai.test.mjs: bo qua baseline: tep pipeline/scripts/s03-loc-gia-thue-sai.test.mjs co o cay dang kiem nhung chua co o merge-base 0dcc9780a902b46e5872ac1ad7549c2ead08a5e8 — eval moi, chay tren code cu khong phan biet gi
- set -o pipefail; cd pipeline && bash ../db/db-thu.sh oneinvest_suite_pl44 --chay node --test --test-name-pattern 'PL44-AC-5' scripts/s03-loc-gia-thue-sai.itest.mjs 2>&1 | awk '{print > "/dev/stderr"} /^ℹ pass /{p=$3} /^ℹ fail /{f=$3} /^ℹ skipped /{s=$3} END{exit !(p>=1 && f==0 && s==0)}': bo qua baseline: tep pipeline/scripts/s03-loc-gia-thue-sai.itest.mjs co o cay dang kiem nhung chua co o merge-base 0dcc9780a902b46e5872ac1ad7549c2ead08a5e8 — eval moi, chay tren code cu khong phan biet gi
- cd pipeline && node --test scripts/do-gia-thue-sai.test.mjs && bash ../db/db-thu.sh oneinvest_suite_pl44_that --chay node scripts/do-gia-thue-sai.mjs --kiem: bo qua baseline: tep pipeline/scripts/do-gia-thue-sai.test.mjs co o cay dang kiem nhung chua co o merge-base 0dcc9780a902b46e5872ac1ad7549c2ead08a5e8 — eval moi, chay tren code cu khong phan biet gi
- git diff edb8a9cb9d97afd7c13b9c65cb96d673a1e61dee -- pipeline/scripts/transform-zalo-loai-tin.test.mjs pipeline/scripts/transform-zalo-loai-tin-doi-chieu.test.mjs pipeline/scripts/yeu-cau-khong-thanh-tin-thue.test.mjs pipeline/scripts/s03-thu-lai-tin-roi-oan.test.mjs pipeline/scripts/gia-ty-chan-dong.test.mjs pipeline/scripts/gia-ty-sau-khoang-trang.test.mjs pipeline/scripts/va-doc-tin.test.mjs pipeline/scripts/cam-mau-s03.test.mjs | grep -q "^-[^-]" && exit 1; node --test pipeline/scripts/transform-zalo-loai-tin.test.mjs pipeline/scripts/transform-zalo-loai-tin-doi-chieu.test.mjs pipeline/scripts/yeu-cau-khong-thanh-tin-thue.test.mjs pipeline/scripts/s03-thu-lai-tin-roi-oan.test.mjs pipeline/scripts/gia-ty-chan-dong.test.mjs pipeline/scripts/gia-ty-sau-khoang-trang.test.mjs pipeline/scripts/va-doc-tin.test.mjs pipeline/scripts/cam-mau-s03.test.mjs: bo qua baseline: tep pipeline/scripts/s03-thu-lai-tin-roi-oan.test.mjs co o cay dang kiem nhung chua co o merge-base 0dcc9780a902b46e5872ac1ad7549c2ead08a5e8 — eval moi, chay tren code cu khong phan biet gi
- node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that': baseline vuot tran 180 giay/lenh — da dung ca cay tien trinh; BLOCKED ha tang, khong phai ket qua cua code cu

Judge panels: không có eval judgment trong vòng này, không có panel nào cần chấm.

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: PASS 10/10 eval trên M5.
Round 2: E6 failed — ô ba thước AC-6 đếm theo offer_id thay vì theo bài. Returned to implementation.
Round 3: PASS 10/10 eval — ô ba thước AC-6 đếm theo bài; E6 và các eval còn lại xanh trên 4401d08ec.

### Re-pin lần 1 — 2026-11-30, do hoá cũ do gộp main 71ba3d83 (PL43 #610) + chồng PB20 175123f1 sau chữ ký
run_id: repin-20261129T223155Z-79277
sha: 3ffe2499e095ef992696c112063531b3243bc877 · suites: 8 lệnh exit 0 · evals: 10/10 eval máy đạt kỳ vọng
