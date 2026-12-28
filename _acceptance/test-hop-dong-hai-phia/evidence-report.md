---
schema_version: 2
feature_slug: test-hop-dong-hai-phia
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 40444562c09be3b45bf5199517e56f96c295f629
human_signoff: Mạnh 2026-12-27
---

# Evidence Report: test-hop-dong-hai-phia

Lượt chấm 3. Giờ `verified_at` trong các khối dưới đây là mốc của lượt, lấy từ mã lượt `r3-l2-1-20261226211358`. Đây không phải giờ riêng của từng lệnh.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | script | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-3 | script | PASS |
| E5 | AC-4 | script | PASS |
| E6 | AC-5 | test | PASS |
| E7 | AC-5 | script | PASS |
| E8 | AC-6 | test | PASS |
| E9 | AC-7 | script | PASS |
| E10 | AC-7 | script | PASS |
| E11 | AC-8 | test | PASS |
| E12 | AC-8 | script | PASS |
| E13 | AC-9 | script | PASS |
| E14 | AC-9 | test | PASS |
| E15 | AC-10 | script | PASS |
| E16 | AC-10 | test | PASS |
| E17 | AC-6 | script | PASS |
| E18 | AC-1 | script | PASS |

## Evidence

- eval: E1
  run_id: minted-test-hop-dong-hai-phia-E1-r3
  exit_code: 0
  baseline: n-a
  verifier: collector/contract/mau/mau.test.mjs
  verified_at: 2026-12-26T21:13:58Z
  output: |
    ℹ duration_ms 168.614167

- eval: E2
  run_id: r3-l2-1-20261226211358
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/test-hop-dong-hai-phia/rang/sach.mjs
  verified_at: 2026-12-26T21:13:58Z
  output: |
    mẫu sạch: 0 tên nguồn thật, 0 giá trị trùng ngoài tập đóng · 114 s

- eval: E3
  run_id: minted-test-hop-dong-hai-phia-E3-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/test-hop-dong-hai-phia/rang/ben-thu.sh
  verified_at: 2026-12-26T21:13:58Z
  output: |
    bên thu: 12/12 bộ ghi ĐẠT, tập trường và giá trị vàng khớp mẫu

- eval: E4
  run_id: r3-l4-1-20261226211358
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/test-hop-dong-hai-phia/rang/dot-bien.mjs
  verified_at: 2026-12-26T21:13:58Z
  output: |
    XANH

- eval: E5
  run_id: r3-l5-1-20261226211358
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/test-hop-dong-hai-phia/rang/dot-bien.mjs
  verified_at: 2026-12-26T21:13:58Z
  output: |
    XANH

- eval: E6
  run_id: minted-test-hop-dong-hai-phia-E6-r3
  exit_code: 0
  baseline: n-a
  verifier: db/db-thu.sh
  verified_at: 2026-12-26T21:13:58Z
  output: |
    may-phu-xuat-xu: M5-4 phu-4

- eval: E7
  run_id: minted-test-hop-dong-hai-phia-E7-r3
  exit_code: 0
  baseline: n-a
  verifier: db/db-thu.sh
  verified_at: 2026-12-26T21:13:58Z
  output: |
    may-phu-xuat-xu: M5-4 phu-4

- eval: E8
  run_id: minted-test-hop-dong-hai-phia-E8-r3
  exit_code: 0
  baseline: n-a
  verifier: collector/contract/luat/chi-them.test.mjs
  verified_at: 2026-12-26T21:13:58Z
  output: |
    ℹ duration_ms 15038.579084

- eval: E9
  run_id: minted-test-hop-dong-hai-phia-E9-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/test-hop-dong-hai-phia/rang/khai-sai.mjs
  verified_at: 2026-12-26T21:13:58Z
  output: |
    XANH

- eval: E10
  run_id: minted-test-hop-dong-hai-phia-E10-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/test-hop-dong-hai-phia/rang/kho.mjs
  verified_at: 2026-12-26T21:13:58Z
  output: |
    XANH: 65557 bản thật, 0 hỏng · 177 s

- eval: E11
  run_id: minted-test-hop-dong-hai-phia-E11-r3
  exit_code: 0
  baseline: n-a
  verifier: collector/contract/luat/che-ten.test.mjs
  verified_at: 2026-12-26T21:13:58Z
  output: |
    ℹ duration_ms 576.751833

- eval: E12
  run_id: r3-l12-1-20261226211358
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/test-hop-dong-hai-phia/rang/che-that.mjs
  verified_at: 2026-12-26T21:13:58Z
  output: |
    XANH: 0 chỗ in tên thật

- eval: E13
  run_id: minted-test-hop-dong-hai-phia-E13-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/test-hop-dong-hai-phia/rang/ci-that.mjs
  verified_at: 2026-12-26T21:13:58Z
  output: |
    XANH: bốn lượt CI thật đúng như khai

- eval: E14
  run_id: minted-test-hop-dong-hai-phia-E14-r3
  exit_code: 0
  baseline: red
  verifier: scripts/suite-neu-doi.test.mjs
  verified_at: 2026-12-26T21:13:58Z
  output: |
    may-phu-xuat-xu: M5-4 phu-4

- eval: E15
  run_id: minted-test-hop-dong-hai-phia-E15-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/test-hop-dong-hai-phia/rang/khong-doi.mjs
  verified_at: 2026-12-26T21:13:58Z
  output: |
    XANH

- eval: E16
  run_id: minted-test-hop-dong-hai-phia-E16-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.collector
  verified_at: 2026-12-26T21:13:58Z
  output: |
    ℹ duration_ms 1251.80125

- eval: E17
  run_id: minted-test-hop-dong-hai-phia-E17-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/test-hop-dong-hai-phia/rang/chi-them-that.mjs
  verified_at: 2026-12-26T21:13:58Z
  output: |
    XANH

- eval: E18
  run_id: minted-test-hop-dong-hai-phia-E18-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/test-hop-dong-hai-phia/rang/mau-tinh.mjs
  verified_at: 2026-12-26T21:13:58Z
  output: |
    XANH: chạy được sach.mjs khi có khoá máy thu

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-test-hop-dong-hai-phia-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r3
  exit_code: 0
  verified_at: 2026-12-26T21:13:58Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-test-hop-dong-hai-phia-SUITE-lint-r3
  exit_code: 0
  verified_at: 2026-12-26T21:13:58Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-test-hop-dong-hai-phia-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r3
  exit_code: 0
  verified_at: 2026-12-26T21:13:58Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: bho0dbaia
  exit_code: 0
  verified_at: 2026-12-26T21:13:58Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-test-hop-dong-hai-phia-SUITE-test_b-r3
  exit_code: 0
  verified_at: 2026-12-26T21:13:58Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-test-hop-dong-hai-phia-SUITE-test_that-r3
  exit_code: 0
  verified_at: 2026-12-26T21:13:58Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-test-hop-dong-hai-phia-SUITE-test_lint_rules-r3
  exit_code: 0
  verified_at: 2026-12-26T21:13:58Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-test-hop-dong-hai-phia-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r3
  exit_code: 0
  verified_at: 2026-12-26T21:13:58Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-test-hop-dong-hai-phia-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r3
  exit_code: 0
  verified_at: 2026-12-26T21:13:58Z

## Known limits

- Đoạn cuối nhật ký mà lượt này giữ lại của nhiều phép đo (E1, E4–E9, E11, E14–E17) không có dòng tổng kết mà lời khai phép đo mô tả (số cặp, số ca, «N/N bản làm hỏng bị bắt»). Kết quả của các phép ấy dựa vào mã kết thúc của lệnh; báo cáo này không xác nhận lại các con số đó.
- E2 chỉ soát bộ mẫu `collector/contract/mau`, không gồm hợp đồng và script đo của hồ sơ. Sổ quyết định 26/12: dòng 62 của hợp đồng còn một chỗ mang tên nguồn S03, để chung đợt dọn tên nguồn.
- Hợp đồng, giám sát phán 26/12: năm tệp của hồ sơ này (hợp đồng và bốn script đo) có định danh kỹ thuật mang tên nguồn. Mọi chữ ấy đã có sẵn ở `main`; không viết lại lịch sử.
- E11: chiều đỏ chỉ chứng việc che ở lệnh kiểm kho. Ở lệnh kiểm một bản thu, tệp mô tả hỏng không đưa tên tới chỗ in nên không có chiều đỏ.
- E13 đọc bốn lượt CI đã ghi sẵn từ trước lượt chấm này; nó không chạy CI trên commit đang chấm.
- Sổ quyết định: lượt CI cấy lỗi phía nạp của E13 chuyển từ bộ nạp S09 sang bộ nạp S16 thuộc tính; riêng bộ nạp S09 do E7 đo.
- Sổ quyết định: các test chép sẵn tên nguồn cạnh mã nguồn và số 31 viết cứng trong test bộ mẫu chưa sửa.
- Các mục Ngoài-1 đến Ngoài-6 và Ngoài-8 đến Ngoài-11 của lượt 2 đã được máy định tuyến thành hạn chế đã biết (ghi ở hợp đồng và sổ quyết định); người ký đảo được.

## Ngoài hợp đồng

Ba bước soát mã nêu 19 mục ngoài hợp đồng (13 mức vừa, 6 mức thấp, nhiều mục trùng chủ đề), chưa qua bác bỏ đối kháng, người quyết ở Cổng Bằng chứng. Chi tiết ở `review-findings.md`. Mục đáng xem trước:

- E10 chỉ đòi không bản nào hỏng: bản bị bỏ qua cũng tính là đạt, và vế «bản quỹ căn S09 ngày 23/12 ĐẠT» của lời khai không được phép đo kiểm (mức vừa).
- E5 đổi mọi ô vàng cùng lúc, nên hai ô vàng không test nào đọc vẫn được tính là bị bắt (mức vừa).
- DATA-CONTRACT mô tả sai trường bắt buộc của kênh số S06 (mức vừa).
- Quỹ căn S09 bản 16: hai trường tuỳ chọn sai kiểu vẫn được kết luận ĐẠT, trái với văn bản hợp đồng (mức vừa).
- E13 đọc bốn lượt CI ghi cứng, không đối chiếu commit của lượt với mã đang chấm (mức vừa).
- 2 trên 19 mục rơi vào `rang/bo-ghi.mjs`, tệp không bộ đo nào phủ.

## Analyst

none — không eval nào được đo là pass trên cả HEAD lẫn baseline. Chỉ E14 có baseline đo được (red, có phân biệt); các eval còn lại là n-a nên chưa có số chứng phân biệt, lý do ở mục dưới.

### Baseline khong do

- node --test collector/contract/mau/mau.test.mjs: bo qua baseline: tep collector/contract/mau/mau.test.mjs co o cay dang kiem nhung chua co o merge-base 1b55ccb81f317b418bbb6505cecd041591e357ba — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/test-hop-dong-hai-phia/rang/sach.mjs: bo qua baseline: tep _acceptance/test-hop-dong-hai-phia/rang/sach.mjs co o cay dang kiem nhung chua co o merge-base 1b55ccb81f317b418bbb6505cecd041591e357ba — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/test-hop-dong-hai-phia/rang/ben-thu.sh: bo qua baseline: tep _acceptance/test-hop-dong-hai-phia/rang/ben-thu.sh co o cay dang kiem nhung chua co o merge-base 1b55ccb81f317b418bbb6505cecd041591e357ba — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/test-hop-dong-hai-phia/rang/dot-bien.mjs thu-truong: bo qua baseline: tep _acceptance/test-hop-dong-hai-phia/rang/dot-bien.mjs co o cay dang kiem nhung chua co o merge-base 1b55ccb81f317b418bbb6505cecd041591e357ba — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/test-hop-dong-hai-phia/rang/dot-bien.mjs thu-nghia: bo qua baseline: tep _acceptance/test-hop-dong-hai-phia/rang/dot-bien.mjs co o cay dang kiem nhung chua co o merge-base 1b55ccb81f317b418bbb6505cecd041591e357ba — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_hop_dong --chay-trong node --test pipeline/tests/hop-dong-thu-nap.test.mjs: bo qua baseline: tep pipeline/tests/hop-dong-thu-nap.test.mjs co o cay dang kiem nhung chua co o merge-base 1b55ccb81f317b418bbb6505cecd041591e357ba — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_hop_dong_db --chay-trong node _acceptance/test-hop-dong-hai-phia/rang/dot-bien.mjs nap: bo qua baseline: tep _acceptance/test-hop-dong-hai-phia/rang/dot-bien.mjs co o cay dang kiem nhung chua co o merge-base 1b55ccb81f317b418bbb6505cecd041591e357ba — eval moi, chay tren code cu khong phan biet gi
- node --test collector/contract/luat/chi-them.test.mjs: bo qua baseline: tep collector/contract/luat/chi-them.test.mjs co o cay dang kiem nhung chua co o merge-base 1b55ccb81f317b418bbb6505cecd041591e357ba — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/test-hop-dong-hai-phia/rang/khai-sai.mjs: bo qua baseline: tep _acceptance/test-hop-dong-hai-phia/rang/khai-sai.mjs co o cay dang kiem nhung chua co o merge-base 1b55ccb81f317b418bbb6505cecd041591e357ba — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/test-hop-dong-hai-phia/rang/kho.mjs: bo qua baseline: tep _acceptance/test-hop-dong-hai-phia/rang/kho.mjs co o cay dang kiem nhung chua co o merge-base 1b55ccb81f317b418bbb6505cecd041591e357ba — eval moi, chay tren code cu khong phan biet gi
- node --test collector/contract/luat/che-ten.test.mjs: bo qua baseline: tep collector/contract/luat/che-ten.test.mjs co o cay dang kiem nhung chua co o merge-base 1b55ccb81f317b418bbb6505cecd041591e357ba — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/test-hop-dong-hai-phia/rang/che-that.mjs: bo qua baseline: tep _acceptance/test-hop-dong-hai-phia/rang/che-that.mjs co o cay dang kiem nhung chua co o merge-base 1b55ccb81f317b418bbb6505cecd041591e357ba — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/test-hop-dong-hai-phia/rang/ci-that.mjs: bo qua baseline: tep _acceptance/test-hop-dong-hai-phia/rang/ci-that.mjs co o cay dang kiem nhung chua co o merge-base 1b55ccb81f317b418bbb6505cecd041591e357ba — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/test-hop-dong-hai-phia/rang/khong-doi.mjs: bo qua baseline: tep _acceptance/test-hop-dong-hai-phia/rang/khong-doi.mjs co o cay dang kiem nhung chua co o merge-base 1b55ccb81f317b418bbb6505cecd041591e357ba — eval moi, chay tren code cu khong phan biet gi
- cd collector && npm test: exit 127 — lenh/script khong ton tai o cho dung (command not found) — HA TANG CHAM, khong phai san pham do
- node _acceptance/test-hop-dong-hai-phia/rang/chi-them-that.mjs: bo qua baseline: tep _acceptance/test-hop-dong-hai-phia/rang/chi-them-that.mjs co o cay dang kiem nhung chua co o merge-base 1b55ccb81f317b418bbb6505cecd041591e357ba — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/test-hop-dong-hai-phia/rang/mau-tinh.mjs: bo qua baseline: tep _acceptance/test-hop-dong-hai-phia/rang/mau-tinh.mjs co o cay dang kiem nhung chua co o merge-base 1b55ccb81f317b418bbb6505cecd041591e357ba — eval moi, chay tren code cu khong phan biet gi

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: không đạt — lượt chấm dừng giữa chừng (26/12) vì ba bước soát mã tìm ra lỗi, trong đó lệnh luật chỉ thêm vẫn xanh khi đổi khuôn chung hay loại bản ghi của S02; 15 lệnh đã xong đều qua, E6, E7, E14 và các bộ test chung còn lại chưa có kết quả. Trả về triển khai.

Round 2: E1–E18 và các lệnh suite đều qua trên 06dfd217c571f2db602fa15b8d0a0aa3a2edcb5e. Bước soát nêu E11 vẫn xanh trên mã che cũ; vá test E11, lấy main có BT33 và dời mốc so bộ thu rồi chấm lại.

Round 3: E1–E18 và các lệnh suite đều qua trên 40444562c09be3b45bf5199517e56f96c295f629. Đây là vòng cuối trước trần ba vòng.
