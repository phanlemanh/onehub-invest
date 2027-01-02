---
schema_version: 2
feature_slug: bieu-do-vong-phut
verdict: REJECT
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 6b39a0b1c9a232260b8e84484226d71e265e1fc1
human_signoff:
---

# Evidence Report: bieu-do-vong-phut

Mọi eval E1 đến E11 đều đạt. Lượt này vẫn là REJECT: lệnh suite `app_ui` (`cd app && npm test`), không gắn eval nào, chạy không đạt (xem mục «Lệnh suite (hồi quy)»).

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
| E9 | AC-9 | ui-check | PASS |
| E10 | AC-10 | script | PASS |
| E11 | AC-11 | test | PASS |

## Evidence

- eval: E1
  run_id: minted-bieu-do-vong-phut-E1-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bieu-do-vong-phut/rang/chay.sh
  verified_at: 2027-01-02T16:37:53Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

    __EXIT=0

- eval: E2
  run_id: minted-bieu-do-vong-phut-E2-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bieu-do-vong-phut/rang/chay.sh
  verified_at: 2027-01-02T16:37:53Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

    __EXIT=0

- eval: E3
  run_id: minted-bieu-do-vong-phut-E3-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bieu-do-vong-phut/rang/chay.sh
  verified_at: 2027-01-02T16:37:53Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

    __EXIT=0

- eval: E4
  run_id: minted-bieu-do-vong-phut-E4-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bieu-do-vong-phut/rang/chay.sh
  verified_at: 2027-01-02T16:37:53Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

    __EXIT=0

- eval: E5
  run_id: minted-bieu-do-vong-phut-E5-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bieu-do-vong-phut/rang/chay.sh
  verified_at: 2027-01-02T16:37:53Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

    __EXIT=0

- eval: E6
  run_id: minted-bieu-do-vong-phut-E6-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bieu-do-vong-phut/rang/chay.sh
  verified_at: 2027-01-02T16:37:53Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

    __EXIT=0

- eval: E7
  run_id: minted-bieu-do-vong-phut-E7-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bieu-do-vong-phut/rang/chay.sh
  verified_at: 2027-01-02T16:37:53Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

    __EXIT=0

- eval: E8
  run_id: minted-bieu-do-vong-phut-E8-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bieu-do-vong-phut/rang/chay.sh
  verified_at: 2027-01-02T16:37:53Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

    __EXIT=0

- eval: E9
  run_id: 20270102163753
  exit_code: 0
  baseline: n-a
  verifier: config:executors.design.ui_check
  verified_at: 2027-01-02T16:37:53Z
  screenshot: evidence/E9-step1-1280-sang.png
  observed: |
    step1 1280 sáng: hai ô "Một nửa" và "90%" cạnh nhau, đọc được (đủ ảnh 9 và 26 phút, chữ hiện 17 và 52 phút), 30 ngày đang chọn; có dải xám "đứt"/"thiếu bài", dấu ✕ đỏ, vạch đích nét đứt 10′/30′, vạch công tắc chấm dọc có nhãn, tam giác "chưa tới", dải tin muộn với ô từ 10% tô đậm, chú giải.
    step1 1280 tối: cùng nội dung trên nền tối, chữ và đường đủ tương phản khi nhìn.
    step1 375 sáng và 375 tối: hai ô xếp dọc, ba nhãn công tắc xếp tầng, đọc được, không tràn ngang; dải tin muộn 5 cột; chú giải xuống dòng gọn. Bảng "Tin mới nhất" bên dưới cuộn trong khung riêng, trang không cuộn ngang.
    step1 chưa-ảnh 1280 và 375: tiêu đề thêm "tới lúc hiện chữ", đủ ảnh hiện "—  chưa đo", chỉ vẽ đường chữ hiện, ô "tin không có ảnh dùng được: chưa đo", chú giải "đủ ảnh: chưa đo".
    step2 (tối, 14 ngày): hình đổi sang trục 20/12 đến 01/01, dải 19/12 đến 01/01.
    step3 (30 ngày): trục 08/12 đến 01/01, dải 03/12 đến 01/01.
    step4 (60 ngày): trục 17/11 đến 01/01, dải từ 03/11; đường dày đặc nhưng đọc được.
    step5: svg ô trái có khung viền tiêu điểm, hộp chú "Ngày đăng 01/01", 9 và 17 phút, 89 tin lên kịp, tạm tính.
    step6: "Ngày đăng 31/12", 10 và 20 phút, đạt đích 10 phút.
    step7: "Ngày đăng 30/12", 11 và 12 phút, chưa đạt đích, ghi đổi công tắc.
    step8: "Ngày đăng 29/12", đủ ảnh chưa đo, chữ hiện 8 phút, 46 lên muộn (43%).
    step9 bỏ màu: đường đủ ảnh dày đậm, chữ hiện mảnh nhạt; ✕, nét đứt, dải xám, ô đậm, vạch chấm dọc vẫn phân biệt được.
    Zoom nhãn: 1280 30 và 60 ngày thấy nhãn "đứt/thiếu bài" tách khỏi nhãn công tắc; 375 14 và 30 ngày ba dòng nhãn đọc được, vạch dọc ngắt quanh chữ.
  network_observed: no-app-traffic
  output: |
    6. Bỏ màu (giả lập achromatopsia): dấu ✕, nét đứt đích, dải xám, ô muộn đậm, vạch công tắc chấm dọc, đường đủ ảnh dày và chữ hiện mảnh đều phân biệt được -> PASS.
    Network (E9-network.txt): không thấy fetch/XHR nào (bấm là đổi phía client); tài liệu, script, CSS, font trên localhost:3471 đều tải được; 0 request lỗi, 0 console error/warning. Origin 3471 khác config dev_server.url (3456) nên ghi no-app-traffic.
    Frame: E9-step1-{1280-sang,1280-toi,375-sang,375-toi,chua-anh-1280,chua-anh-375}.png, E9-step2-14ngay, E9-step3-30ngay, E9-step4-60ngay, E9-step5-focus, E9-step6-left1, E9-step7-left2, E9-step8-left3, E9-step9-bo-mau, E9-zoom-nhan-{1280-30ngay,1280-60ngay,375-14ngay,375-30ngay} (.png), cùng thư mục với screenshotPath.

- eval: E10
  run_id: minted-bieu-do-vong-phut-E10-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bieu-do-vong-phut/rang/chay.sh
  verified_at: 2027-01-02T16:37:53Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

    __EXIT=0

- eval: E11
  run_id: minted-bieu-do-vong-phut-E11-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bieu-do-vong-phut/rang/chay.sh
  verified_at: 2027-01-02T16:37:53Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

    __EXIT=0

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-bieu-do-vong-phut-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r2
  exit_code: 0
  verified_at: 2027-01-02T16:37:53Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-bieu-do-vong-phut-SUITE-lint-r2
  exit_code: 0
  verified_at: 2027-01-02T16:37:53Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-bieu-do-vong-phut-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r2
  exit_code: 1
  verified_at: 2027-01-02T16:37:53Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-bieu-do-vong-phut-SUITE-test_a-r2
  exit_code: 0
  verified_at: 2027-01-02T16:37:53Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-bieu-do-vong-phut-SUITE-test_b-r2
  exit_code: 0
  verified_at: 2027-01-02T16:37:53Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-bieu-do-vong-phut-SUITE-test_that-r2
  exit_code: 0
  verified_at: 2027-01-02T16:37:53Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-bieu-do-vong-phut-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2027-01-02T16:37:53Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-bieu-do-vong-phut-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2027-01-02T16:37:53Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-bieu-do-vong-phut-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r2
  exit_code: 0
  verified_at: 2027-01-02T16:37:53Z

Về lệnh `app_ui` không đạt: đuôi nhật ký cho thấy một phép so chuỗi (`ERR_ASSERTION`, `strictEqual`) giữa hai đầu ra có khoá `bang` (nhóm «Nhóm thử», `unitCode` g1) và `cu`. Đuôi nhật ký không nêu tên ca hay tệp test, nên nguyên nhân CHƯA được xác định. Lệnh này không gắn eval nào, vì vậy `failed_evals` rỗng.

## Known limits

## Ngoài hợp đồng

## Analyst

carried tu round 1 — baseline khong do lai round nay

none — không eval nào được ghi là xanh trên cả nhánh lẫn baseline. Baseline không đo được eval nào, nên chưa chứng minh được eval nào phân biệt mã mới với mã cũ.

Baseline khong do (lý do ghi ở round 1): E1 đến E8, E10, E11 dùng tệp `_acceptance/bieu-do-vong-phut/rang/chay.sh`, tệp này chưa có ở merge-base nên là eval mới, chạy trên mã cũ không phân biệt gì. E9 ghi n-a.

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: E9 failed — phím mũi tên trái không đổi nhãn ngày vì tiêu điểm bàn phím bắt đầu ở ngày cũ nhất. Returned to implementation.

Round 2: E1 đến E11 đạt; lệnh suite `app_ui` (`cd app && npm test`) không đạt. Phát hiện của bước soát ghi ở review-findings.md.

Ghi chú giờ: kết quả máy không trả giờ riêng cho từng lệnh; các dòng verified_at lấy theo mốc trong mã lượt chấm E9 (20270102163753), không kèm múi giờ.
