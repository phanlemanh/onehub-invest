---
schema_version: 2
feature_slug: bo-lich-s16-khoi-canh-bao
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 33113ef2a33dfa965a8c2951863a701fa225bf89
human_signoff: Mạnh 2026-12-27
---

# Evidence Report: bo-lich-s16-khoi-canh-bao

Vòng 2: bốn eval của hợp đồng đều đạt, chín lệnh suite đều đạt.

- Lệnh `pipeline_that` đã trượt ở vòng 1, vòng này đạt. Nguyên nhân lần trượt trước chưa được xác định.
- Các lệnh suite chạy qua `scripts/suite-neu-doi.mjs` có thể bỏ qua suite khi phần liên quan không đổi. Đoạn cuối đầu ra thu được không cho biết từng suite đã chạy thật hay được bỏ qua.
- Review mã không ghi mục nào trong hợp đồng. Có 5 mục ngoài hợp đồng chờ người quyết, chi tiết ở review-findings.md.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | script | PASS |
| E3 | AC-3 | script | PASS |
| E4 | AC-4 | script | PASS |

## Evidence

- eval: E1
  run_id: minted-bo-lich-s16-khoi-canh-bao-E1-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bo-lich-s16-khoi-canh-bao/rang/ca.sh
  verified_at: 2026-12-27T10:26:35Z
  output: |
    ĐẠT bang

    __EXIT=0

- eval: E2
  run_id: minted-bo-lich-s16-khoi-canh-bao-E2-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bo-lich-s16-khoi-canh-bao/rang/may-thu.sh
  verified_at: 2026-12-27T10:26:35Z
  output: |
    ĐẠT may-thu

    __EXIT=0

- eval: E3
  run_id: minted-bo-lich-s16-khoi-canh-bao-E3-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bo-lich-s16-khoi-canh-bao/rang/ca.sh
  verified_at: 2026-12-27T10:26:35Z
  output: |
    ĐẠT bat-lai

    __EXIT=0

- eval: E4
  run_id: minted-bo-lich-s16-khoi-canh-bao-E4-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bo-lich-s16-khoi-canh-bao/rang/pham-vi.sh
  verified_at: 2026-12-27T10:26:35Z
  output: |
    ĐẠT pham-vi

    __EXIT=0

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-bo-lich-s16-khoi-canh-bao-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r2
  exit_code: 0
  verified_at: 2026-12-27T10:26:35Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-bo-lich-s16-khoi-canh-bao-SUITE-lint-r2
  exit_code: 0
  verified_at: 2026-12-27T10:26:35Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-bo-lich-s16-khoi-canh-bao-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r2
  exit_code: 0
  verified_at: 2026-12-27T10:26:35Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-bo-lich-s16-khoi-canh-bao-SUITE-test_a-r2
  exit_code: 0
  verified_at: 2026-12-27T10:26:35Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-bo-lich-s16-khoi-canh-bao-SUITE-test_b-r2
  exit_code: 0
  verified_at: 2026-12-27T10:26:35Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-bo-lich-s16-khoi-canh-bao-SUITE-test_that-r2
  exit_code: 0
  verified_at: 2026-12-27T10:26:35Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-bo-lich-s16-khoi-canh-bao-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2026-12-27T10:26:35Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-bo-lich-s16-khoi-canh-bao-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2026-12-27T10:26:35Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-bo-lich-s16-khoi-canh-bao-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r2
  exit_code: 0
  verified_at: 2026-12-27T10:26:35Z

## Known limits

## Ngoài hợp đồng

Có 5 mục ngoài hợp đồng (3 mức vừa, 2 mức thấp) chờ người quyết, chi tiết ở review-findings.md.

## Analyst

Danh sách eval không phân biệt (xanh ở cả hai phía): none. Baseline của E1–E4 không đo (n-a), nên chưa chứng được bằng so sánh A/B rằng các eval phân biệt được code cũ với code mới.

### Baseline khong do

- bash _acceptance/bo-lich-s16-khoi-canh-bao/rang/ca.sh bang: bo qua baseline: tep _acceptance/bo-lich-s16-khoi-canh-bao/rang/ca.sh co o cay dang kiem nhung chua co o merge-base f80f306042e7cb6a333019f0c92162ee1661a15e — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/bo-lich-s16-khoi-canh-bao/rang/may-thu.sh: bo qua baseline: tep _acceptance/bo-lich-s16-khoi-canh-bao/rang/may-thu.sh co o cay dang kiem nhung chua co o merge-base f80f306042e7cb6a333019f0c92162ee1661a15e — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/bo-lich-s16-khoi-canh-bao/rang/ca.sh bat-lai: bo qua baseline: tep _acceptance/bo-lich-s16-khoi-canh-bao/rang/ca.sh co o cay dang kiem nhung chua co o merge-base f80f306042e7cb6a333019f0c92162ee1661a15e — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/bo-lich-s16-khoi-canh-bao/rang/pham-vi.sh: bo qua baseline: tep _acceptance/bo-lich-s16-khoi-canh-bao/rang/pham-vi.sh co o cay dang kiem nhung chua co o merge-base f80f306042e7cb6a333019f0c92162ee1661a15e — eval moi, chay tren code cu khong phan biet gi

## Variance

none — không eval nào chạy nhiều lần.

## Iterations

Round 1 (lượt đầu, cây 27f01cf128a3ff7d040668120eabebc898beee9b): BLOCKED — E1–E4 đạt, lệnh suite `pipeline_that` chưa chạy xong.

Round 1 (lượt sau, cây 6ce125234c43ffa600c0def80765dedb7bb66e51): REJECT — E1–E4 đạt, lệnh suite `pipeline_that` chạy xong và trượt 2 trong 37 ca. Trả về bước làm.

Round 2 (cây 49e37ba63fc12be098a0aa8b0567ce14648d7f6c): PASS — E1–E4 đạt, chín lệnh suite đạt.

Ghi chú về giờ: `verified_at` chỉ ghi ngày, vì giờ chạy của từng lệnh không có trong kết quả được giao cho bước viết báo cáo.

### Re-pin lần 1 — 2026-12-29, do PL22 đổi ngưỡng s03-nap-15phut từ 2 thành 3, Mạnh đồng ý 29/12 ở Cổng Bằng chứng của PL22
run_id: repin-20261229T145137Z-48187
sha: 33113ef2a33dfa965a8c2951863a701fa225bf89 · suites: 9 lệnh exit 0 · evals: 4/4 eval máy đạt kỳ vọng · chạy lại theo phần đổi: E1 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/bo-lich-s16-khoi-canh-bao/rang/moc.json), E2 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/bo-lich-s16-khoi-canh-bao/rang/moc.json), E3 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/bo-lich-s16-khoi-canh-bao/rang/moc.json), E4 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/bo-lich-s16-khoi-canh-bao/rang/moc.json)
