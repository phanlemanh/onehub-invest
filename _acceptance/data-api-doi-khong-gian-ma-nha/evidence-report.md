---
schema_version: 2
feature_slug: data-api-doi-khong-gian-ma-nha
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 3ac5d4c0319c7c9ddcc6d7f698b46c43112fdcb1
human_signoff: Mạnh 2026-12-14
---

# Evidence Report: data-api-doi-khong-gian-ma-nha

Vòng 4. Nội dung thay trọn vòng cũ; lịch sử các vòng nằm ở mục Iterations.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS (mang từ vòng 1) |
| E2 | AC-2 | test | PASS (mang từ vòng 1) |
| E3 | AC-3 | test | PASS (mang từ vòng 1) |
| E4 | AC-4 | test | PASS (mang từ vòng 3) |
| E5 | AC-5 | test | PASS (mang từ vòng 3) |
| E6 | AC-6 | test | PASS |
| E8 | AC-8 | judgment | PASS (đề xuất của hội đồng, chờ người chốt) |
| E9 | AC-1 | test | PASS |

## Evidence

- eval: E1
  run_id: minted-data-api-doi-khong-gian-ma-nha-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb37_duc
  verified_at: 2026-12-14T05:52:41Z
  carried_from_round: 1
  output: |
    carry-forward tu round 1 — delta khong cham paths cua eval

- eval: E2
  run_id: minted-data-api-doi-khong-gian-ma-nha-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb37_db
  verified_at: 2026-12-14T05:52:41Z
  carried_from_round: 1
  output: |
    carry-forward tu round 1 — delta khong cham paths cua eval

- eval: E3
  run_id: minted-data-api-doi-khong-gian-ma-nha-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb37_db
  verified_at: 2026-12-14T05:52:41Z
  carried_from_round: 1
  output: |
    carry-forward tu round 1 — delta khong cham paths cua eval

- eval: E4
  run_id: minted-data-api-doi-khong-gian-ma-nha-E4-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb37_api
  verified_at: 2026-12-14T10:51:56Z
  carried_from_round: 3
  output: |
    carry-forward tu round 3 — delta khong cham paths cua eval

- eval: E5
  run_id: minted-data-api-doi-khong-gian-ma-nha-E5-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb36_ten
  verified_at: 2026-12-14T10:51:56Z
  carried_from_round: 3
  output: |
    carry-forward tu round 3 — delta khong cham paths cua eval

- eval: E6
  run_id: minted-data-api-doi-khong-gian-ma-nha-E6-r4
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb37_rao
  verified_at: 2026-12-14T12:35:38Z
  output: |
    cmd: node --test --test-concurrency=1 pipeline/tests/khong-gian-upi-rao.test.mjs
    ℹ duration_ms 1039.576625

- eval: E9
  run_id: minted-data-api-doi-khong-gian-ma-nha-E9-r4
  exit_code: 0
  baseline: n-a
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-12-14T12:35:38Z
  output: |
    cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
    ℹ duration_ms 3560576.065333

- eval: E8
  judged_by: judge-subagent (fresh context)
  verdict: PASS
  rationale: Panel giữ nguyên từ vòng 3 — đầu vào không đổi, không chấm lại. Ba lăng kính đều đề xuất PASS; người quyết ở Cổng Bằng chứng.
  required_evidence:
    - (judge không nêu bằng-chứng-thiếu)
  human_override: Mạnh 2026-12-14 — Đạt

### Hội đồng judge E8 (đề xuất)

Panel giữ nguyên từ vòng 3 — đầu vào không đổi, không chấm lại; lý do xem vòng đó.

- domain-correctness: PASS (r3)
- operational-feasibility: PASS (r3)
- spec-alignment: PASS (r3)

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-data-api-doi-khong-gian-ma-nha-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r4
  exit_code: 0
  verified_at: 2026-12-14T12:35:38Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-data-api-doi-khong-gian-ma-nha-SUITE-lint-r4
  exit_code: 0
  verified_at: 2026-12-14T12:35:38Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-data-api-doi-khong-gian-ma-nha-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r4
  exit_code: 0
  verified_at: 2026-12-14T12:35:38Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-data-api-doi-khong-gian-ma-nha-SUITE-test_a-r4
  exit_code: 0
  verified_at: 2026-12-14T12:35:38Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-data-api-doi-khong-gian-ma-nha-SUITE-test_b-r4
  exit_code: 0
  verified_at: 2026-12-14T12:35:38Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-data-api-doi-khong-gian-ma-nha-SUITE-test_lint_rules-r4
  exit_code: 0
  verified_at: 2026-12-14T12:35:38Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-data-api-doi-khong-gian-ma-nha-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r4
  exit_code: 0
  verified_at: 2026-12-14T12:35:38Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-data-api-doi-khong-gian-ma-nha-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r4
  exit_code: 0
  verified_at: 2026-12-14T12:35:38Z

## Known limits

## Ngoài hợp đồng

## Analyst

carried tu round 3 — baseline khong do lai round nay

none — baseline không đo vòng này; các lệnh suite xanh cả hai phía là regression-guard bình thường.

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: suite pipeline_that chạy quá trần mặc định 30 phút của tác tử chấm (BLOCKED hạ tầng); E9 được khai sau đó để suite có long_running 90.
Round 2: REJECT chỉ vì E7 — lệnh chạy thử bản chép M5 từ chối đích trên Mac mini; E4, E5, E6, E9 xanh (E9: 30 ca dữ liệu thật, không ca nào đỏ), E1, E2, E3 giữ từ vòng 1. Sau vòng này Mạnh ký lại Cổng Phạm vi (10:33:55Z): AC-7 ra Known limits, E7 bỏ.
Round 3: E6 đỏ ở HEAD 013ce086e vì docs/ops/cap-khoa-doi-tac.md dòng 24 (kéo về từ PB36 qua lần lấy main) còn chuỗi tiền tố cũ ngoài VUNG_LICH_SU; suite pipeline_that chạy quá 42 phút chưa xong nên vòng BLOCKED. Cần sửa tài liệu hoặc VUNG_LICH_SU, và khai long_running cho eval pipeline_that rồi chấm lại.
Round 4 (vượt trần, Mạnh đồng ý 14/12): sửa docs/ops/cap-khoa-doi-tac.md dòng 24 thành phép kiểm dương tại e4269a58; E6 chạy lại xanh, E9 chạy mới với trần 90 phút, xanh sau khoảng 59 phút; chín suite hồi quy xanh; E1, E2, E3 (vòng 1), E4, E5 (vòng 3) mang sang; E8 giữ đề xuất PASS của hội đồng vòng 3. Verdict PENDING-JUDGMENT vì E8 chờ người chốt.

### Re-pin lần 1 — 2026-12-14, do main đi tiếp (GT4 #770, PB39 #771) chạm paths E6, E9 — ghim lại tại 6d1e5007
run_id: repin-20261214T141027Z-31116
sha: 6d1e50075fafa5d1e765b74ec87b9683f8a456e2 · suites: 9 lệnh exit 0 · evals: 7/7 eval máy đạt kỳ vọng · ngoài làn máy: E8 (E8 không khai paths) · AC không có chốt máy: AC-8

### Re-pin lần 2 — 2026-12-14, do Auto-fix CKNG-1 (a9e3738e) chạm paths E9 — ghim lại tại a9e3738e
run_id: repin-20261214T155346Z-53031
sha: a9e3738e5fd844928a0d6eafc642a70d62261eda · suites: 9 lệnh exit 0 · evals: 7/7 eval máy đạt kỳ vọng · ngoài làn máy: E8 (E8 không khai paths) · AC không có chốt máy: AC-8

### Re-pin lần 3 — 2026-12-15, do main đi tiếp (PB38 e6915e95 gộp, P4 merge main) — ghim lại tại 3ac5d4c0
run_id: repin-20261215T012702Z-34660
sha: 3ac5d4c0319c7c9ddcc6d7f698b46c43112fdcb1 · suites: 9 lệnh exit 0 · evals: 7/7 eval máy đạt kỳ vọng · ngoài làn máy: E8 (E8 không khai paths) · AC không có chốt máy: AC-8
