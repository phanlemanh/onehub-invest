---
schema_version: 2
feature_slug: kiem-dinh-gop-trung
verdict: BLOCKED
failed_evals: []
reason: "E14 — lệnh node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that' vượt thời lượng khai (long_running); lệnh chờ trả __QUA_HAN, chưa có dòng __EXIT. Chạy lại với thời lượng chờ dài hơn, không phải sửa mã."
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 0f84c326c9387a2b372d01e678923e430f6d47f3
human_signoff:
---

# Evidence Report: kiem-dinh-gop-trung

Round 3. Nội dung thay trọn round cũ; lịch sử các round nằm ở mục Iterations.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E1b | AC-1 | script | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | test | PASS |
| E6 | AC-5 | test | PASS |
| E7 | AC-6 | test | PASS |
| E8 | AC-6 | test | PASS |
| E9 | AC-7 | test | PASS |
| E14 | AC-7 | test | BLOCKED |
| E10 | AC-8 | test | PASS |
| E11 | AC-8 | ui-check | PASS |
| E12 | AC-9 | test | PASS |
| E13 | AC-9 | ui-check | PASS |

## Evidence

- eval: E1
  run_id: minted-kiem-dinh-gop-trung-E1-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.gt4_agent
  verified_at: 2026-12-14T03:00:54Z
  output: |
    cd agent && node --import tsx --test --test-concurrency=1 tests/gom-mu-s03.test.ts
    ℹ duration_ms 567.286917

- eval: E2
  run_id: minted-kiem-dinh-gop-trung-E2-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.gt4_agent
  verified_at: 2026-12-14T03:00:54Z
  output: |
    Cùng lệnh với E1 (tests/gom-mu-s03.test.ts), một lần chạy phủ E1 đến E5.
    ℹ duration_ms 567.286917

- eval: E3
  run_id: minted-kiem-dinh-gop-trung-E3-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.gt4_agent
  verified_at: 2026-12-14T03:00:54Z
  output: |
    Cùng lệnh với E1 (tests/gom-mu-s03.test.ts).
    ℹ duration_ms 567.286917

- eval: E4
  run_id: minted-kiem-dinh-gop-trung-E4-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.gt4_agent
  verified_at: 2026-12-14T03:00:54Z
  output: |
    Cùng lệnh với E1 (tests/gom-mu-s03.test.ts).
    ℹ duration_ms 567.286917

- eval: E5
  run_id: minted-kiem-dinh-gop-trung-E5-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.gt4_agent
  verified_at: 2026-12-14T03:00:54Z
  output: |
    Cùng lệnh với E1 (tests/gom-mu-s03.test.ts).
    ℹ duration_ms 567.286917

- eval: E1b
  run_id: minted-kiem-dinh-gop-trung-E1b-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.gt4_nen
  verified_at: 2026-12-14T03:00:54Z
  output: |
    cd agent && node --import tsx scripts/gt4-nhan-nen.ts --kiem
    gop-nham 20/80 25% [17–35] · tach-nham 6/40 15% [7–29]

- eval: E6
  run_id: minted-kiem-dinh-gop-trung-E6-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.gt4_db
  verified_at: 2026-12-14T03:00:54Z
  output: |
    cd agent && bash ../db/db-thu.sh oneinvest_suite_gt4 --chay-trong node --import tsx --test --test-concurrency=1 tests/gom-mu-s03-db.itest.ts
    ℹ duration_ms 1226.429833

- eval: E7
  run_id: minted-kiem-dinh-gop-trung-E7-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.gt4_db
  verified_at: 2026-12-14T03:00:54Z
  output: |
    Cùng lệnh với E6 (tests/gom-mu-s03-db.itest.ts).
    ℹ duration_ms 1226.429833

- eval: E8
  run_id: minted-kiem-dinh-gop-trung-E8-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.gt4_app
  verified_at: 2026-12-14T03:00:54Z
  output: |
    cd app && bash ../db/db-thu.sh oneinvest_suite_gt4_app --chay-trong node --import tsx --test --test-concurrency=1 tests/gom-mu-s03-khoi.test.tsx tests/gom-mu-s03-the.test.tsx
    ℹ duration_ms 13082.839542

- eval: E10
  run_id: minted-kiem-dinh-gop-trung-E10-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.gt4_app
  verified_at: 2026-12-14T03:00:54Z
  output: |
    Cùng lệnh với E8 (khoi.test.tsx và the.test.tsx).
    ℹ duration_ms 13082.839542

- eval: E12
  run_id: minted-kiem-dinh-gop-trung-E12-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.gt4_app
  verified_at: 2026-12-14T03:00:54Z
  output: |
    Cùng lệnh với E8 (khoi.test.tsx và the.test.tsx).
    ℹ duration_ms 13082.839542

- eval: E9
  run_id: minted-kiem-dinh-gop-trung-E9-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.gt4_lich
  verified_at: 2026-12-14T03:00:54Z
  output: |
    node --test pipeline/scripts/doc-gop-gom-mu-tuan.test.mjs
    ℹ duration_ms 8509.643709

- eval: E14
  run_id: minted-kiem-dinh-gop-trung-E14-r3
  status: BLOCKED
  baseline: n-a
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-12-14T03:00:54Z
  output: |
    node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
    Vượt thời lượng khai (long_running): lệnh chờ trả __QUA_HAN, chưa có dòng __EXIT.
    Ca scripts/transform-zalo-loai-tin-doi-chieu.test.mjs chạy tới hạn (959403 ms) thì bị cắt, báo «Promise resolution is still pending but the event loop has already resolved».
    Đây là cắt do thời lượng, không phải kết luận về mã; cần chạy lại với thời lượng chờ dài hơn.

- eval: E11
  run_id: minted-kiem-dinh-gop-trung-E11-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.ui-check
  verified_at: 2026-12-14T03:00:54Z
  screenshot: evidence/E11-step1.png
  observed: |
    E11-step1.png (sáng, 1280): trang «Chất lượng dữ liệu» của Ops, đăng nhập bằng ops-test@local.test. Khối «Gom tin S03 — thước tuần» (mô tả «Mỗi tuần Haiku gom mù một mẫu bài S03…») có bảng 5 cột: Tuần, Gộp nhầm, Tách nhầm, Thẻ lệch, Đã duyệt cùng căn. Ba dòng theo thứ tự: 2026-W49 (4/31·13% [3–28], 1/29·3% [0–18], 5, 1 / 2), 2026-W48 (5/28·18% [8–33], 2/27·7% [0–22], 0, 0 / 0), 2026-W47 (6/30·20% [10–35], 3/25·12% [2–27], 0, 0 / 0). Khớp seed. Các khối khác trên trang ở trạng thái rỗng bình thường.
    E11-step2.png (tối, 1280): cùng bố cục và cùng ba dòng số y hệt khung sáng. Nền gần đen, chữ sáng, tiêu đề, đường kẻ và số đọc được. Không thấy chữ chìm hay vỡ bố cục. Khớp Expected ở cả sáng lẫn tối.
  network_observed: n-a (driver)

- eval: E13
  run_id: minted-kiem-dinh-gop-trung-E13-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.ui-check
  verified_at: 2026-12-14T03:00:54Z
  screenshot: evidence/E13-step1.png
  observed: |
    E13-step1.png (thẻ #3 mở ở ?card=3, 1280 sáng): tiêu đề «Gom tin S03: luật gộp, máy tách», badge Gom tin + Chờ duyệt; hàng «Cùng căn?» chip «Luật gộp, máy tách» Tuần 2026-W49; hai cột Bản A («studio pavilion 6tr ở ngay», đăng 5 lần 2026-11-30→2026-12-02, Tin luật: offer_gt4_ui_a) và Bản B («studio s2.09 6tr ở ngay», offer_gt4_ui_b); không SĐT; ô dưới là ô Lý do và ba nút Cùng căn / Khác căn / Không biết.
    E13-step2-dien-ly-do.png: thẻ #4 «Máy gộp, luật tách», Bản A «GH2 2pn 62m² 3,85 tỷ» / Bản B «GH 2pn 3,85 tỷ», ô Lý do đã điền «Hai bản khác tầng, khác căn (kiểm giao diện E13)» 48/1.000.
    E13-step2.png: sau bấm Khác căn có toast «Đã ghi #4 · Khác căn» + Hoàn tác, panel nhảy sang thẻ #5 (2/2). E13-step3-hang-cho.png: /ops/review sau reload, «Chờ duyệt 2», danh sách chỉ #5 và #3 (thẻ #4 rời hàng chờ), mục Quyết định gần đây có #4 Khác căn kèm lý do. E13-step0-danh-sach.png: danh sách ban đầu 3 thẻ chờ (#5, #4, #3). Khớp Expected.
  network_observed: clean

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-kiem-dinh-gop-trung-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r3
  exit_code: 0
  verified_at: 2026-12-14T03:00:54Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-kiem-dinh-gop-trung-SUITE-lint-r3
  exit_code: 0
  verified_at: 2026-12-14T03:00:54Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-kiem-dinh-gop-trung-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r3
  exit_code: 0
  verified_at: 2026-12-14T03:00:54Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-kiem-dinh-gop-trung-SUITE-test_a-r3
  exit_code: 0
  verified_at: 2026-12-14T03:00:54Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-kiem-dinh-gop-trung-SUITE-test_b-r3
  exit_code: 0
  verified_at: 2026-12-14T03:00:54Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-kiem-dinh-gop-trung-SUITE-test_lint_rules-r3
  exit_code: 0
  verified_at: 2026-12-14T03:00:54Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-kiem-dinh-gop-trung-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r3
  exit_code: 0
  verified_at: 2026-12-14T03:00:54Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-kiem-dinh-gop-trung-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r3
  exit_code: 0
  verified_at: 2026-12-14T03:00:54Z

## Known limits

## Ngoài hợp đồng

## Analyst

carried từ round 1 — baseline không đo lại round này. Không có eval không-phân-biệt cần liệt kê; lệnh suite xanh cả hai phía là regression-guard bình thường.

Không có judge panel nào cho round này.

## Variance

none — mọi eval chạy một lần, deterministic, không có pass_rate lẫn.

## Iterations

Round 1: baseline đo một lần (evals.yaml không đổi sau đó).
Round 2: xem hồ sơ round cũ (đã được thay bằng round này).
Round 3: BLOCKED — E14 (pipeline_that) vượt thời lượng long_running, chưa có dòng kết thúc; 14 eval còn lại và 8 lệnh suite đều xanh. Cần chạy lại E14 với thời lượng chờ dài hơn. Có 1 finding cao trong hợp đồng (AC-8, khối thước tuần ở cloud thiếu kiểm bảng review_queue), xem review-findings.md.
