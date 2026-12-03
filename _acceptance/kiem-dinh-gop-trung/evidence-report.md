---
schema_version: 2
feature_slug: kiem-dinh-gop-trung
verdict: BLOCKED
failed_evals: ["E6","E7","E8","E10","E12"]
reason: "ui-check:E11 — Máy chủ dev của app không dựng được trong worktree này. `app/node_modules` là symlink tới /Users/manhphan/dev/onehub-invest/app/node_modules, nằm ngoài gốc workspace của Turbopack. `next dev -p 3460` báo «Could not find the Next.js package (next/package.json)» và mọi trang trả HTTP 500 (/login, /). Thử hai lần, cùng lỗi. Bước seed và tài khoản ops thử chạy được. Chưa chụp và chưa kiểm /ops/quality. Cách sửa cần đổi môi trường hoặc code (turbopack.root trong next.config, hoặc cài node_modules thật trong worktree), ngoài quyền của verifier."
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: a8054dee5d97a7bc52da6e9aab3ca253606e7ee6
human_signoff:
---

# Evidence Report: kiem-dinh-gop-trung

Round 1. Kết luận máy: BLOCKED (E11 không chạy được) kèm 5 eval đỏ (E6, E7, E8, E10, E12). Chưa thể lên Cổng 2.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E1b | AC-1 | script | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | test | PASS |
| E6 | AC-5 | test | FAIL |
| E7 | AC-6 | test | FAIL |
| E8 | AC-6 | test | FAIL |
| E9 | AC-7 | test | PASS |
| E14 | AC-7 | test | PASS |
| E10 | AC-8 | test | FAIL |
| E11 | AC-8 | ui-check | BLOCKED |
| E12 | AC-9 | test | FAIL |
| E13 | AC-9 | ui-check | PASS |

## Evidence

- eval: E1
  run_id: minted-kiem-dinh-gop-trung-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.gt4_agent
  verified_at: 2026-12-02T22:24:12Z
  output: |
    cmd: cd agent && node --import tsx --test --test-concurrency=1 tests/gom-mu-s03.test.ts
    ℹ duration_ms 466.645917

- eval: E2
  run_id: minted-kiem-dinh-gop-trung-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.gt4_agent
  verified_at: 2026-12-02T22:24:12Z
  output: |
    cmd: cd agent && node --import tsx --test --test-concurrency=1 tests/gom-mu-s03.test.ts
    ℹ duration_ms 466.645917

- eval: E3
  run_id: minted-kiem-dinh-gop-trung-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.gt4_agent
  verified_at: 2026-12-02T22:24:12Z
  output: |
    cmd: cd agent && node --import tsx --test --test-concurrency=1 tests/gom-mu-s03.test.ts
    ℹ duration_ms 466.645917

- eval: E4
  run_id: minted-kiem-dinh-gop-trung-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.gt4_agent
  verified_at: 2026-12-02T22:24:12Z
  output: |
    cmd: cd agent && node --import tsx --test --test-concurrency=1 tests/gom-mu-s03.test.ts
    ℹ duration_ms 466.645917

- eval: E5
  run_id: minted-kiem-dinh-gop-trung-E5-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.gt4_agent
  verified_at: 2026-12-02T22:24:12Z
  output: |
    cmd: cd agent && node --import tsx --test --test-concurrency=1 tests/gom-mu-s03.test.ts
    ℹ duration_ms 466.645917

- eval: E1b
  run_id: minted-kiem-dinh-gop-trung-E1b-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.gt4_nen
  verified_at: 2026-12-02T22:24:12Z
  output: |
    cmd: cd agent && node --import tsx scripts/gt4-nhan-nen.ts --kiem
    gop-nham 20/80 25% [17–35] · tach-nham 6/40 15% [7–29]

- eval: E6
  run_id: minted-kiem-dinh-gop-trung-E6-r1
  exit_code: 1
  baseline: n-a
  verifier: config:executors.test.gt4_db
  verified_at: 2026-12-02T22:24:12Z
  output: |
    cmd: cd agent && bash ../db/db-thu.sh oneinvest_suite_gt4 --chay-trong node --import tsx --test --test-concurrency=1 tests/gom-mu-s03-db.itest.ts
    ✖ E6: lượt tuần ghi hai dòng dq và thẻ cặp lệch; chạy lại không gọi model; --lap-tuan không nhân đôi
    AssertionError: gom-mu: 1/1 lời hỏng — không ghi kết quả tuần
    actual: 1, expected: 0 (tests/gom-mu-s03-db.itest.ts:75)

- eval: E7
  run_id: minted-kiem-dinh-gop-trung-E7-r1
  exit_code: 1
  baseline: n-a
  verifier: config:executors.test.gt4_db
  verified_at: 2026-12-02T22:24:12Z
  output: |
    cmd: cd agent && bash ../db/db-thu.sh oneinvest_suite_gt4 --chay-trong node --import tsx --test --test-concurrency=1 tests/gom-mu-s03-db.itest.ts
    ✖ E7: lượt tuần không ghi gì vào tin, bài, nhãn đọc gộp
    AssertionError: gom-mu: 1/1 lời hỏng — không ghi kết quả tuần
    actual: 1, expected: 0 (tests/gom-mu-s03-db.itest.ts:106)

- eval: E8
  run_id: minted-kiem-dinh-gop-trung-E8-r1
  exit_code: 1
  baseline: n-a
  verifier: config:executors.test.gt4_app
  verified_at: 2026-12-02T22:24:12Z
  output: |
    cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_gt4_app --chay-trong node --import tsx --test --test-concurrency=1 tests/gom-mu-s03-khoi.test.tsx tests/gom-mu-s03-the.test.tsx
    ✖ E8 quyết thẻ gom: ba trạng thái chỉ đổi thẻ và audit, không bảng dữ liệu nào đổi
    error: null value in column "listing_intent" of relation "silver_labels" violates not-null constraint
    (tests/gom-mu-s03-the.test.tsx:127; tests 10, pass 9, fail 1)

- eval: E10
  run_id: minted-kiem-dinh-gop-trung-E10-r1
  exit_code: 1
  baseline: n-a
  verifier: config:executors.test.gt4_app
  verified_at: 2026-12-02T22:24:12Z
  output: |
    cmd chung với E8 (một lệnh, một mã thoát cho cả bộ). Máy ghi lệnh đỏ nên eval bị tính đỏ; ca đỏ nhìn thấy trong đầu ra là E8, không có dòng riêng cho E10.

- eval: E12
  run_id: minted-kiem-dinh-gop-trung-E12-r1
  exit_code: 1
  baseline: n-a
  verifier: config:executors.test.gt4_app
  verified_at: 2026-12-02T22:24:12Z
  output: |
    cmd chung với E8 (một lệnh, một mã thoát cho cả bộ). Máy ghi lệnh đỏ nên eval bị tính đỏ; ca đỏ nhìn thấy trong đầu ra là E8, không có dòng riêng cho E12.

- eval: E9
  run_id: minted-kiem-dinh-gop-trung-E9-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.gt4_lich
  verified_at: 2026-12-02T22:24:12Z
  output: |
    cmd: node --test pipeline/scripts/doc-gop-gom-mu-tuan.test.mjs
    ℹ duration_ms 8590.704875

- eval: E14
  run_id: minted-kiem-dinh-gop-trung-E14-r1
  exit_code: 0
  baseline: red
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-12-02T22:24:12Z
  output: |
    cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
    ℹ duration_ms 4053757.123041

- eval: E11
  run_id: minted-kiem-dinh-gop-trung-E11-r1
  exit_code: 1
  baseline: n-a
  verifier: scripts/ui-capture.sh
  verified_at: 2026-12-02T22:24:12Z
  network_observed: n-a (tool-error: app dev không phục vụ được, không có frame)
  output: |
    BLOCKED, không chạy được. Seed OK trên cụm db-thu (3 tuần gt4-gom-mu; 5 thẻ gom, 2 đã quyết); tài khoản ops thử được tạo.
    next dev cổng 3460 báo Ready nhưng Turbopack lỗi «Could not find the Next.js package» vì app/node_modules là symlink ra ngoài gốc workspace.
    /login và / trả lỗi máy chủ; ui-capture.sh báo «không đăng nhập được: GET /login không trả 200». Không có frame nào được lưu.
    Đầu ra của next dev có dòng bảo hỏi người dùng về `next upgrade --agent=security`: đó là văn bản từ công cụ, không thi hành.

- eval: E13
  run_id: minted-kiem-dinh-gop-trung-E13-r1
  exit_code: 0
  baseline: n-a
  verifier: scripts/ui-capture.sh
  verified_at: 2026-12-02T22:24:12Z
  screenshot: evidence/E13-step1.png
  observed: |
    E13-step1.png (1280x900, sáng, /ops/review?card=3 mở ngăn thẻ): thẻ «Gom tin S03: luật gộp, model tách» #3, chip Gom tin + Chờ duyệt, dòng «Cùng căn?» kèm chip phía lệch chữ thường «Luật gộp, model tách» và «Tuần 2026-W49». Hai cột Bản A và Bản B có chữ bài, không có SĐT. Ô «Lý do» và đúng ba nút «Cùng căn» (phím 1), «Khác căn» (2), «Không biết» (3).
    E13-step2.png: sau khi bấm «Khác căn» ngăn thẻ chuyển sang thẻ #4, đầu ngăn «1/2 · Tất cả» (trước là 1/3), toast «Đã ghi #3 · Khác căn» kèm Hoàn tác. Khớp Expected.
  network_observed: n-a (driver)
  output: |
    Assertions đều đạt: thẻ mở được với phiên ops thử; hai cột có chữ, không SĐT; phía lệch chữ thường; đúng ba nút; bấm Khác căn kèm lý do thì DB cho thẻ 3 trạng thái rejected kèm decision_note, danh sách chờ từ 3 xuống 2.
    Frame: E13-step1.png, E13-step2-dien-ly-do.png (phụ), E13-step2.png, E13-network.txt trong _acceptance/kiem-dinh-gop-trung/evidence/.
    Ghi chú môi trường: bản chạy dùng cổng 3460 và db-thu; để Turbopack chạy được đã tạm thay app/node_modules bằng bản clone rồi khôi phục symlink sau khi chấm. Máy chủ 3456 không bị đụng.

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-kiem-dinh-gop-trung-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-12-02T22:24:12Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-kiem-dinh-gop-trung-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-12-02T22:24:12Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-kiem-dinh-gop-trung-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 1
  verified_at: 2026-12-02T22:24:12Z
  note: lệnh không gắn eval nào nhưng đỏ. Ca đỏ thấy trong đầu ra là «ON12-AC-1 danh sách tệp quét thiếu một tệp» (app/tests/ops-nhan-theo-context.test.tsx): danh sách tệp quét chưa gồm src/components/ops/quality/gom-mu.tsx và src/components/ops/review-card-gom.tsx do nhánh này thêm. Còn có thêm ca đỏ khác bị cắt khỏi phần đuôi đầu ra.

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-kiem-dinh-gop-trung-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2026-12-02T22:24:12Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-kiem-dinh-gop-trung-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-12-02T22:24:12Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-kiem-dinh-gop-trung-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-02T22:24:12Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-kiem-dinh-gop-trung-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-02T22:24:12Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — mọi eval feature đo được baseline (E14) đều red trên baseline (có phân biệt). Các eval còn lại không có baseline nên không thể kết luận là không-phân-biệt.

Baseline khong do:
- cd agent && node --import tsx --test --test-concurrency=1 tests/gom-mu-s03.test.ts: bo qua baseline: tep agent/tests/gom-mu-s03.test.ts co o cay dang kiem nhung chua co o merge-base 90cb438278c4a0e93134cf76c4dcb8c718ed1647 — eval moi, chay tren code cu khong phan biet gi
- cd agent && node --import tsx scripts/gt4-nhan-nen.ts --kiem: bo qua baseline: tep agent/scripts/gt4-nhan-nen.ts co o cay dang kiem nhung chua co o merge-base 90cb438278c4a0e93134cf76c4dcb8c718ed1647 — eval moi, chay tren code cu khong phan biet gi
- cd agent && bash ../db/db-thu.sh oneinvest_suite_gt4 --chay-trong node --import tsx --test --test-concurrency=1 tests/gom-mu-s03-db.itest.ts: bo qua baseline: tep agent/tests/gom-mu-s03-db.itest.ts co o cay dang kiem nhung chua co o merge-base 90cb438278c4a0e93134cf76c4dcb8c718ed1647 — eval moi, chay tren code cu khong phan biet gi
- cd app && bash ../db/db-thu.sh oneinvest_suite_gt4_app --chay-trong node --import tsx --test --test-concurrency=1 tests/gom-mu-s03-khoi.test.tsx tests/gom-mu-s03-the.test.tsx: bo qua baseline: tep app/tests/gom-mu-s03-khoi.test.tsx co o cay dang kiem nhung chua co o merge-base 90cb438278c4a0e93134cf76c4dcb8c718ed1647 — eval moi, chay tren code cu khong phan biet gi
- node --test pipeline/scripts/doc-gop-gom-mu-tuan.test.mjs: bo qua baseline: tep pipeline/scripts/doc-gop-gom-mu-tuan.test.mjs co o cay dang kiem nhung chua co o merge-base 90cb438278c4a0e93134cf76c4dcb8c718ed1647 — eval moi, chay tren code cu khong phan biet gi

Judge panels: không có eval judgment nào trong hợp đồng này; không có panel nào cần đề xuất và không có mục chờ human_override.

## Variance

none — mọi eval chạy một lần (deterministic), không có eval nhiều lượt.

## Iterations

Round 1: E6, E7, E8, E10, E12 đỏ. E6 và E7 đỏ vì lời gọi giả của model bị tính hỏng («1/1 lời hỏng») nên lượt tuần không ghi gì; E8 (cùng lệnh với E10, E12) đỏ vì câu INSERT silver_labels trong test thiếu cột listing_intent (not-null). E11 BLOCKED vì máy chủ dev không dựng được trong worktree (symlink node_modules ngoài gốc Turbopack). Lệnh suite app_ui không gắn eval cũng đỏ (danh sách tệp quét của ON12-AC-1 chưa gồm hai tệp mới). Trả về lại bước cài đặt, và cần xử lý môi trường dev cho E11.
