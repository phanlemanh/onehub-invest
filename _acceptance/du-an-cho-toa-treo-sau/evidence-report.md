---
schema_version: 2
feature_slug: du-an-cho-toa-treo-sau
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: f7f6451d586f3e52c8f21e6c7aec7605d0e32d6a
human_signoff: Mạnh 2026-12-24
---

# Evidence Report: du-an-cho-toa-treo-sau

lệnh eval chạy với môi trường của phiên chấm — kho chưa khai feature_loop.eval_blank_env

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-4 | test | PASS |
| E2 | AC-5 | test | PASS |
| E3 | AC-8 | test | PASS |
| E4 | AC-1 | test | PASS |
| E5 | AC-2 | test | PASS |
| E6 | AC-3 | test | PASS |
| E7 | AC-6 | test | PASS |
| E8 | AC-7 | test | PASS |
| E12 | AC-8 | test | PASS |
| E13 | AC-7 | test | PASS |
| E14 | AC-1 | test | PASS |
| E9 | AC-9 | test | PASS |
| E10 | AC-4 | test | PASS |
| E11 | AC-9 | script | PASS |

## Evidence

- eval: E1
  run_id: minted-du-an-cho-toa-treo-sau-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/du-an-cho-toa-treo-sau/rang/chay.sh
  verified_at: 2026-12-23T11:44:14Z
  output: |
    chay.sh luat: ĐẠT 10 ca

- eval: E2
  run_id: minted-du-an-cho-toa-treo-sau-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/du-an-cho-toa-treo-sau/rang/chay.sh
  verified_at: 2026-12-23T11:44:14Z
  output: |
    chay.sh so: ĐẠT 4 ca

- eval: E3
  run_id: minted-du-an-cho-toa-treo-sau-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/du-an-cho-toa-treo-sau/rang/chay.sh
  verified_at: 2026-12-23T11:44:14Z
  output: |
    chay.sh doi: ĐẠT 2 ca

- eval: E4
  run_id: r1-l4-1-20261223114414
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/du-an-cho-toa-treo-sau/rang/chay.sh
  verified_at: 2026-12-23T11:44:14Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3

- eval: E5
  run_id: r1-l4-1-20261223114414
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/du-an-cho-toa-treo-sau/rang/chay.sh
  verified_at: 2026-12-23T11:44:14Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3

- eval: E6
  run_id: r1-l4-1-20261223114414
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/du-an-cho-toa-treo-sau/rang/chay.sh
  verified_at: 2026-12-23T11:44:14Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3

- eval: E7
  run_id: minted-du-an-cho-toa-treo-sau-E7-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/du-an-cho-toa-treo-sau/rang/chay.sh
  verified_at: 2026-12-23T11:44:14Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3

- eval: E8
  run_id: minted-du-an-cho-toa-treo-sau-E8-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/du-an-cho-toa-treo-sau/rang/chay.sh
  verified_at: 2026-12-23T11:44:14Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3

- eval: E12
  run_id: minted-du-an-cho-toa-treo-sau-E12-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/du-an-cho-toa-treo-sau/rang/chay.sh
  verified_at: 2026-12-23T11:44:14Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3

- eval: E13
  run_id: minted-du-an-cho-toa-treo-sau-E13-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/du-an-cho-toa-treo-sau/rang/chay.sh
  verified_at: 2026-12-23T11:44:14Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3

- eval: E14
  run_id: minted-du-an-cho-toa-treo-sau-E14-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/du-an-cho-toa-treo-sau/rang/chay.sh
  verified_at: 2026-12-23T11:44:14Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3

- eval: E9
  run_id: minted-du-an-cho-toa-treo-sau-E9-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/du-an-cho-toa-treo-sau/rang/chay.sh
  verified_at: 2026-12-23T11:44:14Z
  output: |
    chay.sh tai-lieu: ĐẠT 27 ca

- eval: E10
  run_id: r1-l9-1-20261223114414
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/du-an-cho-toa-treo-sau/rang/chay.sh
  verified_at: 2026-12-23T11:44:14Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3

- eval: E11
  run_id: minted-du-an-cho-toa-treo-sau-E11-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.data_api
  verified_at: 2026-12-23T11:44:14Z
  output: |
    (lệnh typecheck không in dòng tóm tắt nào; đuôi đầu ra rỗng)

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-du-an-cho-toa-treo-sau-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-12-23T11:44:14Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-du-an-cho-toa-treo-sau-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-12-23T11:44:14Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-du-an-cho-toa-treo-sau-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 0
  verified_at: 2026-12-23T11:44:14Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-du-an-cho-toa-treo-sau-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2026-12-23T11:44:14Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-du-an-cho-toa-treo-sau-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-12-23T11:44:14Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-du-an-cho-toa-treo-sau-SUITE-test_that-r1
  exit_code: 0
  verified_at: 2026-12-23T11:44:14Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-du-an-cho-toa-treo-sau-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-23T11:44:14Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-du-an-cho-toa-treo-sau-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-23T11:44:14Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-du-an-cho-toa-treo-sau-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r1
  exit_code: 0
  verified_at: 2026-12-23T11:44:14Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — moi eval feature deu red tren baseline (co phan biet)

Đọc dòng trên cùng với mục dưới: danh sách eval xanh ở cả hai phía là rỗng, nhưng baseline của mọi eval đều là n-a, nên vòng này không có số đo nào cho thấy eval đỏ trên mã cũ.

### Baseline khong do

- bash _acceptance/du-an-cho-toa-treo-sau/rang/chay.sh luat: bo qua baseline: tep _acceptance/du-an-cho-toa-treo-sau/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 28e78ee2256087faf1692bfb08e953e8e26dd59f — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/du-an-cho-toa-treo-sau/rang/chay.sh so: bo qua baseline: tep _acceptance/du-an-cho-toa-treo-sau/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 28e78ee2256087faf1692bfb08e953e8e26dd59f — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/du-an-cho-toa-treo-sau/rang/chay.sh doi: bo qua baseline: tep _acceptance/du-an-cho-toa-treo-sau/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 28e78ee2256087faf1692bfb08e953e8e26dd59f — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/du-an-cho-toa-treo-sau/rang/chay.sh api: bo qua baseline: tep _acceptance/du-an-cho-toa-treo-sau/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 28e78ee2256087faf1692bfb08e953e8e26dd59f — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/du-an-cho-toa-treo-sau/rang/chay.sh hai-duong: bo qua baseline: tep _acceptance/du-an-cho-toa-treo-sau/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 28e78ee2256087faf1692bfb08e953e8e26dd59f — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/du-an-cho-toa-treo-sau/rang/chay.sh that: bo qua baseline: tep _acceptance/du-an-cho-toa-treo-sau/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 28e78ee2256087faf1692bfb08e953e8e26dd59f — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/du-an-cho-toa-treo-sau/rang/chay.sh chieu-that: bo qua baseline: tep _acceptance/du-an-cho-toa-treo-sau/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 28e78ee2256087faf1692bfb08e953e8e26dd59f — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/du-an-cho-toa-treo-sau/rang/chay.sh tai-lieu: bo qua baseline: tep _acceptance/du-an-cho-toa-treo-sau/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 28e78ee2256087faf1692bfb08e953e8e26dd59f — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/du-an-cho-toa-treo-sau/rang/chay.sh hoi-quy: bo qua baseline: tep _acceptance/du-an-cho-toa-treo-sau/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 28e78ee2256087faf1692bfb08e953e8e26dd59f — eval moi, chay tren code cu khong phan biet gi
- cd data-api && npm run typecheck: exit 127 — lenh/script khong ton tai o cho dung (command not found) — HA TANG CHAM, khong phai san pham do

### Ghi chú về bằng chứng

- verified_at lấy theo dấu giờ trong run_id của lượt chấm (20261223114414); kết quả máy không kèm giờ riêng cho từng lệnh, và múi giờ Z là giả định.
- Đuôi đầu ra của E4–E8, E10, E12–E14 chỉ còn dòng xuất xứ máy phụ (M5-3 phu-3), không có dòng đếm ca; kết luận đạt của các eval này dựa trên mã thoát.

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: E1–E14 đều đạt, các lệnh suite hồi quy đều đạt.

### Re-pin lần 1 — 2026-12-25, do DA83, PB43, PB44 đổi mã data-api và sổ dự án
run_id: repin-20261225T113305Z-51674
sha: f7f6451d586f3e52c8f21e6c7aec7605d0e32d6a · suites: 9 lệnh exit 0 · evals: 14/14 eval máy đạt kỳ vọng · chạy lại theo phần đổi: E1 (vùng bị chạm: pipeline/lam-tuoi-so-du-an.mjs), E2 (vùng bị chạm: pipeline/lam-tuoi-so-du-an.mjs), E3 (vùng bị chạm: pipeline/lam-tuoi-so-du-an.mjs), E4 (vùng bị chạm: data-api/src/lib/du-an-gan-nhat.ts), E5 (vùng bị chạm: data-api/src/lib/du-an-gan-nhat.ts), E6 (vùng bị chạm: data-api/src/lib/du-an-gan-nhat.ts), E7 (vùng bị chạm: data-api/src/lib/du-an-gan-nhat.ts), E8 (vùng bị chạm: pipeline/lam-tuoi-so-du-an.mjs), E12 (vùng bị chạm: pipeline/lam-tuoi-so-du-an.mjs), E13 (vùng bị chạm: data-api/src/lib/du-an-gan-nhat.ts), E14 (vùng bị chạm: data-api/src/lib/du-an-gan-nhat.ts), E9 (vùng bị chạm: data-api/src/contract/property.ts), E10 (vùng bị chạm: data-api/src/routes/listings.ts), E11 (vùng bị chạm: data-api/src/contract/listing.ts)
