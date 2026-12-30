---
schema_version: 2
feature_slug: lich-thu-trong-kho-in-gio-tung-buoc
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: e4f956628a7c84f3649f24023da922c1cf4772db
human_signoff: Mạnh 2026-12-25
---

# Evidence Report: lich-thu-trong-kho-in-gio-tung-buoc

Vòng 2: mười một eval và các lệnh suite đều đạt, lượt soát không nêu lỗi nào trong hợp đồng. Còn 5 mục ngoài hợp đồng trong `review-findings.md`. Giờ `verified_at` dưới đây là giờ gọi vòng chấm (`invokedAt` trong `s4-args.json`), không phải giờ xong của từng lệnh.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | script | PASS |
| E3 | AC-2 | test | PASS |
| E4 | AC-3 | test | PASS |
| E5 | AC-4 | test | PASS |
| E6 | AC-5 | script | PASS |
| E7 | AC-6 | ui-check | PASS |
| E8 | AC-4 | script | PASS |
| E9 | AC-6 | test | PASS |
| E10 | AC-6 | test | PASS |
| E11 | AC-6 | test | PASS |

## Evidence

- eval: E1
  run_id: minted-lich-thu-trong-kho-in-gio-tung-buoc-E1-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/lich-thu-trong-kho-in-gio-tung-buoc/probes/truoc-sau.mjs
  verified_at: 2026-12-24T18:17:12Z
  output: |
    cảnh theo lịch: s02-ngay 12 · collector 5 · s08-danh-muc 8 · smoke 6 · thu-duoi-s06 21

    __EXIT=0

- eval: E2
  run_id: minted-lich-thu-trong-kho-in-gio-tung-buoc-E2-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/lich-thu-trong-kho-in-gio-tung-buoc/probes/truoc-sau.mjs
  verified_at: 2026-12-24T18:17:12Z
  output: |
    cảnh theo lịch: s02-ngay 12 · collector 5 · s08-danh-muc 8 · smoke 6 · thu-duoi-s06 21

    __EXIT=0

- eval: E3
  run_id: minted-lich-thu-trong-kho-in-gio-tung-buoc-E3-r2
  exit_code: 0
  baseline: n-a
  verifier: scripts/in-gio-tung-buoc.test.mjs
  verified_at: 2026-12-24T18:17:12Z
  output: |
    ℹ duration_ms 69172.050583

    __EXIT=0

- eval: E4
  run_id: minted-lich-thu-trong-kho-in-gio-tung-buoc-E4-r2
  exit_code: 0
  baseline: red
  verifier: config:executors.test.slm_thuan
  verified_at: 2026-12-24T18:17:12Z
  output: |
    ℹ duration_ms 889.687792

    __EXIT=0

- eval: E5
  run_id: minted-lich-thu-trong-kho-in-gio-tung-buoc-E5-r2
  exit_code: 0
  baseline: red
  verifier: config:executors.test.slm_db
  verified_at: 2026-12-24T18:17:12Z
  output: |
    may-phu-xuat-xu: M5-4 phu-4

    __EXIT=0

- eval: E6
  run_id: minted-lich-thu-trong-kho-in-gio-tung-buoc-E6-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/lich-thu-trong-kho-in-gio-tung-buoc/probes/pham-vi.sh
  verified_at: 2026-12-24T18:17:12Z
  output: |
    ZC36-AC-5 đạt: đúng 17 tệp mã; không đổi job-step.sh, tệp lịch hay migration nào

    __EXIT=0

- eval: E7
  run_id: minted-lich-thu-trong-kho-in-gio-tung-buoc-E7-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.design.ui_check
  verified_at: 2026-12-24T18:17:12Z
  screenshot: evidence/E7-step1.png
  observed: |
    Đã mở cả bốn frame bằng Read.
    E7-step1 (1280 sáng, tab «Tất cả» 25, cuộn tới đầu vùng «Lượt chạy 7 ngày»): Thu hằng ngày S02 · 6 lượt · «1 hỏng», 23/12 ở bước 3/5 «Thu số»; Thu danh mục S08 · 1 lượt · «Dừng giữa chừng»; Thu hằng tuần S01 · 1; Thử nhanh S01 · 6; Thu đuôi S06 · 60. Không hàng nào trong năm hàng này mang «Chưa đo». Số trên tab: Có lượt hỏng 2, Dừng 2, Không hỏng không dừng 7, Không có lượt 0, Chưa đo 15. Chú thích: «Chưa đo tác vụ nào của S09, S10. Mới đo một phần: S03, S06.»
    E7-step2: ngăn «Thu hằng ngày», S02 · 6 lượt · 5 bước khi chạy đủ; Tất cả 6, Xong 5, Hỏng 1. Chỉ lượt 23/12 là «Hỏng», «Ở bước 3/5 «Thu số», mã thoát 1».
    E7-step3: ngăn đã đóng, tab «Chưa đo» đang chọn, số 15, chân bảng «1–10 / 15». Trang 1 gồm Đọc gộp trong lượt đêm, Kiểm nhịp kênh, Bộ canh, Thu số S06, Thu danh bạ S09, Thu bảng hàng S10, Nạp sổ lượt chạy, Cổng nhận tin, Cảnh báo dây, Bật cơ sở dữ liệu khi khởi động; chú thích dưới bảng đúng như kỳ vọng. Không thấy lịch mới nào. Ghi thêm ngoài kỳ vọng: tên «Bật cơ sở dữ liệu khi khởi động» tràn sang cột «7 ngày», đè lên dấu «—».
    E7-step4 (375 tối, tab «Tất cả» 25): cùng vùng, thấy đủ tên năm lịch mới cùng dải 7 ngày; bảng cuộn ngang trong khung riêng nên cột số lượt nằm ngoài khung nhìn; chú thích S09, S10 / S03, S06 có đủ. Trang không tràn ngang.
  network_observed: clean

- eval: E8
  run_id: minted-lich-thu-trong-kho-in-gio-tung-buoc-E8-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/lich-thu-trong-kho-in-gio-tung-buoc/probes/vao-so.sh
  verified_at: 2026-12-24T18:17:12Z
  output: |
    may-phu-xuat-xu: M5-4 phu-4

    __EXIT=0

- eval: E9
  run_id: minted-lich-thu-trong-kho-in-gio-tung-buoc-E9-r2
  exit_code: 0
  baseline: green
  verifier: _acceptance/luot-chay-tren-ops/probes/thuan.sh
  verified_at: 2026-12-24T18:17:12Z
  output: |
    ℹ duration_ms 756.571375

    __EXIT=0

- eval: E10
  run_id: minted-lich-thu-trong-kho-in-gio-tung-buoc-E10-r2
  exit_code: 0
  baseline: green
  verifier: _acceptance/luot-chay-tren-ops/probes/thuan.sh
  verified_at: 2026-12-24T18:17:12Z
  output: |
    ℹ duration_ms 589.970375

    __EXIT=0

- eval: E11
  run_id: minted-lich-thu-trong-kho-in-gio-tung-buoc-E11-r2
  exit_code: 0
  baseline: red
  verifier: _acceptance/luot-chay-tren-ops/probes/app.sh
  verified_at: 2026-12-24T18:17:12Z
  output: |
    may-phu-xuat-xu: M5-4 phu-4

    __EXIT=0

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-lich-thu-trong-kho-in-gio-tung-buoc-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r2
  exit_code: 0
  verified_at: 2026-12-24T18:17:12Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-lich-thu-trong-kho-in-gio-tung-buoc-SUITE-lint-r2
  exit_code: 0
  verified_at: 2026-12-24T18:17:12Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-lich-thu-trong-kho-in-gio-tung-buoc-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r2
  exit_code: 0
  verified_at: 2026-12-24T18:17:12Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-lich-thu-trong-kho-in-gio-tung-buoc-SUITE-test_a-r2
  exit_code: 0
  verified_at: 2026-12-24T18:17:12Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-lich-thu-trong-kho-in-gio-tung-buoc-SUITE-test_b-r2
  exit_code: 0
  verified_at: 2026-12-24T18:17:12Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-lich-thu-trong-kho-in-gio-tung-buoc-SUITE-test_that-r2
  exit_code: 0
  verified_at: 2026-12-24T18:17:12Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-lich-thu-trong-kho-in-gio-tung-buoc-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2026-12-24T18:17:12Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-lich-thu-trong-kho-in-gio-tung-buoc-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2026-12-24T18:17:12Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-lich-thu-trong-kho-in-gio-tung-buoc-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r2
  exit_code: 0
  verified_at: 2026-12-24T18:17:12Z

Ghi thêm của phiên chạy vòng: `pipeline_that` thoát 0 vì tự bỏ qua, không phải vì ca dữ liệu thật đã chạy. Dòng in: «bỏ qua pipeline_that: không đổi …», «ca dữ liệu thật: không kích — chưa có lần xanh nào trên main». Vòng 1 cũng vậy. Các bộ còn lại chạy thật trên M5.

## Known limits

## Ngoài hợp đồng

Có 5 mục ngoài hợp đồng chờ người quyết ở Cổng Bằng chứng, xem `review-findings.md`.

## Analyst

Eval không phân biệt (đạt cả trên nhánh lẫn trên mã gốc):

- E9 (`bash _acceptance/luot-chay-tren-ops/probes/thuan.sh LCO-AC-6`): baseline green. Nó canh sự khớp giữa danh mục của Ops và của sổ, nên chỉ nên đọc như rào hồi quy, không phải bằng chứng cho phần mới. Người xác nhận đó là chủ ý.
- E10 (`bash _acceptance/luot-chay-tren-ops/probes/thuan.sh LCO-AC-4`): baseline green. Cùng cách đọc như E9.

Baseline khong do:

- node _acceptance/lich-thu-trong-kho-in-gio-tung-buoc/probes/truoc-sau.mjs ZC36-AC-1: bo qua baseline: tep _acceptance/lich-thu-trong-kho-in-gio-tung-buoc/probes/truoc-sau.mjs co o cay dang kiem nhung chua co o merge-base 1f4b312d6fcaba338af1e375039ce4980f9e51b4 — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/lich-thu-trong-kho-in-gio-tung-buoc/probes/truoc-sau.mjs ZC36-AC-2: bo qua baseline: tep _acceptance/lich-thu-trong-kho-in-gio-tung-buoc/probes/truoc-sau.mjs co o cay dang kiem nhung chua co o merge-base 1f4b312d6fcaba338af1e375039ce4980f9e51b4 — eval moi, chay tren code cu khong phan biet gi
- node --test scripts/in-gio-tung-buoc.test.mjs scripts/thu-duoi-s06-in-gio.test.mjs scripts/thu-duoi-s06.test.mjs: bo qua baseline: tep scripts/in-gio-tung-buoc.test.mjs co o cay dang kiem nhung chua co o merge-base 1f4b312d6fcaba338af1e375039ce4980f9e51b4 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/lich-thu-trong-kho-in-gio-tung-buoc/probes/vao-so.sh: bo qua baseline: tep _acceptance/lich-thu-trong-kho-in-gio-tung-buoc/probes/vao-so.sh co o cay dang kiem nhung chua co o merge-base 1f4b312d6fcaba338af1e375039ce4980f9e51b4 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/lich-thu-trong-kho-in-gio-tung-buoc/probes/pham-vi.sh: bo qua baseline: tep _acceptance/lich-thu-trong-kho-in-gio-tung-buoc/probes/pham-vi.sh co o cay dang kiem nhung chua co o merge-base 1f4b312d6fcaba338af1e375039ce4980f9e51b4 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: mọi eval máy và ui-check đạt, nhưng lượt soát mã nêu hai lỗi trong hợp đồng (AC-4: nhịp thu đuôi S06 bỏ bản hỏng mà sổ ghi xong; AC-1: phép đo không giữ ranh giới đối số). Trả về sửa.

Round 2: đã sửa cả hai lỗi và chấm lại trên commit mới; mọi eval và lệnh suite đạt, không còn lỗi trong hợp đồng. Các mục ngoài hợp đồng của vòng 1 không được mang sang danh sách của vòng này.

### Re-pin lần 1 — 2026-12-25, do sửa ca thử S02 cho CI Linux và lấy main f173b6062
run_id: repin-20261225T020112Z-28040
sha: 4c6f5e8c0b28700b06e22674f8b6f55c76b00bac · suites: 9 lệnh exit 0 · evals: 10/10 eval máy đạt kỳ vọng · ngoài làn máy: E7 · chạy lại theo phần đổi: E1 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/lich-thu-trong-kho-in-gio-tung-buoc/probes/pham-vi.sh), E2 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/lich-thu-trong-kho-in-gio-tung-buoc/probes/pham-vi.sh), E3 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/lich-thu-trong-kho-in-gio-tung-buoc/probes/pham-vi.sh), E4 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/lich-thu-trong-kho-in-gio-tung-buoc/probes/pham-vi.sh), E5 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/lich-thu-trong-kho-in-gio-tung-buoc/probes/pham-vi.sh), E8 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/lich-thu-trong-kho-in-gio-tung-buoc/probes/pham-vi.sh), E6 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/lich-thu-trong-kho-in-gio-tung-buoc/probes/pham-vi.sh), E9 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/lich-thu-trong-kho-in-gio-tung-buoc/probes/pham-vi.sh), E10 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/lich-thu-trong-kho-in-gio-tung-buoc/probes/pham-vi.sh), E11 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/lich-thu-trong-kho-in-gio-tung-buoc/probes/pham-vi.sh)

### Re-pin lần 2 — 2026-12-30, do lấy main (PL22) và sửa chiều đỏ E8 của ZC36 theo lời Mạnh 30/12
run_id: repin-20261230T000429Z-86098
sha: e4f956628a7c84f3649f24023da922c1cf4772db · suites: 9 lệnh exit 0 · evals: 10/10 eval máy đạt kỳ vọng · ngoài làn máy: E7 · diff chạm vật đo ngoài làn máy: E7 — chưa chứng lại, đi vòng S4 delta · chạy lại theo phần đổi: E1 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/lich-thu-trong-kho-in-gio-tung-buoc/probes/truoc-sau.mjs), E2 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/lich-thu-trong-kho-in-gio-tung-buoc/probes/truoc-sau.mjs), E3 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/lich-thu-trong-kho-in-gio-tung-buoc/probes/truoc-sau.mjs), E4 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/lich-thu-trong-kho-in-gio-tung-buoc/probes/truoc-sau.mjs), E5 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/lich-thu-trong-kho-in-gio-tung-buoc/probes/truoc-sau.mjs), E8 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/lich-thu-trong-kho-in-gio-tung-buoc/probes/truoc-sau.mjs), E6 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/lich-thu-trong-kho-in-gio-tung-buoc/probes/truoc-sau.mjs), E9 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/lich-thu-trong-kho-in-gio-tung-buoc/probes/truoc-sau.mjs), E10 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/lich-thu-trong-kho-in-gio-tung-buoc/probes/truoc-sau.mjs), E11 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/lich-thu-trong-kho-in-gio-tung-buoc/probes/truoc-sau.mjs)
