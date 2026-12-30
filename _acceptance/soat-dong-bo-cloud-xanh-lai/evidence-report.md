---
schema_version: 2
feature_slug: soat-dong-bo-cloud-xanh-lai
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 8f09da07aaf1dd438ece468c8e6e0c266c90597c
human_signoff: Mạnh 2026-12-30
---

# Evidence Report: soat-dong-bo-cloud-xanh-lai

còn 1 mục trong hợp đồng chưa định đoạt — người quyết ở Cổng Bằng chứng

Vòng 3: cả 13 eval máy đạt. Lệnh gộp của E1 và E9 chạy đủ 23 ca, dòng cuối `do 0 tren 23`. Ca `atomic`, ca đỏ ở vòng 2, lần này đạt đủ 7 phép trong 929 s.

Còn chờ người ở Cổng Bằng chứng. `review-findings.md` có một mục trong hợp đồng ở AC-6: phép «không ghi DB dùng chung» của E6 không đếm được số ghi vào bảng đã bị xoá trước lần đếm sau. E6 đạt theo mã thoát, nhưng mục đó làm yếu điều mà E6 chứng được. Ngoài ra có các mục ngoài hợp đồng chờ người quyết.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E3b | AC-1 | test | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | test | PASS |
| E5b | AC-5 | test | PASS |
| E6 | AC-6 | test | PASS |
| E7 | AC-7 | test | PASS |
| E8 | AC-8 | test | PASS |
| E9 | AC-9 | test | PASS |
| E9b | AC-9 | test | PASS |
| E10 | AC-10 | script | PASS |

## Evidence

`verified_at` trong mọi khối là dấu giờ của lượt chấm (20261229184104), không phải giờ riêng của từng lệnh. Khối E4, E5, E6, E7 và E8 chỉ giữ được dòng cuối của đầu ra, nên số ca, số ca bỏ qua và thời lượng nêu trong `expected` của các eval đó không đọc được từ báo cáo này.

- eval: E1
  run_id: minted-soat-dong-bo-cloud-xanh-lai-E1-r3
  exit_code: 0
  baseline: n-a
  verifier: pipeline/scripts/check-cloud-sync-gop.mjs
  verified_at: 2026-12-29T18:41:04Z
  output: |
    luot gop: 23 ca, 19 viec, toi da 3 mot luc; nguon oneinvest_may_thu; cay 8f09da07aaf1dd438ece468c8e6e0c266c90597c:e3b0c44298fc
    ca fail: dat ma=0 phep=6 giay=1341
    ca anon: dat ma=0 phep=31 giay=2276
    ca keep: dat ma=0 phep=5 giay=1144
    ca overlap: dat ma=0 phep=6 giay=1212
    ca fidelity: dat ma=0 phep=6 giay=914
    ca atomic: dat ma=0 phep=7 giay=929
    ca pii-cot: dat ma=0 phep=8 giay=840
    ca pii: dat ma=0 phep=8 giay=368
    ca sellers-view: dat ma=0 phep=12 giay=215
    ca stage: dat ma=0 phep=11 giay=13
    ca so-ghep: dat ma=0 phep=6 giay=958
    ca allow: dat ma=0 phep=21 giay=486
    do 0 tren 23
    may-phu-xuat-xu: M5-2 phu-2

- eval: E2
  run_id: minted-soat-dong-bo-cloud-xanh-lai-E2-r3
  exit_code: 0
  baseline: n-a
  verifier: pipeline/scripts/check-cloud-sync-gop.mjs
  verified_at: 2026-12-29T18:41:04Z
  output: |
    PASS nguồn gieo: view sellers có 2 người bán
    PASS nguồn không cấy: ca stage xanh (thoát 0)
    PASS nguồn không cấy: ca sellers-view xanh (thoát 0)
    PASS nguồn thêm trigger, view, khoá ngoại: ca stage vẫn dựng và xanh (thoát 0)
    PASS ĐỎ-ĐÚNG ca sellers-view gọi đúng tên trigger và khoá ngoại chưa khai (thoát 1, 2 dòng đỏ)
    PASS ĐỎ-ĐÚNG nguồn mất một trigger 059: ca sellers-view gọi tên trigger thiếu (thoát 1)
    may-phu-xuat-xu: M5-2 phu-2

- eval: E3
  run_id: minted-soat-dong-bo-cloud-xanh-lai-E3-r3
  exit_code: 0
  baseline: n-a
  verifier: pipeline/scripts/check-cloud-sync-gop.mjs
  verified_at: 2026-12-29T18:41:04Z
  output: |
    PASS hàm tách câu trước HT107: ca atomic đỏ vì đối chứng không thấy gì (thoát 1, 737 s)
    PASS khối tráo không câu chèn: ca dừng, gọi tên khối đổi hình (thoát 1, 348 s)
    PASS bản đang dùng: đối chứng tráo từng câu rời thấy lần đọc rỗng hay lẫn
    may-phu-xuat-xu: M5-2 phu-2

- eval: E3b
  run_id: r3-l4-1-20261229184104
  exit_code: 0
  baseline: n-a
  verifier: pipeline/scripts/check-cloud-sync-gop.mjs
  verified_at: 2026-12-29T18:41:04Z
  output: |
    PASS đối chứng đỏ có mặt ở 12/12 ca
    PASS ĐỎ-ĐÚNG gỡ đối chứng của từng ca: phép soát gọi đúng tên 12/12 ca
    may-phu-xuat-xu: M5-2 phu-2

- eval: E4
  run_id: minted-soat-dong-bo-cloud-xanh-lai-E4-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/soat-dong-bo-cloud-xanh-lai/probes/tren-m5.sh
  verified_at: 2026-12-29T18:41:04Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

- eval: E5
  run_id: minted-soat-dong-bo-cloud-xanh-lai-E5-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/soat-dong-bo-cloud-xanh-lai/probes/tren-m5.sh
  verified_at: 2026-12-29T18:41:04Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

- eval: E5b
  run_id: minted-soat-dong-bo-cloud-xanh-lai-E5b-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/soat-dong-bo-cloud-xanh-lai/probes/tren-m5.sh
  verified_at: 2026-12-29T18:41:04Z
  output: |
    ✔ E1 AC-1 tráo qua pooler bằng role sync_swap, một BEGIN…COMMIT, hạn 300 s; pause 110 s vẫn xong
    ✔ E12 AC-11 bộ đồ thử rút từ catalog cloud ghim băm; RLS đúng bảng; đường Postgres là role sync_swap thật
    ℹ tests 12
    ℹ pass 12
    ℹ fail 0
    ℹ skipped 0
    may-phu-xuat-xu: M5-2 phu-2

- eval: E6
  run_id: minted-soat-dong-bo-cloud-xanh-lai-E6-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/soat-dong-bo-cloud-xanh-lai/probes/tren-m5.sh
  verified_at: 2026-12-29T18:41:04Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

- eval: E7
  run_id: minted-soat-dong-bo-cloud-xanh-lai-E7-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/soat-dong-bo-cloud-xanh-lai/probes/tren-m5.sh
  verified_at: 2026-12-29T18:41:04Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

- eval: E8
  run_id: minted-soat-dong-bo-cloud-xanh-lai-E8-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/soat-dong-bo-cloud-xanh-lai/probes/tren-m5.sh
  verified_at: 2026-12-29T18:41:04Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

- eval: E9
  run_id: minted-soat-dong-bo-cloud-xanh-lai-E9-r3
  exit_code: 0
  baseline: n-a
  verifier: pipeline/scripts/check-cloud-sync-gop.mjs
  verified_at: 2026-12-29T18:41:04Z
  output: |
    luot gop: 23 ca, 19 viec, toi da 3 mot luc; nguon oneinvest_may_thu; cay 8f09da07aaf1dd438ece468c8e6e0c266c90597c:e3b0c44298fc
    ca atomic: dat ma=0 phep=7 giay=929
    ca DA13-E14: dat ma=0 phep=5 giay=48
    ca SN-AC-1: dat ma=0 phep=1 giay=25
    ca che-ten AC-7 sao lưu: dat ma=0 phep=1 giay=27
    do 0 tren 23
    may-phu-xuat-xu: M5-2 phu-2

- eval: E9b
  run_id: minted-soat-dong-bo-cloud-xanh-lai-E9b-r3
  exit_code: 0
  baseline: n-a
  verifier: pipeline/scripts/check-cloud-sync-gop.test.mjs
  verified_at: 2026-12-29T18:41:04Z
  output: |
    ℹ duration_ms 9617.775625

- eval: E10
  run_id: minted-soat-dong-bo-cloud-xanh-lai-E10-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/soat-dong-bo-cloud-xanh-lai/probes/pham-vi.mjs
  verified_at: 2026-12-29T18:41:04Z
  output: |
    PASS ĐỎ-ĐÚNG commit gộp hạ một ngưỡng: thoát 1, luật khang-dinh

### Lệnh suite (hồi quy)

Các lệnh bọc bằng `suite-neu-doi.mjs` có thể tự bỏ qua bộ không bị đụng, nên mã thoát riêng nó không nói bộ đã chạy hay đã bỏ qua.

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-soat-dong-bo-cloud-xanh-lai-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r3
  exit_code: 0
  verified_at: 2026-12-29T18:41:04Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-soat-dong-bo-cloud-xanh-lai-SUITE-lint-r3
  exit_code: 0
  verified_at: 2026-12-29T18:41:04Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-soat-dong-bo-cloud-xanh-lai-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r3
  exit_code: 0
  verified_at: 2026-12-29T18:41:04Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-soat-dong-bo-cloud-xanh-lai-SUITE-test_a-r3
  exit_code: 0
  verified_at: 2026-12-29T18:41:04Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-soat-dong-bo-cloud-xanh-lai-SUITE-test_b-r3
  exit_code: 0
  verified_at: 2026-12-29T18:41:04Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-soat-dong-bo-cloud-xanh-lai-SUITE-test_that-r3
  exit_code: 0
  verified_at: 2026-12-29T18:41:04Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-soat-dong-bo-cloud-xanh-lai-SUITE-test_lint_rules-r3
  exit_code: 0
  verified_at: 2026-12-29T18:41:04Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-soat-dong-bo-cloud-xanh-lai-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r3
  exit_code: 0
  verified_at: 2026-12-29T18:41:04Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-soat-dong-bo-cloud-xanh-lai-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r3
  exit_code: 0
  verified_at: 2026-12-29T18:41:04Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — không eval nào được ghi là xanh ở cả hai phía; nhưng không eval nào được đo trên baseline (lý do ở dưới), nên cũng chưa kết luận được eval nào có phân biệt.

### Baseline khong do

- node pipeline/scripts/check-cloud-sync-gop.mjs --nhom tat-ca: bo qua baseline: tep pipeline/scripts/check-cloud-sync-gop.mjs co o cay dang kiem nhung chua co o merge-base c63664b5d08bb6d8c1d38be8591ab0f26930b450 — eval moi, chay tren code cu khong phan biet gi
- node pipeline/scripts/check-cloud-sync-gop.mjs --rang dung: bo qua baseline: tep pipeline/scripts/check-cloud-sync-gop.mjs co o cay dang kiem nhung chua co o merge-base c63664b5d08bb6d8c1d38be8591ab0f26930b450 — eval moi, chay tren code cu khong phan biet gi
- node pipeline/scripts/check-cloud-sync-gop.mjs --rang atomic: bo qua baseline: tep pipeline/scripts/check-cloud-sync-gop.mjs co o cay dang kiem nhung chua co o merge-base c63664b5d08bb6d8c1d38be8591ab0f26930b450 — eval moi, chay tren code cu khong phan biet gi
- node pipeline/scripts/check-cloud-sync-gop.mjs --rang ca: bo qua baseline: tep pipeline/scripts/check-cloud-sync-gop.mjs co o cay dang kiem nhung chua co o merge-base c63664b5d08bb6d8c1d38be8591ab0f26930b450 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/soat-dong-bo-cloud-xanh-lai/probes/tren-m5.sh bash db/db-thu.sh oneinvest_suite_ht107p --chay node pipeline/scripts/sync-pii-mutation.mjs --rang: bo qua baseline: tep _acceptance/soat-dong-bo-cloud-xanh-lai/probes/tren-m5.sh co o cay dang kiem nhung chua co o merge-base c63664b5d08bb6d8c1d38be8591ab0f26930b450 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/soat-dong-bo-cloud-xanh-lai/probes/tren-m5.sh bash db/db-thu.sh oneinvest_suite_ht107d --chay node --test --test-concurrency=1 pipeline/sync-cloud-trang-du-an.test.mjs: bo qua baseline: tep _acceptance/soat-dong-bo-cloud-xanh-lai/probes/tren-m5.sh co o cay dang kiem nhung chua co o merge-base c63664b5d08bb6d8c1d38be8591ab0f26930b450 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/soat-dong-bo-cloud-xanh-lai/probes/tren-m5.sh bash db/db-thu.sh oneinvest_suite_ht107e --chay-trong node --test pipeline/sync-cloud-swap-pg.test.mjs: bo qua baseline: tep _acceptance/soat-dong-bo-cloud-xanh-lai/probes/tren-m5.sh co o cay dang kiem nhung chua co o merge-base c63664b5d08bb6d8c1d38be8591ab0f26930b450 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/soat-dong-bo-cloud-xanh-lai/probes/tren-m5.sh bash db/db-thu.sh oneinvest_suite_ht107s --chay bash _acceptance/soat-dong-bo-cloud-xanh-lai/probes/khong-ghi-nguon.sh node --test --test-concurrency=1 pipeline/scripts/so-nhom.itest.mjs: bo qua baseline: tep _acceptance/soat-dong-bo-cloud-xanh-lai/probes/tren-m5.sh co o cay dang kiem nhung chua co o merge-base c63664b5d08bb6d8c1d38be8591ab0f26930b450 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/soat-dong-bo-cloud-xanh-lai/probes/tren-m5.sh bash db/db-thu.sh oneinvest_suite_ht107t --chay node --test --test-concurrency=1 pipeline/scripts/source-name-entries.itest.mjs: bo qua baseline: tep _acceptance/soat-dong-bo-cloud-xanh-lai/probes/tren-m5.sh co o cay dang kiem nhung chua co o merge-base c63664b5d08bb6d8c1d38be8591ab0f26930b450 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/soat-dong-bo-cloud-xanh-lai/probes/tren-m5.sh bash db/db-thu.sh oneinvest_suite_ht107k --chay-trong node --test pipeline/scripts/check-cloud-sync-khop.test.mjs: bo qua baseline: tep _acceptance/soat-dong-bo-cloud-xanh-lai/probes/tren-m5.sh co o cay dang kiem nhung chua co o merge-base c63664b5d08bb6d8c1d38be8591ab0f26930b450 — eval moi, chay tren code cu khong phan biet gi
- node --test pipeline/scripts/check-cloud-sync-gop.test.mjs: bo qua baseline: tep pipeline/scripts/check-cloud-sync-gop.test.mjs co o cay dang kiem nhung chua co o merge-base c63664b5d08bb6d8c1d38be8591ab0f26930b450 — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/soat-dong-bo-cloud-xanh-lai/probes/pham-vi.mjs: bo qua baseline: tep _acceptance/soat-dong-bo-cloud-xanh-lai/probes/pham-vi.mjs co o cay dang kiem nhung chua co o merge-base c63664b5d08bb6d8c1d38be8591ab0f26930b450 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — không có eval nhiều lượt.

## Iterations

Round 1: BLOCKED — 13 eval không chạy được vì lệnh bị truyền kèm cặp nháy kép bao ngoài; không eval nào bị chấm đỏ.
Round 2: E1, E9 failed — trong lượt 23 ca, ca `atomic` quá trần 2350 s (chạy 2351 s, 6 phép trên 7 đã ghim); 11 eval còn lại đạt. Returned to implementation.
Round 3: 13 eval đạt trên cây 8f09da0; ca `atomic` đạt 7 phép trong 929 s. Chờ người quyết các mục trong `review-findings.md`.
