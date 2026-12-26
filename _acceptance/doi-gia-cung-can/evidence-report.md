---
schema_version: 2
feature_slug: doi-gia-cung-can
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 0b577b7dc98b537b8cd5eea23bcd3f4471f7498c
human_signoff: Mạnh 2026-12-23
---

# Evidence Report: doi-gia-cung-can

lệnh eval chạy với môi trường của phiên chấm — kho chưa khai feature_loop.eval_blank_env

còn 5 mục trong hợp đồng chưa định đoạt — người quyết ở Cổng Bằng chứng



Vòng 5. Mọi phép đo máy đều đạt. Verdict là PENDING-JUDGMENT vì bước soát còn 5 mục trong hợp đồng chưa được người quyết. Năm mục này gộp thành ba vấn đề: lịch sử giá không đối soát lại (AC-9, hai mục), tắt công tắc sau khi đã bật (AC-1, hai mục), bài mới nhất chỉ ghi giá trên mét vuông (AC-4, một mục). Xem `review-findings.md` mục «Trong hợp đồng».

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | script | PASS |
| E6 | AC-6 | test | PASS |
| E7 | AC-7 | script | PASS |
| E8 | AC-8 | script | PASS |
| E9 | AC-9 | script | PASS |
| E10 | AC-10 | test | PASS |
| E11 | AC-9 | test | PASS |

## Evidence

- eval: E1
  run_id: minted-doi-gia-cung-can-E1-r5
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/doi-gia-cung-can/probes/cong-tac.sh
  verified_at: 2026-12-22T15:21:48Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

- eval: E2
  run_id: minted-doi-gia-cung-can-E2-r5
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/doi-gia-cung-can/probes/ham-gom.sh
  verified_at: 2026-12-22T15:21:48Z
  output: |
    XANH: ham-gom

- eval: E3
  run_id: minted-doi-gia-cung-can-E3-r5
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/doi-gia-cung-can/probes/ham-gom.sh
  verified_at: 2026-12-22T15:21:48Z
  output: |
    XANH: ham-gom

- eval: E4
  run_id: minted-doi-gia-cung-can-E4-r5
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/doi-gia-cung-can/probes/lich-su-gia.sh
  verified_at: 2026-12-22T15:21:48Z
  output: |
    XANH: lich-su-gia

- eval: E5
  run_id: r5-l4-1-20261222152148
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/doi-gia-cung-can/probes/lich-su-db.sh
  verified_at: 2026-12-22T15:21:48Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

- eval: E6
  run_id: minted-doi-gia-cung-can-E6-r5
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/doi-gia-cung-can/probes/lich-su-gia.sh
  verified_at: 2026-12-22T15:21:48Z
  output: |
    XANH: lich-su-gia

- eval: E7
  run_id: r5-l5-1-20261222152148
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/doi-gia-cung-can/probes/duong-noi.sh
  verified_at: 2026-12-22T15:21:48Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

- eval: E8
  run_id: r5-l6-1-20261222152148
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/doi-gia-cung-can/probes/chi-so.sh
  verified_at: 2026-12-22T15:21:48Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

- eval: E9
  run_id: r5-l7-1-20261222152148
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/doi-gia-cung-can/probes/hai-luot.sh
  verified_at: 2026-12-22T15:21:48Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

- eval: E10
  run_id: minted-doi-gia-cung-can-E10-r5
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.gt6_vocab
  verified_at: 2026-12-22T15:21:48Z
  output: |
    ℹ duration_ms 2250.994375

- eval: E11
  run_id: r5-l9-1-20261222152148
  exit_code: 0
  baseline: red
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-12-22T15:21:48Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-doi-gia-cung-can-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r5
  exit_code: 0
  verified_at: 2026-12-22T15:21:48Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-doi-gia-cung-can-SUITE-lint-r5
  exit_code: 0
  verified_at: 2026-12-22T15:21:48Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-doi-gia-cung-can-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r5
  exit_code: 0
  verified_at: 2026-12-22T15:21:48Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-doi-gia-cung-can-SUITE-test_a-r5
  exit_code: 0
  verified_at: 2026-12-22T15:21:48Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-doi-gia-cung-can-SUITE-test_b-r5
  exit_code: 0
  verified_at: 2026-12-22T15:21:48Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-doi-gia-cung-can-SUITE-test_lint_rules-r5
  exit_code: 0
  verified_at: 2026-12-22T15:21:48Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-doi-gia-cung-can-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r5
  exit_code: 0
  verified_at: 2026-12-22T15:21:48Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-doi-gia-cung-can-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r5
  exit_code: 0
  verified_at: 2026-12-22T15:21:48Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — không eval feature nào đạt trên cả HEAD lẫn baseline. E11 đỏ trên baseline (có phân biệt). E1 đến E10 không đo được baseline vì là eval mới (xem dưới), nên chưa có số đo phân biệt cho chúng. Lệnh suite xanh cả hai phía là regression-guard bình thường, không liệt kê.

Baseline khong do
- bash _acceptance/doi-gia-cung-can/probes/cong-tac.sh: bo qua baseline: tep _acceptance/doi-gia-cung-can/probes/cong-tac.sh co o cay dang kiem nhung chua co o merge-base 1c389fe40e3bce8f4ecc5f8b799ed32e693b8dfb — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/doi-gia-cung-can/probes/ham-gom.sh: bo qua baseline: tep _acceptance/doi-gia-cung-can/probes/ham-gom.sh co o cay dang kiem nhung chua co o merge-base 1c389fe40e3bce8f4ecc5f8b799ed32e693b8dfb — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/doi-gia-cung-can/probes/lich-su-gia.sh: bo qua baseline: tep _acceptance/doi-gia-cung-can/probes/lich-su-gia.sh co o cay dang kiem nhung chua co o merge-base 1c389fe40e3bce8f4ecc5f8b799ed32e693b8dfb — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/doi-gia-cung-can/probes/lich-su-db.sh: bo qua baseline: tep _acceptance/doi-gia-cung-can/probes/lich-su-db.sh co o cay dang kiem nhung chua co o merge-base 1c389fe40e3bce8f4ecc5f8b799ed32e693b8dfb — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/doi-gia-cung-can/probes/duong-noi.sh: bo qua baseline: tep _acceptance/doi-gia-cung-can/probes/duong-noi.sh co o cay dang kiem nhung chua co o merge-base 1c389fe40e3bce8f4ecc5f8b799ed32e693b8dfb — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/doi-gia-cung-can/probes/chi-so.sh: bo qua baseline: tep _acceptance/doi-gia-cung-can/probes/chi-so.sh co o cay dang kiem nhung chua co o merge-base 1c389fe40e3bce8f4ecc5f8b799ed32e693b8dfb — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/doi-gia-cung-can/probes/hai-luot.sh: bo qua baseline: tep _acceptance/doi-gia-cung-can/probes/hai-luot.sh co o cay dang kiem nhung chua co o merge-base 1c389fe40e3bce8f4ecc5f8b799ed32e693b8dfb — eval moi, chay tren code cu khong phan biet gi
- cd pipeline && node --test scripts/vocab.test.mjs scripts/doi-gia-reso.test.mjs: bo qua baseline: tep pipeline/scripts/doi-gia-reso.test.mjs co o cay dang kiem nhung chua co o merge-base 1c389fe40e3bce8f4ecc5f8b799ed32e693b8dfb — eval moi, chay tren code cu khong phan biet gi

## Judge

Không có judgment item nào ở vòng này: hội đồng judge không được đề xuất cho eval nào, nên không có phiếu bầu và không có ô human_override cần điền.

## Variance

none — mọi eval chạy một lần, xác định (runs 1), không có pass_rate hỗn hợp, không có eval flaky.

## Iterations

Round 3: bằng chứng bị trả về dù mọi phép đo đạt, vì bốn điểm phép đo trong hợp đồng. Siết mã dạng tên toà chỉ gộp khi cùng tầng, siết bốn phép đo, mở vòng 4 theo lời Mạnh.
Round 4: mọi eval E1 đến E11 và tám lệnh suite đạt trên commit 79f7ddddb; còn một lỗi trong hợp đồng ở AC-3 (nhánh toà + trục không đòi mọi bài ghi tầng). Người quyết ở Cổng Bằng chứng trả về sửa và mở vòng 5, vượt trần ba vòng.
Round 5: nhánh toà + trục đã đòi mọi bài ghi tầng; mọi eval E1 đến E11 và tám lệnh suite đạt trên commit ea3e363eb. Hai lần chạy dở dang trước đó không có kết luận và không tính là một vòng (sổ quyết định, ngày 22/12). Còn 5 mục trong hợp đồng ở AC-1, AC-4, AC-9 chờ người quyết.

### Re-pin lần 1 — 2026-12-24, do GT17 bật đổi giá cùng căn đổi mã lịch sử giá; đổi đường chuẩn E1, chờ DB nguồn, sửa cú pháp đột biến E5
run_id: repin-20261224T113048Z-17419
sha: 0b577b7dc98b537b8cd5eea23bcd3f4471f7498c · suites: 9 lệnh exit 0 · evals: 11/11 eval máy đạt kỳ vọng · chạy lại theo phần đổi: E1 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/doi-gia-cung-can/probes/cong-tac.sh), E2 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/doi-gia-cung-can/probes/cong-tac.sh), E3 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/doi-gia-cung-can/probes/cong-tac.sh), E4 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/doi-gia-cung-can/probes/cong-tac.sh), E5 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/doi-gia-cung-can/probes/cong-tac.sh), E6 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/doi-gia-cung-can/probes/cong-tac.sh), E7 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/doi-gia-cung-can/probes/cong-tac.sh), E8 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/doi-gia-cung-can/probes/cong-tac.sh), E9 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/doi-gia-cung-can/probes/cong-tac.sh), E10 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/doi-gia-cung-can/probes/cong-tac.sh), E11 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/doi-gia-cung-can/probes/cong-tac.sh)
