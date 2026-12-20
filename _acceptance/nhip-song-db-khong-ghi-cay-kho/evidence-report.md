---
schema_version: 2
feature_slug: nhip-song-db-khong-ghi-cay-kho
verdict: BLOCKED
failed_evals: ["E3"]
reason: Lệnh `node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'` (qua may-phu.mjs --xuat-xu) chạy quá 30 phút chưa xong, chưa thấy dòng __EXIT. Tool đã chuyển lệnh sang nền ở mốc 600s; các lần poll sau đó không thấy dòng __EXIT trong tệp đầu ra (tệp rỗng vì may-phu đệm đầu ra). Không khai long_running cho eval pipeline_that nên ngưỡng mặc định 30 phút áp dụng. Không kết luận PASS hay FAIL. Không kill tiến trình (có tiến trình suite-neu-doi khác của phiên khác đang chạy cùng lúc). Cần khai long_running cho eval pipeline_that trong evals.yaml, hoặc chạy lại khi máy rảnh.
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 50f08098ddb74fb797d72576f65bfbc86a15b7b4
human_signoff:
---

# Evidence Report: nhip-song-db-khong-ghi-cay-kho

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS (mang từ vòng 2) |
| E2 | AC-2 | script | PASS |
| E3 | AC-3 | script | FAIL |
| E4 | AC-4 | test | PASS |

## Evidence

- eval: E1
  run_id: minted-nhip-song-db-khong-ghi-cay-kho-E1-r2
  exit_code: 0
  carried_from_round: 2
  verifier: db/db-thu.sh
  verified_at: 2026-12-20T16:41:58Z
  output: |
    carry-forward tu round 2 — delta khong cham paths cua eval

- eval: E2
  run_id: minted-nhip-song-db-khong-ghi-cay-kho-E2-r3
  exit_code: 0
  baseline: n-a
  verifier: db/db-thu.sh
  verified_at: 2026-12-20T18:05:00Z
  output: |
    may-phu-xuat-xu: M5-4 phu-4
    __EXIT=0

- eval: E3
  run_id: r3-l2-1-20261220180500
  exit_code: 1
  baseline: n-a
  verifier: db/db-thu.sh
  verified_at: 2026-12-20T18:05:00Z
  output: |
    may-phu: chạy s4 nhip-song-db-khong-ghi-cay-kho trên M5-4 tại 50f0809
    đối chứng nền: ca.sh 1 3 chạy riêng xanh
    _acceptance/nhip-song-db-khong-ghi-cay-kho/rang/song-song.sh: line 35: a1�: unbound variable
    dung-cay: {"ma":1,"dung":null,"lan":null}
    __EXIT=1

- eval: E4
  run_id: minted-nhip-song-db-khong-ghi-cay-kho-E4-r3
  exit_code: 0
  baseline: green
  verifier: pipeline/lib/ai-calls.test.mjs
  verified_at: 2026-12-20T18:05:00Z
  output: |
    ℹ duration_ms 49.476625
    __EXIT=0

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-nhip-song-db-khong-ghi-cay-kho-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r3
  exit_code: 0
  verified_at: 2026-12-20T18:05:00Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-nhip-song-db-khong-ghi-cay-kho-SUITE-lint-r3
  exit_code: 0
  verified_at: 2026-12-20T18:05:00Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-nhip-song-db-khong-ghi-cay-kho-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r3
  exit_code: 1
  verified_at: 2026-12-20T18:05:00Z
  ghi chú: đỏ ở ca ON12-AC-5 (tests/ops-nhan-theo-context.test.tsx) — "DB local cần ≥ 2 loại kiểm trong 7 ngày để phép đo có nghĩa"; lệnh không gắn eval nào của hồ sơ này.

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-nhip-song-db-khong-ghi-cay-kho-SUITE-test_a-r3
  exit_code: 0
  verified_at: 2026-12-20T18:05:00Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-nhip-song-db-khong-ghi-cay-kho-SUITE-test_b-r3
  exit_code: 0
  verified_at: 2026-12-20T18:05:00Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-nhip-song-db-khong-ghi-cay-kho-SUITE-test_that-r3
  exit_code: không có (quá 30 phút chưa thấy dòng thoát; không kết luận)
  verified_at: 2026-12-20T18:05:00Z
  ghi chú: BLOCKED hạ tầng, xem reason ở frontmatter.

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-nhip-song-db-khong-ghi-cay-kho-SUITE-test_lint_rules-r3
  exit_code: 0
  verified_at: 2026-12-20T18:05:00Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-nhip-song-db-khong-ghi-cay-kho-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r3
  exit_code: 0
  verified_at: 2026-12-20T18:05:00Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-nhip-song-db-khong-ghi-cay-kho-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r3
  exit_code: 0
  verified_at: 2026-12-20T18:05:00Z

## Known limits

## Ngoài hợp đồng

## Analyst

Eval không phân biệt (xanh cả trên HEAD lẫn baseline):
- node --test pipeline/lib/ai-calls.test.mjs (E4)

Baseline không đo:
- bash db/db-thu.sh oneinvest_suite_ht68 --chay bash _acceptance/nhip-song-db-khong-ghi-cay-kho/rang/doi-chung.sh: bo qua baseline: tep _acceptance/nhip-song-db-khong-ghi-cay-kho/rang/doi-chung.sh co o cay dang kiem nhung chua co o merge-base 94f2948783a0ba747c49ccac12808437ea566b38 — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_ht68 --chay bash _acceptance/nhip-song-db-khong-ghi-cay-kho/rang/song-song.sh 10: bo qua baseline: tep _acceptance/nhip-song-db-khong-ghi-cay-kho/rang/song-song.sh co o cay dang kiem nhung chua co o merge-base 94f2948783a0ba747c49ccac12808437ea566b38 — eval moi, chay tren code cu khong phan biet gi

Ghi chú E3: lượt này E3 đỏ vì chính tệp harness song-song.sh báo "unbound variable" ở dòng 35 trước khi vào 10 lượt chạy chồng; đối chứng nền ca.sh 1 3 xanh. Nguyên nhân gốc trong harness chưa được điều tra ở round này.

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: E3 đạt 8/10, chập chờn aiCalls có từ VH2 — REJECT, trả về sửa mã.
Round 2: E1–E4 xanh, suite pipeline_that quá 30 phút — BLOCKED hạ tầng.
Round 3: E3 đỏ do tệp harness song-song.sh lỗi biến chưa gán ở dòng 35; pipeline_that lại quá 30 phút chưa xong — BLOCKED; app_ui đỏ ở ca ON12-AC-5 (ngoài hồ sơ này).
