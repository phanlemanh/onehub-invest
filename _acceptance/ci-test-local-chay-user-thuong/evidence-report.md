---
schema_version: 2
feature_slug: ci-test-local-chay-user-thuong
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 3a41fb13a6f36e783d8a262ddff6d21a2ce3dde3
human_signoff: Mạnh 2026-11-30
---

# Evidence Report: ci-test-local-chay-user-thuong

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | script | PASS |

## Evidence

- eval: E1
  run_id: minted-ci-test-local-chay-user-thuong-E1-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ht53_ctu
  verified_at: 2026-11-30T04:35:34Z
  output: |
    node --test --test-concurrency=1 scripts/ci-test-local.test.mjs
    ℹ duration_ms 775.774833

- eval: E2
  run_id: minted-ci-test-local-chay-user-thuong-E2-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ht53_ctu
  verified_at: 2026-11-30T04:35:34Z
  output: |
    node --test --test-concurrency=1 scripts/ci-test-local.test.mjs
    ℹ duration_ms 775.774833

- eval: E3
  run_id: minted-ci-test-local-chay-user-thuong-E3-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ht53_ctu
  verified_at: 2026-11-30T04:35:34Z
  output: |
    node --test --test-concurrency=1 scripts/ci-test-local.test.mjs
    ℹ duration_ms 775.774833

- eval: E4
  run_id: minted-ci-test-local-chay-user-thuong-E4-r1
  exit_code: 0
  verifier: config:executors.script.ht53_ci_app
  verified_at: 2026-11-30T02:06:23Z
  carried_from_round: 1
  # carry-forward tu round 1 — delta khong cham paths cua eval

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-ci-test-local-chay-user-thuong-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r2
  exit_code: 0
  verified_at: 2026-11-30T04:35:34Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-ci-test-local-chay-user-thuong-SUITE-lint-r2
  exit_code: 0
  verified_at: 2026-11-30T04:35:34Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-ci-test-local-chay-user-thuong-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r2
  exit_code: 0
  verified_at: 2026-11-30T04:35:34Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-ci-test-local-chay-user-thuong-SUITE-test_a-r2
  exit_code: 0
  verified_at: 2026-11-30T04:35:34Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-ci-test-local-chay-user-thuong-SUITE-test_b-r2
  exit_code: 0
  verified_at: 2026-11-30T04:35:34Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-ci-test-local-chay-user-thuong-SUITE-test_that-r2
  exit_code: 0
  verified_at: 2026-11-30T04:35:34Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-ci-test-local-chay-user-thuong-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2026-11-30T04:35:34Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-ci-test-local-chay-user-thuong-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2026-11-30T04:35:34Z

## Known limits

- Phát hiện mức cao ngoài hợp đồng (Ngoài-2, đề xuất máy: mở hợp đồng mới): hồ sơ mới vào kho mà PRODUCT-MAP.md và LO-TRINH.html chưa sinh lại, nên job gate của CI sẽ đỏ. Đã gỡ trên nhánh: sinh lại bằng `node scripts/product-map.mjs --root .`, `--check` xanh (commit sinh lại bản đồ sau 8e7a9ae19). Không cần hàng mới cho chính lỗi này; nếu muốn chặn tận gốc (máy tự sinh bản đồ khi thêm hồ sơ) thì đề xuất một hàng nền riêng, không phải HT53. Gộp main vào nhánh trước khi gộp PR thì phải sinh lại một lần nữa.

## Ngoài hợp đồng

## Analyst

none — moi eval feature deu red tren baseline (co phan biet)

Baseline khong do
- node --test --test-concurrency=1 scripts/ci-test-local.test.mjs: bo qua baseline: tep scripts/ci-test-local.test.mjs co o cay dang kiem nhung chua co o merge-base 17fe482e4df0d4d18a7aeb867f6a080463b1f71a — eval moi, chay tren code cu khong phan biet gi

## Variance

none — every multi-run eval is uniform

## Notes

- Chấm trên M5 (chấm 2), lượt S4 vòng 2, kit 2.37.0 gọi tường minh, worktree riêng `cham2-ht53`. Worktree vòng 1 của chấm 1 không bị đụng. Carry neo ở 1f2765e8f: E4 mang sang từ vòng 1 vì bản sửa không chạm `scripts/ci-test-local.mjs`. E1–E3 và 8 suite chạy tươi. Workflow wf_fc517051-73e, 16 tác tử, trong đó 2 tác tử trả rỗng nhưng `reviewIncomplete` rỗng và đủ ba bên soát. Mất khoảng 22 phút. Tải lúc mở 5.61, cao nhất 14.84 lúc 04:42:49Z. Không ca nào đỏ vì quá thời gian.
- Kiểm độc lập điểm REJECT của vòng 1, chạy tay trên M5 (Colima), ngoài workflow, với cùng kịch bản `KICH_BAN_QUYEN` trong container `node:24`:
  - Không `--user`, và `--user 0:0`: in `0 / GHI_DAU_OK / CHMOD_OK / GHI_DUOC / MO_GHI_DUOC / a,b,|c|`. Root ghi được vào tệp 0444 ở /tmp của container, nên phép thử cho kết quả khác nhau giữa root và user thường.
  - `--user 503:20`: in `503 / GHI_DAU_OK / CHMOD_OK / BI_CHAN / MO_GHI_DUOC / a,|c|`.
  - Đột biến bỏ `"--user", nguoi.user` khỏi `lenhDocker`: «CTU-AC-3 container thật» đỏ với «container không chạy đúng uid của tiến trình gọi».
  - Đột biến xoá kiểm mốc `GHI_DAU_OK` ở `docKetQuaQuyen`: «CTU-AC-3 bộ đọc kết quả» đỏ.
  - Cả hai đột biến đã hoàn lại trước khi chấm.
  - Trong lượt chấm, dòng «CTU-AC-3 container thật» chạy thật, không mang `# SKIP`, mất 689.8 ms.
- Phát hiện high ngoài hợp đồng còn mở từ vòng 1, đề xuất new-contract: PRODUCT-MAP.md và LO-TRINH.html chưa sinh lại, nên job gate của CI sẽ đỏ. Người quyết ở Cổng Bằng chứng; phải sinh lại trước khi gộp.
- Chữ ký hồ sơ không phủ M5 cho tới khi có số soát M5 của đúng sha40 (`job_app.xanh = true`, `ca_do` không có QV-AC-5). GS đọc số này; chấm không chạy soát.

## Iterations

Round 1: E3 REJECT — CTU-AC-3 xanh vi thu muc tam khong mount vao Colima (thu muc thu khong nam o /tmp cua container). Returned to implementation.
Round 2: E1, E2, E3 chay lai va dat; E4 carry-forward tu round 1; cac lenh suite deu dat. Verdict PASS.
