---
schema_version: 2
feature_slug: theo-doi-job-db-tu-len
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: dac906f7b65758e7a2e3a48a39a520d89920b75c
human_signoff: Mạnh 2026-12-23
---

# Evidence Report: theo-doi-job-db-tu-len

còn 1 mục trong hợp đồng chưa định đoạt — người quyết ở Cổng Bằng chứng

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | script | PASS |
| E6 | AC-6 | judgment | PASS (đề xuất của hội đồng, chờ người ở Cổng 2) |
| E7 | AC-7 | script | PASS |
| E8 | AC-7 | test | PASS |
| E9 | AC-8 | test | PASS |

## Evidence

Giờ `verified_at` trong mọi khối dưới đây là giờ mở lượt chấm (`invokedAt` trong `s4-args.json`), không phải giờ riêng của từng lệnh.

- eval: E1
  run_id: minted-theo-doi-job-db-tu-len-E1-r2
  exit_code: 0
  baseline: n-a
  verifier: scripts/canh-bao-bang-job.test.mjs
  verified_at: 2026-12-23T05:04:09Z
  output: |
    ℹ duration_ms 3399.668167

    __EXIT=0

- eval: E2
  run_id: minted-theo-doi-job-db-tu-len-E2-r2
  exit_code: 0
  baseline: n-a
  verifier: scripts/canh-bao-bang-job.test.mjs
  verified_at: 2026-12-23T05:04:09Z
  output: |
    ℹ duration_ms 5081.02425

    __EXIT=0

- eval: E3
  run_id: minted-theo-doi-job-db-tu-len-E3-r2
  exit_code: 0
  baseline: n-a
  verifier: scripts/canh-bao-bang-job.test.mjs
  verified_at: 2026-12-23T05:04:09Z
  output: |
    ℹ duration_ms 10607.589

    __EXIT=0

- eval: E4
  run_id: minted-theo-doi-job-db-tu-len-E4-r2
  exit_code: 0
  baseline: n-a
  verifier: scripts/canh-bao-bang-job.test.mjs
  verified_at: 2026-12-23T05:04:09Z
  output: |
    ℹ duration_ms 281.42625

    __EXIT=0

- eval: E5
  run_id: r2-l5-1-20261223050409
  exit_code: 0
  baseline: n-a
  verifier: scripts/canh-bao-job.test.mjs
  verified_at: 2026-12-23T05:04:09Z
  output: |
    ĐẠT

    __EXIT=0

- eval: E6
  judged_by: hội đồng ba giám khảo (domain-correctness, operational-feasibility, spec-alignment), ngữ cảnh mới
  verdict: PASS
  verified_at: 2026-12-23T05:04:09Z
  rationale: |
    Đề xuất của hội đồng: PASS. Người quyết ở Cổng 2.
    - domain-correctness: PASS — Dòng `colima-tu-len`, đoạn «Đóng issue» và mục «DB local tự khởi động» cho đủ bốn điều: nhật ký `pipeline/logs/colima-tu-len.log`; mục «DB không lên sau khi máy khởi động lại»; khởi động lại colima cần lời của Mạnh; DB đã lên (`nc -z 127.0.0.1 5433` thoát 0) thì `launchctl kickstart …colima-tu-len`, lệnh này không đụng máy ảo. Dòng `so-luot-chay` khớp StandardOutPath và StandardErrorPath của plist (cùng `pipeline/logs/so-luot-chay.log`), khớp nghĩa mã 1, 2, 3 ở lời đầu nap.mjs, và nêu báo phiên giám sát; tôi không thấy câu nào trái nhau giữa các tệp.
    - operational-feasibility: PASS — Dòng `colima-tu-len` và đoạn «Đóng issue» nêu đủ bốn điều: nhật ký `pipeline/logs/colima-tu-len.log`; mục «DB không lên sau khi máy khởi động lại» (có thật trong runtime-map); khởi động lại colima cần lời của Mạnh; lệnh `launchctl kickstart …/com.oneinvest.colima-tu-len` chỉ chạy khi `nc -z 127.0.0.1 5433` thoát 0, không đụng máy ảo. Dòng `so-luot-chay` khớp đường log với StandardOutPath/StandardErrorPath của plist, khớp nghĩa mã 1, 2, 3 với lời đầu `nap.mjs`, có ghi báo phiên giám sát; không thấy câu nào trái nhau giữa các tệp được giao.
    - spec-alignment: PASS — Dòng `colima-tu-len`, đoạn «Đóng issue» và mục của runtime-map nêu đủ: nhật ký `pipeline/logs/colima-tu-len.log`, mục «DB không lên sau khi máy khởi động lại», việc khởi động lại colima cần lời của Mạnh, và lệnh `launchctl kickstart …colima-tu-len` chỉ chạy khi `nc -z 127.0.0.1 5433` thoát 0, không đụng máy ảo. Dòng `so-luot-chay` khớp StandardOutPath/StandardErrorPath của plist, khớp nghĩa mã 1, 2, 3 ở đầu nap.mjs (chỉ lược chữ «MỚI» ở mã 3) và ghi báo phiên giám sát. Không thấy câu trái nhau thật sự; câu «Gỡ DB trước, phần còn lại tự đóng» hơi lỏng với `colima-tu-len`, nhưng đoạn «Riêng `colima-tu-len`» ngay trên đã nói rõ ngoại lệ.
  human_override:  # chi nguoi ghi

- eval: E7
  run_id: minted-theo-doi-job-db-tu-len-E7-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/don-bao-dong-gia/rang/chay-kho.mjs
  verified_at: 2026-12-23T05:04:09Z
  output: |
    ĐẠT

    __EXIT=0

- eval: E8
  run_id: minted-theo-doi-job-db-tu-len-E8-r2
  exit_code: 0
  baseline: green
  verifier: scripts/canh-bao-day.test.mjs
  verified_at: 2026-12-23T05:04:09Z
  output: |
    may-phu-xuat-xu: M5 phu

    __EXIT=0

- eval: E9
  run_id: minted-theo-doi-job-db-tu-len-E9-r2
  exit_code: 0
  baseline: n-a
  verifier: db/db-thu.sh
  verified_at: 2026-12-23T05:04:09Z
  output: |
    ĐẠT

    __EXIT=0

### Lệnh suite (hồi quy)

Đuôi đầu ra lưu lại của các lệnh suite chỉ có dòng xuất xứ máy (`may-phu-xuat-xu: M5 phu`), nên từ báo cáo này không biết lệnh nào chạy test thật và lệnh nào được `suite-neu-doi.mjs` bỏ qua vì không đổi.

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-theo-doi-job-db-tu-len-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r2
  exit_code: 0
  verified_at: 2026-12-23T05:04:09Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-theo-doi-job-db-tu-len-SUITE-lint-r2
  exit_code: 0
  verified_at: 2026-12-23T05:04:09Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-theo-doi-job-db-tu-len-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r2
  exit_code: 0
  verified_at: 2026-12-23T05:04:09Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-theo-doi-job-db-tu-len-SUITE-test_a-r2
  exit_code: 0
  verified_at: 2026-12-23T05:04:09Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-theo-doi-job-db-tu-len-SUITE-test_b-r2
  exit_code: 0
  verified_at: 2026-12-23T05:04:09Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-theo-doi-job-db-tu-len-SUITE-test_that-r2
  exit_code: 0
  verified_at: 2026-12-23T05:04:09Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-theo-doi-job-db-tu-len-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2026-12-23T05:04:09Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-theo-doi-job-db-tu-len-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2026-12-23T05:04:09Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-theo-doi-job-db-tu-len-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r2
  exit_code: 0
  verified_at: 2026-12-23T05:04:09Z

## Known limits

## Ngoài hợp đồng

## Analyst

Eval không phân biệt (xanh cả trên nhánh lẫn trên baseline):

- E8 (`git diff --exit-code a4635e5ae -- scripts/canh-bao-day.test.mjs && node --test scripts/canh-bao-day.test.mjs`): bộ test VH1 giữ nguyên tệp, là lớp chặn hồi quy có chủ ý theo AC-7.

Baseline không đo:

- node --test --test-name-pattern '^HT82-AC-1 ' scripts/canh-bao-bang-job.test.mjs: bo qua baseline: tep scripts/canh-bao-bang-job.test.mjs co o cay dang kiem nhung chua co o merge-base 284b1ff4d410889b81461d2d4be9fd07b4165617 — eval moi, chay tren code cu khong phan biet gi
- node --test --test-name-pattern '^HT82-AC-2 ' scripts/canh-bao-bang-job.test.mjs: bo qua baseline: tep scripts/canh-bao-bang-job.test.mjs co o cay dang kiem nhung chua co o merge-base 284b1ff4d410889b81461d2d4be9fd07b4165617 — eval moi, chay tren code cu khong phan biet gi
- node --test --test-name-pattern '^HT82-AC-3 ' scripts/canh-bao-bang-job.test.mjs: bo qua baseline: tep scripts/canh-bao-bang-job.test.mjs co o cay dang kiem nhung chua co o merge-base 284b1ff4d410889b81461d2d4be9fd07b4165617 — eval moi, chay tren code cu khong phan biet gi
- node --test --test-name-pattern '^HT82-AC-4 ' scripts/canh-bao-bang-job.test.mjs: bo qua baseline: tep scripts/canh-bao-bang-job.test.mjs co o cay dang kiem nhung chua co o merge-base 284b1ff4d410889b81461d2d4be9fd07b4165617 — eval moi, chay tren code cu khong phan biet gi
- node --test scripts/canh-bao-job.test.mjs && node _acceptance/theo-doi-job-db-tu-len/rang/bang-va-ca-vh5.mjs: bo qua baseline: tep _acceptance/theo-doi-job-db-tu-len/rang/bang-va-ca-vh5.mjs co o cay dang kiem nhung chua co o merge-base 284b1ff4d410889b81461d2d4be9fd07b4165617 — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/don-bao-dong-gia/rang/chay-kho.mjs && node _acceptance/theo-doi-job-db-tu-len/rang/nhan-va-luot-may-thu.mjs: bo qua baseline: tep _acceptance/theo-doi-job-db-tu-len/rang/nhan-va-luot-may-thu.mjs co o cay dang kiem nhung chua co o merge-base 284b1ff4d410889b81461d2d4be9fd07b4165617 — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_ht82_slc --chay-trong node _acceptance/theo-doi-job-db-tu-len/rang/ca-so-luot-chay.mjs: bo qua baseline: tep _acceptance/theo-doi-job-db-tu-len/rang/ca-so-luot-chay.mjs co o cay dang kiem nhung chua co o merge-base 284b1ff4d410889b81461d2d4be9fd07b4165617 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — mọi eval chạy một lượt, không có eval nhiều lượt cho kết quả lẫn lộn.

## Iterations

Round 1: không đạt — bước soát mã nêu lỗi một lượt hỏng có thể bị đếm thành hai ngay sau khi máy khởi động lại; máy dừng khi bốn bộ test lớn chưa chạy xong. Đã sửa mã và siết phép đo E1, E3, E5, E6 (sổ quyết định d-17, d-18).

Round 2: các eval máy đều đạt; E6 có đề xuất đạt của hội đồng, chờ người quyết ở Cổng 2.

### Re-pin lần 1 — 2026-12-23, do lấy main 3bcf07bf3 có PB41 và HT78 trước khi mở PR
run_id: repin-20261223T091759Z-64574
sha: dac906f7b65758e7a2e3a48a39a520d89920b75c · suites: 9 lệnh exit 0 · evals: 8/8 eval máy đạt kỳ vọng · ngoài làn máy: E6 · AC không có chốt máy: AC-6 · giữ theo phần đổi từ 95d0c25 (paths không giao phần đổi, không chạy lại): E1←minted-theo-doi-job-db-tu-len-E1-r2, E2←minted-theo-doi-job-db-tu-len-E2-r2, E3←minted-theo-doi-job-db-tu-len-E3-r2, E5←r2-l5-1-20261223050409, E7←minted-theo-doi-job-db-tu-len-E7-r2, E8←minted-theo-doi-job-db-tu-len-E8-r2, E9←minted-theo-doi-job-db-tu-len-E9-r2 · chạy lại theo phần đổi: E4 (vùng bị chạm: pipeline/scripts/dem-so-du-an.mjs)
