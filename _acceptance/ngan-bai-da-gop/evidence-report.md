---
schema_version: 2
feature_slug: ngan-bai-da-gop
verdict: BLOCKED
failed_evals: ["E8"]
reason: "Lệnh `node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'` (chạy đúng nguyên văn, cwd ghim trong worktree ngan-bai-da-gop) đã được công cụ chuyển sang nền sau 600 giây. Đã chờ khoảng 28 phút mà chưa thấy dòng __EXIT=. Không tìm thấy khai báo long_running trong _acceptance/ngan-bai-da-gop/evals.yaml, nên áp mức mặc định 30 phút. Chưa có kết quả PASS/FAIL nào; không suy đoán. Tiến trình vẫn đang chạy; không khởi động lại để tránh chạy song song. Cần khai long_running cho eval pipeline_that trong evals.yaml hoặc để tác vụ nền hoàn tất rồi đọc lại tệp /private/tmp/claude-503/-Users-manhphan-dev-onehub-invest/1b111059-5155-4142-aa29-9c0eb2fddcfa/tasks/bcze10o38.output."
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 435accaf438df3074a46fbeeb00973b21831477b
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
| E6 | AC-6 | test | PASS |
| E7 | AC-7 | test | PASS |
| E8 | AC-8 | ui-check | FAIL |

## Evidence

- eval: E1
  run_id: minted-ngan-bai-da-gop-E1-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.gt7_app
  verified_at: 2026-12-02T01:47:35Z
  output: |
    ℹ duration_ms 2328.3165

- eval: E2
  run_id: minted-ngan-bai-da-gop-E2-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.gt7_app
  verified_at: 2026-12-02T01:47:35Z
  output: |
    ℹ duration_ms 2328.3165

- eval: E3
  run_id: minted-ngan-bai-da-gop-E3-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.gt7_app
  verified_at: 2026-12-02T01:47:35Z
  output: |
    ℹ duration_ms 2328.3165

- eval: E4
  run_id: minted-ngan-bai-da-gop-E4-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.gt7_app
  verified_at: 2026-12-02T01:47:35Z
  output: |
    ℹ duration_ms 2328.3165

- eval: E5
  run_id: minted-ngan-bai-da-gop-E5-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.gt7_app
  verified_at: 2026-12-02T01:47:35Z
  output: |
    ℹ duration_ms 2328.3165

- eval: E7
  run_id: minted-ngan-bai-da-gop-E7-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.gt7_app
  verified_at: 2026-12-02T01:47:35Z
  output: |
    ℹ duration_ms 2328.3165

- eval: E6
  run_id: minted-ngan-bai-da-gop-E6-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.gt7_600
  verified_at: 2026-12-02T01:47:35Z
  output: |
    ℹ duration_ms 1818.854

- eval: E8
  run_id: minted-ngan-bai-da-gop-E8-r2
  exit_code: 1
  baseline: n-a
  verifier: config:executors.ui-check.default
  verified_at: 2026-12-02T01:47:35Z
  screenshot: evidence/E8-step1-drawer-light.png
  observed: |
    step1 (ngăn, sáng 1440): tiêu đề «Cho thuê · 18 tr», mục «Bài đã gộp» với «10 bài · 4 bản chữ · 2 nhóm», dòng khoá gom, bốn bản chữ có «4 lần · 2 nhóm: tên nhóm · ngày giờ → ngày giờ» kèm khối chữ; không tràn, không đè. step2 (tối 1440): cùng nội dung, nền tối, đọc rõ. step3/step4 (390 sáng/tối): ngăn full-width, chữ xuống dòng, không tràn ngang; chấm «1 Insight» che đoạn cuối. step9-11 (tin 10 bài · 10 bản chữ · 2 nhóm, sáng/tối/390): dòng «LK55: •••» hiện ở mỗi bản chữ, không SĐT. step5/6 (/ops/quality 1440 sáng/tối): «Gom tin S03», bảng Ngày với cột Bài, Tin, Bài/tin, Bản chữ/tin, 29 dòng, vừa khung. step7/8 (390): bảng Ngày cuộn ngang trong khung, cột «Bản chữ/tin» bị cắt ở mép. step12/13 (1440): hai bảng Nhóm và Người đăng cạnh nhau; bảng Nhóm cột «Bản chữ» bị cắt (tiêu đề «Bản chi», số mất chữ số cuối), bảng Người đăng vừa khung. step14/15 (390): Nhóm chỉ thấy cột tên (các cột số ngoài mép), Người đăng cột Bản chữ bị cắt. Ngăn đạt Expected; bảng Gom tin S03 có đủ ba phần nhưng cắt dữ liệu ở 1440 (Nhóm) và 390, nên chưa đạt «không tràn».
  network_observed: n-a (tool-error: playwright-cli không có lệnh network; console 0 lỗi, 1 cảnh báo preload font)

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-ngan-bai-da-gop-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r2
  exit_code: 0
  verified_at: 2026-12-02T01:47:35Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-ngan-bai-da-gop-SUITE-lint-r2
  exit_code: 0
  verified_at: 2026-12-02T01:47:35Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-ngan-bai-da-gop-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r2
  exit_code: 1
  verified_at: 2026-12-02T01:47:35Z
  ghi chú: lệnh này không gắn eval nào. Hai ca ON12-AC-1 trong tests/ops-nhan-theo-context.test.tsx đỏ vì danh sách tệp quét thiếu bốn tệp mới (actions.ts, bai-da-gop-view.tsx, bai-da-gop.tsx, gom-tin.tsx).

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-ngan-bai-da-gop-SUITE-test_a-r2
  exit_code: 0
  verified_at: 2026-12-02T01:47:35Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-ngan-bai-da-gop-SUITE-test_b-r2
  exit_code: 0
  verified_at: 2026-12-02T01:47:35Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: bcze10o38
  exit_code: n/a (chưa có kết quả, lệnh còn chạy nền sau khoảng 28 phút)
  verified_at: 2026-12-02T01:47:35Z
  ghi chú: BLOCKED, chưa khai long_running cho eval này trong evals.yaml.

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-ngan-bai-da-gop-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2026-12-02T01:47:35Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-ngan-bai-da-gop-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2026-12-02T01:47:35Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — mọi eval feature đều red trên baseline (có phân biệt)

Baseline khong do
- bash db/db-thu.sh oneinvest_suite_gt7 --chay sh -c 'cd app && ONEHUB_SUITE_CHUNG=1 node --import tsx --test --test-reporter=spec --test-concurrency=1 tests/ngan-bai-da-gop.test.tsx': bo qua baseline: tep app/tests/ngan-bai-da-gop.test.tsx co o cay dang kiem nhung chua co o merge-base a4d90ceaba4cc8f8c2edbef5cf4774cdacda2a51 — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_gt7p --chay-trong sh -c 'cd app && node --import tsx --test --test-reporter=spec --test-concurrency=1 --test-name-pattern GT7-AC-6 tests/ngan-bai-da-gop.test.tsx': bo qua baseline: tep app/tests/ngan-bai-da-gop.test.tsx co o cay dang kiem nhung chua co o merge-base a4d90ceaba4cc8f8c2edbef5cf4774cdacda2a51 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — mọi eval nhiều lần chạy đều đồng nhất

## Iterations

Round 1: lịch sử vòng trước nằm ở run-log và các vòng đã ghi; không chép lại ở đây.
Round 2: E8 đỏ — bảng «Nhóm» và «Người đăng» ở /ops/quality cắt cột «Bản chữ» ở 1440 px và 390 px, mâu thuẫn «không tràn»; lệnh suite app_ui đỏ ở hai ca ON12-AC-1 (danh sách tệp quét thiếu bốn tệp mới); lệnh suite pipeline_that chưa có kết quả do công cụ chuyển nền sau 600 giây và eval chưa khai long_running, nên verdict BLOCKED. Trả về triển khai.
