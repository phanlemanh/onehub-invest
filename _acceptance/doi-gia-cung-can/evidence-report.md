---
schema_version: 2
feature_slug: doi-gia-cung-can
verdict: REJECT
failed_evals: [E8, E9]
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 86dad71183dcd878f22e6c467f70984aa43a4cd7
human_signoff:
---

# Evidence Report: doi-gia-cung-can

lệnh eval chạy với môi trường của phiên chấm — kho chưa khai feature_loop.eval_blank_env

Vòng 2. Nội dung thay trọn vòng cũ; lịch sử vòng nằm ở mục Iterations.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | script | PASS |
| E6 | AC-6 | test | PASS |
| E7 | AC-7 | script | PASS |
| E8 | AC-8 | script | FAIL |
| E9 | AC-9 | script | FAIL |
| E10 | AC-10 | test | PASS |
| E11 | AC-9 | test | PASS |

## Evidence

- eval: E1
  run_id: minted-doi-gia-cung-can-E1-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/doi-gia-cung-can/probes/cong-tac.sh
  verified_at: 2026-12-21T00:09:10Z
  output: |
    may-phu-xuat-xu: M5 phu

- eval: E2
  run_id: minted-doi-gia-cung-can-E2-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/doi-gia-cung-can/probes/ham-gom.sh
  verified_at: 2026-12-21T00:09:10Z
  output: |
    XANH: ham-gom

- eval: E3
  run_id: minted-doi-gia-cung-can-E3-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/doi-gia-cung-can/probes/ham-gom.sh
  verified_at: 2026-12-21T00:09:10Z
  output: |
    XANH: ham-gom

- eval: E4
  run_id: minted-doi-gia-cung-can-E4-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/doi-gia-cung-can/probes/lich-su-gia.sh
  verified_at: 2026-12-21T00:09:10Z
  output: |
    XANH: lich-su-gia

- eval: E5
  run_id: minted-doi-gia-cung-can-E5-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/doi-gia-cung-can/probes/lich-su-db.sh
  verified_at: 2026-12-21T00:09:10Z
  output: |
    may-phu-xuat-xu: M5 phu

- eval: E6
  run_id: minted-doi-gia-cung-can-E6-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/doi-gia-cung-can/probes/lich-su-gia.sh
  verified_at: 2026-12-21T00:09:10Z
  output: |
    XANH: lich-su-gia

- eval: E7
  run_id: minted-doi-gia-cung-can-E7-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/doi-gia-cung-can/probes/duong-noi.sh
  verified_at: 2026-12-21T00:09:10Z
  output: |
    may-phu-xuat-xu: M5 phu

- eval: E8
  run_id: minted-doi-gia-cung-can-E8-r2
  exit_code: 1
  baseline: n-a
  verifier: _acceptance/doi-gia-cung-can/probes/chi-so.sh
  verified_at: 2026-12-21T00:09:10Z
  output: |
    GT6 tắt: tin S03 đang sống 30091 · tin gộp diện tích trống mà có bài ghi diện tích: 0
    cặp (người, loại, mã căn đầy đủ) có ≥ 2 tin: 680 · chỉ khác giá 303 [đủ trường 26 · thiếu phân khu 93 · thiếu số phòng hay diện tích 184]
    ĐỎ: số nền cặp chỉ khác giá 303 ngoài khoảng 180–300 của hợp đồng AC-8
    GT6 bật: tin S03 đang sống 29221 · chỉ khác giá 0 · tin gộp mất diện tích 0 (đạt)
    ĐỎ: chi-so

- eval: E9
  run_id: r2-l7-1-20261221000910
  exit_code: 1
  baseline: n-a
  verifier: _acceptance/doi-gia-cung-can/probes/hai-luot.sh
  verified_at: 2026-12-21T00:09:10Z
  output: |
    hai lượt: giống hệt đường chuẩn (29221 tin, lệch offer_id 0, băm 4365e9068fbf7672)
    đếm độc lập: 468 tin có đổi giá · lệch số dòng 0 · lệch giá 0 · lệch previous_list_price 0
    chiều đỏ «xoa», «them»: đạt, ghim offer_7cf9a29720f6a063
    ĐỎ: không có căn B4 một tin đang rao để phá B5
    ĐỎ: chiều đỏ «b5» không ghim đúng thông điệp
    ĐỎ: schema sau tệp lùi khác trước khi áp (thiếu hai COMMENT ON VIEW: offer_area_band, offer_registry_link; ngoài ra chỉ lệch dòng restrict của pg_dump)
    ĐỎ: hai-luot

- eval: E10
  run_id: minted-doi-gia-cung-can-E10-r2
  exit_code: 0
  baseline: n-a
  verifier: không có nguồn
  verified_at: 2026-12-21T00:09:10Z
  output: |
    cd pipeline && node --test scripts/vocab.test.mjs scripts/doi-gia-reso.test.mjs
    ℹ duration_ms 2276.208459

- eval: E11
  run_id: minted-doi-gia-cung-can-E11-r2
  exit_code: 0
  baseline: red
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-12-21T00:09:10Z
  output: |
    node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
    may-phu-xuat-xu: M5 phu

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-doi-gia-cung-can-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r2
  exit_code: 0
  verified_at: 2026-12-21T00:09:10Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-doi-gia-cung-can-SUITE-lint-r2
  exit_code: 0
  verified_at: 2026-12-21T00:09:10Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-doi-gia-cung-can-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r2
  exit_code: 1
  verified_at: 2026-12-21T00:09:10Z
  ghi chú: hai ca hết hạn 120 giây (tests/s03-len-cong.test.tsx SL1-AC-8; tests/ty-le-listing-gop.test.tsx TL-AC-2/3/4/5), ca TL-AC-6 đỏ theo vì ca trước chưa chạy; ba ca DTD còn lại xanh. Lệnh không gắn eval nào; chưa xác định có do nhánh này hay do tải máy.

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-doi-gia-cung-can-SUITE-test_a-r2
  exit_code: 1
  verified_at: 2026-12-21T00:09:10Z
  ghi chú: 921 ca, 899 đạt, 1 đỏ, 21 bỏ qua. Ca đỏ là CN-1 chia-nua.test.mjs: ba tệp test mới của nhánh (scripts/doi-gia-reso.test.mjs, scripts/gom-tin-doi-gia.test.mjs, scripts/lich-su-gia.test.mjs) chưa được xếp vào nửa nào trong test-nua.json. Lệnh không gắn eval nào; nguyên nhân nằm ở nhánh này.

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-doi-gia-cung-can-SUITE-test_b-r2
  exit_code: 0
  verified_at: 2026-12-21T00:09:10Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-doi-gia-cung-can-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2026-12-21T00:09:10Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-doi-gia-cung-can-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2026-12-21T00:09:10Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-doi-gia-cung-can-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r2
  exit_code: 0
  verified_at: 2026-12-21T00:09:10Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — không eval tính năng nào xanh ở cả hai phía; E11 là eval red trên baseline (có phân biệt), các eval còn lại không đo được baseline.

Baseline khong do
- bash _acceptance/doi-gia-cung-can/probes/cong-tac.sh: bo qua baseline: tep _acceptance/doi-gia-cung-can/probes/cong-tac.sh co o cay dang kiem nhung chua co o merge-base 0c74f8145d0783348a5c0074c9c76415f351ead9 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/doi-gia-cung-can/probes/ham-gom.sh: bo qua baseline: tep _acceptance/doi-gia-cung-can/probes/ham-gom.sh co o cay dang kiem nhung chua co o merge-base 0c74f8145d0783348a5c0074c9c76415f351ead9 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/doi-gia-cung-can/probes/lich-su-gia.sh: bo qua baseline: tep _acceptance/doi-gia-cung-can/probes/lich-su-gia.sh co o cay dang kiem nhung chua co o merge-base 0c74f8145d0783348a5c0074c9c76415f351ead9 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/doi-gia-cung-can/probes/lich-su-db.sh: bo qua baseline: tep _acceptance/doi-gia-cung-can/probes/lich-su-db.sh co o cay dang kiem nhung chua co o merge-base 0c74f8145d0783348a5c0074c9c76415f351ead9 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/doi-gia-cung-can/probes/duong-noi.sh: bo qua baseline: tep _acceptance/doi-gia-cung-can/probes/duong-noi.sh co o cay dang kiem nhung chua co o merge-base 0c74f8145d0783348a5c0074c9c76415f351ead9 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/doi-gia-cung-can/probes/chi-so.sh: bo qua baseline: tep _acceptance/doi-gia-cung-can/probes/chi-so.sh co o cay dang kiem nhung chua co o merge-base 0c74f8145d0783348a5c0074c9c76415f351ead9 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/doi-gia-cung-can/probes/hai-luot.sh: bo qua baseline: tep _acceptance/doi-gia-cung-can/probes/hai-luot.sh co o cay dang kiem nhung chua co o merge-base 0c74f8145d0783348a5c0074c9c76415f351ead9 — eval moi, chay tren code cu khong phan biet gi
- cd pipeline && node --test scripts/vocab.test.mjs scripts/doi-gia-reso.test.mjs: bo qua baseline: tep pipeline/scripts/doi-gia-reso.test.mjs co o cay dang kiem nhung chua co o merge-base 0c74f8145d0783348a5c0074c9c76415f351ead9 — eval moi, chay tren code cu khong phan biet gi

Lệnh fail không gắn eval: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test' và node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a' (chi tiết ở mục Lệnh suite).

## Variance

none — không eval nào chạy nhiều lần; mọi eval đều xác định (một lần chạy).

## Iterations

Round 1: REJECT — thước đo bị sửa sau vòng 1 (chiều đỏ ghim thông điệp, B5 có đối chứng dương, test trước 070 biết cột 176), trả về cài đặt.
Round 2: E8, E9 chưa đạt. E8: số nền cặp chỉ khác giá khi GT6 tắt là 303, vượt khoảng 180–300 của hợp đồng (phần GT6 bật về 0 đạt). E9: chiều đỏ b5 không dựng được căn B4 một tin đang rao nên không ghim đúng thông điệp, và schema sau tệp lùi khác trước khi áp (thiếu hai COMMENT ON VIEW). Ngoài ra pipeline_a đỏ vì ba tệp test mới chưa xếp vào test-nua.json. Trả về cài đặt.
