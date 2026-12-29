---
schema_version: 2
feature_slug: dem-tin-theo-toa-nhanh-lai
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: f9d06eec5e572b504133b76dedf8b82bc929fec9
human_signoff: Mạnh 2026-12-28
---

# Evidence Report: dem-tin-theo-toa-nhanh-lai

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | script | PASS |
| E4 | AC-4 | script | PASS |
| E5 | AC-5 | script | PASS |
| E6 | AC-6 | script | PASS |
| E7 | AC-7 | test | PASS |
| E8 | AC-8 | judgment | UNCERTAIN |

E8 là mục judgment của hợp đồng T3: hội đồng đề xuất PASS (3/3), người quyết trực tiếp ở Cổng Bằng chứng.

## Evidence

- eval: E1
  run_id: r1-l1-1-20261228065949759
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/dem-tin-theo-toa-nhanh-lai/rang/chay.sh
  verified_at: 2026-12-28T06:59:49.759Z
  output: |
    may-phu-xuat-xu: M5 phu

    __EXIT=0

- eval: E2
  run_id: minted-dem-tin-theo-toa-nhanh-lai-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/dem-tin-theo-toa-nhanh-lai/rang/chay.sh
  verified_at: 2026-12-28T06:59:49.759Z
  output: |
    may-phu-xuat-xu: M5 phu

    __EXIT=0

- eval: E3
  run_id: r1-l3-1-20261228065949759
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/dem-tin-theo-toa-nhanh-lai/rang/chay.sh
  verified_at: 2026-12-28T06:59:49.759Z
  output: |
    may-phu-xuat-xu: M5 phu

    __EXIT=0

- eval: E4
  run_id: minted-dem-tin-theo-toa-nhanh-lai-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/dem-tin-theo-toa-nhanh-lai/rang/chay.sh
  verified_at: 2026-12-28T06:59:49.759Z
  output: |
    may-phu-xuat-xu: M5 phu

    __EXIT=0

- eval: E5
  run_id: r1-l5-1-20261228065949759
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/dem-tin-theo-toa-nhanh-lai/rang/chay.sh
  verified_at: 2026-12-28T06:59:49.759Z
  output: |
    may-phu-xuat-xu: M5 phu

    __EXIT=0

- eval: E6
  run_id: minted-dem-tin-theo-toa-nhanh-lai-E6-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/dem-tin-theo-toa-nhanh-lai/rang/chay.sh
  verified_at: 2026-12-28T06:59:49.759Z
  output: |
    may-phu-xuat-xu: M5 phu

    __EXIT=0

- eval: E7
  run_id: minted-dem-tin-theo-toa-nhanh-lai-E7-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/dem-tin-theo-toa-nhanh-lai/rang/chay.sh
  verified_at: 2026-12-28T06:59:49.759Z
  output: |
    may-phu-xuat-xu: M5 phu

    __EXIT=0

- eval: E8
  judged_by: judge-subagent (fresh context)
  verdict: UNCERTAIN
  rationale: Hội đồng ba người chấm đều đề xuất PASS; vì hợp đồng T3 nên mục này chờ người quyết trực tiếp, máy không tự chốt.
  required_evidence:
    - (judge không nêu bằng-chứng-thiếu)
  human_override: Mạnh 2026-12-28 — Đạt

Đề xuất của hội đồng cho E8: PASS.

- domain-correctness: PASS — ap.md có đủ năm thứ: sao lưu thân view và chú thích trước khi áp, số chạy thử đo trên M5, lệnh áp một giao dịch có `SET LOCAL lock_timeout = '5s'`, lệnh kiểm chạy ngay ở mục 4, và cách lùi bằng lui-190.sql; hồ sơ cũng ghi rõ không câu nào chạm cloud, không đổi dòng nào, và migration 190 chỉ thay view cùng chú thích. Giới hạn: tệp rang/kiem-sau-ap.sql mà mục 4 gọi nằm ngoài danh sách input nên tôi chưa đọc, chỉ dựa vào lệnh gọi và số chạy thử ghi trong hồ sơ.
- operational-feasibility: PASS — ap.md có đủ năm thứ cho migration 190 ở máy thu: sao lưu trước (mục 1), số chạy thử đo trên M5 (mục 2), lệnh áp một giao dịch kèm SET LOCAL lock_timeout '5s' (mục 3), kiểm ngay sau khi áp (mục 4, gồm lệnh đếm và kiem-sau-ap.sql) và cách lùi bằng lui-190.sql (mục 6); đầu hồ sơ ghi rõ không câu nào chạm cloud, không đổi dòng dữ liệu nào, khớp với SQL chỉ có CREATE OR REPLACE VIEW và COMMENT. Lưu ý: kiem-sau-ap.sql nằm ngoài input nên tôi không đọc nội dung, chỉ dựa vào lệnh gọi và số đo nêu trong hồ sơ.
- spec-alignment: PASS — Hồ sơ áp có đủ năm thứ cho máy thu: sao lưu trước (mục 1), số chạy thử đo trên bản chép ở M5 (mục 2), lệnh áp một giao dịch với SET LOCAL lock_timeout = '5s' và lời giải thích không chặn lượt làm tươi (mục 3), lệnh kiểm chạy ngay sau áp (mục 4), cách lùi bằng lui-190.sql (mục 6). Hồ sơ ghi rõ không câu nào chạm cloud và không đổi dòng dữ liệu nào, khớp với hai tệp SQL chỉ có CREATE OR REPLACE VIEW và COMMENT ON VIEW.

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-dem-tin-theo-toa-nhanh-lai-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-12-28T06:59:49.759Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-dem-tin-theo-toa-nhanh-lai-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-12-28T06:59:49.759Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-dem-tin-theo-toa-nhanh-lai-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 0
  verified_at: 2026-12-28T06:59:49.759Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-dem-tin-theo-toa-nhanh-lai-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2026-12-28T06:59:49.759Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-dem-tin-theo-toa-nhanh-lai-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-12-28T06:59:49.759Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-dem-tin-theo-toa-nhanh-lai-SUITE-test_that-r1
  exit_code: 0
  verified_at: 2026-12-28T06:59:49.759Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-dem-tin-theo-toa-nhanh-lai-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-28T06:59:49.759Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-dem-tin-theo-toa-nhanh-lai-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-28T06:59:49.759Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-dem-tin-theo-toa-nhanh-lai-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r1
  exit_code: 0
  verified_at: 2026-12-28T06:59:49.759Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — không eval nào được ghi nhận xanh ở cả hai phía. Baseline của E1–E7 đều là n-a (không đo), nên báo cáo này không khẳng định được các eval đỏ trên code cũ.

Phần đầu ra thu được của E1–E7 chỉ gồm dòng máy chạy và mã thoát. Số toà, số hàng hai chiều, số giây từng lượt, tỷ lệ giảm và số tệp kiểm mà các eval in ra không nằm trong đoạn này. Người ký cần số để đối chiếu với ap.md (E8 đòi khớp E1, E3, E4) thì phải xem đầu ra đầy đủ của lượt chạy.

Các lệnh suite đi qua scripts/suite-neu-doi.mjs có thể tự bỏ qua; đoạn đầu ra thu được không cho biết lệnh nào chạy thật, lệnh nào bỏ qua.

Giờ verified_at lấy từ dấu giờ trong run_id của lượt chấm (20261228065949759), dùng chung cho mọi khối.

### Baseline khong do

- bash _acceptance/dem-tin-theo-toa-nhanh-lai/rang/chay.sh khop: bo qua baseline: tep _acceptance/dem-tin-theo-toa-nhanh-lai/rang/chay.sh co o cay dang kiem nhung chua co o merge-base f80f306042e7cb6a333019f0c92162ee1661a15e — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/dem-tin-theo-toa-nhanh-lai/rang/chay.sh ca: bo qua baseline: tep _acceptance/dem-tin-theo-toa-nhanh-lai/rang/chay.sh co o cay dang kiem nhung chua co o merge-base f80f306042e7cb6a333019f0c92162ee1661a15e — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/dem-tin-theo-toa-nhanh-lai/rang/chay.sh nhanh: bo qua baseline: tep _acceptance/dem-tin-theo-toa-nhanh-lai/rang/chay.sh co o cay dang kiem nhung chua co o merge-base f80f306042e7cb6a333019f0c92162ee1661a15e — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/dem-tin-theo-toa-nhanh-lai/rang/chay.sh lam-tuoi: bo qua baseline: tep _acceptance/dem-tin-theo-toa-nhanh-lai/rang/chay.sh co o cay dang kiem nhung chua co o merge-base f80f306042e7cb6a333019f0c92162ee1661a15e — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/dem-tin-theo-toa-nhanh-lai/rang/chay.sh data-api: bo qua baseline: tep _acceptance/dem-tin-theo-toa-nhanh-lai/rang/chay.sh co o cay dang kiem nhung chua co o merge-base f80f306042e7cb6a333019f0c92162ee1661a15e — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/dem-tin-theo-toa-nhanh-lai/rang/chay.sh luoc-do-mau: bo qua baseline: tep _acceptance/dem-tin-theo-toa-nhanh-lai/rang/chay.sh co o cay dang kiem nhung chua co o merge-base f80f306042e7cb6a333019f0c92162ee1661a15e — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/dem-tin-theo-toa-nhanh-lai/rang/chay.sh ap-lui: bo qua baseline: tep _acceptance/dem-tin-theo-toa-nhanh-lai/rang/chay.sh co o cay dang kiem nhung chua co o merge-base f80f306042e7cb6a333019f0c92162ee1661a15e — eval moi, chay tren code cu khong phan biet gi

## Variance

none — không có eval nào chạy nhiều lần với kết quả lẫn lộn.

## Iterations

Round 1: E1–E7 và các lệnh suite đạt; không có lệnh hỏng ngoài eval. E8 chờ người quyết ở Cổng Bằng chứng.

### Re-pin lần 1 — 2026-12-28, do lấy main 9f5b40e42: BT11 đổi mã data-api, E5 đo lại
run_id: repin-20261228T193344Z-77702
sha: f9d06eec5e572b504133b76dedf8b82bc929fec9 · suites: 9 lệnh exit 0 · evals: 7/7 eval máy đạt kỳ vọng · ngoài làn máy: E8 · AC không có chốt máy: AC-8 · giữ theo phần đổi từ 002f4ab (paths không giao phần đổi, không chạy lại): E1←r1-l1-1-20261228065949759, E2←minted-dem-tin-theo-toa-nhanh-lai-E2-r1, E3←r1-l3-1-20261228065949759, E4←minted-dem-tin-theo-toa-nhanh-lai-E4-r1, E6←minted-dem-tin-theo-toa-nhanh-lai-E6-r1, E7←minted-dem-tin-theo-toa-nhanh-lai-E7-r1 · chạy lại theo phần đổi: E5 (vùng bị chạm: data-api/src/app.ts)
