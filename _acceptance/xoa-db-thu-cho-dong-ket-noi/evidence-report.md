---
schema_version: 2
feature_slug: xoa-db-thu-cho-dong-ket-noi
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: b0508d36dd55632af193445e361f01884fbef28c
human_signoff: Mạnh 2027-01-02
---

# Evidence Report: xoa-db-thu-cho-dong-ket-noi

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | script | PASS |
| E3 | AC-3 | script | PASS |
| E4 | AC-4 | script | PASS |
| E5 | AC-5 | script | PASS |
| E6 | AC-2 | test | PASS |

## Evidence

- eval: E1
  run_id: minted-xoa-db-thu-cho-dong-ket-noi-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/xoa-db-thu-cho-dong-ket-noi/probes/chay.sh
  verified_at: 2027-01-02T06:25:09Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3

    __EXIT=0

- eval: E2
  run_id: minted-xoa-db-thu-cho-dong-ket-noi-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/xoa-db-thu-cho-dong-ket-noi/probes/chay.sh
  verified_at: 2027-01-02T06:25:09Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3

    __EXIT=0

- eval: E3
  run_id: minted-xoa-db-thu-cho-dong-ket-noi-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/xoa-db-thu-cho-dong-ket-noi/probes/chay.sh
  verified_at: 2027-01-02T06:25:09Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3

    __EXIT=0

- eval: E4
  run_id: minted-xoa-db-thu-cho-dong-ket-noi-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/xoa-db-thu-cho-dong-ket-noi/probes/chay.sh
  verified_at: 2027-01-02T06:25:09Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3

    __EXIT=0

- eval: E5
  run_id: minted-xoa-db-thu-cho-dong-ket-noi-E5-r1
  exit_code: 0
  baseline: green
  verifier: _acceptance/db-thu-khong-treo/probes/dtt.sh
  verified_at: 2027-01-02T06:25:09Z
  output: |
    ℹ duration_ms 118.91825

    __EXIT=0

- eval: E6
  run_id: minted-xoa-db-thu-cho-dong-ket-noi-E6-r1
  exit_code: 0
  baseline: n-a
  verifier: pipeline/scripts/xoa-db-thu.test.mjs
  verified_at: 2027-01-02T06:25:09Z
  output: |
    ℹ duration_ms 71.588375

    __EXIT=0

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-xoa-db-thu-cho-dong-ket-noi-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2027-01-02T06:25:09Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-xoa-db-thu-cho-dong-ket-noi-SUITE-lint-r1
  exit_code: 0
  verified_at: 2027-01-02T06:25:09Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-xoa-db-thu-cho-dong-ket-noi-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 0
  verified_at: 2027-01-02T06:25:09Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-xoa-db-thu-cho-dong-ket-noi-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2027-01-02T06:25:09Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-xoa-db-thu-cho-dong-ket-noi-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2027-01-02T06:25:09Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: r1-l12-1-20270102062509
  exit_code: 0
  verified_at: 2027-01-02T06:25:09Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-xoa-db-thu-cho-dong-ket-noi-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2027-01-02T06:25:09Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-xoa-db-thu-cho-dong-ket-noi-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2027-01-02T06:25:09Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-xoa-db-thu-cho-dong-ket-noi-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r1
  exit_code: 0
  verified_at: 2027-01-02T06:25:09Z

## Known limits

- Đoạn cuối đầu ra được giữ lại của E1 tới E4 chỉ có dòng xuất xứ máy và mã thoát; của E5 và E6 chỉ có thời lượng và mã thoát. Các dòng tổng kết mà phần «expected» nêu (số phép đạt, số ca xanh, chiều đỏ) không nằm trong báo cáo này. Kết quả PASS của sáu eval dựa trên mã thoát.
- Công cụ đo của E1 tới E3 (probes/that.mjs) có thể thoát 0 mà chưa chạy phép nào (xem mục «Ngoài hợp đồng»). Trước khi ký nên mở nhật ký lượt chạy và tìm dòng «that tre: 3/3», «that quen: 4/4», «that nhanh: 2/2».
- Giờ ở các khối bằng chứng không được đo riêng cho từng lệnh: lấy chung từ dấu giờ trong run_id của lệnh suite pipeline_that.
- Dòng verifier của E6 sửa tay lúc ký (2027-01-02): bộ chấm ghi «không có nguồn» vì lệnh chạy từ thư mục pipeline/ còn kit tìm tệp từ gốc kho. Tệp điền vào lấy từ lệnh của E6 trong run-log.jsonl; mã thoát và run_id giữ nguyên. Máy điền trước khi có lời; Mạnh cho phép sau đó cùng ngày: «HT134: cho điền ô người chấm của E6».
- Hợp đồng đã ghi: hàng này chứng cách hỏng đã dựng lại được nay đã hết, không chứng CI sẽ hết mọi ca đỏ may rủi.

## Ngoài hợp đồng

Ba mục, chi tiết và đề xuất ở review-findings.md; chưa qua bác bỏ đối kháng, người quyết ở Gate 2.

- Mức cao, đề xuất mở hợp đồng mới: probes/that.mjs nuốt lỗi của chính phép đo, có thể báo đạt giả hoặc treo.
- Mức vừa, đề xuất mở hợp đồng mới: probes/that.mjs treo không hạn và không in lỗi khi việc xoá DB thử ném lỗi.
- Mức thấp, đề xuất ghi hạn chế đã biết: discovery/luot-thu.sh ghi đè moc-ca.txt trước khi kiểm vai máy.

## Analyst

Eval không phân biệt (đạt ở cả nhánh lẫn baseline):

- E5: đạt cả trên code cũ. Đây là rào hồi quy có chủ ý của AC-5 (bộ kiểm của hồ sơ db-thu-khong-treo phải vẫn đạt mà không sửa).

E1, E2, E3, E4, E6 không đo được trên baseline, nên báo cáo này không có số A/B cho chúng.

### Baseline khong do

- bash _acceptance/xoa-db-thu-cho-dong-ket-noi/probes/chay.sh tre: bo qua baseline: tep _acceptance/xoa-db-thu-cho-dong-ket-noi/probes/chay.sh co o cay dang kiem nhung chua co o merge-base 1748f0b2f00aa9d7638c71bd5c47d4a2d3294182 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/xoa-db-thu-cho-dong-ket-noi/probes/chay.sh quen: bo qua baseline: tep _acceptance/xoa-db-thu-cho-dong-ket-noi/probes/chay.sh co o cay dang kiem nhung chua co o merge-base 1748f0b2f00aa9d7638c71bd5c47d4a2d3294182 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/xoa-db-thu-cho-dong-ket-noi/probes/chay.sh nhanh: bo qua baseline: tep _acceptance/xoa-db-thu-cho-dong-ket-noi/probes/chay.sh co o cay dang kiem nhung chua co o merge-base 1748f0b2f00aa9d7638c71bd5c47d4a2d3294182 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/xoa-db-thu-cho-dong-ket-noi/probes/chay.sh bon-tep: bo qua baseline: tep _acceptance/xoa-db-thu-cho-dong-ket-noi/probes/chay.sh co o cay dang kiem nhung chua co o merge-base 1748f0b2f00aa9d7638c71bd5c47d4a2d3294182 — eval moi, chay tren code cu khong phan biet gi
- cd pipeline && node --test scripts/xoa-db-thu.test.mjs: bo qua baseline: tep pipeline/scripts/xoa-db-thu.test.mjs co o cay dang kiem nhung chua co o merge-base 1748f0b2f00aa9d7638c71bd5c47d4a2d3294182 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: sáu eval và chín lệnh suite đều đạt; không có eval hỏng.
