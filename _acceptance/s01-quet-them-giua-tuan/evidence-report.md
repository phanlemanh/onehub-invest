---
schema_version: 2
feature_slug: s01-quet-them-giua-tuan
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: b7cf3eaad231ffee940093771b736a23d7ddbd00
human_signoff: Mạnh 2026-12-30
---

# Evidence Report: s01-quet-them-giua-tuan

Vòng 2 đạt (PASS). Cả sáu phép đo E1–E6 và chín lệnh suite hồi quy đều đạt. Không có mục nào phải người chấm. Còn hai lỗi mức thấp nằm ngoài hợp đồng, ghi ở mục «Ngoài hợp đồng» để người quyết ở Cổng Bằng chứng.

Giờ `verified_at` dưới đây là giờ của kết quả lệnh máy cuối cùng trong nhật ký lượt chấm vòng 2, dùng chung cho mọi khối; không phải giờ riêng của từng lệnh.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | test | PASS |
| E6 | AC-4 | test | PASS |

## Evidence

- eval: E1
  run_id: minted-s01-quet-them-giua-tuan-E1-r2
  exit_code: 0
  baseline: n-a
  verifier: scripts/s01-giua-tuan.test.mjs
  verified_at: 2026-12-29T16:39:02Z
  output: |
    node --test --test-name-pattern=ZC42-AC-1 scripts/s01-giua-tuan.test.mjs
    ℹ duration_ms 8845.76725

- eval: E2
  run_id: minted-s01-quet-them-giua-tuan-E2-r2
  exit_code: 0
  baseline: n-a
  verifier: scripts/s01-giua-tuan.test.mjs
  verified_at: 2026-12-29T16:39:02Z
  output: |
    node --test --test-name-pattern=ZC42-AC-2 scripts/s01-giua-tuan.test.mjs
    ℹ duration_ms 15010.963917

- eval: E3
  run_id: minted-s01-quet-them-giua-tuan-E3-r2
  exit_code: 0
  baseline: n-a
  verifier: scripts/s01-giua-tuan.test.mjs
  verified_at: 2026-12-29T16:39:02Z
  output: |
    node --test --test-name-pattern=ZC42-AC-3 scripts/s01-giua-tuan.test.mjs
    ℹ duration_ms 13473.319625

- eval: E4
  run_id: minted-s01-quet-them-giua-tuan-E4-r2
  exit_code: 0
  baseline: n-a
  verifier: scripts/s01-giua-tuan.test.mjs
  verified_at: 2026-12-29T16:39:02Z
  output: |
    node --test --test-name-pattern=ZC42-AC-4 scripts/s01-giua-tuan.test.mjs
    ℹ duration_ms 181.6445

- eval: E5
  run_id: minted-s01-quet-them-giua-tuan-E5-r2
  exit_code: 0
  baseline: n-a
  verifier: scripts/in-gio-tung-buoc.test.mjs
  verified_at: 2026-12-29T16:39:02Z
  output: |
    node --test scripts/in-gio-tung-buoc.test.mjs && node --test pipeline/scripts/cong-tac-that-v2.test.mjs pipeline/scripts/so-luot-chay-moi-job-thuan.test.mjs && node --test --test-name-pattern=ZC42-AC-5 scripts/s01-giua-tuan.test.mjs
    ℹ duration_ms 82043.069375

- eval: E6
  run_id: minted-s01-quet-them-giua-tuan-E6-r2
  exit_code: 0
  baseline: n-a
  verifier: db/db-thu.sh
  verified_at: 2026-12-29T16:39:02Z
  output: |
    bash db/db-thu.sh oneinvest_suite_zc42 --chay-trong node --test --test-concurrency=1 scripts/chuan-dau-ra.test.mjs
    may-phu-xuat-xu: M5-2 phu-2

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-s01-quet-them-giua-tuan-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r2
  exit_code: 0
  verified_at: 2026-12-29T16:39:02Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-s01-quet-them-giua-tuan-SUITE-lint-r2
  exit_code: 0
  verified_at: 2026-12-29T16:39:02Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-s01-quet-them-giua-tuan-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r2
  exit_code: 0
  verified_at: 2026-12-29T16:39:02Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: bbr88039a
  exit_code: 0
  verified_at: 2026-12-29T16:39:02Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-s01-quet-them-giua-tuan-SUITE-test_b-r2
  exit_code: 0
  verified_at: 2026-12-29T16:39:02Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-s01-quet-them-giua-tuan-SUITE-test_that-r2
  exit_code: 0
  verified_at: 2026-12-29T16:39:02Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-s01-quet-them-giua-tuan-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2026-12-29T16:39:02Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-s01-quet-them-giua-tuan-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2026-12-29T16:39:02Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-s01-quet-them-giua-tuan-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r2
  exit_code: 0
  verified_at: 2026-12-29T16:39:02Z

## Known limits

## Ngoài hợp đồng

- `paths` của E1, E2 và E4 thiếu tệp mã mà chính lệnh kiểm chạy (mức thấp, đề xuất known-limits). Chi tiết ở `review-findings.md`.
- Chiều đỏ AC-2 «bản phá đặt sleep trước cổng nguồn» nhận cả bản phá vỡ vì lý do khác (mức thấp, đề xuất known-limits). Chi tiết ở `review-findings.md`.

## Analyst

carried tu round truoc — baseline khong do lai round nay

Baseline khong do: round này không đo, nên mọi khối eval ghi `n-a`. Không có eval nào được liệt kê là không phân biệt (danh sách trống). Danh sách trống không có nghĩa là các eval đã được chứng minh đỏ trên cây gốc: theo sổ quyết định (d-20261229T153709Z-14), vòng này không có đường nền riêng.

## Variance

none — không eval nào chạy nhiều lần cho kết quả lẫn lộn.

## Iterations

Round 1: E1–E6 đạt; lệnh suite `agent` đỏ một ca (`agent/tests/goi-model.test.ts`, dòng 78), không gắn eval nào. Verdict REJECT. Sổ quyết định (d-20261229T163809Z-16) ghi nguyên nhân là máy chấm chờ máy chủ tên miền đúng bằng hạn 5 giây của ca, thư mục `agent` trùng `main`, và chạy lại riêng ca ấy đạt 5/5; không sửa ca đó.

Round 2: chấm trên `b18f4c9ca`, sau khi siết bốn chỗ đo theo lượt chấm 1 (d-20261229T163809Z-17 và -18). E1–E6 và chín lệnh suite đều đạt, gồm cả lệnh `agent`. Verdict PASS.

### Re-pin lần 1 — 2026-12-30, do lấy main (PL22) và sửa chiều đỏ E8 của ZC36 theo lời Mạnh 30/12
run_id: repin-20261230T000429Z-86098
sha: e4f956628a7c84f3649f24023da922c1cf4772db · suites: 9 lệnh exit 0 · evals: 6/6 eval máy đạt kỳ vọng · giữ theo phần đổi từ b18f4c9 (paths không giao phần đổi, không chạy lại): E1←minted-s01-quet-them-giua-tuan-E1-r2, E2←minted-s01-quet-them-giua-tuan-E2-r2, E3←minted-s01-quet-them-giua-tuan-E3-r2, E4←minted-s01-quet-them-giua-tuan-E4-r2, E6←minted-s01-quet-them-giua-tuan-E6-r2 · chạy lại theo phần đổi: E5 (vùng bị chạm: pipeline/scripts/so-luot-chay-moi-job-thuan.test.mjs)

### Re-pin lần 2 — 2026-12-30, do HT124 ca bộ hẹn S01 chờ tới khi hẹn giờ được đặt, Mạnh đồng ý 30/12
run_id: repin-20261230T143116Z-31496
sha: b7cf3eaad231ffee940093771b736a23d7ddbd00 · suites: 9 lệnh exit 0 · evals: 6/6 eval máy đạt kỳ vọng · giữ theo phần đổi từ e4f9566 (paths không giao phần đổi, không chạy lại): E6←minted-s01-quet-them-giua-tuan-E6-r2 · chạy lại theo phần đổi: E1 (vùng bị chạm: scripts/s01-giua-tuan.test.mjs), E2 (vùng bị chạm: scripts/s01-giua-tuan.test.mjs), E3 (vùng bị chạm: scripts/s01-giua-tuan.test.mjs), E4 (vùng bị chạm: scripts/s01-giua-tuan.test.mjs), E5 (vùng bị chạm: scripts/s01-giua-tuan.test.mjs)
