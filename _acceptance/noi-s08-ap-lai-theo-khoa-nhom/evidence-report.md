---
schema_version: 2
feature_slug: noi-s08-ap-lai-theo-khoa-nhom
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 6ef1132e8165601cb33fa10db0962670da269873
human_signoff: Mạnh 2026-11-29
---

# Evidence Report: noi-s08-ap-lai-theo-khoa-nhom

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | script | PASS |
| E3 | AC-3 | script | PASS |
| E4 | AC-4 | script | PASS |

## Evidence

- eval: E1
  run_id: minted-noi-s08-ap-lai-theo-khoa-nhom-E1-r2
  exit_code: 0
  baseline: green
  verifier: config:executors.script.ns8_lop
  verified_at: 2026-11-28T12:22:02Z
  cmd: node --test pipeline/scripts/noi-du-an-s08-lop.test.mjs
  output: |
    ℹ duration_ms 78.918708

- eval: E2
  run_id: minted-noi-s08-ap-lai-theo-khoa-nhom-E2-r2
  exit_code: 0
  baseline: red
  verifier: config:executors.script.ns65_ap
  verified_at: 2026-11-28T12:22:02Z
  cmd: node --test --test-concurrency=1 --test-name-pattern='^NS8-6 ' pipeline/scripts/noi-du-an-s08-luat.itest.mjs
  output: |
    ℹ duration_ms 5194.7655

- eval: E3
  run_id: minted-noi-s08-ap-lai-theo-khoa-nhom-E3-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ns65_that
  verified_at: 2026-11-28T12:22:02Z
  cmd: bash db/db-thu.sh oneinvest_suite_da65_doc --chay node _acceptance/noi-s08-ap-lai-theo-khoa-nhom/probes/bat-bien-that.mjs
  output: |
    PASS (C) phân biệt: luật hiện tại đưa dự án giả về nút cũ

- eval: E4
  run_id: minted-noi-s08-ap-lai-theo-khoa-nhom-E4-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ns65_ban_chep
  verified_at: 2026-11-28T12:22:02Z
  cmd: bash db/db-thu.sh oneinvest_suite_da65 --chay node _acceptance/noi-s08-ap-lai-theo-khoa-nhom/probes/ap-lan-hai-ban-chep.mjs
  output: |
    PASS áp sau cùng khoá nhóm không đúc nút thứ hai; số nút S08 chỉ tăng theo khoá nhóm thật sự mới; áp lần hai không đổi

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-noi-s08-ap-lai-theo-khoa-nhom-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r2
  exit_code: 0
  verified_at: 2026-11-28T12:22:02Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-noi-s08-ap-lai-theo-khoa-nhom-SUITE-lint-r2
  exit_code: 0
  verified_at: 2026-11-28T12:22:02Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-noi-s08-ap-lai-theo-khoa-nhom-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r2
  exit_code: 0
  verified_at: 2026-11-28T12:22:02Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-noi-s08-ap-lai-theo-khoa-nhom-SUITE-test_a-r2
  exit_code: 0
  verified_at: 2026-11-28T12:22:02Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-noi-s08-ap-lai-theo-khoa-nhom-SUITE-test_b-r2
  exit_code: 0
  verified_at: 2026-11-28T12:22:02Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-noi-s08-ap-lai-theo-khoa-nhom-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2026-11-28T12:22:02Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-noi-s08-ap-lai-theo-khoa-nhom-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2026-11-28T12:22:02Z

Ghi chú phiên chấm M5 (sau lượt, không đổi verdict của kit): vòng 2 trên 6ef1132e8165601cb33fa10db0962670da269873 bằng kit 2.37.0 (soát 9f7802ded xanh, khác đầu nhánh chỉ ở contract.md). Mọi eval E1–E4 PASS, mọi suite trong vòng thoát 0; E3 bọc db-thu trong args như vòng 1. E3/E4 trên mã nhánh: (A), (B)×3, (C) PASS; nút S08 146 → 146 → 146, áp lần hai khongDoi. Đối chứng chạy lại với lib bản main: (C) phân biệt FAIL, E4 FAIL (146 → 147, dự án giả không về nút cũ) — thước phân biệt. pipeline_that NGOÀI vòng: 37/37, bỏ qua có tên ON22-AC-10 (HT33) — evidence/m5-ngoai-vong-r2.txt. Kit đánh E1 nonDiscriminating (xanh cả trên baseline). Không finding trong hợp đồng; hai finding ngoài hợp đồng (low) đề xuất Known limits. Kit báo runLogWriteFailed — run-log do phiên chấm ghi.

## Known limits

## Ngoài hợp đồng

## Analyst

Eval không phân biệt (xanh cả trên mã cũ lẫn mã mới):
- E1 (node --test pipeline/scripts/noi-du-an-s08-lop.test.mjs): xanh trên baseline, là regression-guard cho ma trận DA55 và ba ca DA65 trên fixture; phần phân biệt nằm ở E2 (đỏ trên baseline).

Baseline không đo:
- bash db/db-thu.sh oneinvest_suite_da65_doc --chay node _acceptance/noi-s08-ap-lai-theo-khoa-nhom/probes/bat-bien-that.mjs: bo qua baseline: tep _acceptance/noi-s08-ap-lai-theo-khoa-nhom/probes/bat-bien-that.mjs co o cay dang kiem nhung chua co o merge-base 64f487cc7f64c9806e9128dde94eee742f5519f1 — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_da65 --chay node _acceptance/noi-s08-ap-lai-theo-khoa-nhom/probes/ap-lan-hai-ban-chep.mjs: bo qua baseline: tep _acceptance/noi-s08-ap-lai-theo-khoa-nhom/probes/ap-lan-hai-ban-chep.mjs co o cay dang kiem nhung chua co o merge-base 64f487cc7f64c9806e9128dde94eee742f5519f1 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — mọi eval đều chạy một lần, xác định, đạt hết.

## Iterations

Round 1: 4/4 eval đạt trên M5, sau đó sửa thước (E3 đọc bằng hàm lệnh luật, đối chứng dương cho bộ đếm, E4 chọn mẫu có điều kiện).
Round 2: E1, E2, E3, E4 đều đạt; các lệnh suite xanh. Verdict PASS.
