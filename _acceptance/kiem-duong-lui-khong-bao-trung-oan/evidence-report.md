---
schema_version: 2
feature_slug: kiem-duong-lui-khong-bao-trung-oan
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 4fdd121687248f240a829da248af1d06ecee567f
human_signoff: Mạnh 2026-12-23
---

# Evidence Report: kiem-duong-lui-khong-bao-trung-oan

còn 1 mục trong hợp đồng chưa định đoạt — người quyết ở Cổng Bằng chứng

Định đoạt 23/12: Mạnh ký kèm giới hạn; mục AC-6 nằm ở Known limits của hợp đồng.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | script | PASS |
| E3 | AC-3 | script | PASS |
| E4 | AC-4 | script | PASS |
| E5 | AC-5 | script | PASS |
| E6 | AC-6 | script | PASS |
| E7 | AC-7 | script | PASS |

Tất cả eval máy đều đạt. Verdict tổng để PENDING-JUDGMENT vì `review-findings.md` còn một lỗi trong hợp đồng (AC-6: phép quét mới sót hai câu băm trọn dòng mà phép quét HT80 thấy, E6 vẫn báo ok) và các mục ngoài hợp đồng chờ người quyết.

## Evidence

- eval: E1
  run_id: minted-kiem-duong-lui-khong-bao-trung-oan-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: db/db-thu.sh
  verified_at: 2026-12-23T07:35:24Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

- eval: E2
  run_id: b2mlk9sii
  exit_code: 0
  baseline: n-a
  verifier: db/db-thu.sh
  verified_at: 2026-12-23T07:35:24Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

- eval: E3
  run_id: minted-kiem-duong-lui-khong-bao-trung-oan-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/kiem-duong-lui-khong-bao-trung-oan/rang/do.mjs
  verified_at: 2026-12-23T07:35:24Z
  output: |
    ok   chiều đỏ: bản bỏ cờ chỉ đọc bị nêu ở 29 lời gọi

- eval: E4
  run_id: minted-kiem-duong-lui-khong-bao-trung-oan-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/kiem-duong-lui-khong-bao-trung-oan/rang/do.mjs
  verified_at: 2026-12-23T07:35:24Z
  output: |
    ok   chiều đỏ, nap-s09-can-cao-tang-vao-danh-ba: bỏ một bảng hay đảo hai bảng thì bị nêu

- eval: E5
  run_id: minted-kiem-duong-lui-khong-bao-trung-oan-E5-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/kiem-duong-lui-khong-bao-trung-oan/rang/do.mjs
  verified_at: 2026-12-23T07:35:24Z
  output: |
    ok   chiều đỏ: bỏ dòng ở một sổ thì đúng sổ ấy bị nêu (5/5)

- eval: E6
  run_id: minted-kiem-duong-lui-khong-bao-trung-oan-E6-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/kiem-duong-lui-khong-bao-trung-oan/rang/do.mjs
  verified_at: 2026-12-23T07:35:24Z
  output: |
    ok   chiều đỏ: biểu thức của HT80 sót 7 dạng: truy vấn con, nhiều dòng, bí danh 3 chữ, bí danh 6 chữ, không bí danh, ORDER BY không có dấu phẩy trước, UNION ALL

- eval: E7
  run_id: r1-l7-1-20261223073524
  exit_code: 0
  baseline: n-a
  verifier: db/db-thu.sh
  verified_at: 2026-12-23T07:35:24Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-kiem-duong-lui-khong-bao-trung-oan-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-12-23T07:35:24Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-kiem-duong-lui-khong-bao-trung-oan-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-12-23T07:35:24Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-kiem-duong-lui-khong-bao-trung-oan-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 0
  verified_at: 2026-12-23T07:35:24Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-kiem-duong-lui-khong-bao-trung-oan-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2026-12-23T07:35:24Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-kiem-duong-lui-khong-bao-trung-oan-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-12-23T07:35:24Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-kiem-duong-lui-khong-bao-trung-oan-SUITE-test_that-r1
  exit_code: 0
  verified_at: 2026-12-23T07:35:24Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-kiem-duong-lui-khong-bao-trung-oan-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-23T07:35:24Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-kiem-duong-lui-khong-bao-trung-oan-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-23T07:35:24Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-kiem-duong-lui-khong-bao-trung-oan-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r1
  exit_code: 0
  verified_at: 2026-12-23T07:35:24Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — mọi eval feature đều không có số đo trên baseline (xem mục dưới), không eval nào bị ghi nhận là đạt ở cả hai phía.

Baseline khong do:

- bash db/db-thu.sh oneinvest_suite_ht81_e1 --chay node _acceptance/kiem-duong-lui-khong-bao-trung-oan/rang/do.mjs E1: bo qua baseline: tep _acceptance/kiem-duong-lui-khong-bao-trung-oan/rang/do.mjs co o cay dang kiem nhung chua co o merge-base 10fe98185ec4b7d6aadcce522d576126ad49361c — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_ht81_e2 --chay node _acceptance/kiem-duong-lui-khong-bao-trung-oan/rang/do.mjs E2: bo qua baseline: tep _acceptance/kiem-duong-lui-khong-bao-trung-oan/rang/do.mjs co o cay dang kiem nhung chua co o merge-base 10fe98185ec4b7d6aadcce522d576126ad49361c — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/kiem-duong-lui-khong-bao-trung-oan/rang/do.mjs E3: bo qua baseline: tep _acceptance/kiem-duong-lui-khong-bao-trung-oan/rang/do.mjs co o cay dang kiem nhung chua co o merge-base 10fe98185ec4b7d6aadcce522d576126ad49361c — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/kiem-duong-lui-khong-bao-trung-oan/rang/do.mjs E4: bo qua baseline: tep _acceptance/kiem-duong-lui-khong-bao-trung-oan/rang/do.mjs co o cay dang kiem nhung chua co o merge-base 10fe98185ec4b7d6aadcce522d576126ad49361c — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/kiem-duong-lui-khong-bao-trung-oan/rang/do.mjs E5: bo qua baseline: tep _acceptance/kiem-duong-lui-khong-bao-trung-oan/rang/do.mjs co o cay dang kiem nhung chua co o merge-base 10fe98185ec4b7d6aadcce522d576126ad49361c — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/kiem-duong-lui-khong-bao-trung-oan/rang/do.mjs E6: bo qua baseline: tep _acceptance/kiem-duong-lui-khong-bao-trung-oan/rang/do.mjs co o cay dang kiem nhung chua co o merge-base 10fe98185ec4b7d6aadcce522d576126ad49361c — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_ht81_e7 --chay node _acceptance/kiem-duong-lui-khong-bao-trung-oan/rang/do.mjs E7: bo qua baseline: tep _acceptance/kiem-duong-lui-khong-bao-trung-oan/rang/do.mjs co o cay dang kiem nhung chua co o merge-base 10fe98185ec4b7d6aadcce522d576126ad49361c — eval moi, chay tren code cu khong phan biet gi

## Variance

none — không eval nào chạy nhiều lần.

## Iterations

Round 1: mọi eval máy đạt; còn findings của lượt soát (một mục trong hợp đồng về AC-6, các mục ngoài hợp đồng) chờ người quyết ở Cổng Bằng chứng.

### Re-pin lần 1 — 2026-12-23, do lấy main 8faba5ded, thêm lý do E7 cho test DA77 chạy trên DB trống; chạy trên M5
run_id: repin-20261223T173257Z-45444
sha: 4fdd121687248f240a829da248af1d06ecee567f · suites: 9 lệnh exit 0 · evals: 7/7 eval máy đạt kỳ vọng · chạy lại theo phần đổi: E1 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/kiem-duong-lui-khong-bao-trung-oan/rang/do.mjs), E2 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/kiem-duong-lui-khong-bao-trung-oan/rang/do.mjs), E3 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/kiem-duong-lui-khong-bao-trung-oan/rang/do.mjs), E4 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/kiem-duong-lui-khong-bao-trung-oan/rang/do.mjs), E5 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/kiem-duong-lui-khong-bao-trung-oan/rang/do.mjs), E6 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/kiem-duong-lui-khong-bao-trung-oan/rang/do.mjs), E7 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/kiem-duong-lui-khong-bao-trung-oan/rang/do.mjs)
