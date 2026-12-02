---
schema_version: 2
feature_slug: ngan-bai-da-gop
verdict: BLOCKED
failed_evals: ["E8"]
reason: "Hai lệnh pinned không chạy được. (1) E6: bash db/db-thu.sh oneinvest_suite_gt7p --chay-trong ... --test-name-pattern GT7-AC-6 thất bại ở bước dựng DB trống từ migration (db-thu: dựng DB trống từ migration lỗi), pg client báo Connection terminated unexpectedly trước khi suite GT7-AC-6 kịp chạy; không có test nào chạy. (2) Suite pipeline_that (node scripts/suite-neu-doi.mjs pipeline_that) chạy nền quá 30 phút chưa xong (ID b4tq9uu6m, tệp đầu ra rỗng); evals.yaml không khai long_running cho pipeline_that nên áp mặc định 30 phút."
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 01e11dca9a88b57eb44d8edff2474aacd2c3a7d1
human_signoff:
---

# Evidence Report: ngan-bai-da-gop

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | test | PASS |
| E6 | AC-6 | test | BLOCKED |
| E7 | AC-7 | test | PASS |
| E8 | AC-8 | ui-check | FAIL |

## Evidence

- eval: E1
  run_id: minted-ngan-bai-da-gop-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.gt7_app
  verified_at: 2026-12-02T00:43:47Z
  output: |
    bash db/db-thu.sh oneinvest_suite_gt7 --chay sh -c 'cd app && ONEHUB_SUITE_CHUNG=1 node --import tsx --test ... tests/ngan-bai-da-gop.test.tsx'
    ℹ duration_ms 1824.768042

- eval: E2
  run_id: minted-ngan-bai-da-gop-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.gt7_app
  verified_at: 2026-12-02T00:43:47Z
  output: |
    (cùng lệnh với E1, một lần chạy phủ E1 E2 E3 E4 E5 E7)
    ℹ duration_ms 1824.768042

- eval: E3
  run_id: minted-ngan-bai-da-gop-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.gt7_app
  verified_at: 2026-12-02T00:43:47Z
  output: |
    (cùng lệnh với E1)
    ℹ duration_ms 1824.768042

- eval: E4
  run_id: minted-ngan-bai-da-gop-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.gt7_app
  verified_at: 2026-12-02T00:43:47Z
  output: |
    (cùng lệnh với E1)
    ℹ duration_ms 1824.768042

- eval: E5
  run_id: minted-ngan-bai-da-gop-E5-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.gt7_app
  verified_at: 2026-12-02T00:43:47Z
  output: |
    (cùng lệnh với E1)
    ℹ duration_ms 1824.768042

- eval: E6
  run_id: minted-ngan-bai-da-gop-E6-r1
  exit_code: 1
  baseline: n-a
  verifier: config:executors.test.gt7_600
  verified_at: 2026-12-02T00:43:47Z
  output: |
    BLOCKED, không chạy được: db-thu.sh dừng ở bước dựng DB trống từ migration.
    Error: Connection terminated unexpectedly (pg client, app/node_modules/pg/lib/client.js)
    db-thu: dựng DB trống từ migration lỗi
    Suite GT7-AC-6 không kịp chạy, nên không có kết quả đạt hay hỏng cho AC-6.

- eval: E7
  run_id: minted-ngan-bai-da-gop-E7-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.gt7_app
  verified_at: 2026-12-02T00:43:47Z
  output: |
    (cùng lệnh với E1)
    ℹ duration_ms 1824.768042

- eval: E8
  run_id: minted-ngan-bai-da-gop-E8-r1
  exit_code: 1
  baseline: n-a
  verifier: config:executors.ui-check
  verified_at: 2026-12-02T00:43:47Z
  screenshot: evidence/E8-light-a-dataflow-s03.png
  observed: |
    Đã Read các frame. Ngăn hồ sơ tin («Bán · 3,7 tỷ · 75 m2») có mục «Bài đã gộp» với «6 bài · 1 bản chữ · 6 nhóm», dòng khoá gom và bảng bản chữ có số lần, nhóm, ngày; liên hệ hiện «•••» (SĐT đã che); sáng, tối, 390px không tràn, không chữ đè.
    Frame /ops/quality (E8-light-d, E8-m390dark-d): khối «Gom tin S03» chỉ hiện trạng thái rỗng «Chưa tính — chờ lượt làm tươi dòng chảy», KHÔNG có bảng ba phần như expected đòi.
  network_observed: clean
  output: |
    Assertion 1-6 và 8 đạt (ngăn, mục Bài đã gộp, bảng bản chữ, che SĐT, không tràn, mạng sạch).
    Assertion 7 hỏng: /ops/quality có khối «Gom tin S03» nhưng chỉ là trạng thái rỗng vì data_flow_snapshot trên DB local chưa có khoá gomTin; cần chạy bước làm tươi dòng chảy rồi đo lại.
    Frame: evidence/E8-{light,dark,m390,m390dark}-{a-dataflow-s03,b-drawer-open,c-bai-da-gop,d-quality-gom-tin}.png, evidence/E8-network.txt

### Lệnh suite (hồi quy)

- cmd: bash db/db-thu.sh oneinvest_suite_gt7p --chay-trong sh -c 'cd app && node --import tsx --test --test-reporter=spec --test-concurrency=1 --test-name-pattern GT7-AC-6 tests/ngan-bai-da-gop.test.tsx'
  run_id: minted-ngan-bai-da-gop-E6-r1
  exit_code: 1
  verified_at: 2026-12-02T00:43:47Z

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-ngan-bai-da-gop-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-12-02T00:43:47Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-ngan-bai-da-gop-SUITE-lint-r1
  exit_code: 2
  verified_at: 2026-12-02T00:43:47Z
  ghi chú: lệnh không gắn eval nào. Lỗi tsc là TS2307 không tìm thấy module next/dist/... trong .next/dev/types và vài tệp tests; trùng với việc app/node_modules của worktree là symlink về checkout chính.

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-ngan-bai-da-gop-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 1
  verified_at: 2026-12-02T00:43:47Z
  ghi chú: lệnh không gắn eval nào. Ca hỏng nhìn thấy ở đuôi: VT-AC-8 bảng kiểm kê khớp đĩa (src/app/ops/quality/page.tsx khai không đọc nội dung mà bao đóng có src/lib/data-flow-queries.ts).

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-ngan-bai-da-gop-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2026-12-02T00:43:47Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-ngan-bai-da-gop-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-12-02T00:43:47Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: b4tq9uu6m
  exit_code: 1
  verified_at: 2026-12-02T00:43:47Z
  ghi chú: BLOCKED. Chạy nền quá 30 phút, tệp đầu ra rỗng, chưa có dòng kết thúc; không phải kết quả hỏng của code.

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-ngan-bai-da-gop-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-02T00:43:47Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-ngan-bai-da-gop-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-02T00:43:47Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — mọi eval feature đều chưa có baseline so sánh (eval mới, xem mục dưới), nên không có eval nào bị đánh dấu không-phân-biệt.

Baseline không đo:
- bash db/db-thu.sh oneinvest_suite_gt7 --chay sh -c 'cd app && ONEHUB_SUITE_CHUNG=1 node --import tsx --test --test-reporter=spec --test-concurrency=1 tests/ngan-bai-da-gop.test.tsx': bo qua baseline: tep app/tests/ngan-bai-da-gop.test.tsx co o cay dang kiem nhung chua co o merge-base a4d90ceaba4cc8f8c2edbef5cf4774cdacda2a51 — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_gt7p --chay-trong sh -c 'cd app && node --import tsx --test --test-reporter=spec --test-concurrency=1 --test-name-pattern GT7-AC-6 tests/ngan-bai-da-gop.test.tsx': bo qua baseline: tep app/tests/ngan-bai-da-gop.test.tsx co o cay dang kiem nhung chua co o merge-base a4d90ceaba4cc8f8c2edbef5cf4774cdacda2a51 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — mọi eval chạy một lần, không có eval ngẫu nhiên.

## Iterations

Round 1: E8 hỏng (bảng «Gom tin S03» ba phần không hiện trên /ops/quality vì DB local chưa có khoá gomTin, cần chạy bước làm tươi dòng chảy rồi đo lại); E6 BLOCKED (db-thu.sh không dựng được DB trống, pg ngắt kết nối); suite pipeline_that BLOCKED (quá 30 phút, chưa khai long_running). Các suite app (tsc, lint) và app_ui cũng đỏ ở ngoài eval. Remedy: dựng lại DB container local và chạy lại E6; khai long_running cho pipeline_that hoặc chạy với timeout dài hơn; chạy bước làm tươi dòng chảy rồi chạy lại E8.
