---
schema_version: 2
feature_slug: lich-thu-trong-kho-in-gio-tung-buoc
verdict: PENDING-JUDGMENT
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: d242ff163fd191d6c9d89853fec816483ee807e7
human_signoff:
---

# Evidence Report: lich-thu-trong-kho-in-gio-tung-buoc

còn 2 mục trong hợp đồng chưa định đoạt — người quyết ở Cổng Bằng chứng

Mọi phép đo máy và phép xem màn đều đạt. Lượt soát mã còn nêu hai lỗi trong hợp đồng (AC-4, AC-1) mà các phép đo này không bắt được; đọc `review-findings.md` trước khi ký. Giờ `verified_at` dưới đây là giờ gọi vòng chấm (`invokedAt` trong `s4-args.json`), không phải giờ xong của từng lệnh.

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
  run_id: minted-lich-thu-trong-kho-in-gio-tung-buoc-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/lich-thu-trong-kho-in-gio-tung-buoc/probes/truoc-sau.mjs
  verified_at: 2026-12-24T14:42:13Z
  output: |
    cảnh theo lịch: s02-ngay 12 · collector 5 · s08-danh-muc 8 · smoke 6 · thu-duoi-s06 20

    __EXIT=0

- eval: E2
  run_id: minted-lich-thu-trong-kho-in-gio-tung-buoc-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/lich-thu-trong-kho-in-gio-tung-buoc/probes/truoc-sau.mjs
  verified_at: 2026-12-24T14:42:13Z
  output: |
    cảnh theo lịch: s02-ngay 12 · collector 5 · s08-danh-muc 8 · smoke 6 · thu-duoi-s06 20

    __EXIT=0

- eval: E3
  run_id: minted-lich-thu-trong-kho-in-gio-tung-buoc-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: scripts/in-gio-tung-buoc.test.mjs
  verified_at: 2026-12-24T14:42:13Z
  output: |
    ℹ duration_ms 87004.605292

    __EXIT=0

- eval: E4
  run_id: minted-lich-thu-trong-kho-in-gio-tung-buoc-E4-r1
  exit_code: 0
  baseline: red
  verifier: config:executors.test.slm_thuan
  verified_at: 2026-12-24T14:42:13Z
  output: |
    ℹ duration_ms 874.742667

    __EXIT=0

- eval: E5
  run_id: minted-lich-thu-trong-kho-in-gio-tung-buoc-E5-r1
  exit_code: 0
  baseline: red
  verifier: config:executors.test.slm_db
  verified_at: 2026-12-24T14:42:13Z
  output: |
    may-phu-xuat-xu: M5 phu

    __EXIT=0

- eval: E6
  run_id: minted-lich-thu-trong-kho-in-gio-tung-buoc-E6-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/lich-thu-trong-kho-in-gio-tung-buoc/probes/pham-vi.sh
  verified_at: 2026-12-24T14:42:13Z
  output: |
    ZC36-AC-5 đạt: đúng 19 tệp mã; không đổi job-step.sh, tệp lịch hay migration nào

    __EXIT=0

- eval: E7
  run_id: 20261224144213
  exit_code: 0
  baseline: n-a
  verifier: config:executors.design.ui_check
  verified_at: 2026-12-24T14:42:13Z
  screenshot: evidence/E7-step1.png
  observed: |
    E7-step1.png (1280 sáng, tab «Tất cả»): thẻ «Lượt chạy 7 ngày»; tab Tất cả 25, Có lượt hỏng 2, Dừng giữa chừng 2, Không hỏng không dừng 7, Không có lượt 0, Chưa đo 15. Thu hằng ngày S02 có 6 lượt, «1 hỏng» ở 17:45 · 23/12 bước 3/5 «Thu số»; Thu danh mục S08 1 lượt (Dừng giữa chừng); Thu hằng tuần S01 1; Thử nhanh S01 6; Thu đuôi S06 60. Không hàng nào trong năm hàng mang «Chưa đo». Phân trang 1–10 / 25.
    E7-step2.png: ngăn bên phải «Thu hằng ngày», «S02 · Hiệu chuẩn · 6 lượt trong 7 ngày · 5 bước khi chạy đủ»; tab Tất cả 6, Xong 5, Hỏng 1; đúng một dòng «Hỏng» (17:45 · 23/12, «Ở bước 3/5 «Thu số», mã thoát 1», 40 giây), năm dòng còn lại «Xong». Nền mờ đang ở tab «Có lượt hỏng».
    E7-step3.png: tab «Chưa đo» đang chọn, số 15, phân trang 1–10 / 15; trang đầu có Đọc gộp trong lượt đêm, Kiểm nhịp kênh, Bộ canh, Thu số, Thu danh bạ, Thu bảng hàng, Nạp sổ lượt chạy, Cổng nhận tin, Cảnh báo dây, Bật cơ sở dữ liệu khi khởi động; không có lịch nào trong năm lịch mới. Chú thích «Chưa đo tác vụ nào của S09, S10. Mới đo một phần: S03, S06.». Tên «Bật cơ sở dữ liệu khi khởi động» chồng nhẹ lên dấu «—» cột 7 ngày.
    E7-step4.png (375 px tối, tab «Tất cả» 25): cùng thẻ, bảng cuộn ngang trong khung riêng, trang không tràn; thấy Thu hằng ngày, Nạp 15 phút, Thu danh mục, Thu hằng tuần, Thử nhanh, Nạp đêm, Thu và nạp, Chế biến hằng ngày, Thu đuôi với ô 7 ngày; cột «Số lượt» nằm ngoài khung nhìn, phải cuộn bảng mới thấy.
  network_observed: clean

- eval: E8
  run_id: minted-lich-thu-trong-kho-in-gio-tung-buoc-E8-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/lich-thu-trong-kho-in-gio-tung-buoc/probes/vao-so.sh
  verified_at: 2026-12-24T14:42:13Z
  output: |
    may-phu-xuat-xu: M5 phu

    __EXIT=0

- eval: E9
  run_id: minted-lich-thu-trong-kho-in-gio-tung-buoc-E9-r1
  exit_code: 0
  baseline: green
  verifier: _acceptance/luot-chay-tren-ops/probes/thuan.sh
  verified_at: 2026-12-24T14:42:13Z
  output: |
    ℹ duration_ms 785.424167

    __EXIT=0

- eval: E10
  run_id: minted-lich-thu-trong-kho-in-gio-tung-buoc-E10-r1
  exit_code: 0
  baseline: green
  verifier: _acceptance/luot-chay-tren-ops/probes/thuan.sh
  verified_at: 2026-12-24T14:42:13Z
  output: |
    ℹ duration_ms 635.426667

    __EXIT=0

- eval: E11
  run_id: minted-lich-thu-trong-kho-in-gio-tung-buoc-E11-r1
  exit_code: 0
  baseline: red
  verifier: _acceptance/luot-chay-tren-ops/probes/app.sh
  verified_at: 2026-12-24T14:42:13Z
  output: |
    may-phu-xuat-xu: M5 phu

    __EXIT=0

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-lich-thu-trong-kho-in-gio-tung-buoc-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-12-24T14:42:13Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-lich-thu-trong-kho-in-gio-tung-buoc-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-12-24T14:42:13Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-lich-thu-trong-kho-in-gio-tung-buoc-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 0
  verified_at: 2026-12-24T14:42:13Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-lich-thu-trong-kho-in-gio-tung-buoc-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2026-12-24T14:42:13Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-lich-thu-trong-kho-in-gio-tung-buoc-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-12-24T14:42:13Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-lich-thu-trong-kho-in-gio-tung-buoc-SUITE-test_that-r1
  exit_code: 0
  verified_at: 2026-12-24T14:42:13Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-lich-thu-trong-kho-in-gio-tung-buoc-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-24T14:42:13Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-lich-thu-trong-kho-in-gio-tung-buoc-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-24T14:42:13Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-lich-thu-trong-kho-in-gio-tung-buoc-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r1
  exit_code: 0
  verified_at: 2026-12-24T14:42:13Z

## Known limits

## Ngoài hợp đồng

Có 8 mục ngoài hợp đồng chờ người quyết ở Cổng Bằng chứng, xem `review-findings.md`.

## Analyst

Eval không phân biệt (đạt cả trên nhánh lẫn trên mã gốc):

- E9 (`bash _acceptance/luot-chay-tren-ops/probes/thuan.sh LCO-AC-6`): baseline green. Nó canh sự khớp giữa danh mục của Ops và của sổ, nên chỉ nên đọc như rào hồi quy, không phải bằng chứng cho phần mới. Người xác nhận đó là chủ ý.
- E10 (`bash _acceptance/luot-chay-tren-ops/probes/thuan.sh LCO-AC-4`): baseline green. Cùng cách đọc như E9.

Baseline khong do:

- node _acceptance/lich-thu-trong-kho-in-gio-tung-buoc/probes/truoc-sau.mjs ZC36-AC-1: bo qua baseline: tep _acceptance/lich-thu-trong-kho-in-gio-tung-buoc/probes/truoc-sau.mjs co o cay dang kiem nhung chua co o merge-base 6538f1d614b4192106857707850a2fef5900defc — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/lich-thu-trong-kho-in-gio-tung-buoc/probes/truoc-sau.mjs ZC36-AC-2: bo qua baseline: tep _acceptance/lich-thu-trong-kho-in-gio-tung-buoc/probes/truoc-sau.mjs co o cay dang kiem nhung chua co o merge-base 6538f1d614b4192106857707850a2fef5900defc — eval moi, chay tren code cu khong phan biet gi
- node --test scripts/in-gio-tung-buoc.test.mjs scripts/thu-duoi-s06.test.mjs: bo qua baseline: tep scripts/in-gio-tung-buoc.test.mjs co o cay dang kiem nhung chua co o merge-base 6538f1d614b4192106857707850a2fef5900defc — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/lich-thu-trong-kho-in-gio-tung-buoc/probes/vao-so.sh: bo qua baseline: tep _acceptance/lich-thu-trong-kho-in-gio-tung-buoc/probes/vao-so.sh co o cay dang kiem nhung chua co o merge-base 6538f1d614b4192106857707850a2fef5900defc — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/lich-thu-trong-kho-in-gio-tung-buoc/probes/pham-vi.sh: bo qua baseline: tep _acceptance/lich-thu-trong-kho-in-gio-tung-buoc/probes/pham-vi.sh co o cay dang kiem nhung chua co o merge-base 6538f1d614b4192106857707850a2fef5900defc — eval moi, chay tren code cu khong phan biet gi

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: mọi eval máy và ui-check đạt; verdict chờ người quyết.
