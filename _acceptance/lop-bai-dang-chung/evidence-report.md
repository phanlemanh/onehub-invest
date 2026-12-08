---
schema_version: 2
feature_slug: lop-bai-dang-chung
verdict: REJECT
failed_evals: ["E5","E6","E11","E12"]
reason: "REJECT theo phán GS 08/12 (vòng 2 tính là một vòng; vòng 3 là vòng cuối của hồ sơ T3). Các eval đỏ là lỗi của chính phép đo bên làm viết, không phải sự cố hạ tầng: bản chép DB máy thu trên M5 đã có album_meta (3927 bài có khoá) mà thước chưa xử. E5 (AC-4): chiều xanh lệch 5/3479 khoá transform, không bỏ khoá album. E6 (AC-5): bản cấy lỗi không lệch (thước không bắt đột biến). E12 (AC-10): ca có giá trị không cấy được — bản chép không có bài nào có từ hai captured_at. E11 (AC-8): do-lan-dang lệch ở transform (thừa 8, thiếu 9 trên 11611 tin), ra sau tin báo GS. Cộng sáu phát hiện trong hợp đồng ở review-findings.md: AC-8 dựng lại theo posted_at nên báo lệch giả khi thu bù; AC-6 probe gan-nhan dựng lớp không kemAlbum; AC-6 dấu trùng thiếu luat; AC-1 test không ghim 192 ô; AC-9 không có đối chứng dương. Không ghi lại hay nới ngưỡng nào."
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 03ad8f9547d7eae321eb59adf2025c372b7991ed
human_signoff:
---

# Evidence Report: lop-bai-dang-chung

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E3 | AC-2 | test | PASS |
| E4 | AC-3 | test | PASS |
| E7 | AC-6 | test | PASS |
| E8 | AC-7 | test | PASS |
| E13b | AC-10 | test | PASS |
| E13c | AC-10 | test | PASS |
| E2 | AC-1 | script | PASS (chạy tay ngoài kit) |
| E5 | AC-4 | script | FAIL (chạy tay ngoài kit) |
| E6 | AC-5 | script | FAIL (chạy tay ngoài kit) |
| E10 | AC-8 | script | PASS (chạy tay ngoài kit) |
| E11 | AC-8 | script | FAIL (chạy tay ngoài kit) |
| E12 | AC-10 | test | FAIL (chạy tay ngoài kit) |
| E13d | AC-10 | test | PASS (chạy tay ngoài kit) |
| E9 | AC-7 | ui-check | chưa chạy ở vòng này (GS: không xếp khe app_ui) |
| E13a | AC-10 | test | chưa chạy ở vòng này (GS: không xếp khe app_ui) |

## Evidence

- eval: E1
  run_id: minted-lop-bai-dang-chung-E1-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/lop-bai-dang-chung/probes/lan-dang-don-vi.sh
  verified_at: 2026-12-08T07:50:04Z
  output: |
    E1/E4 xanh · chiều đỏ đúng (ô hoà hai phía đỏ trên bản đột biến)

- eval: E4
  run_id: minted-lop-bai-dang-chung-E4-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/lop-bai-dang-chung/probes/lan-dang-don-vi.sh
  verified_at: 2026-12-08T07:50:04Z
  output: |
    E1/E4 xanh · chiều đỏ đúng (ô hoà hai phía đỏ trên bản đột biến)

- eval: E3
  run_id: minted-lop-bai-dang-chung-E3-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/lop-bai-dang-chung/probes/lan-dang-album.sh
  verified_at: 2026-12-08T07:50:04Z
  output: |
    E3 xanh · chiều đỏ đúng (ô album vắt hai bài chữ đỏ trên bản đột biến)

- eval: E7
  run_id: minted-lop-bai-dang-chung-E7-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/lop-bai-dang-chung/probes/gan-nhan.sh
  verified_at: 2026-12-08T07:50:04Z
  output: |
    E7 xanh · chiều đỏ đúng

- eval: E8
  run_id: minted-lop-bai-dang-chung-E8-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/lop-bai-dang-chung/probes/the-app.sh
  verified_at: 2026-12-08T07:50:04Z
  output: |
    E8 xanh · chiều đỏ đúng (lát cũ hiện album → đỏ; mã bài vào data-* → đỏ, ghim post_id)

- eval: E13b
  run_id: minted-lop-bai-dang-chung-E13b-r2
  exit_code: 0
  baseline: red
  verifier: config:executors.suite.pipeline_a
  verified_at: 2026-12-08T07:50:04Z
  output: |
    ℹ duration_ms 581156.289334

- eval: E13c
  run_id: minted-lop-bai-dang-chung-E13c-r2
  exit_code: 0
  baseline: red
  verifier: config:executors.suite.pipeline_b
  verified_at: 2026-12-08T07:50:04Z
  output: |
    ℹ duration_ms 125415.103125

- eval: E2
  run_id: tay-r2-E2-20261208T075341Z
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/lop-bai-dang-chung/probes/khop-cu.sh
  verified_at: 2026-12-08T07:55:59Z
  status: PASS — chạy tay trên M5 ngoài lượt kit (long_running), 138 s, tải trước 4.30 4.82 5.17, tải sau 5.43 5.19 5.27; DB thử chép từ oneinvest_may_thu, tự xoá sau lượt
  output: |
    NOTICE:  database "oneinvest_gt2_kc" does not exist, skipping
      DB thử oneinvest_gt2_kc dựng từ oneinvest_may_thu
      ANALYZE oneinvest_gt2_kc: 6s
      364968 bài · 140591 bài chỉ-ảnh · cặp ảnh → chữ so 103895 · lệch 0
    == chiều đỏ: cửa sổ 60 s một bên
      364968 bài · 140591 bài chỉ-ảnh · cặp ảnh → chữ so 103895 · lệch 2830 · post_id đầu 0005f37d6f99a9d9aee2e808c57bbd8c (ganBaiAnh cửa sổ 60 s)
    E2 xanh · chiều đỏ đúng

- eval: E5
  run_id: tay-r2-E5-20261208T075659Z
  exit_code: 1
  baseline: n-a
  verifier: _acceptance/lop-bai-dang-chung/probes/ba-noi-truoc-sau.sh
  verified_at: 2026-12-08T07:58:14Z
  status: FAIL — chạy tay trên M5 ngoài lượt kit (long_running), 75 s, tải trước 3.78 4.75 5.10, tải sau 4.32 4.74 5.06; DB thử chép từ oneinvest_may_thu, tự xoá sau lượt
  output: |
      transform @ gt2-ban-tam.9LXwp0: 3479 khoá
      transform @ cham1-gt2: 3478 khoá
      số khoá so: 3479 · lệch: 5 · bỏ vì có album: 0 · lệch đầu: tin:<offer_id>
    ĐỎ: chiều xanh thoát 1 (1 = lệch, 3 = không có gì để so)

- eval: E6
  run_id: tay-r2-E6-20261208T075915Z
  exit_code: 1
  baseline: n-a
  verifier: _acceptance/lop-bai-dang-chung/probes/ba-noi-truoc-sau.sh
  verified_at: 2026-12-08T08:01:17Z
  status: FAIL — chạy tay trên M5 ngoài lượt kit (long_running), 122 s, tải trước 3.13 4.31 4.88, tải sau 4.05 4.19 4.75; DB thử chép từ oneinvest_may_thu, tự xoá sau lượt
  output: |
      doc-anh @ gt2-ban-tam.8J4XCP: 140591 khoá
      doc-anh @ cham1-gt2: 140591 khoá
    == chiều xanh
      số khoá so: 136664 · lệch: 0 · bỏ vì có album: 3927
      doc-anh @ gt2-ban-tam.m1AWbY: 140591 khoá
    == chiều đỏ
      số khoá so: 136664 · lệch: 0 · bỏ vì có album: 3927
    ĐỎ: bản đột biến không lệch (thoát 0)

- eval: E10
  run_id: tay-r2-E10-20261208T080217Z
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/lop-bai-dang-chung/probes/ba-noi.sh
  verified_at: 2026-12-08T08:10:12Z
  status: PASS — chạy tay trên M5 ngoài lượt kit (long_running), 475 s, tải trước 3.25 3.96 4.63, tải sau 3.77 3.70 4.18; DB thử chép từ oneinvest_may_thu, tự xoá sau lượt
  output: |
      transform: 11611 tin S03 · thừa 0 · thiếu 0
      doc-anh: 140591 bài chỉ-ảnh · lệch 0
      gan-nhan: 30 thẻ lát lan-dang@1 · lệch 0 · lát cũ không luat: 461 thẻ, 29 khác lớp hôm nay (không tính lệch)
    «Ghép sai» trước / sau:
      trước: 17 thẻ có ảnh ghép đã gắn nhãn · Ghép sai 0 · chưa đủ mẫu (n < 30)
      sau: 0 thẻ có ảnh ghép đã gắn nhãn · Ghép sai 0 · chưa đủ mẫu (n < 30)
    == chiều đỏ: transform-media gọi lanDang với cửa sổ 60 s
    transform-media S03: 33238 ảnh · thêm 116 · đổi 698 · xoá 689 · đã tải 23203
      trước: 17 thẻ có ảnh ghép đã gắn nhãn · Ghép sai 0 · chưa đủ mẫu (n < 30)
      sau: 0 thẻ có ảnh ghép đã gắn nhãn · Ghép sai 0 · chưa đủ mẫu (n < 30)
    do-lan-dang: lệch ở transform — đầu tiên post_id 6d902c98e1faaaa6882606aba46305cf
    E10 xanh · chiều đỏ đúng

- eval: E11
  run_id: tay-r2-E11-20261208T081112Z
  exit_code: 1
  baseline: n-a
  verifier: _acceptance/lop-bai-dang-chung/probes/so-truoc-sau.sh
  verified_at: 2026-12-08T08:15:03Z
  status: FAIL — chạy tay trên M5 ngoài lượt kit (long_running), 231 s, tải trước 2.55 3.33 4.01, tải sau 2.56 2.88 3.64; DB thử chép từ oneinvest_may_thu, tự xoá sau lượt
  output: |
      tổng 140591 · ghép theo album 3927 · ghép suy ra 100723 · không lần đăng 35941 · có từ 2 bài chữ trong cửa sổ 24497 · album thắng luật thời gian 8
      transform: 11611 tin S03 · thừa 8 · thiếu 9 · đầu tiên post_id f1d26bbe24b5d54cbe7e52aeb829edd1
      doc-anh: 140591 bài chỉ-ảnh · lệch 0
      gan-nhan: 30 thẻ lát lan-dang@1 · lệch 0 · lát cũ không luat: 461 thẻ, 29 khác lớp hôm nay (không tính lệch)
    «Ghép sai» trước / sau:
      trước: 17 thẻ có ảnh ghép đã gắn nhãn · Ghép sai 0 · chưa đủ mẫu (n < 30)
      sau: 1 thẻ có ảnh ghép đã gắn nhãn · Ghép sai 1 · chưa đủ mẫu (n < 30)
    ĐỎ: do-lan-dang thoát 1
    do-lan-dang: lệch ở transform — đầu tiên post_id f1d26bbe24b5d54cbe7e52aeb829edd1

- eval: E12
  run_id: tay-r2-E12-20261208T075226Z
  exit_code: 1
  baseline: n-a
  verifier: _acceptance/lop-bai-dang-chung/probes/khong-cot-album.sh
  verified_at: 2026-12-08T07:52:41Z
  status: FAIL — chạy tay trên M5 ngoài lượt kit (long_running), 15 s, tải trước 4.57 4.96 5.25, tải sau 4.90 5.01 5.26; DB thử chép từ oneinvest_may_thu, tự xoá sau lượt
  output: |
    DB của lượt: localhost:5433/oneinvest_suite_gt2_e12_64705 · sha 03ad8f9547d7eae321eb59adf2025c372b7991ed
    migration mới trên nhánh: 0
    == chiều xanh: docAlbum trên DB của lượt
      ca nguyen-trang: xanh · số bài có khoá 3927
      ca chua-co-cot: xanh · số bài có khoá 0
      ca co-cot-null: xanh · số bài có khoá 0
      ca co-gia-tri: ĐỎ · số bài có khoá 0 · bản chép thiếu bài để cấy
    ĐỎ: docAlbum đỏ trên DB của lượt

- eval: E13d
  run_id: tay-r2-E13d-20261208T081603Z
  exit_code: 0
  baseline: n-a
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-12-08T09:05:32Z
  status: PASS — chạy tay trên M5 ngoài lượt kit (long_running), 2969 s, tải trước 1.75 2.59 3.48, tải sau 7.22 5.44 3.93; DB thử chép từ oneinvest_may_thu, tự xoá sau lượt
  output: |
    ℹ tests 37
    ℹ suites 2
    ℹ pass 37
    ℹ fail 0
    ℹ cancelled 0
    ℹ skipped 0
    ℹ todo 0
    ℹ duration_ms 2955006.560167

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-lop-bai-dang-chung-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r2
  exit_code: 0
  verified_at: 2026-12-08T07:50:04Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-lop-bai-dang-chung-SUITE-lint-r2
  exit_code: 0
  verified_at: 2026-12-08T07:50:04Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-lop-bai-dang-chung-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2026-12-08T07:50:04Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-lop-bai-dang-chung-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2026-12-08T07:50:04Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: tay-r2-dc1-20261208T090832Z
  exit_code: 0
  verified_at: 2026-12-08T09:09:19Z
  status: chạy tay một mình (khe đo thời gian: tải 1′ < 6, không app_ui, không pipeline_that), 47 s

## Bàn đo trên M5

- Chấm trên M5 ở mã 03ad8f9547d7eae321eb59adf2025c372b7991ed (nền main 79d487fa4 có #725, hợp đồng implemented), lượt kit `wf_57f89da4-b63` (vòng 2, --no-carry), mở khoảng 07:55Z ngày 08/12, tải 1′ 3,6.
- Lượt kit chạy E1, E3, E4, E7, E8, E13b, E13c và sáu lệnh suite. Chạy tay qua cổng tải, dòng eval-tay ghi ngay khi từng eval xong: E12, E2, E5, E6, E10, E11, E13d, rồi suite dc1_thoi_gian_that một mình. E9 và E13a (app_ui) không xếp ở vòng này theo GS.
- Bản chép DB máy thu trên M5 đã có cột album_meta mang giá trị (3927 bài chỉ-ảnh có khoá album); các phép đo E5, E6, E12 viết với giả định chưa có album nên đỏ — lỗi của thước, không phải hạ tầng (GS 08/12).
- Ba dòng sổ revisit S3 đổi eval chờ Mạnh (Treo): d-20261208T074851Z-15 (E1), d-20261208T074851Z-16 (E6), d-20261208T074851Z-17 (E12).

## Known limits

## Ngoài hợp đồng

## Analyst

none — mọi eval feature đều đỏ trên baseline (có phân biệt) hoặc là eval mới không đo được baseline (xem dưới).

Baseline khong do:
- bash _acceptance/lop-bai-dang-chung/probes/lan-dang-don-vi.sh: bo qua baseline: tep _acceptance/lop-bai-dang-chung/probes/lan-dang-don-vi.sh co o cay dang kiem nhung chua co o merge-base 79d487fa4c51881eec50a7854b2ad5eccfe7da4e — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/lop-bai-dang-chung/probes/lan-dang-album.sh: bo qua baseline: tep _acceptance/lop-bai-dang-chung/probes/lan-dang-album.sh co o cay dang kiem nhung chua co o merge-base 79d487fa4c51881eec50a7854b2ad5eccfe7da4e — eval moi, chay tren code cu khong phan biet gi
- GT2_NGUON=oneinvest_may_thu bash _acceptance/lop-bai-dang-chung/probes/gan-nhan.sh: bo qua baseline: tep _acceptance/lop-bai-dang-chung/probes/gan-nhan.sh co o cay dang kiem nhung chua co o merge-base 79d487fa4c51881eec50a7854b2ad5eccfe7da4e — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/lop-bai-dang-chung/probes/the-app.sh: bo qua baseline: tep _acceptance/lop-bai-dang-chung/probes/the-app.sh co o cay dang kiem nhung chua co o merge-base 79d487fa4c51881eec50a7854b2ad5eccfe7da4e — eval moi, chay tren code cu khong phan biet gi

## Variance

none — mọi eval nhiều lần chạy đều đồng nhất (mọi eval ở vòng này chạy một lần, xác định).

## Iterations

Round 1: REJECT trên M5 — E1, E6, E12 đổi theo kết quả bị bác (ma trận E1 tích đủ bảy chiều, E6 kiểm cach đúng nguồn, E12 docAlbum trên DB của lượt); trả về triển khai.
Vòng 2 ở 03ad8f954: lượt kit E1, E3, E4, E7, E8, E13b, E13c và các suite xanh (ba ca cũ của vòng 1 hết đỏ); chạy tay E2, E10, E13d xanh; E5, E6, E11, E12 đỏ. REJECT theo phán GS 08/12: thước của bên làm chưa xử bản chép đã có album_meta, E6 không bắt đột biến, cộng sáu phát hiện trong hợp đồng. Vòng 3 là vòng cuối.
