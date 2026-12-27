---
schema_version: 2
feature_slug: che-ten-nguon-trong-chu-bai
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 082728ab38e526e2bb4abbb143d1440e998714db
human_signoff: Mạnh 2026-12-27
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
| E11 | AC-9 | script | PASS (mang từ vòng 1) |
| E12 | AC-4 | script | PASS |
| E13 | AC-3 | ui-check | PASS |
| E14 | AC-7 | ui-check | PASS |

## Evidence

- eval: E1
  run_id: minted-che-ten-nguon-trong-chu-bai-E1-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/che-ten-nguon-trong-chu-bai/rang/luong.sh
  verified_at: 2026-12-26T10:26:50Z
  output: |
    may-phu-xuat-xu: M5 phu

    __EXIT=0

- eval: E2
  run_id: minted-che-ten-nguon-trong-chu-bai-E2-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/che-ten-nguon-trong-chu-bai/rang/luong.sh
  verified_at: 2026-12-26T10:26:50Z
  output: |
    may-phu-xuat-xu: M5 phu

    __EXIT=0

- eval: E3
  run_id: minted-che-ten-nguon-trong-chu-bai-E3-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/che-ten-nguon-trong-chu-bai/rang/luong.sh
  verified_at: 2026-12-26T10:26:50Z
  output: |
    may-phu-xuat-xu: M5 phu

    __EXIT=0

- eval: E4
  run_id: minted-che-ten-nguon-trong-chu-bai-E4-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/che-ten-nguon-trong-chu-bai/rang/test-app.sh
  verified_at: 2026-12-26T10:26:50Z
  output: |
    may-phu-xuat-xu: M5 phu

    __EXIT=0

- eval: E5
  run_id: minted-che-ten-nguon-trong-chu-bai-E5-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/che-ten-nguon-trong-chu-bai/rang/test-app.sh
  verified_at: 2026-12-26T10:26:50Z
  output: |
    may-phu-xuat-xu: M5 phu

    __EXIT=0

- eval: E6
  run_id: minted-che-ten-nguon-trong-chu-bai-E6-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/che-ten-nguon-trong-chu-bai/rang/test-app.sh
  verified_at: 2026-12-26T10:26:50Z
  output: |
    may-phu-xuat-xu: M5 phu

    __EXIT=0

- eval: E7
  run_id: minted-che-ten-nguon-trong-chu-bai-E7-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/che-ten-nguon-trong-chu-bai/rang/test-app.sh
  verified_at: 2026-12-26T10:26:50Z
  output: |
    may-phu-xuat-xu: M5 phu

    __EXIT=0

- eval: E8
  run_id: minted-che-ten-nguon-trong-chu-bai-E8-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/che-ten-nguon-trong-chu-bai/rang/test-app.sh
  verified_at: 2026-12-26T10:26:50Z
  output: |
    may-phu-xuat-xu: M5 phu

    __EXIT=0

- eval: E9
  run_id: minted-che-ten-nguon-trong-chu-bai-E9-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/che-ten-nguon-trong-chu-bai/rang/test-app.sh
  verified_at: 2026-12-26T10:26:50Z
  output: |
    may-phu-xuat-xu: M5 phu

    __EXIT=0

- eval: E10
  run_id: 20261226102650
  exit_code: 0
  baseline: n-a
  verifier: config:executors.design.ui_check
  verified_at: 2026-12-26T10:26:50Z
  screenshot: evidence/E10-step1.png
  observed: |
    Ảnh do luong.sh --chup chụp. Theo ban-chay.json: sha 082728ab38e526e2bb4abbb143d1440e998714db (bằng git rev-parse HEAD), cay_sach true, pid 67898, url http://localhost:55078, vai ops, khổ 1440 sáng, chụp lúc 2026-12-26T10:26:13Z.
    E10-step1 (/ops/data-flow, khay hồ sơ tin «Bán · 2,3 tỷ · 51 m²»): mục Bài gốc hiện «Nhóm Hội S72 Một» và câu «Bán căn góc xem ở S71 giá tốt». Mã nằm liền trong câu, câu đọc được, khay không vỡ. Phía sau bị làm mờ, góc dưới trái ghi «tài khoản thử».
    E10-step2 (/ops/data-flow, bảng Chất lượng từng chặng, chế độ Theo nhóm thu): các dòng Hội S73 Hai, Hội S95 Kép (hai dòng), Hội S75 Ba, Hội S78 Năm, Hội S80 Sáu, Hội S77 Bốn, Hội S72 Một, Hội S94 Bảy, dòng phụ «Nhóm thu S03 · Cộng đồng». Bảng cuộn ngang, cột cuối «Định vị (cấp...» bị khuất theo thanh cuộn, không vỡ khung. Tài khoản hiện «tài khoản thử».
    E10-step3 (/ops/deals, khay căn «Căn hộ · 51 m² · 2PN · Phường Thử»): Nhóm «Hội S72 Một», Toà «Toà S88 Đông», Tầng «Tầng S89 9», Đường «Đường S90 Nam», Khu vực theo tin «Khu S91 Tây». Danh sách mờ phía sau còn nhận ra dạng «Toà S.. · Phường Thử». Khung không vỡ.
    E10-step4 (/ops/collections, bảng Nhóm S03 · Cộng đồng): Hội S73 Hai, S95 Kép (hai dòng), S78 Năm, S94 Bảy, S72 Một, S77 Bốn, S80 Sáu, S75 Ba, mã liền trong tên, bảng nguyên vẹn. Tài khoản hiện «tài khoản thử».
    Không ảnh nào có tên giả (Zorvabai, Quixonhom, Plimtabang, Yelkatoa, Bruvotang, Cindoduong, Eskarikhu, Wuldathu, Kepaloxa, Kepabixo...) hay địa chỉ email. Lưu ý: script chụp (luong.mjs) thay chữ chứa @local.test bằng «tài khoản thử» trong DOM trước khi chụp, nên việc không có email trên ảnh là do bước che của bộ chụp, không phải bằng chứng về sản phẩm.
  network_observed: n-a (driver)

- eval: E11
  run_id: minted-che-ten-nguon-trong-chu-bai-E11-r1
  exit_code: 0
  verifier: config:executors.design.floor
  verified_at: 2026-12-26T07:37:10Z
  carried_from_round: 1
  output: |
    carry-forward tu round 1 — delta khong cham paths cua eval
    __EXIT=0

- eval: E12
  run_id: minted-che-ten-nguon-trong-chu-bai-E12-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/che-ten-nguon-trong-chu-bai/rang/luong.sh
  verified_at: 2026-12-26T10:26:50Z
  output: |
    may-phu-xuat-xu: M5 phu

    __EXIT=0

- eval: E13
  run_id: 20261226102650
  exit_code: 0
  baseline: n-a
  verifier: config:executors.design.ui_check
  verified_at: 2026-12-26T10:26:50Z
  screenshot: evidence/E13-step1.png
  observed: |
    Bản chạy (ban-chay.json): sha=082728ab38e526e2bb4abbb143d1440e998714db (bằng git rev-parse HEAD), cay_sach=true, pid=67898, url=http://localhost:55078, vai ops, khổ 1440 sáng, lúc 2026-12-26T10:26:13.766Z.
    E13-step1.png (/ops/labels, bài nháp #7): đầu thẻ ghi "S03 · Hội S73 Hai", nhãn "Nháp máy · e1", chữ bài "Bán căn Khu S76 toà S5.03 tầng 18". Tên nhóm và tên giả trong chữ bài đã thành mã S0x. Biểu mẫu: ô Dự án (nháp mang tên giả) để trống, chỉ có chữ gợi ý "Tên đầy đủ"; ô Toà có giá trị S5.03, ô Tầng có 18, Nhiều căn chọn "Không"; các ô còn lại là "Không suy ra được" đã tích. Chân thẻ "Đã điền 23/24". Thanh bên chỉ ghi "tài khoản thử / Vận hành", không có email.
    E13-step2.png (bảng "Trường hợp theo nhóm"): các dòng Hội S77 Bốn (1/3), Hội S78 Năm, Hội S95 Kép, Hội S95 Kép. Phía trên là thẻ bài #1 "Hội S75 Ba" với chữ bài "Cho thuê căn đăng lại từ S74 hôm qua". Phía dưới là bảng đồng thuận toàn số 0. Không có tên giả hay email.
    E13-step3.png (lượt hai, bài #2): "S03 · Hội S80 Sáu", chữ bài "Căn góc đăng trên S79 tuần này"; bảng "So với máy" có Dự án "khu S85", Toà "toà S82" ở cả hai cột, Tầng "tầng 7" so với "tầng S83 5"; Thẻ nhóm "Nhóm của S81 phía đông"; ô chọn nhóm "Hội S77 Bốn". Không có tên giả hay email. Dòng người bán nằm dưới mép ảnh nên không thấy trong khung này.
  network_observed: n-a (driver)

- eval: E14
  run_id: minted-che-ten-nguon-trong-chu-bai-E14-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.design.ui_check
  verified_at: 2026-12-26T10:26:50Z
  screenshot: evidence/E14-step1.png
  observed: |
    Đã mở bằng Read cả hai frame.
    E14-step1.png (/ops/data-flow, khung Vận hành, sáng, rộng 1440 px, mục "Dòng chảy dữ liệu" đang chọn, người dùng "tài khoản thử / Vận hành"): vùng nội dung chỉ có một khối lỗi "Không tải được dòng chảy dữ liệu", câu "Thử lại sau giây lát; nếu vẫn lỗi, báo cho đội vận hành kèm mã bên dưới.", "Mã lỗi: 1401036550" và nút "Thử lại" bên phải. Phần còn lại trống. Không có chữ bài, không có tên nguồn hay tên giả.
    E14-step2.png (/ops/labels, mục "Gắn nhãn" đang chọn): vùng nội dung chỉ có khối lỗi "Không tải được tin để gắn nhãn", cùng câu hướng dẫn, "Mã lỗi: 1093227596", nút "Thử lại". Không có chữ bài, không có tên giả.
    Bản chạy (ban-chay.json): sha=082728ab38e526e2bb4abbb143d1440e998714db, pid=67898, url=http://localhost:55078, vai ops, khổ "1440 sáng", cay_sach=true, lúc 2026-12-26T10:26:13.766Z. Cả hai ảnh khớp Expected.
  network_observed: n-a (driver)

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-che-ten-nguon-trong-chu-bai-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r2
  exit_code: 0
  verified_at: 2026-12-26T10:26:50Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-che-ten-nguon-trong-chu-bai-SUITE-lint-r2
  exit_code: 0
  verified_at: 2026-12-26T10:26:50Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-che-ten-nguon-trong-chu-bai-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r2
  exit_code: 0
  verified_at: 2026-12-26T10:26:50Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-che-ten-nguon-trong-chu-bai-SUITE-test_a-r2
  exit_code: 0
  verified_at: 2026-12-26T10:26:50Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-che-ten-nguon-trong-chu-bai-SUITE-test_b-r2
  exit_code: 0
  verified_at: 2026-12-26T10:26:50Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-che-ten-nguon-trong-chu-bai-SUITE-test_that-r2
  exit_code: 0
  verified_at: 2026-12-26T10:26:50Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-che-ten-nguon-trong-chu-bai-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2026-12-26T10:26:50Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-che-ten-nguon-trong-chu-bai-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2026-12-26T10:26:50Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-che-ten-nguon-trong-chu-bai-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r2
  exit_code: 0
  verified_at: 2026-12-26T10:26:50Z

## Known limits

- Các hạn chế đã khai ở mục «Known limits» của hợp đồng vẫn còn nguyên (viết sai chính tả hay tên trong ảnh không nhận ra; từ thường trùng tên nguồn bị đổi thành mã; người gắn chép được mã S0x vào nhãn; hai cách viết cùng nguồn hiện là khớp; thiếu bảng sổ tên thì toà và đường trống).
- E10: script chụp thay chữ chứa địa chỉ tài khoản thử trước khi chụp, nên ảnh không chứng minh giao diện tự ẩn email đăng nhập.

## Ngoài hợp đồng

- Ba mục mới của vòng 2 (đều mức thấp: sổ giới hạn chưa chuyển trạng thái ba hàng đã sửa; phép đo AC-7 ở Căn giá tốt thiếu đối chứng còn dòng; bài tự kiểm của công cụ đo không thử đối chứng nhóm kép) chờ người quyết ở Cổng Bằng chứng, chi tiết ở review-findings.md.
- Năm mục mang từ vòng 1 không được chấm lại ở vòng này. Một số trong đó được commit 082728ab3 nhắm tới; đối chiếu trước khi coi là còn mở.

## Analyst

none — moi eval feature deu red tren baseline (co phan biet)

Đọc dòng trên theo nghĩa hẹp: vòng này không eval nào được đo là xanh cả hai phía, nhưng các eval mới cũng không được chạy trên code cũ (baseline n-a, lý do bên dưới), nên chưa có số đo nào cho thấy chúng đỏ ở đó. E11 (mang từ vòng 1) khi ấy xanh cả hai phía; đó là chốt chặn hồi quy có chủ ý cho vế «không thêm màu viết tay» của AC-9.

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
- Giờ verified_at của các mục chạy ở vòng 2 lấy từ mã lượt chấm giao diện (20261226102650), không phải giờ riêng của từng lệnh.
- E13: lượt chấm trả đường dẫn ảnh ở thư mục tạm .acceptance-runs; báo cáo trỏ tới bản chép cùng tên trong evidence/ của hồ sơ.

## Variance

none — không eval nào chạy nhiều lần, không có kết quả lẫn lộn.

## Iterations

Round 1: mọi eval đạt tại 9559036cd, không lệnh suite nào đỏ; sau đó có commit sửa mã và siết hai phép đo (082728ab3).
Round 2: mọi eval đạt tại 082728ab3, E11 mang từ vòng 1; không lệnh suite nào đỏ.
