---
schema_version: 2
feature_slug: soat-dong-bo-cloud-xanh-lai
verdict: BLOCKED
failed_evals: []
reason: "13/13 eval (E1, E2, E3, E3b, E4, E5, E5b, E6, E7, E8, E9, E9b, E10) không chạy được: lệnh được truyền kèm một cặp nháy kép bao ngoài nên shell coi cả chuỗi là tên một chương trình (mã 127, No such file or directory). Lỗi hạ tầng chấm, không phải kết quả đo sản phẩm. Lý do từng lệnh ở mục «Lệnh không chạy được»."
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: f3c1441cfab21579b91463eb088174526cc2f9a2
human_signoff:
---

# Evidence Report: soat-dong-bo-cloud-xanh-lai

Vòng 1 không đo được tiêu chí nào: không eval nào chạy tới phép đo, nên AC-1 tới AC-10 đều chưa có bằng chứng. Các lệnh suite hồi quy thì chạy xong.

Nguyên nhân: trong `.acceptance-runs/soat-dong-bo-cloud-xanh-lai/s4-args.json`, trường `cmd` của eval mang theo cặp nháy kép của dòng YAML trong `evals.yaml`. Việc cần làm là sửa khâu chuẩn bị đối số (bỏ cặp nháy bao ngoài) rồi chấm lại. Một số lời chấm bên dưới ghi «script không tồn tại»; đó là thông báo của shell về cả chuỗi lệnh, chưa phải bằng chứng là tệp vắng.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | BLOCKED |
| E2 | AC-2 | test | BLOCKED |
| E3 | AC-3 | test | BLOCKED |
| E3b | AC-1 | test | BLOCKED |
| E4 | AC-4 | test | BLOCKED |
| E5 | AC-5 | test | BLOCKED |
| E5b | AC-5 | test | BLOCKED |
| E6 | AC-6 | test | BLOCKED |
| E7 | AC-7 | test | BLOCKED |
| E8 | AC-8 | test | BLOCKED |
| E9 | AC-9 | test | BLOCKED |
| E9b | AC-9 | test | BLOCKED |
| E10 | AC-10 | script | BLOCKED |

## Evidence

`verified_at` trong mọi khối là dấu giờ của lượt chấm (20261228052236), không phải giờ riêng của từng lệnh.

- eval: E1
  run_id: minted-soat-dong-bo-cloud-xanh-lai-E1-r1
  exit_code: 127
  baseline: n-a
  verifier: pipeline/scripts/check-cloud-sync-gop.mjs
  verified_at: 2026-12-28T05:22:36Z
  output: |
    may-phu: chạy ở OMRE-MANHPL-M5.local:/Users/manhphan/dev/worktrees.noindex/may-phu-onehub-invest
    sh: node pipeline/scripts/check-cloud-sync-gop.mjs --nhom tat-ca: No such file or directory
    dung-cay: {"ma":127,"dung":null,"lan":null}
    may-phu-xuat-xu: M5 phu

- eval: E2
  run_id: minted-soat-dong-bo-cloud-xanh-lai-E2-r1
  exit_code: 127
  baseline: n-a
  verifier: pipeline/scripts/check-cloud-sync-gop.mjs
  verified_at: 2026-12-28T05:22:36Z
  output: |
    sh: node pipeline/scripts/check-cloud-sync-gop.mjs --rang dung: No such file or directory
    dung-cay: {"ma":127,"dung":null,"lan":null}
    may-phu-xuat-xu: M5 phu

- eval: E3
  run_id: minted-soat-dong-bo-cloud-xanh-lai-E3-r1
  exit_code: 127
  baseline: n-a
  verifier: pipeline/scripts/check-cloud-sync-gop.mjs
  verified_at: 2026-12-28T05:22:36Z
  output: |
    sh: node pipeline/scripts/check-cloud-sync-gop.mjs --rang atomic: No such file or directory
    dung-cay: {"ma":127,"dung":null,"lan":null}
    may-phu-xuat-xu: M5 phu

- eval: E3b
  run_id: r1-l4-1-20261228052236
  exit_code: 127
  baseline: n-a
  verifier: pipeline/scripts/check-cloud-sync-gop.mjs
  verified_at: 2026-12-28T05:22:36Z
  output: |
    sh: node pipeline/scripts/check-cloud-sync-gop.mjs --rang ca: No such file or directory
    dung-cay: {"ma":127,"dung":null,"lan":null}
    may-phu-xuat-xu: M5 phu

- eval: E4
  run_id: minted-soat-dong-bo-cloud-xanh-lai-E4-r1
  exit_code: 127
  baseline: n-a
  verifier: _acceptance/soat-dong-bo-cloud-xanh-lai/probes/tren-m5.sh
  verified_at: 2026-12-28T05:22:36Z
  output: |
    sh: bash _acceptance/soat-dong-bo-cloud-xanh-lai/probes/tren-m5.sh bash db/db-thu.sh oneinvest_suite_ht107p --chay node pipeline/scripts/sync-pii-mutation.mjs --rang: No such file or directory
    dung-cay: {"ma":127,"dung":null,"lan":null}
    may-phu-xuat-xu: M5 phu

- eval: E5
  run_id: minted-soat-dong-bo-cloud-xanh-lai-E5-r1
  exit_code: 127
  baseline: n-a
  verifier: _acceptance/soat-dong-bo-cloud-xanh-lai/probes/tren-m5.sh
  verified_at: 2026-12-28T05:22:36Z
  output: |
    sh: bash _acceptance/soat-dong-bo-cloud-xanh-lai/probes/tren-m5.sh bash db/db-thu.sh oneinvest_suite_ht107d --chay node --test --test-concurrency=1 pipeline/sync-cloud-trang-du-an.test.mjs: No such file or directory
    dung-cay: {"ma":127,"dung":null,"lan":null}
    may-phu-xuat-xu: M5 phu

- eval: E5b
  run_id: minted-soat-dong-bo-cloud-xanh-lai-E5b-r1
  exit_code: 127
  baseline: n-a
  verifier: _acceptance/soat-dong-bo-cloud-xanh-lai/probes/tren-m5.sh
  verified_at: 2026-12-28T05:22:36Z
  output: |
    sh: bash _acceptance/soat-dong-bo-cloud-xanh-lai/probes/tren-m5.sh bash db/db-thu.sh oneinvest_suite_ht107e --chay-trong node --test pipeline/sync-cloud-swap-pg.test.mjs: No such file or directory
    dung-cay: {"ma":127,"dung":null,"lan":null}
    may-phu-xuat-xu: M5 phu

- eval: E6
  run_id: minted-soat-dong-bo-cloud-xanh-lai-E6-r1
  exit_code: 127
  baseline: n-a
  verifier: _acceptance/soat-dong-bo-cloud-xanh-lai/probes/tren-m5.sh
  verified_at: 2026-12-28T05:22:36Z
  output: |
    sh: bash _acceptance/soat-dong-bo-cloud-xanh-lai/probes/tren-m5.sh bash db/db-thu.sh oneinvest_suite_ht107s --chay node --test --test-concurrency=1 pipeline/scripts/so-nhom.itest.mjs: No such file or directory
    dung-cay: {"ma":127,"dung":null,"lan":null}
    may-phu-xuat-xu: M5 phu

- eval: E7
  run_id: minted-soat-dong-bo-cloud-xanh-lai-E7-r1
  exit_code: 127
  baseline: n-a
  verifier: _acceptance/soat-dong-bo-cloud-xanh-lai/probes/tren-m5.sh
  verified_at: 2026-12-28T05:22:36Z
  output: |
    sh: bash _acceptance/soat-dong-bo-cloud-xanh-lai/probes/tren-m5.sh bash db/db-thu.sh oneinvest_suite_ht107t --chay node --test --test-concurrency=1 pipeline/scripts/source-name-entries.itest.mjs: No such file or directory
    dung-cay: {"ma":127,"dung":null,"lan":null}
    may-phu-xuat-xu: M5 phu

- eval: E8
  run_id: minted-soat-dong-bo-cloud-xanh-lai-E8-r1
  exit_code: 127
  baseline: n-a
  verifier: _acceptance/soat-dong-bo-cloud-xanh-lai/probes/tren-m5.sh
  verified_at: 2026-12-28T05:22:36Z
  output: |
    sh: bash _acceptance/soat-dong-bo-cloud-xanh-lai/probes/tren-m5.sh bash db/db-thu.sh oneinvest_suite_ht107k --chay-trong node --test pipeline/scripts/check-cloud-sync-khop.test.mjs: No such file or directory
    dung-cay: {"ma":127,"dung":null,"lan":null}
    may-phu-xuat-xu: M5 phu

- eval: E9
  run_id: minted-soat-dong-bo-cloud-xanh-lai-E9-r1
  exit_code: 127
  baseline: n-a
  verifier: pipeline/scripts/check-cloud-sync-gop.mjs
  verified_at: 2026-12-28T05:22:36Z
  output: |
    sh: node pipeline/scripts/check-cloud-sync-gop.mjs --nhom tat-ca: No such file or directory
    dung-cay: {"ma":127,"dung":null,"lan":null}
    may-phu-xuat-xu: M5 phu

- eval: E9b
  run_id: minted-soat-dong-bo-cloud-xanh-lai-E9b-r1
  exit_code: 127
  baseline: n-a
  verifier: pipeline/scripts/check-cloud-sync-gop.test.mjs
  verified_at: 2026-12-28T05:22:36Z
  output: |
    (eval):1: no such file or directory: node --test pipeline/scripts/check-cloud-sync-gop.test.mjs

- eval: E10
  run_id: minted-soat-dong-bo-cloud-xanh-lai-E10-r1
  exit_code: 127
  baseline: n-a
  verifier: _acceptance/soat-dong-bo-cloud-xanh-lai/probes/pham-vi.mjs
  verified_at: 2026-12-28T05:22:36Z
  output: |
    (eval):1: no such file or directory: node _acceptance/soat-dong-bo-cloud-xanh-lai/probes/pham-vi.mjs

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-soat-dong-bo-cloud-xanh-lai-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-12-28T05:22:36Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-soat-dong-bo-cloud-xanh-lai-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-12-28T05:22:36Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-soat-dong-bo-cloud-xanh-lai-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 0
  verified_at: 2026-12-28T05:22:36Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-soat-dong-bo-cloud-xanh-lai-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2026-12-28T05:22:36Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-soat-dong-bo-cloud-xanh-lai-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-12-28T05:22:36Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-soat-dong-bo-cloud-xanh-lai-SUITE-test_that-r1
  exit_code: 0
  verified_at: 2026-12-28T05:22:36Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-soat-dong-bo-cloud-xanh-lai-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-28T05:22:36Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-soat-dong-bo-cloud-xanh-lai-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-28T05:22:36Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-soat-dong-bo-cloud-xanh-lai-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r1
  exit_code: 0
  verified_at: 2026-12-28T05:22:36Z

## Lệnh không chạy được

Lời ghi của từng lượt, giữ nguyên văn.

- "node pipeline/scripts/check-cloud-sync-gop.mjs --nhom tat-ca" (E1, E9): exit 127 — lenh/script khong ton tai o cho dung (command not found) — HA TANG CHAM, khong phai san pham do
- "node pipeline/scripts/check-cloud-sync-gop.mjs --rang dung" (E2): Lệnh không chạy được vì script không tồn tại trên đường chạy. may-phu chạy trên M5 (OMRE-MANHPL-M5.local, worktree may-phu-onehub-invest, commit f3c1441). Lệnh bọc `sh -c` nhận cả chuỗi "node pipeline/scripts/check-cloud-sync-gop.mjs --rang dung" như một tên lệnh duy nhất, nên sh báo "No such file or directory" và trả mã 127. Không phải kết quả PASS/FAIL của verifier. Không chạy lại, không sửa lệnh, theo đúng đề bài.
- "node pipeline/scripts/check-cloud-sync-gop.mjs --rang atomic" (E3): Lenh khai chay khong duoc: sh bao "node pipeline/scripts/check-cloud-sync-gop.mjs --rang atomic: No such file or directory" (exit 127). Nguyen nhan: doan lenh sh -c duoc boc trong dau nhay kep ('"node ... atomic"'), nen sh coi ca chuoi la mot ten chuong trinh, khong phai la lenh node. Tep pipeline/scripts/check-cloud-sync-gop.mjs co ton tai va duoc git theo doi trong worktree (commit 501f802cb), nen loi nam o cach boc lenh, khong phai thieu tep. Khong sua lenh theo chi dan; khong chay lai. Lenh chay tren may M5 (OMRE-MANHPL-M5, worktree may-phu-onehub-invest, commit f3c1441). Nhat ky: .acceptance-runs/soat-dong-bo-cloud-xanh-lai/s4-lenh-dai/r1-l3-1-20261228052236.log. Khong doan PASS/FAIL cho check-cloud-sync-gop.
- "node pipeline/scripts/check-cloud-sync-gop.mjs --rang ca" (E3b): Lệnh kiểm không chạy được: script node pipeline/scripts/check-cloud-sync-gop.mjs không tồn tại trong worktree trên M5 (sh báo "No such file or directory", exit 127). Lệnh đã xong trong vài phút, không phải quá 180 phút và không bị công cụ giết. Không thể đánh giá PASS/FAIL. Cần người kiểm tra xem script có được commit/chép sang worktree không.
- "bash _acceptance/soat-dong-bo-cloud-xanh-lai/probes/tren-m5.sh bash db/db-thu.sh oneinvest_suite_ht107p --chay node pipeline/scripts/sync-pii-mutation.mjs --rang" (E4): exit 127 — lenh/script khong ton tai o cho dung (command not found) — HA TANG CHAM, khong phai san pham do
- "bash _acceptance/soat-dong-bo-cloud-xanh-lai/probes/tren-m5.sh bash db/db-thu.sh oneinvest_suite_ht107d --chay node --test --test-concurrency=1 pipeline/sync-cloud-trang-du-an.test.mjs" (E5): exit 127 — lenh/script khong ton tai o cho dung (command not found) — HA TANG CHAM, khong phai san pham do
- "bash _acceptance/soat-dong-bo-cloud-xanh-lai/probes/tren-m5.sh bash db/db-thu.sh oneinvest_suite_ht107e --chay-trong node --test pipeline/sync-cloud-swap-pg.test.mjs" (E5b): Lenh chay xong voi ma 127, nhung probe khong bao gio duoc chay: dong sh bao "bash _acceptance/.../tren-m5.sh bash db/db-thu.sh ... : No such file or directory". Nguyen nhan: dau nhay bao ca chuoi thanh mot lenh sh -c duy nhat (sh -c '"bash ... "'), nen sh coi ca chuoi la ten chuong trinh. Day la loi cach ghep lenh trong chinh lenh da duoc ghim, khong phai ket qua PASS/FAIL cua suite pipeline/sync-cloud-swap-pg.test.mjs. Khong thu lai de cho pass; can nguoi viet lenh sua cach truyen tham so roi chay lai.
- "bash _acceptance/soat-dong-bo-cloud-xanh-lai/probes/tren-m5.sh bash db/db-thu.sh oneinvest_suite_ht107s --chay node --test --test-concurrency=1 pipeline/scripts/so-nhom.itest.mjs" (E6): Lệnh chạy xong với mã 127, không phải do công cụ giết. Lệnh ghim gọi `sh -c` với toàn bộ chuỗi bọc trong một cặp nháy đơn, nên sh coi cả chuỗi là một tên lệnh: "bash _acceptance/soat-dong-bo-cloud-xanh-lai/probes/tren-m5.sh bash db/db-thu.sh ..." không tồn tại. Trên M5, bước may-phu báo đã chạy ở OMRE-MANHPL-M5.local tại f3c1441, rồi dung-cay trả ma 127. Không sửa lệnh và không chạy lại, theo đúng chỉ dẫn.
- "bash _acceptance/soat-dong-bo-cloud-xanh-lai/probes/tren-m5.sh bash db/db-thu.sh oneinvest_suite_ht107t --chay node --test --test-concurrency=1 pipeline/scripts/source-name-entries.itest.mjs" (E7): exit 127 — lenh/script khong ton tai o cho dung (command not found) — HA TANG CHAM, khong phai san pham do
- "bash _acceptance/soat-dong-bo-cloud-xanh-lai/probes/tren-m5.sh bash db/db-thu.sh oneinvest_suite_ht107k --chay-trong node --test pipeline/scripts/check-cloud-sync-khop.test.mjs" (E8): Lệnh chạy xong với exit 127 nhưng lỗi nằm ở chính lệnh, không ở bài kiểm: may-phu.mjs chạy trên M5 và báo "sh: bash _acceptance/soat-dong-bo-cloud-xanh-lai/probes/tren-m5.sh ...: No such file or directory". Lệnh đã ghim gọi sh -c với cả chuỗi trong một đối số duy nhất, nên sh tìm một chương trình tên bằng cả chuỗi đó. Không có bằng chứng nào cho PASS hay FAIL của bộ kiểm. Tôi không sửa lệnh và không chạy lại vì lệnh đã ghim phải chạy nguyên văn.
- "node --test pipeline/scripts/check-cloud-sync-gop.test.mjs" (E9b): exit 127 — lenh/script khong ton tai o cho dung (command not found) — HA TANG CHAM, khong phai san pham do
- "node _acceptance/soat-dong-bo-cloud-xanh-lai/probes/pham-vi.mjs" (E10): Lệnh chạy nguyên văn không thể chạy được vì lỗi cú pháp shell: chuỗi "node _acceptance/soat-dong-bo-cloud-xanh-lai/probes/pham-vi.mjs" nằm trong một cặp nháy kép duy nhất, nên zsh coi cả chuỗi là tên một lệnh và báo "no such file or directory: node _acceptance/...". Tệp probes/pham-vi.mjs có tồn tại trong worktree ghim (/Users/manhphan/dev/onehub-invest/.claude/worktrees/ht107-soat-dong-bo-cloud/_acceptance/soat-dong-bo-cloud-xanh-lai/probes/pham-vi.mjs, 10594 byte, sửa lúc 27/12 18:39), nên không phải thiếu script. Theo chỉ dẫn không sửa lệnh và không chạy lại, nên không có kết quả PASS/FAIL nào. Cần người giao sửa lệnh (bỏ nháy bao quanh "node ..." thành node _acceptance/...) rồi chạy lại.

## Known limits

## Ngoài hợp đồng

## Analyst

none — không liệt kê được eval không-phân-biệt: không eval nào chạy được trên HEAD và không eval nào được đo trên baseline, nên cũng chưa kết luận được eval nào có phân biệt.

### Baseline khong do

- "node pipeline/scripts/check-cloud-sync-gop.mjs --nhom tat-ca": bo qua baseline: tep pipeline/scripts/check-cloud-sync-gop.mjs co o cay dang kiem nhung chua co o merge-base c350477e50103d9bf052fb14123678a6329e1fbb — eval moi, chay tren code cu khong phan biet gi
- "node pipeline/scripts/check-cloud-sync-gop.mjs --rang dung": bo qua baseline: tep pipeline/scripts/check-cloud-sync-gop.mjs co o cay dang kiem nhung chua co o merge-base c350477e50103d9bf052fb14123678a6329e1fbb — eval moi, chay tren code cu khong phan biet gi
- "node pipeline/scripts/check-cloud-sync-gop.mjs --rang atomic": bo qua baseline: tep pipeline/scripts/check-cloud-sync-gop.mjs co o cay dang kiem nhung chua co o merge-base c350477e50103d9bf052fb14123678a6329e1fbb — eval moi, chay tren code cu khong phan biet gi
- "node pipeline/scripts/check-cloud-sync-gop.mjs --rang ca": bo qua baseline: tep pipeline/scripts/check-cloud-sync-gop.mjs co o cay dang kiem nhung chua co o merge-base c350477e50103d9bf052fb14123678a6329e1fbb — eval moi, chay tren code cu khong phan biet gi
- "bash _acceptance/soat-dong-bo-cloud-xanh-lai/probes/tren-m5.sh bash db/db-thu.sh oneinvest_suite_ht107p --chay node pipeline/scripts/sync-pii-mutation.mjs --rang": bo qua baseline: tep _acceptance/soat-dong-bo-cloud-xanh-lai/probes/tren-m5.sh co o cay dang kiem nhung chua co o merge-base c350477e50103d9bf052fb14123678a6329e1fbb — eval moi, chay tren code cu khong phan biet gi
- "bash _acceptance/soat-dong-bo-cloud-xanh-lai/probes/tren-m5.sh bash db/db-thu.sh oneinvest_suite_ht107d --chay node --test --test-concurrency=1 pipeline/sync-cloud-trang-du-an.test.mjs": bo qua baseline: tep _acceptance/soat-dong-bo-cloud-xanh-lai/probes/tren-m5.sh co o cay dang kiem nhung chua co o merge-base c350477e50103d9bf052fb14123678a6329e1fbb — eval moi, chay tren code cu khong phan biet gi
- "bash _acceptance/soat-dong-bo-cloud-xanh-lai/probes/tren-m5.sh bash db/db-thu.sh oneinvest_suite_ht107e --chay-trong node --test pipeline/sync-cloud-swap-pg.test.mjs": bo qua baseline: tep _acceptance/soat-dong-bo-cloud-xanh-lai/probes/tren-m5.sh co o cay dang kiem nhung chua co o merge-base c350477e50103d9bf052fb14123678a6329e1fbb — eval moi, chay tren code cu khong phan biet gi
- "bash _acceptance/soat-dong-bo-cloud-xanh-lai/probes/tren-m5.sh bash db/db-thu.sh oneinvest_suite_ht107s --chay node --test --test-concurrency=1 pipeline/scripts/so-nhom.itest.mjs": bo qua baseline: tep _acceptance/soat-dong-bo-cloud-xanh-lai/probes/tren-m5.sh co o cay dang kiem nhung chua co o merge-base c350477e50103d9bf052fb14123678a6329e1fbb — eval moi, chay tren code cu khong phan biet gi
- "bash _acceptance/soat-dong-bo-cloud-xanh-lai/probes/tren-m5.sh bash db/db-thu.sh oneinvest_suite_ht107t --chay node --test --test-concurrency=1 pipeline/scripts/source-name-entries.itest.mjs": bo qua baseline: tep _acceptance/soat-dong-bo-cloud-xanh-lai/probes/tren-m5.sh co o cay dang kiem nhung chua co o merge-base c350477e50103d9bf052fb14123678a6329e1fbb — eval moi, chay tren code cu khong phan biet gi
- "bash _acceptance/soat-dong-bo-cloud-xanh-lai/probes/tren-m5.sh bash db/db-thu.sh oneinvest_suite_ht107k --chay-trong node --test pipeline/scripts/check-cloud-sync-khop.test.mjs": bo qua baseline: tep _acceptance/soat-dong-bo-cloud-xanh-lai/probes/tren-m5.sh co o cay dang kiem nhung chua co o merge-base c350477e50103d9bf052fb14123678a6329e1fbb — eval moi, chay tren code cu khong phan biet gi
- "node --test pipeline/scripts/check-cloud-sync-gop.test.mjs": bo qua baseline: tep pipeline/scripts/check-cloud-sync-gop.test.mjs co o cay dang kiem nhung chua co o merge-base c350477e50103d9bf052fb14123678a6329e1fbb — eval moi, chay tren code cu khong phan biet gi
- "node _acceptance/soat-dong-bo-cloud-xanh-lai/probes/pham-vi.mjs": bo qua baseline: tep _acceptance/soat-dong-bo-cloud-xanh-lai/probes/pham-vi.mjs co o cay dang kiem nhung chua co o merge-base c350477e50103d9bf052fb14123678a6329e1fbb — eval moi, chay tren code cu khong phan biet gi

## Variance

none — không có eval nhiều lượt.

## Iterations

Round 1: BLOCKED — 13 eval không chạy được vì lệnh bị truyền kèm cặp nháy kép bao ngoài; không eval nào bị chấm đỏ. Cần sửa đối số của lượt chấm rồi chạy lại, chưa cần sửa mã.
