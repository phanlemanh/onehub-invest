---
schema_version: 2
feature_slug: kiem-sau-dang-nhap-s03
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 26858eb79551c72a3637b13af1da1db139d33c0b
human_signoff:
---

# Evidence Report: kiem-sau-dang-nhap-s03

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | test | PASS |
| E6 | AC-6 | test | PASS |
| E7 | AC-7 | test | PASS |
| E8 | AC-8 | test | PASS |
| E9 | AC-9 | test | PASS |
| E10 | AC-7 | ui-check | PASS |
| E11 | AC-8 | test | PASS |

## Evidence

E1 tới E9 dùng chung một lệnh: `cd app && bash ../db/db-thu.sh oneinvest_suite_vh6 --chay-trong node --import tsx --test --test-concurrency=1 tests/kiem-sau-dang-nhap.test.tsx`.

- eval: E1
  run_id: minted-kiem-sau-dang-nhap-s03-E1-r2
  exit_code: 0
  baseline: n-a
  verifier: không có nguồn
  verified_at: 2027-01-02T03:32:44Z
  output: |
    may-phu-xuat-xu: M5 phu

    __EXIT=0

- eval: E2
  run_id: minted-kiem-sau-dang-nhap-s03-E2-r2
  exit_code: 0
  baseline: n-a
  verifier: không có nguồn
  verified_at: 2027-01-02T03:32:44Z
  output: |
    may-phu-xuat-xu: M5 phu

    __EXIT=0

- eval: E3
  run_id: minted-kiem-sau-dang-nhap-s03-E3-r2
  exit_code: 0
  baseline: n-a
  verifier: không có nguồn
  verified_at: 2027-01-02T03:32:44Z
  output: |
    may-phu-xuat-xu: M5 phu

    __EXIT=0

- eval: E4
  run_id: minted-kiem-sau-dang-nhap-s03-E4-r2
  exit_code: 0
  baseline: n-a
  verifier: không có nguồn
  verified_at: 2027-01-02T03:32:44Z
  output: |
    may-phu-xuat-xu: M5 phu

    __EXIT=0

- eval: E5
  run_id: minted-kiem-sau-dang-nhap-s03-E5-r2
  exit_code: 0
  baseline: n-a
  verifier: không có nguồn
  verified_at: 2027-01-02T03:32:44Z
  output: |
    may-phu-xuat-xu: M5 phu

    __EXIT=0

- eval: E6
  run_id: minted-kiem-sau-dang-nhap-s03-E6-r2
  exit_code: 0
  baseline: n-a
  verifier: không có nguồn
  verified_at: 2027-01-02T03:32:44Z
  output: |
    may-phu-xuat-xu: M5 phu

    __EXIT=0

- eval: E7
  run_id: minted-kiem-sau-dang-nhap-s03-E7-r2
  exit_code: 0
  baseline: n-a
  verifier: không có nguồn
  verified_at: 2027-01-02T03:32:44Z
  output: |
    may-phu-xuat-xu: M5 phu

    __EXIT=0

- eval: E8
  run_id: minted-kiem-sau-dang-nhap-s03-E8-r2
  exit_code: 0
  baseline: n-a
  verifier: không có nguồn
  verified_at: 2027-01-02T03:32:44Z
  output: |
    may-phu-xuat-xu: M5 phu

    __EXIT=0

- eval: E9
  run_id: minted-kiem-sau-dang-nhap-s03-E9-r2
  exit_code: 0
  baseline: n-a
  verifier: không có nguồn
  verified_at: 2027-01-02T03:32:44Z
  output: |
    may-phu-xuat-xu: M5 phu

    __EXIT=0

E11 chạy lệnh: `cd app && bash ../db/db-thu.sh oneinvest_suite_vh6c --chay-trong node --import tsx --test --test-concurrency=1 tests/login-kiem-id.test.tsx tests/go-tai-khoan-kiem-id.test.tsx tests/go-tai-khoan-kiem-cfg.test.tsx tests/nhom-moi-requiremention.test.tsx tests/quyen-bon-vai.test.tsx`.

- eval: E11
  run_id: minted-kiem-sau-dang-nhap-s03-E11-r2
  exit_code: 0
  baseline: red
  verifier: không có nguồn
  verified_at: 2027-01-02T03:32:44Z
  output: |
    may-phu-xuat-xu: M5 phu

    __EXIT=0

- eval: E10
  run_id: 20270102033244
  exit_code: 0
  baseline: n-a
  verifier: config:executors.design.ui_check
  verified_at: 2027-01-02T03:32:44Z
  screenshot: evidence/E10-step1.png
  observed: |
    Đã mở bằng Read cả 7 frame và đối chiếu với bản mẫu may-cho, may-doi, may-co, may-hang, may-qua-toi, dt-qua.
    - E10-step1-xin: hộp «Đăng nhập tk-mau», nhãn «Đang xin mã QR», khung chờ xám, nút Huỷ đăng nhập và Xong. Hàng tk-mau cũng ghi «Đang xin mã QR».
    - E10-step1: 1280 px sáng, có dòng hướng dẫn quét và hạn 100 giây, mã QR giả, nhãn «Đang chờ quét», nút Huỷ đăng nhập, Mã QR mới, Xong. Khớp may-cho.
    - E10-step2: nhãn tím «Chờ bài đầu tiên», khối «Đã đăng nhập lúc 10:33», nhắc mốc 10:43, nút Xong. Hàng tk-mau mang cùng nhãn. Khớp may-doi.
    - E10-step3: nhãn xanh «Bài mới đầu tiên lúc 10:33», khối «S03 đã chảy lại» với giờ đăng nhập và giờ bài đầu, hàng tk-mau mang cùng nhãn. Khớp may-co.
    - E10-step4: hộp đã đóng, trang đã tải lại, hàng đang xem là default (không phải tk-mau). tk-mau vẫn ghi «Bài mới đầu tiên lúc 10:33» và có nút «Chi tiết». Tên nguồn thật đã che.
    - E10-step5: 375 px nền tối, hộp tk-phu, nhãn vàng «Chưa có bài sau 10 phút», «Đã đăng nhập lúc 10:33 nhưng chưa có bài», ba việc đọc rõ (Xem nhóm; Thu thập; sổ tay «Kênh S03 đứt» bước 5), nút Xong và Xem nhóm. Không cắt chữ.
    - E10-step5-hang: 375 px tối, tk-mau giữ nhãn xanh, tk-phu mang nhãn vàng quá hạn, các nút xuống dòng gọn, trang không cuộn ngang (thanh cuộn trong bảng danh mục là của riêng bảng).
    Khác bản mẫu, không coi là hỏng: thêm nút «Chi tiết» ở hàng (đã ghi ở decisions.jsonl d-11); «runbook» đổi thành «sổ tay» (d-15, contract ghi rõ); hộp có nút X đóng; ở 375 px hai nút chân hộp xếp dọc (Xong trên, Xem nhóm dưới) trong khi dt-qua đặt ngang, nên thứ tự Tab đi Xem nhóm trước Xong, ngược thứ tự nhìn.
  network_observed: n-a (driver)
  output: |
    Log máy chủ dev: không có dòng trạng thái lỗi, không có dòng error/warn. Driver ego-browser không đọc mạng hay console phía trình duyệt.
    Dọn: đã dừng đúng tiến trình đã mở; cổng 3471 trống, container đã gỡ, thư mục tạm đã xoá. git status chỉ còn s4-args.json có từ trước.
    Frame trong _acceptance/kiem-sau-dang-nhap-s03/evidence/: E10-step1-xin.png, E10-step1.png, E10-step2.png, E10-step3.png, E10-step4.png, E10-step5.png, E10-step5-hang.png

### Lệnh suite (hồi quy)

Đuôi đầu ra của các lệnh dưới đây chỉ ghi máy chạy và trạng thái đạt, không cho biết bước `suite-neu-doi` đã chạy suite hay bỏ qua vì không đổi.

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-kiem-sau-dang-nhap-s03-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r2
  exit_code: 0
  verified_at: 2027-01-02T03:32:44Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-kiem-sau-dang-nhap-s03-SUITE-lint-r2
  exit_code: 0
  verified_at: 2027-01-02T03:32:44Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-kiem-sau-dang-nhap-s03-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r2
  exit_code: 0
  verified_at: 2027-01-02T03:32:44Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-kiem-sau-dang-nhap-s03-SUITE-test_a-r2
  exit_code: 0
  verified_at: 2027-01-02T03:32:44Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-kiem-sau-dang-nhap-s03-SUITE-test_b-r2
  exit_code: 0
  verified_at: 2027-01-02T03:32:44Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: r2-l8-1-20270102033244
  exit_code: 0
  verified_at: 2027-01-02T03:32:44Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-kiem-sau-dang-nhap-s03-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2027-01-02T03:32:44Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-kiem-sau-dang-nhap-s03-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2027-01-02T03:32:44Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-kiem-sau-dang-nhap-s03-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r2
  exit_code: 0
  verified_at: 2027-01-02T03:32:44Z

## Known limits

- Chưa kiểm được khi chưa quét QR thật (contract, Notes): lệnh đăng nhập thật kết thúc thành công sau khi quét; kênh tự chạy lại rồi giờ bài thật hiện trên trang. Lần quét kế tiếp kiểm bù bằng cách so giờ trên trang với dòng bài đầu trong nhật ký.
- Ca nhiều tài khoản chỉ thử bằng dữ liệu giả.
- Gỡ một tài khoản khi lệnh đăng nhập của nó còn chạy thì trang không dừng lệnh ấy; ai quét mã trong lúc đó thì một phiên không dùng tới nằm lại trên máy thu tới lần đăng xuất kế (d-19, chưa thử với tài khoản thật).
- Ba hành vi đã sửa nhưng hợp đồng không nêu đích danh, cần người ký thấy (d-18): hộp đóng khi tab khác huỷ; huỷ về muộn không xoá lượt mới; gỡ tài khoản thì quên giờ bài của phiên cũ.
- Phần mô tả của E10 không ghi số đo cho hai vế «đổi nhãn trong 10 giây» và «mọi nút tới được bằng phím».

## Ngoài hợp đồng

- Năm mục ngoài phạm vi đã duyệt, chờ người quyết ở Cổng Bằng chứng; chi tiết ở review-findings.md.
- Huỷ lần hai khi lượt xin mã mới còn trong hàng đợi: trang báo đã huỷ nhưng lượt mới vẫn chạy.
- Bốn mục còn lại là độ chặt của phép kiểm (ca 6j, ba kiểu hỏng của E6, phép quét chữ «Đã kết nối», các khuôn nhật ký của hook).

## Analyst

none — moi eval feature deu red tren baseline (co phan biet)

Đọc dòng trên theo nghĩa: không eval nào đạt trên cả hai phía. E1 tới E10 mang baseline n-a, tức là không đo trên code cũ, nên tính phân biệt của chúng không được chứng minh bằng A/B. E10 không có lý do n-a ghi kèm. E11 mang baseline red dù là năm bộ kiểm hồi quy đã ký; kết quả máy không ghi nguyên nhân, nên không dùng dấu red ấy làm bằng chứng phân biệt của tính năng.

Baseline khong do:

- cd app && bash ../db/db-thu.sh oneinvest_suite_vh6 --chay-trong node --import tsx --test --test-concurrency=1 tests/kiem-sau-dang-nhap.test.tsx: bo qua baseline: tep app/tests/kiem-sau-dang-nhap.test.tsx co o cay dang kiem nhung chua co o merge-base 61a7f9a6fda89c7c6ed0514d0fcd42824a34b2c4 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: dừng giữa chừng sau 15 phút, không có kết luận (chữ «runbook» chắc chắn làm CI đỏ); sửa cùng lúc chín mục bốn lượt soát đã nêu (d-16). Tính là một vòng trên trần 3 (d-17).
Round 2: E1 tới E11 đạt, các lệnh suite đạt.
