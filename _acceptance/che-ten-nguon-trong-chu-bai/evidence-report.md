---
schema_version: 2
feature_slug: che-ten-nguon-trong-chu-bai
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 9559036cd8bb00f2915cd813236968daf5529515
human_signoff:
---

# Evidence Report: che-ten-nguon-trong-chu-bai

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-8 | script | PASS |
| E3 | AC-9 | script | PASS |
| E4 | AC-2 | test | PASS |
| E5 | AC-3 | test | PASS |
| E6 | AC-4 | test | PASS |
| E7 | AC-5 | test | PASS |
| E8 | AC-6 | test | PASS |
| E9 | AC-7 | test | PASS |
| E10 | AC-1 | ui-check | PASS |
| E11 | AC-9 | script | PASS |
| E12 | AC-4 | script | PASS |
| E13 | AC-3 | ui-check | PASS |
| E14 | AC-7 | ui-check | PASS |

## Evidence

- eval: E1
  run_id: minted-che-ten-nguon-trong-chu-bai-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/che-ten-nguon-trong-chu-bai/rang/luong.sh
  verified_at: 2026-12-26T07:37:10Z
  output: |
    may-phu-xuat-xu: M5-4 phu-4

    __EXIT=0

- eval: E2
  run_id: minted-che-ten-nguon-trong-chu-bai-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/che-ten-nguon-trong-chu-bai/rang/luong.sh
  verified_at: 2026-12-26T07:37:10Z
  output: |
    may-phu-xuat-xu: M5-4 phu-4

    __EXIT=0

- eval: E3
  run_id: minted-che-ten-nguon-trong-chu-bai-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/che-ten-nguon-trong-chu-bai/rang/luong.sh
  verified_at: 2026-12-26T07:37:10Z
  output: |
    may-phu-xuat-xu: M5-4 phu-4

    __EXIT=0

- eval: E4
  run_id: minted-che-ten-nguon-trong-chu-bai-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/che-ten-nguon-trong-chu-bai/rang/test-app.sh
  verified_at: 2026-12-26T07:37:10Z
  output: |
    may-phu-xuat-xu: M5-4 phu-4

    __EXIT=0

- eval: E5
  run_id: minted-che-ten-nguon-trong-chu-bai-E5-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/che-ten-nguon-trong-chu-bai/rang/test-app.sh
  verified_at: 2026-12-26T07:37:10Z
  output: |
    may-phu-xuat-xu: M5-4 phu-4

    __EXIT=0

- eval: E6
  run_id: minted-che-ten-nguon-trong-chu-bai-E6-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/che-ten-nguon-trong-chu-bai/rang/test-app.sh
  verified_at: 2026-12-26T07:37:10Z
  output: |
    may-phu-xuat-xu: M5-4 phu-4

    __EXIT=0

- eval: E7
  run_id: minted-che-ten-nguon-trong-chu-bai-E7-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/che-ten-nguon-trong-chu-bai/rang/test-app.sh
  verified_at: 2026-12-26T07:37:10Z
  output: |
    may-phu-xuat-xu: M5-4 phu-4

    __EXIT=0

- eval: E8
  run_id: minted-che-ten-nguon-trong-chu-bai-E8-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/che-ten-nguon-trong-chu-bai/rang/test-app.sh
  verified_at: 2026-12-26T07:37:10Z
  output: |
    may-phu-xuat-xu: M5-4 phu-4

    __EXIT=0

- eval: E9
  run_id: minted-che-ten-nguon-trong-chu-bai-E9-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/che-ten-nguon-trong-chu-bai/rang/test-app.sh
  verified_at: 2026-12-26T07:37:10Z
  output: |
    may-phu-xuat-xu: M5-4 phu-4

    __EXIT=0

- eval: E10
  run_id: minted-che-ten-nguon-trong-chu-bai-E10-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.design.ui_check
  verified_at: 2026-12-26T07:37:10Z
  screenshot: evidence/E10-step1.png
  observed: |
    Bản chụp (theo ban-chay.json): sha 9559036cd8bb00f2915cd813236968daf5529515, bằng HEAD; cay_sach true; pid 32453; url http://localhost:51573; vai ops; khổ 1440 sáng; luc 2026-12-26T07:31:27Z. Mã băm của bốn ảnh E10 khớp.

    E10-step1.png (/ops/data-flow, khay hồ sơ tin "Bán · 2,3 tỷ đ · 51 m²", S03 · Cộng đồng): mục "Bài gốc" hiện "Nhóm Hội S72 Một" và câu "Bán căn góc xem ở S71 giá tốt". Mã nằm liền trong câu, câu đọc được, khay không vỡ. Nền phía sau bị làm mờ. Không thấy tên giả hay email.

    E10-step2.png (/ops/data-flow, bảng "Chất lượng từng chặng", chế độ "Theo nhóm thu"): các dòng Hội S73 Hai, Hội S95 Kép (hai dòng, là cặp cố ý trong dữ liệu thử), Hội S75 Ba, Hội S78 Năm, Hội S80 Sáu, Hội S77 Bốn, Hội S72 Một, Hội S94 Bảy; "1–9 / 9". Cột "Định vị" bị cắt ở mép phải, bảng có thanh cuộn ngang; bố cục không vỡ. Thanh bên ghi "tài khoản thử · Vận hành". Không thấy tên giả hay email.

    E10-step3.png (/ops/deals, khay căn "Căn hộ · 51 m² · 2PN · Phường Thử"): Nhóm "Hội S72 Một"; Toà "Toà S88 Đông"; Tầng "Tầng S89 9"; Đường "Đường S90 Nam"; Khu vực theo tin "Khu S91 Tây". Câu đọc được, khay không vỡ. Không thấy tên giả hay email.

    E10-step4.png (/ops/collections, trang "Thu thập", bảng "Nhóm S03 · Cộng đồng"): Hội S73 Hai, S95 Kép (hai dòng), S78 Năm, S94 Bảy, S72 Một, S77 Bốn, S80 Sáu, S75 Ba. Cột "Tài khoản" là "—". Bảng không vỡ. Thanh bên ghi "tài khoản thử". Không thấy tên giả hay email.

    Lưu ý: script chụp (rang/luong.mjs) thay mọi chữ chứa @local.test bằng "tài khoản thử" trước khi chụp. Vì vậy việc ảnh không có email đăng nhập là do bước chụp bảo đảm, không chứng minh giao diện tự ẩn email.
  network_observed: n-a (driver)

- eval: E11
  run_id: minted-che-ten-nguon-trong-chu-bai-E11-r1
  exit_code: 0
  baseline: green
  verifier: config:executors.design.floor
  verified_at: 2026-12-26T07:37:10Z
  output: |
    __EXIT=0

- eval: E12
  run_id: minted-che-ten-nguon-trong-chu-bai-E12-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/che-ten-nguon-trong-chu-bai/rang/luong.sh
  verified_at: 2026-12-26T07:37:10Z
  output: |
    may-phu-xuat-xu: M5-4 phu-4

    __EXIT=0

- eval: E13
  run_id: 20261226073710
  exit_code: 0
  baseline: n-a
  verifier: config:executors.design.ui_check
  verified_at: 2026-12-26T07:37:10Z
  screenshot: evidence/E13-step1.png
  observed: |
    Nguồn ảnh (ban-chay.json): sha 9559036cd8bb00f2915cd813236968daf5529515 (bằng git rev-parse HEAD), cay_sach true, pid 32453, url http://localhost:51573, vai ops, khổ 1440 sáng, lúc 2026-12-26T07:31:27Z. Mã băm ba ảnh E13 khớp shasum -a 256.

    E13-step1 (/ops/labels, Gắn nhãn): thẻ bài #7 ghi "S03 · Hội S73 Hai", nhãn "Nháp máy · e1", chữ bài "Bán căn Khu S76 toà S5.03 tầng 18". Trong biểu mẫu, ô Dự án (ô nháp mang tên giả) để trống, chỉ có chữ gợi ý "Tên đầy đủ". Ô Toà có giá trị "S5.03", ô Tầng có "18", Nhiều căn chọn "Không". Thanh bên chỉ ghi "tài khoản thử / Vận hành", không có email.

    E13-step2 (/ops/labels, cuộn xuống): thẻ bài #1 "Hội S75 Ba", chữ bài "Cho thuê căn đăng lại từ S74 hôm qua". Bảng "Trường hợp theo nhóm" liệt kê Hội S77 Bốn (1/3), Hội S78 Năm và hai dòng Hội S95 Kép (hai nhóm trùng tên sau khi che, dữ liệu thử cố ý dựng). Bên dưới là bảng Đồng thuận, mọi dòng "chưa đủ cặp". Phần đầu ảnh có tiêu đề thẻ dính đè lên biểu mẫu do cuộn trang. Không thấy tên giả hay email.

    E13-step3 (lượt hai, bài đã lưu): bộ chọn nhóm "Hội S77 Bốn". Bài gốc #2 "Hội S80 Sáu", chữ "Căn góc đăng trên S79 tuần này". Bảng "So với máy" hiện Dự án "khu S85", Toà "toà S82" ở cả hai cột, Tầng "tầng 7" so với "tầng S83 5". Thẻ nhóm ghi "Nhóm của S81 phía đông". Không thấy tên giả hay email.
  network_observed: n-a (driver)

- eval: E14
  run_id: 20261226073710
  exit_code: 0
  baseline: n-a
  verifier: config:executors.design.ui_check
  verified_at: 2026-12-26T07:37:10Z
  screenshot: evidence/E14-step1.png
  observed: |
    Bản chụp: sha 9559036cd8bb00f2915cd813236968daf5529515 (bằng git rev-parse HEAD), cay_sach=true, pid 32453, url http://localhost:51573, vai ops, khổ 1440 sáng, chụp lúc 2026-12-26T07:31:27Z.
    E14-step1.png (/ops/data-flow, mục 'Dòng chảy dữ liệu' đang chọn ở thanh bên): vùng nội dung chỉ có một khối lỗi đỏ nhạt 'Không tải được dòng chảy dữ liệu', câu 'Thử lại sau giây lát; nếu vẫn lỗi, báo cho đội vận hành kèm mã bên dưới.', 'Mã lỗi: 3988841006', nút 'Thử lại' bên phải. Không có chữ bài, bảng, tên nhóm hay tên giả; ô tài khoản ghi 'tài khoản thử', không có email.
    E14-step2.png (/ops/labels, mục 'Gắn nhãn' đang chọn): một khối lỗi 'Không tải được tin để gắn nhãn', cùng câu hướng dẫn, 'Mã lỗi: 2827544381', nút 'Thử lại'. Không có chữ bài, ô nháp, tên nhóm hay tên giả; không có email. Cả hai khớp Expected.
  network_observed: n-a (driver)

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-che-ten-nguon-trong-chu-bai-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-12-26T07:37:10Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-che-ten-nguon-trong-chu-bai-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-12-26T07:37:10Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-che-ten-nguon-trong-chu-bai-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 0
  verified_at: 2026-12-26T07:37:10Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-che-ten-nguon-trong-chu-bai-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2026-12-26T07:37:10Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-che-ten-nguon-trong-chu-bai-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-12-26T07:37:10Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-che-ten-nguon-trong-chu-bai-SUITE-test_that-r1
  exit_code: 0
  verified_at: 2026-12-26T07:37:10Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-che-ten-nguon-trong-chu-bai-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-26T07:37:10Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-che-ten-nguon-trong-chu-bai-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-26T07:37:10Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-che-ten-nguon-trong-chu-bai-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r1
  exit_code: 0
  verified_at: 2026-12-26T07:37:10Z

## Known limits

- Các hạn chế đã khai ở mục «Known limits» của hợp đồng vẫn còn nguyên (viết sai chính tả hay tên trong ảnh không nhận ra; từ thường trùng tên nguồn bị đổi thành mã; người gắn chép được mã S0x vào nhãn; hai cách viết cùng nguồn hiện là khớp; thiếu bảng sổ tên thì toà và đường trống).
- E10: script chụp thay chữ chứa địa chỉ tài khoản thử trước khi chụp, nên ảnh không chứng minh giao diện tự ẩn email đăng nhập.

## Ngoài hợp đồng

- Năm mục ngoài hợp đồng chờ người quyết ở Cổng Bằng chứng, chi tiết ở review-findings.md. Đáng xem trước: finding về tinKe và doiChieu bỏ qua client được truyền vào, làm hai ca của bộ test khu-trung-anh (lệnh không DB) đỏ ở HEAD theo số đo của người soát.

## Analyst

Eval không phân biệt (xanh cả trên cây đang chấm lẫn baseline):

- E11 (sàn thiết kế): xanh cả hai phía. Đây là chốt chặn hồi quy có chủ ý cho vế «không thêm màu viết tay» của AC-9, không chứng minh hành vi che tên.

Baseline khong do

- bash _acceptance/che-ten-nguon-trong-chu-bai/rang/luong.sh: bo qua baseline: tep _acceptance/che-ten-nguon-trong-chu-bai/rang/luong.sh co o cay dang kiem nhung chua co o merge-base 1f98ef2bb8aa506a2356f2871dea171237f6592d — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/che-ten-nguon-trong-chu-bai/rang/test-app.sh AC-2: bo qua baseline: tep _acceptance/che-ten-nguon-trong-chu-bai/rang/test-app.sh co o cay dang kiem nhung chua co o merge-base 1f98ef2bb8aa506a2356f2871dea171237f6592d — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/che-ten-nguon-trong-chu-bai/rang/test-app.sh AC-3: bo qua baseline: tep _acceptance/che-ten-nguon-trong-chu-bai/rang/test-app.sh co o cay dang kiem nhung chua co o merge-base 1f98ef2bb8aa506a2356f2871dea171237f6592d — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/che-ten-nguon-trong-chu-bai/rang/test-app.sh AC-4: bo qua baseline: tep _acceptance/che-ten-nguon-trong-chu-bai/rang/test-app.sh co o cay dang kiem nhung chua co o merge-base 1f98ef2bb8aa506a2356f2871dea171237f6592d — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/che-ten-nguon-trong-chu-bai/rang/test-app.sh AC-5: bo qua baseline: tep _acceptance/che-ten-nguon-trong-chu-bai/rang/test-app.sh co o cay dang kiem nhung chua co o merge-base 1f98ef2bb8aa506a2356f2871dea171237f6592d — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/che-ten-nguon-trong-chu-bai/rang/test-app.sh AC-6: bo qua baseline: tep _acceptance/che-ten-nguon-trong-chu-bai/rang/test-app.sh co o cay dang kiem nhung chua co o merge-base 1f98ef2bb8aa506a2356f2871dea171237f6592d — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/che-ten-nguon-trong-chu-bai/rang/test-app.sh AC-7: bo qua baseline: tep _acceptance/che-ten-nguon-trong-chu-bai/rang/test-app.sh co o cay dang kiem nhung chua co o merge-base 1f98ef2bb8aa506a2356f2871dea171237f6592d — eval moi, chay tren code cu khong phan biet gi

Giới hạn của bằng chứng ghi ở trên:

- Đuôi đầu ra máy giữ lại của các lệnh script và test chỉ có dấu máy chạy và trạng thái kết thúc, không có các dòng «ĐẠT» mà E1, E2, E3, E12 mô tả; đuôi của lệnh suite cũng không cho thấy bộ nào chạy trọn hay được bỏ qua do không đổi.
- Giờ verified_at lấy từ mã lượt chấm giao diện (20261226073710), không phải giờ riêng của từng lệnh.

## Variance

none — không eval nào chạy nhiều lần, không có kết quả lẫn lộn.

## Iterations

Round 1: mọi eval đạt, không lệnh suite nào đỏ.
