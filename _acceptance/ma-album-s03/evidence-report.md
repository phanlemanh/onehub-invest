---
schema_version: 2
feature_slug: ma-album-s03
verdict: REJECT
failed_evals: [E7, E9, E12d]
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: b435ee5003ea1b05476b7ff297bf7ec4ac372e15
human_signoff:
---

# Evidence Report: ma-album-s03

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | script | PASS |
| E3 | AC-3 | script | PASS |
| E4 | AC-4 | script | PASS |
| E5 | AC-5 | script | PASS |
| E6 | AC-6 | script | PASS |
| E7 | AC-7 | script | FAIL |
| E8 | AC-8 | script | PASS |
| E9 | AC-9 | script | FAIL |
| E10 | AC-10 | script | PASS |
| E11 | AC-10 | judgment | UNCERTAIN |
| E12a | AC-5 | test | PASS |
| E12b | AC-5 | test | PASS |
| E12c | AC-5 | test | PASS |
| E12d | AC-5 | test | FAIL |

Lệnh fail không gắn eval: không có. Ba lệnh fail đều thuộc eval đã khai: E7 (tien-kiem.test.mjs), E9 (dien-tap-lui.sh), E12d (suite app_ui).

## Evidence

- eval: E1
  run_id: minted-ma-album-s03-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.mas3_ext
  verified_at: 2026-12-01T23:11:45Z
  output: |
    E1 PASS (nhóm gate: xem WARN phía trên — chưa đo được trong môi trường này)

- eval: E2
  run_id: minted-ma-album-s03-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.mas3_mapper
  verified_at: 2026-12-01T23:11:45Z
  output: |
    ℹ duration_ms 427.443709

- eval: E3
  run_id: minted-ma-album-s03-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.mas3_handler
  verified_at: 2026-12-01T23:11:45Z
  output: |
    ℹ duration_ms 5216.129875

- eval: E4
  run_id: minted-ma-album-s03-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.mas3_api
  verified_at: 2026-12-01T23:11:45Z
  output: |
    ℹ duration_ms 49.180209

- eval: E5
  run_id: minted-ma-album-s03-E5-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.mas3_db
  verified_at: 2026-12-01T23:11:45Z
  output: |
    ℹ duration_ms 851.270667

- eval: E6
  run_id: minted-ma-album-s03-E6-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.mas3_do
  verified_at: 2026-12-01T23:11:45Z
  output: |
    ℹ duration_ms 61.075917

- eval: E7
  run_id: minted-ma-album-s03-E7-r1
  exit_code: 1
  baseline: n-a
  verifier: config:executors.script.mas3_tien_kiem
  verified_at: 2026-12-01T23:11:45Z
  output: |
    ok   E7 1. validate bản chép cấu hình thật
    ĐỎ   E7 3. bộ canh đã vá đang chạy + tick ≤10′ — chưa gộp
    ĐỎ   E7 4. băm cấu hình OpenClaw không đổi — chưa có mốc
    ĐỎ   E7 6. build chưa vá khớp dist đang chạy — không có dist gốc
    ĐỎ   E7 7. không phiên agent dở — chưa có mốc 60′
    E7 TIỀN KIỂM THẤT BẠI (4/8 đỏ)
    → KHÔNG ĐƯỢC KHỞI ĐỘNG LẠI GATEWAY cho tới khi mọi điều kiện xanh.

- eval: E8
  run_id: minted-ma-album-s03-E8-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.mas3_lui
  verified_at: 2026-12-01T23:11:45Z
  output: |
    ℹ duration_ms 1701.324667

- eval: E9
  run_id: minted-ma-album-s03-E9-r1
  exit_code: 1
  baseline: n-a
  verifier: config:executors.script.mas3_dien_tap
  verified_at: 2026-12-01T23:11:45Z
  output: |
    cp: /Users/manhphan/dev/openclaw/extensions/zalouser/dist: No such file or directory
    ok   E9 lần 1 (cài bản mới): qua startup phases
    ok   E9 validate đạt (HOME thử)
    Error: ENOENT: no such file or directory, scandir '.../extensions/zalouser/dist/.setup'
    E9 FAIL: monitor mới không import động được

- eval: E10
  run_id: minted-ma-album-s03-E10-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.mas3_patch
  verified_at: 2026-12-01T23:11:45Z
  output: |
    E10 PASS: .patch áp lên 568ed825b ra đúng mã nhánh feat/s03-ma-album-ext (extensions/zalouser) + tài liệu sạch poll / có mapper-runtime

- eval: E12a
  run_id: r1-l11-1-20261201231145
  exit_code: 0
  baseline: red
  verifier: config:executors.suite.pipeline_a
  verified_at: 2026-12-01T23:11:45Z
  output: |
    ℹ duration_ms 297149.354875

- eval: E12b
  run_id: minted-ma-album-s03-E12b-r1
  exit_code: 0
  baseline: red
  verifier: config:executors.suite.pipeline_b
  verified_at: 2026-12-01T23:11:45Z
  output: |
    ℹ duration_ms 119236.171291

- eval: E12c
  run_id: minted-ma-album-s03-E12c-r1
  exit_code: 0
  baseline: red
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-12-01T23:11:45Z
  output: |
    ℹ duration_ms 3653265.907958

- eval: E12d
  run_id: minted-ma-album-s03-E12d-r1
  exit_code: 1
  baseline: red
  verifier: config:executors.suite.app_ui
  verified_at: 2026-12-01T23:11:45Z
  output: |
    ℹ tests 1377
    ℹ pass 1364
    ℹ fail 1
    test at tests/dong-chay-cloud.test.tsx
    DC-AC-1 thời gian thật — 600 trên DB local thật trong giao dịch ROLLBACK
    AssertionError: 600 chạy 32.1 giây > 30

### Judgment (E11, đề xuất panel — human_override để trống)

- eval: E11
  judged_by: panel đề xuất (3 lens), fresh context
  verdict: UNCERTAIN
  rationale: Hai tài liệu có số đo, thứ tự, phạm vi lùi và dòng trỏ tới `.patch`, nhưng người mới vẫn phải đoán ở nhiều chỗ.
  votes:
    - domain-correctness: UNCERTAIN — Thứ tự tiền kiểm so với cài lệch giữa hai tài liệu; thiếu cách lập `mốc.json`; thiếu lệnh build và khởi động lại API collector cùng cách xử snapshot khi revert. Ba input không đủ căn cứ để kiểm các script được trỏ tới.
    - operational-feasibility: UNCERTAIN — Đủ thứ tự cài, kiểm hai phía, điều kiện và phạm vi lùi khớp hợp đồng; nhưng bước nối mốc tiền kiểm sang lệnh phán lùi và việc xử snapshot khi revert chỉ trỏ sang script, không nói gì.
    - spec-alignment: FAIL — Thứ tự triển khai, điều kiện lùi, phạm vi lùi khớp hợp đồng, nhưng bốn chỗ người mới phải đoán (lệnh build và khởi động lại API collector, dựng tệp mốc, đường dẫn cài và sửa tay openclaw.plugin.json, xử snapshot khi revert PR); AC-10 đòi đủ để người khác làm theo.
  required_evidence:
    - Một câu chốt thứ tự tiền kiểm so với cài, khớp giữa `runbook-openclaw-hook.md` mục «Mã album» và `runtime-map.md` mục «Thứ tự triển khai», và khớp AC-7.
    - Khuôn và cách tạo `<mốc.json>` cho `phai-lui.mjs` (tên khoá, định dạng giờ, múi giờ, vị trí `batLuc`), kèm lệnh hoặc ví dụ.
    - Lệnh cụ thể build và khởi động lại API collector :9210 (tên dịch vụ launchd, thư mục chạy, lệnh kiểm sống) và cách xử snapshot `schemaVersion` 6 đã ghi khi revert PR.
    - Đường dẫn tuyệt đối của dist/ và openclaw.plugin.json của extension; nội dung `chay-extension.sh` và `ma-album-s03-extension.patch`, hoặc một dòng khẳng định script bao trọn bước driver `buildPluginNpmRuntime`, có phải sửa tay `openclaw.plugin.json` hay không.
    - Định nghĩa «đêm đã sẵn sàng» và cách chọn khung 2–4 giờ (múi giờ nào, ai chốt); sửa tham chiếu chéo tên mục «Mã album» thành «Mã album S03».
  human_override:  # chi nguoi ghi

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-ma-album-s03-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-12-01T23:11:45Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-ma-album-s03-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-12-01T23:11:45Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-ma-album-s03-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-01T23:11:45Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-ma-album-s03-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-01T23:11:45Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — mọi eval feature đều red trên baseline (có phân biệt) hoặc không đo được baseline (xem dưới). Không có eval nào xanh ở cả hai phía.

Baseline không đo:
- bash collector/openclaw/tests/ma-album/chay-extension.sh: bỏ qua baseline: tệp collector/openclaw/tests/ma-album/chay-extension.sh có ở cây đang kiểm nhưng chưa có ở merge-base a4d90ceaba4cc8f8c2edbef5cf4774cdacda2a51 — eval mới, chạy trên code cũ không phân biệt gì
- node --test collector/openclaw/tests/ma-album/mapper-runtime.test.mjs: bỏ qua baseline: tệp collector/openclaw/tests/ma-album/mapper-runtime.test.mjs có ở cây đang kiểm nhưng chưa có ở merge-base a4d90ceaba4cc8f8c2edbef5cf4774cdacda2a51 — eval mới, chạy trên code cũ không phân biệt gì
- node --test collector/openclaw/tests/ma-album/handler-album.test.mjs: bỏ qua baseline: tệp collector/openclaw/tests/ma-album/handler-album.test.mjs có ở cây đang kiểm nhưng chưa có ở merge-base a4d90ceaba4cc8f8c2edbef5cf4774cdacda2a51 — eval mới, chạy trên code cũ không phân biệt gì
- cd collector && npm run build && node --test dist/test/album-meta.test.js: exit 127 — lệnh/script không tồn tại ở chỗ đúng (command not found) — HẠ TẦNG CHẬM, không phải sản phẩm đỏ
- bash db/db-thu.sh oneinvest_album_s03 >/dev/null && DATABASE_URL=postgres://oneinvest:oneinvest@localhost:5433/oneinvest_album_s03 node --test pipeline/tests/album-meta-nap.itest.mjs: bỏ qua baseline: tệp pipeline/tests/album-meta-nap.itest.mjs có ở cây đang kiểm nhưng chưa có ở merge-base a4d90ceaba4cc8f8c2edbef5cf4774cdacda2a51 — eval mới, chạy trên code cũ không phân biệt gì
- node --test pipeline/do-anh-roi-s03.test.mjs: bỏ qua baseline: tệp pipeline/do-anh-roi-s03.test.mjs có ở cây đang kiểm nhưng chưa có ở merge-base a4d90ceaba4cc8f8c2edbef5cf4774cdacda2a51 — eval mới, chạy trên code cũ không phân biệt gì
- node --test collector/openclaw/tests/ma-album/tien-kiem.test.mjs: bỏ qua baseline: tệp collector/openclaw/tests/ma-album/tien-kiem.test.mjs có ở cây đang kiểm nhưng chưa có ở merge-base a4d90ceaba4cc8f8c2edbef5cf4774cdacda2a51 — eval mới, chạy trên code cũ không phân biệt gì
- node --test collector/openclaw/tests/ma-album/dieu-kien-lui.test.mjs: bỏ qua baseline: tệp collector/openclaw/tests/ma-album/dieu-kien-lui.test.mjs có ở cây đang kiểm nhưng chưa có ở merge-base a4d90ceaba4cc8f8c2edbef5cf4774cdacda2a51 — eval mới, chạy trên code cũ không phân biệt gì
- bash collector/openclaw/tests/ma-album/dien-tap-lui.sh: bỏ qua baseline: tệp collector/openclaw/tests/ma-album/dien-tap-lui.sh có ở cây đang kiểm nhưng chưa có ở merge-base a4d90ceaba4cc8f8c2edbef5cf4774cdacda2a51 — eval mới, chạy trên code cũ không phân biệt gì
- bash collector/openclaw/tests/ma-album/kiem-patch.sh: bỏ qua baseline: tệp collector/openclaw/tests/ma-album/kiem-patch.sh có ở cây đang kiểm nhưng chưa có ở merge-base a4d90ceaba4cc8f8c2edbef5cf4774cdacda2a51 — eval mới, chạy trên code cũ không phân biệt gì

## Variance

none — mọi eval nhiều lượt đều đồng nhất (không eval nào chạy nhiều hơn một lượt).

## Iterations

Round 1: E7, E9, E12d failed — E7 tiền kiểm đỏ 4/8 điều kiện (bộ canh chưa gộp, chưa có mốc băm cấu hình, thiếu dist gốc, chưa có mốc 60′); E9 không có dist gốc để chép nên monitor mới không import động được; E12d một ca thời gian thật (DC-AC-1) chạy 32,1 giây vượt trần 30 giây. Returned to implementation.