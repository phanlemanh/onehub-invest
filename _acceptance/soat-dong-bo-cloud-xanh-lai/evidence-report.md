---
schema_version: 2
feature_slug: soat-dong-bo-cloud-xanh-lai
verdict: REJECT
failed_evals: [E1, E9]
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 1aa0777329ff972ebfeff57b761617b49beafcf1
human_signoff:
---

# Evidence Report: soat-dong-bo-cloud-xanh-lai

Vòng 2: 11 trong 13 eval đạt, E1 và E9 đỏ. Hai eval này dùng chung một lệnh (`--nhom tat-ca`, 23 ca). Lệnh đó có 22 ca đạt và 1 ca đỏ: `atomic` chạy 2351 s, quá trần 2350 s do chính lệnh gộp đặt, lúc dừng mới có 6 phép trong khi số ghim là 7.

Đối chiếu cùng commit: trong lượt của E3 (`--rang atomic`, chạy 12 ca) thì ca `atomic` đạt đủ 7 phép trong 962 s (nhật ký `.acceptance-runs/soat-dong-bo-cloud-xanh-lai/s4-lenh-dai/r2-l3-1-20261228081242.log`). Lượt đó không thay được lượt 23 ca của E1 và E9. Vòng này chưa xác định vì sao ca `atomic` chậm hơn hơn hai lần trong lượt 23 ca.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | FAIL |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E3b | AC-1 | test | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | test | PASS |
| E5b | AC-5 | test | PASS |
| E6 | AC-6 | test | PASS |
| E7 | AC-7 | test | PASS |
| E8 | AC-8 | test | PASS |
| E9 | AC-9 | test | FAIL |
| E9b | AC-9 | test | PASS |
| E10 | AC-10 | script | PASS |

## Evidence

`verified_at` trong mọi khối là dấu giờ của lượt chấm (20261228081242), không phải giờ riêng của từng lệnh.

- eval: E1
  run_id: minted-soat-dong-bo-cloud-xanh-lai-E1-r2
  exit_code: 1
  baseline: n-a
  verifier: pipeline/scripts/check-cloud-sync-gop.mjs
  verified_at: 2026-12-28T08:12:42Z
  output: |
    may-phu: chạy s4 soat-dong-bo-cloud-xanh-lai trên M5-2 tại 1aa0777
    dung-worktree-cham: /Users/manhphan/dev/worktrees-2.noindex/may-phu-onehub-invest ← /Users/manhphan/dev/onehub-invest
      giữ app/.env.local (đích đã có)
    may-phu: chạy ở OMRE-MANHPL-M5.local:/Users/manhphan/dev/worktrees-2.noindex/may-phu-onehub-invest
    luot gop: 23 ca, 19 viec, toi da 3 mot luc; nguon oneinvest_may_thu; cay 1aa0777329ff972ebfeff57b761617b49beafcf1:e3b0c44298fc
    ca fail: dat ma=0 phep=6 giay=1377
    ca anon: dat ma=0 phep=31 giay=2352
    ca keep: dat ma=0 phep=5 giay=1113
    ca overlap: dat ma=0 phep=6 giay=1205
    ca fidelity: dat ma=0 phep=6 giay=968
    ca SG-AC-6: dat ma=0 phep=4 giay=1050
    ca pii-cot: dat ma=0 phep=8 giay=914
    ca pii: dat ma=0 phep=8 giay=380
    ca so-ghep: dat ma=0 phep=6 giay=1004
    ca atomic: DO ma=130 phep=6 giay=2351 — quá trần 2350 s; 6 phép, ghim 7 (hồ sơ cloud-sync-atomic)
    ca stage: dat ma=0 phep=11 giay=13
    ca soat-anh-rieng-tu: dat ma=0 phep=3 giay=29
    ca DA13-E14: dat ma=0 phep=5 giay=64
    ca sellers-view: dat ma=0 phep=12 giay=228
    ca ht47-E12: dat ma=0 phep=1 giay=9
    ca SN-AC-1: dat ma=0 phep=1 giay=38
    ca SN-AC-2: dat ma=0 phep=1 giay=38
    ca SN-AC-10: dat ma=0 phep=1 giay=38
    ca che-ten AC-1 áp hai lần: dat ma=0 phep=1 giay=38
    ca che-ten AC-3a đã áp: dat ma=0 phep=1 giay=38
    ca che-ten AC-3b chưa áp: dat ma=0 phep=1 giay=38
    ca che-ten AC-7 sao lưu: dat ma=0 phep=1 giay=38
    ca allow: dat ma=0 phep=21 giay=497
    do 1 tren 23
    dung-cay: {"ma":1,"dung":null,"lan":null}
    may-phu-xuat-xu: M5-2 phu-2

- eval: E2
  run_id: minted-soat-dong-bo-cloud-xanh-lai-E2-r2
  exit_code: 0
  baseline: n-a
  verifier: pipeline/scripts/check-cloud-sync-gop.mjs
  verified_at: 2026-12-28T08:12:42Z
  output: |
    PASS nguồn không cấy: ca stage xanh (thoát 0)
    PASS nguồn không cấy: ca sellers-view xanh (thoát 0)
    PASS nguồn thêm trigger, view, khoá ngoại: ca stage vẫn dựng và xanh (thoát 0)
    PASS ĐỎ-ĐÚNG nguồn mất một trigger 059: ca sellers-view gọi tên trigger thiếu (thoát 1)
    may-phu-xuat-xu: M5-2 phu-2

- eval: E3
  run_id: minted-soat-dong-bo-cloud-xanh-lai-E3-r2
  exit_code: 0
  baseline: n-a
  verifier: pipeline/scripts/check-cloud-sync-gop.mjs
  verified_at: 2026-12-28T08:12:42Z
  output: |
    PASS hàm tách câu trước HT107: ca atomic đỏ vì đối chứng không thấy gì (thoát 1, 809 s)
    PASS khối tráo không câu chèn: ca dừng, gọi tên khối đổi hình (thoát 1, 365 s)
    ca atomic: dat ma=0 phep=7 giay=962
    do 0 tren 12
    PASS bản đang dùng: đối chứng tráo từng câu rời thấy lần đọc rỗng hay lẫn
    may-phu-xuat-xu: M5-2 phu-2

- eval: E3b
  run_id: minted-soat-dong-bo-cloud-xanh-lai-E3b-r2
  exit_code: 0
  baseline: n-a
  verifier: pipeline/scripts/check-cloud-sync-gop.mjs
  verified_at: 2026-12-28T08:12:42Z
  output: |
    PASS đối chứng đỏ có mặt ở 12/12 ca
    PASS ĐỎ-ĐÚNG gỡ đối chứng của từng ca: phép soát gọi đúng tên 12/12 ca
    may-phu-xuat-xu: M5-2 phu-2

- eval: E4
  run_id: minted-soat-dong-bo-cloud-xanh-lai-E4-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/soat-dong-bo-cloud-xanh-lai/probes/tren-m5.sh
  verified_at: 2026-12-28T08:12:42Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

- eval: E5
  run_id: minted-soat-dong-bo-cloud-xanh-lai-E5-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/soat-dong-bo-cloud-xanh-lai/probes/tren-m5.sh
  verified_at: 2026-12-28T08:12:42Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

- eval: E5b
  run_id: minted-soat-dong-bo-cloud-xanh-lai-E5b-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/soat-dong-bo-cloud-xanh-lai/probes/tren-m5.sh
  verified_at: 2026-12-28T08:12:42Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

- eval: E6
  run_id: minted-soat-dong-bo-cloud-xanh-lai-E6-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/soat-dong-bo-cloud-xanh-lai/probes/tren-m5.sh
  verified_at: 2026-12-28T08:12:42Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

- eval: E7
  run_id: minted-soat-dong-bo-cloud-xanh-lai-E7-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/soat-dong-bo-cloud-xanh-lai/probes/tren-m5.sh
  verified_at: 2026-12-28T08:12:42Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

- eval: E8
  run_id: minted-soat-dong-bo-cloud-xanh-lai-E8-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/soat-dong-bo-cloud-xanh-lai/probes/tren-m5.sh
  verified_at: 2026-12-28T08:12:42Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

- eval: E9
  run_id: minted-soat-dong-bo-cloud-xanh-lai-E9-r2
  exit_code: 1
  baseline: n-a
  verifier: pipeline/scripts/check-cloud-sync-gop.mjs
  verified_at: 2026-12-28T08:12:42Z
  output: |
    luot gop: 23 ca, 19 viec, toi da 3 mot luc; nguon oneinvest_may_thu; cay 1aa0777329ff972ebfeff57b761617b49beafcf1:e3b0c44298fc
    ca atomic: DO ma=130 phep=6 giay=2351 — quá trần 2350 s; 6 phép, ghim 7 (hồ sơ cloud-sync-atomic)
    do 1 tren 23
    dung-cay: {"ma":1,"dung":null,"lan":null}
    may-phu-xuat-xu: M5-2 phu-2

- eval: E9b
  run_id: minted-soat-dong-bo-cloud-xanh-lai-E9b-r2
  exit_code: 0
  baseline: n-a
  verifier: pipeline/scripts/check-cloud-sync-gop.test.mjs
  verified_at: 2026-12-28T08:12:42Z
  output: |
    ℹ duration_ms 10712.537458

- eval: E10
  run_id: minted-soat-dong-bo-cloud-xanh-lai-E10-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/soat-dong-bo-cloud-xanh-lai/probes/pham-vi.mjs
  verified_at: 2026-12-28T08:12:42Z
  output: |
    PASS ĐỎ-ĐÚNG cấy tên giả: thoát 1, luật ten-nguon

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-soat-dong-bo-cloud-xanh-lai-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r2
  exit_code: 0
  verified_at: 2026-12-28T08:12:42Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-soat-dong-bo-cloud-xanh-lai-SUITE-lint-r2
  exit_code: 0
  verified_at: 2026-12-28T08:12:42Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-soat-dong-bo-cloud-xanh-lai-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r2
  exit_code: 0
  verified_at: 2026-12-28T08:12:42Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-soat-dong-bo-cloud-xanh-lai-SUITE-test_a-r2
  exit_code: 0
  verified_at: 2026-12-28T08:12:42Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-soat-dong-bo-cloud-xanh-lai-SUITE-test_b-r2
  exit_code: 0
  verified_at: 2026-12-28T08:12:42Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-soat-dong-bo-cloud-xanh-lai-SUITE-test_that-r2
  exit_code: 0
  verified_at: 2026-12-28T08:12:42Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-soat-dong-bo-cloud-xanh-lai-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2026-12-28T08:12:42Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-soat-dong-bo-cloud-xanh-lai-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2026-12-28T08:12:42Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-soat-dong-bo-cloud-xanh-lai-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r2
  exit_code: 0
  verified_at: 2026-12-28T08:12:42Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — không eval nào được ghi là xanh ở cả hai phía; nhưng không eval nào được đo trên baseline (lý do ở dưới), nên cũng chưa kết luận được eval nào có phân biệt.

### Baseline khong do

- node pipeline/scripts/check-cloud-sync-gop.mjs --nhom tat-ca: bo qua baseline: tep pipeline/scripts/check-cloud-sync-gop.mjs co o cay dang kiem nhung chua co o merge-base c350477e50103d9bf052fb14123678a6329e1fbb — eval moi, chay tren code cu khong phan biet gi
- node pipeline/scripts/check-cloud-sync-gop.mjs --rang dung: bo qua baseline: tep pipeline/scripts/check-cloud-sync-gop.mjs co o cay dang kiem nhung chua co o merge-base c350477e50103d9bf052fb14123678a6329e1fbb — eval moi, chay tren code cu khong phan biet gi
- node pipeline/scripts/check-cloud-sync-gop.mjs --rang atomic: bo qua baseline: tep pipeline/scripts/check-cloud-sync-gop.mjs co o cay dang kiem nhung chua co o merge-base c350477e50103d9bf052fb14123678a6329e1fbb — eval moi, chay tren code cu khong phan biet gi
- node pipeline/scripts/check-cloud-sync-gop.mjs --rang ca: bo qua baseline: tep pipeline/scripts/check-cloud-sync-gop.mjs co o cay dang kiem nhung chua co o merge-base c350477e50103d9bf052fb14123678a6329e1fbb — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/soat-dong-bo-cloud-xanh-lai/probes/tren-m5.sh bash db/db-thu.sh oneinvest_suite_ht107p --chay node pipeline/scripts/sync-pii-mutation.mjs --rang: bo qua baseline: tep _acceptance/soat-dong-bo-cloud-xanh-lai/probes/tren-m5.sh co o cay dang kiem nhung chua co o merge-base c350477e50103d9bf052fb14123678a6329e1fbb — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/soat-dong-bo-cloud-xanh-lai/probes/tren-m5.sh bash db/db-thu.sh oneinvest_suite_ht107d --chay node --test --test-concurrency=1 pipeline/sync-cloud-trang-du-an.test.mjs: bo qua baseline: tep _acceptance/soat-dong-bo-cloud-xanh-lai/probes/tren-m5.sh co o cay dang kiem nhung chua co o merge-base c350477e50103d9bf052fb14123678a6329e1fbb — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/soat-dong-bo-cloud-xanh-lai/probes/tren-m5.sh bash db/db-thu.sh oneinvest_suite_ht107e --chay-trong node --test pipeline/sync-cloud-swap-pg.test.mjs: bo qua baseline: tep _acceptance/soat-dong-bo-cloud-xanh-lai/probes/tren-m5.sh co o cay dang kiem nhung chua co o merge-base c350477e50103d9bf052fb14123678a6329e1fbb — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/soat-dong-bo-cloud-xanh-lai/probes/tren-m5.sh bash db/db-thu.sh oneinvest_suite_ht107s --chay bash _acceptance/soat-dong-bo-cloud-xanh-lai/probes/khong-ghi-nguon.sh node --test --test-concurrency=1 pipeline/scripts/so-nhom.itest.mjs: bo qua baseline: tep _acceptance/soat-dong-bo-cloud-xanh-lai/probes/tren-m5.sh co o cay dang kiem nhung chua co o merge-base c350477e50103d9bf052fb14123678a6329e1fbb — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/soat-dong-bo-cloud-xanh-lai/probes/tren-m5.sh bash db/db-thu.sh oneinvest_suite_ht107t --chay node --test --test-concurrency=1 pipeline/scripts/source-name-entries.itest.mjs: bo qua baseline: tep _acceptance/soat-dong-bo-cloud-xanh-lai/probes/tren-m5.sh co o cay dang kiem nhung chua co o merge-base c350477e50103d9bf052fb14123678a6329e1fbb — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/soat-dong-bo-cloud-xanh-lai/probes/tren-m5.sh bash db/db-thu.sh oneinvest_suite_ht107k --chay-trong node --test pipeline/scripts/check-cloud-sync-khop.test.mjs: bo qua baseline: tep _acceptance/soat-dong-bo-cloud-xanh-lai/probes/tren-m5.sh co o cay dang kiem nhung chua co o merge-base c350477e50103d9bf052fb14123678a6329e1fbb — eval moi, chay tren code cu khong phan biet gi
- node --test pipeline/scripts/check-cloud-sync-gop.test.mjs: bo qua baseline: tep pipeline/scripts/check-cloud-sync-gop.test.mjs co o cay dang kiem nhung chua co o merge-base c350477e50103d9bf052fb14123678a6329e1fbb — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/soat-dong-bo-cloud-xanh-lai/probes/pham-vi.mjs: bo qua baseline: tep _acceptance/soat-dong-bo-cloud-xanh-lai/probes/pham-vi.mjs co o cay dang kiem nhung chua co o merge-base c350477e50103d9bf052fb14123678a6329e1fbb — eval moi, chay tren code cu khong phan biet gi

## Variance

none — không có eval nhiều lượt.

## Iterations

Round 1: BLOCKED — 13 eval không chạy được vì lệnh bị truyền kèm cặp nháy kép bao ngoài; không eval nào bị chấm đỏ.
Round 2: E1, E9 failed — trong lượt 23 ca, ca `atomic` quá trần 2350 s (chạy 2351 s, 6 phép trên 7 đã ghim); 11 eval còn lại đạt. Returned to implementation.
