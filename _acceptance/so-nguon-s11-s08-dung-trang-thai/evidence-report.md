---
schema_version: 2
feature_slug: so-nguon-s11-s08-dung-trang-thai
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 64c18b966ccadbd64c94b21383b026fcfb410327
human_signoff: Mạnh 2026-12-22
---

# Evidence Report: so-nguon-s11-s08-dung-trang-thai

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | script | PASS |
| E4 | AC-4 | script | PASS |
| E5 | AC-5 | script | PASS |
| E6 | AC-6 | test | PASS |
| E7 | AC-7 | ui-check | PASS |
| E8 | AC-1 | script | PASS |
| E9 | AC-8 | script | PASS |
| E10 | AC-9 | test | PASS |
| E11 | AC-10 | script | PASS |

Nguồn của giờ `verified_at`: E3, E4, E5, E8, E9, E11 lấy từ dòng «Lúc» trong tệp `ban-chep-*.md` tương ứng ở `.acceptance-runs/`; E7 lấy từ dòng «Lúc» của `E7-doi-chieu.md`. E1, E2, E6, E10 và các lệnh suite không có giờ riêng từng lệnh, nên ghi giờ mở vòng chấm (`invokedAt` trong `s4-args.json`).

## Evidence

- eval: E1
  run_id: minted-so-nguon-s11-s08-dung-trang-thai-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/so-nguon-s11-s08-dung-trang-thai/probes/db.sh
  verified_at: 2026-12-22T07:26:56Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3

    __EXIT=0

- eval: E2
  run_id: minted-so-nguon-s11-s08-dung-trang-thai-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/so-nguon-s11-s08-dung-trang-thai/probes/db.sh
  verified_at: 2026-12-22T07:26:56Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3

    __EXIT=0

- eval: E3
  run_id: minted-so-nguon-s11-s08-dung-trang-thai-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/so-nguon-s11-s08-dung-trang-thai/probes/ban-chep.sh
  verified_at: 2026-12-22T07:26:56Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3

    __EXIT=0

- eval: E4
  run_id: minted-so-nguon-s11-s08-dung-trang-thai-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/so-nguon-s11-s08-dung-trang-thai/probes/ban-chep.sh
  verified_at: 2026-12-22T07:26:56Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3

    __EXIT=0

- eval: E5
  run_id: minted-so-nguon-s11-s08-dung-trang-thai-E5-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/so-nguon-s11-s08-dung-trang-thai/probes/ban-chep.sh
  verified_at: 2026-12-22T07:26:56Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3

    __EXIT=0

- eval: E6
  run_id: minted-so-nguon-s11-s08-dung-trang-thai-E6-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/so-nguon-s11-s08-dung-trang-thai/probes/db.sh
  verified_at: 2026-12-22T07:26:56Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3

    __EXIT=0

- eval: E7
  run_id: 20261222072656
  exit_code: 0
  baseline: n-a
  verifier: config:executors.design.ui_check
  verified_at: 2026-12-22T07:26:56Z
  screenshot: evidence/E7-step1.png
  observed: |
    Đã mở cả hai ảnh bằng Read.
    E7-step1.png (1440 px, sáng, khối «Nguồn kho», đo lúc 2026-12-22 14:34 GMT+7):
    - Thẻ S08: «Đang dùng», nhãn «Đạt», lần thu gần nhất 2026-12-20 07:10 (GMT+7), 21.821 dòng, so lần trước −252 dòng (−1,1%), «Tổng dòng · 2 bảng nạp» 188.830. Không có câu «chưa khai bảng nạp».
    - Thẻ S07: «Tạm dừng», nhãn «Không đo», lần thu 2026-12-03 14:54 (GMT+7), 9 dòng, +5 dòng (+125,0%), tổng 13.073 (3 bảng nạp), chân thẻ «Không đo: mã nguồn đang «Tạm dừng»».
    - Hai thẻ chỉ gọi nguồn bằng mã. Các thẻ khác (S09, S10, S16, S04, S11–S15, S17) cũng chỉ hiện mã.
    E7-step2.png (375 px, tối, chỉ thẻ S08): nền tối, «Đạt», 2026-12-20 07:10 (GMT+7) xuống hai dòng, 21.821, −252 dòng (−1,1%), 188.830; không cắt chữ, không tràn.
    Số trên thẻ khớp bảng đối chiếu (UTC 2026-12-20T00:10:31Z = 07:10 VN; 2026-12-03T07:54:12Z = 14:54 VN) và khớp câu SQL tôi tự viết.
    Hàng S07 của bảng nguồn nằm ngoài vùng ảnh, được kiểm bằng DOM: «S07 Cổng BĐS — danh mục dự án Tạm dừng — — — — — Bật lại».
  network_observed: n-a (driver)

- eval: E8
  run_id: minted-so-nguon-s11-s08-dung-trang-thai-E8-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/so-nguon-s11-s08-dung-trang-thai/probes/ban-chep.sh
  verified_at: 2026-12-22T07:26:56Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3

    __EXIT=0

- eval: E9
  run_id: minted-so-nguon-s11-s08-dung-trang-thai-E9-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/so-nguon-s11-s08-dung-trang-thai/probes/ban-chep.sh
  verified_at: 2026-12-22T07:26:56Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3

    __EXIT=0

- eval: E10
  run_id: minted-so-nguon-s11-s08-dung-trang-thai-E10-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/so-nguon-s11-s08-dung-trang-thai/probes/db.sh
  verified_at: 2026-12-22T07:26:56Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3

    __EXIT=0

- eval: E11
  run_id: minted-so-nguon-s11-s08-dung-trang-thai-E11-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/so-nguon-s11-s08-dung-trang-thai/probes/ban-chep.sh
  verified_at: 2026-12-22T07:26:56Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3

    __EXIT=0

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-so-nguon-s11-s08-dung-trang-thai-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-12-22T07:26:56Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-so-nguon-s11-s08-dung-trang-thai-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-12-22T07:26:56Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-so-nguon-s11-s08-dung-trang-thai-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 0
  verified_at: 2026-12-22T07:26:56Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-so-nguon-s11-s08-dung-trang-thai-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2026-12-22T07:26:56Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-so-nguon-s11-s08-dung-trang-thai-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-12-22T07:26:56Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-so-nguon-s11-s08-dung-trang-thai-SUITE-test_that-r1
  exit_code: 0
  verified_at: 2026-12-22T07:26:56Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-so-nguon-s11-s08-dung-trang-thai-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-22T07:26:56Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-so-nguon-s11-s08-dung-trang-thai-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-22T07:26:56Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-so-nguon-s11-s08-dung-trang-thai-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r1
  exit_code: 0
  verified_at: 2026-12-22T07:26:56Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — không eval nào được đo là xanh trên cả nhánh lẫn baseline. Baseline của mọi eval là n-a, nên khả năng phân biệt của chúng chưa được chứng minh bằng phép so A/B. E7 là ui-check, không có lượt baseline.

Đuôi đầu ra của các lệnh suite chỉ có dòng xuất xứ máy và mã thoát, không cho biết từng suite chạy thật hay được `suite-neu-doi` tự bỏ qua.

### Baseline không đo

- bash _acceptance/so-nguon-s11-s08-dung-trang-thai/probes/db.sh HT11-AC-1: bo qua baseline: tep _acceptance/so-nguon-s11-s08-dung-trang-thai/probes/db.sh co o cay dang kiem nhung chua co o merge-base ed59a0926db9c999daab40b75dc4b9dcfe233ecd — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/so-nguon-s11-s08-dung-trang-thai/probes/db.sh HT11-AC-2: bo qua baseline: tep _acceptance/so-nguon-s11-s08-dung-trang-thai/probes/db.sh co o cay dang kiem nhung chua co o merge-base ed59a0926db9c999daab40b75dc4b9dcfe233ecd — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/so-nguon-s11-s08-dung-trang-thai/probes/ban-chep.sh the-s08: bo qua baseline: tep _acceptance/so-nguon-s11-s08-dung-trang-thai/probes/ban-chep.sh co o cay dang kiem nhung chua co o merge-base ed59a0926db9c999daab40b75dc4b9dcfe233ecd — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/so-nguon-s11-s08-dung-trang-thai/probes/ban-chep.sh do-tuoi: bo qua baseline: tep _acceptance/so-nguon-s11-s08-dung-trang-thai/probes/ban-chep.sh co o cay dang kiem nhung chua co o merge-base ed59a0926db9c999daab40b75dc4b9dcfe233ecd — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/so-nguon-s11-s08-dung-trang-thai/probes/ban-chep.sh s11-s07: bo qua baseline: tep _acceptance/so-nguon-s11-s08-dung-trang-thai/probes/ban-chep.sh co o cay dang kiem nhung chua co o merge-base ed59a0926db9c999daab40b75dc4b9dcfe233ecd — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/so-nguon-s11-s08-dung-trang-thai/probes/db.sh HT11-AC-6: bo qua baseline: tep _acceptance/so-nguon-s11-s08-dung-trang-thai/probes/db.sh co o cay dang kiem nhung chua co o merge-base ed59a0926db9c999daab40b75dc4b9dcfe233ecd — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/so-nguon-s11-s08-dung-trang-thai/probes/ban-chep.sh ba-o: bo qua baseline: tep _acceptance/so-nguon-s11-s08-dung-trang-thai/probes/ban-chep.sh co o cay dang kiem nhung chua co o merge-base ed59a0926db9c999daab40b75dc4b9dcfe233ecd — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/so-nguon-s11-s08-dung-trang-thai/probes/ban-chep.sh test-so-nguon: bo qua baseline: tep _acceptance/so-nguon-s11-s08-dung-trang-thai/probes/ban-chep.sh co o cay dang kiem nhung chua co o merge-base ed59a0926db9c999daab40b75dc4b9dcfe233ecd — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/so-nguon-s11-s08-dung-trang-thai/probes/db.sh HT11-AC-9: bo qua baseline: tep _acceptance/so-nguon-s11-s08-dung-trang-thai/probes/db.sh co o cay dang kiem nhung chua co o merge-base ed59a0926db9c999daab40b75dc4b9dcfe233ecd — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/so-nguon-s11-s08-dung-trang-thai/probes/ban-chep.sh s07-con-nguyen: bo qua baseline: tep _acceptance/so-nguon-s11-s08-dung-trang-thai/probes/ban-chep.sh co o cay dang kiem nhung chua co o merge-base ed59a0926db9c999daab40b75dc4b9dcfe233ecd — eval moi, chay tren code cu khong phan biet gi

## Variance

none — không eval nào chạy nhiều lần cho kết quả lẫn lộn.

## Iterations

Round 1: E1–E11 đều đạt, không lệnh suite nào hỏng.

### Re-pin lần 1 — 2026-12-22, do lấy main có HT69 (pipeline/sync-cloud.mjs đổi)
run_id: repin-20261222T172249Z-48063
sha: 64c18b966ccadbd64c94b21383b026fcfb410327 · suites: 9 lệnh exit 0 · evals: 10/10 eval máy đạt kỳ vọng · ngoài làn máy: E7 · AC không có chốt máy: AC-7 · giữ theo phần đổi từ f52e17f (paths không giao phần đổi, không chạy lại): E1←minted-so-nguon-s11-s08-dung-trang-thai-E1-r1, E2←minted-so-nguon-s11-s08-dung-trang-thai-E2-r1, E3←minted-so-nguon-s11-s08-dung-trang-thai-E3-r1, E4←minted-so-nguon-s11-s08-dung-trang-thai-E4-r1, E5←minted-so-nguon-s11-s08-dung-trang-thai-E5-r1, E6←minted-so-nguon-s11-s08-dung-trang-thai-E6-r1, E8←minted-so-nguon-s11-s08-dung-trang-thai-E8-r1, E9←minted-so-nguon-s11-s08-dung-trang-thai-E9-r1, E10←minted-so-nguon-s11-s08-dung-trang-thai-E10-r1 · chạy lại theo phần đổi: E11 (vùng bị chạm: pipeline/sync-cloud.mjs)
