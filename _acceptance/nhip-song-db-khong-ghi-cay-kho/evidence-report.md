---
schema_version: 2
feature_slug: nhip-song-db-khong-ghi-cay-kho
verdict: BLOCKED
failed_evals: []
reason: "Lenh `node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'` bi dung giua chung: may-phu dung luot tren may phu (stdin dong, ket noi may chinh dong), TERM 8 / KILL 0, khong con tien trinh. Ma thoat 143 la tin hieu dung, khong phai ket qua cua suite. Test transform-zalo-loai-tin-doi-chieu.test.mjs bi huy giua chung (cancelled 1); suite chua chay het, khong ket luan dat hay do. Nhat ky: /Users/manhphan/dev/onehub-invest/.claude/worktrees/zc29-job-step-gio/.acceptance-runs/nhip-song-db-khong-ghi-cay-kho/s4-lenh-dai/r4-l11-1-20261221003927.log. Thoi diem thuc 08:17 bat dau, 09:37 dung (chua qua 180 phut). Can chay lai lenh tu dau."
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 4519c96a7d9e96003f0bfc772bb9812216f1a470
human_signoff:
---

# Evidence Report: nhip-song-db-khong-ghi-cay-kho

Round 4. Verdict BLOCKED: năm eval của hàng đều chạy xanh, nhưng lệnh suite `pipeline_that` bị dừng giữa chừng trên máy phụ nên chưa có kết luận cho suite này. Không phải lỗi mã; cần chạy lại lệnh đó từ đầu.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | script | PASS |
| E3 | AC-3 | script | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-4 | script | PASS |

## Evidence

- eval: E1
  run_id: r4-l1-1-20261221003927
  exit_code: 0
  baseline: n-a
  verifier: db/db-thu.sh
  verified_at: 2026-12-21T00:39:27Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

- eval: E2
  run_id: minted-nhip-song-db-khong-ghi-cay-kho-E2-r4
  exit_code: 0
  baseline: n-a
  verifier: db/db-thu.sh
  verified_at: 2026-12-21T00:39:27Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

- eval: E3
  run_id: minted-nhip-song-db-khong-ghi-cay-kho-E3-r4
  exit_code: 0
  baseline: n-a
  verifier: db/db-thu.sh
  verified_at: 2026-12-21T00:39:27Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

- eval: E4
  run_id: minted-nhip-song-db-khong-ghi-cay-kho-E4-r4
  exit_code: 0
  baseline: green
  verifier: pipeline/lib/ai-calls.test.mjs
  verified_at: 2026-12-21T00:39:27Z
  output: |
    ℹ duration_ms 77.099167

- eval: E5
  run_id: r4-l5-1-20261221003927
  exit_code: 0
  baseline: n-a
  verifier: db/db-thu.sh
  verified_at: 2026-12-21T00:39:27Z
  output: |
    ℹ duration_ms 2639.804417

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-nhip-song-db-khong-ghi-cay-kho-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r4
  exit_code: 0
  verified_at: 2026-12-21T00:39:27Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-nhip-song-db-khong-ghi-cay-kho-SUITE-lint-r4
  exit_code: 0
  verified_at: 2026-12-21T00:39:27Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-nhip-song-db-khong-ghi-cay-kho-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r4
  exit_code: 0
  verified_at: 2026-12-21T00:39:27Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-nhip-song-db-khong-ghi-cay-kho-SUITE-test_a-r4
  exit_code: 0
  verified_at: 2026-12-21T00:39:27Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-nhip-song-db-khong-ghi-cay-kho-SUITE-test_b-r4
  exit_code: 0
  verified_at: 2026-12-21T00:39:27Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: r4-l11-1-20261221003927
  trạng thái: bị dừng giữa chừng (máy phụ dừng lượt, stdin đóng), chưa có kết luận đạt hay đỏ; nhật ký ở phần reason của frontmatter
  verified_at: 2026-12-21T00:39:27Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-nhip-song-db-khong-ghi-cay-kho-SUITE-test_lint_rules-r4
  exit_code: 0
  verified_at: 2026-12-21T00:39:27Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-nhip-song-db-khong-ghi-cay-kho-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r4
  exit_code: 0
  verified_at: 2026-12-21T00:39:27Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-nhip-song-db-khong-ghi-cay-kho-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r4
  exit_code: 0
  verified_at: 2026-12-21T00:39:27Z

## Known limits

## Ngoài hợp đồng

## Analyst

Eval không phân biệt (xanh ở cả HEAD lẫn baseline):
- E4 (`node --test pipeline/lib/ai-calls.test.mjs`): xanh cả trên mã cũ; cần viết lại để assert hành vi mới hoặc xác nhận là regression-guard có chủ ý.

Baseline không đo:
- bash db/db-thu.sh oneinvest_suite_ht68 --chay bash _acceptance/nhip-song-db-khong-ghi-cay-kho/rang/khong-ghi-cay.sh: bo qua baseline: tep _acceptance/nhip-song-db-khong-ghi-cay-kho/rang/khong-ghi-cay.sh co o cay dang kiem nhung chua co o merge-base a88121cd3fe400d4c08f2b45d98ed7e09f7ea3f1 — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_ht68 --chay bash _acceptance/nhip-song-db-khong-ghi-cay-kho/rang/doi-chung.sh: bo qua baseline: tep _acceptance/nhip-song-db-khong-ghi-cay-kho/rang/doi-chung.sh co o cay dang kiem nhung chua co o merge-base a88121cd3fe400d4c08f2b45d98ed7e09f7ea3f1 — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_ht68 --chay bash _acceptance/nhip-song-db-khong-ghi-cay-kho/rang/song-song.sh 10: bo qua baseline: tep _acceptance/nhip-song-db-khong-ghi-cay-kho/rang/song-song.sh co o cay dang kiem nhung chua co o merge-base a88121cd3fe400d4c08f2b45d98ed7e09f7ea3f1 — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_ht68 --chay node --test pipeline/lib/ops-facts-moc.test.mjs: bo qua baseline: tep pipeline/lib/ops-facts-moc.test.mjs co o cay dang kiem nhung chua co o merge-base a88121cd3fe400d4c08f2b45d98ed7e09f7ea3f1 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — mọi eval chạy một lần, tất định.

## Iterations

Round 1 đến round 3: xem lịch sử trong run-log của hàng.
Round 4: năm eval E1 đến E5 xanh; lệnh suite pipeline_that bị dừng giữa chừng do máy phụ dừng lượt (chưa qua 180 phút). BLOCKED, cần chạy lại lệnh đó từ đầu.
