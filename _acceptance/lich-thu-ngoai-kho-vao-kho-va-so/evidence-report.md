---
schema_version: 2
feature_slug: lich-thu-ngoai-kho-vao-kho-va-so
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 5c141d678099ba91730e4d4e2e2511f705f30459
human_signoff: Mạnh 2026-12-27
---

# Evidence Report: lich-thu-ngoai-kho-vao-kho-va-so

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-1 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-3 | test | PASS |
| E5 | AC-2 | test | PASS |
| E6 | AC-4 | test | PASS |
| E7 | AC-4 | test | PASS |
| E8 | AC-4 | test | PASS |
| E9 | AC-4 | ui-check | PASS |
| E10 | AC-5 | script | PASS |

## Evidence

- eval: E1
  run_id: minted-lich-thu-ngoai-kho-vao-kho-va-so-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/lich-thu-ngoai-kho-vao-kho-va-so/probes/truoc-sau.mjs
  verified_at: 2026-12-26T13:45:20Z
  output: |
    may-phu-xuat-xu: M5-4 phu-4

    __EXIT=0

- eval: E2
  run_id: minted-lich-thu-ngoai-kho-vao-kho-va-so-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: scripts/lich-nguon-kho-run.test.mjs
  verified_at: 2026-12-26T13:45:20Z
  output: |
    may-phu-xuat-xu: M5-4 phu-4

    __EXIT=0

- eval: E3
  run_id: minted-lich-thu-ngoai-kho-vao-kho-va-so-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.slm_thuan
  verified_at: 2026-12-26T13:45:20Z
  output: |
    may-phu-xuat-xu: M5-4 phu-4

    __EXIT=0

- eval: E4
  run_id: minted-lich-thu-ngoai-kho-vao-kho-va-so-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.slm_db
  verified_at: 2026-12-26T13:45:20Z
  output: |
    may-phu-xuat-xu: M5-4 phu-4

    __EXIT=0

- eval: E5
  run_id: minted-lich-thu-ngoai-kho-vao-kho-va-so-E5-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/lich-thu-ngoai-kho-vao-kho-va-so/probes/vao-db.sh
  verified_at: 2026-12-26T13:45:20Z
  output: |
    may-phu-xuat-xu: M5-4 phu-4

    __EXIT=0

- eval: E6
  run_id: minted-lich-thu-ngoai-kho-vao-kho-va-so-E6-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/luot-chay-tren-ops/probes/thuan.sh
  verified_at: 2026-12-26T13:45:20Z
  output: |
    may-phu-xuat-xu: M5-4 phu-4

    __EXIT=0

- eval: E7
  run_id: minted-lich-thu-ngoai-kho-vao-kho-va-so-E7-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/luot-chay-tren-ops/probes/thuan.sh
  verified_at: 2026-12-26T13:45:20Z
  output: |
    may-phu-xuat-xu: M5-4 phu-4

    __EXIT=0

- eval: E8
  run_id: minted-lich-thu-ngoai-kho-vao-kho-va-so-E8-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/luot-chay-tren-ops/probes/app.sh
  verified_at: 2026-12-26T13:45:20Z
  output: |
    may-phu-xuat-xu: M5-4 phu-4

    __EXIT=0

- eval: E9
  run_id: 20261226134520
  exit_code: 0
  baseline: n-a
  verifier: config:executors.design.ui_check
  verified_at: 2026-12-26T13:45:20Z
  screenshot: evidence/E9-step1.png
  observed: |
    Nguồn ảnh, theo ban-chay.json: sha=465c2adcd5d296edd3bd703ab271abf57ba40eeb, may=OMRE-MANHPL-M5.local, luc=2026-12-26T13:45:05.977Z.

    E9-step1 (1280 sáng, /ops/collections, bảng «Lượt chạy 7 ngày», tab Tất cả 25): Có lượt hỏng 3, Dừng giữa chừng 4, Không hỏng không dừng 7, Không có lượt 0, Chưa đo 12. Hàng «Thu số» (S06) 12 lượt, «1 hỏng», 10:44 · 26/12 ở bước 1/1 «Thu số điện thoại». Hàng «Thu danh bạ» (S09) 1 lượt, «Dừng giữa chừng», dừng sau bước 1/2 «Thu danh bạ». Hai hàng này không mang «Chưa đo». Trang 1/3 không có hàng S10 (nó nằm ở step5). Chú thích: «Sổ nạp lúc 20:44 · 26/12. Mới đo một phần: S03. Ô nét đứt: ...».

    E9-step2 (ngăn «Thu số», S06, 12 lượt trong 7 ngày, 1 bước khi chạy đủ): tab Tất cả 12, Xong 11, Hỏng 1. Đúng một hàng «Hỏng» (10:44 · 26/12), «Ở bước 1/1 «Thu số điện thoại», mã thoát 2». Nền sau ngăn đang ở tab «Có lượt hỏng 3».

    E9-step3 (tab «Chưa đo» 12, hiện 1–10 / 12): Đọc gộp trong lượt đêm, Kiểm nhịp kênh, Bộ canh, Nạp sổ lượt chạy, Cổng nhận tin, Cảnh báo dây, Bật cơ sở dữ liệu khi khởi động, Áp lệnh Ops, Đo chỉ tiêu thu, Sao lưu ổ ngoài. Hai hàng còn lại ở trang 2, không chụp. Không có Thu số, Thu danh bạ hay Thu bảng hàng trong trang này. Chú thích có «Mới đo một phần: S03.» và không có «Chưa đo tác vụ nào của». Nhận xét ngoài tiêu chí: dấu «—» ở cột 7 ngày đè lên đuôi tên «Bật cơ sở dữ liệu khi khởi động».

    E9-step5 (tab «Không hỏng, không dừng» 7): Thu hằng tuần, Thử nhanh, Nạp đêm, Thu và nạp, Chế biến hằng ngày, Thu đuôi, «Thu bảng hàng» (S10) với 1 lượt, «Xong» 20:44 · 21/12 · 40 giây, «Không có». Hàng S10 không mang «Chưa đo».

    E9-step4 (375 tối, cùng vùng, tab Tất cả 25): thấy Thu số (S06), Thu danh bạ (S09) và các hàng khác. Bảng cuộn ngang bên trong khung (cột «Lượt gần nhất» bị cắt, có thanh cuộn), trang không tràn ngang. Phân trang 1–10 / 25, chú thích «Mới đo một phần: S03». khung[1].rong: scrollWidth=375, clientWidth=375.
  network_observed: n-a (driver)

- eval: E10
  run_id: minted-lich-thu-ngoai-kho-vao-kho-va-so-E10-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/lich-thu-ngoai-kho-vao-kho-va-so/probes/pham-vi.sh
  verified_at: 2026-12-26T13:45:20Z
  output: |
    may-phu-xuat-xu: M5-4 phu-4

    __EXIT=0

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-lich-thu-ngoai-kho-vao-kho-va-so-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-12-26T13:45:20Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-lich-thu-ngoai-kho-vao-kho-va-so-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-12-26T13:45:20Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-lich-thu-ngoai-kho-vao-kho-va-so-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 0
  verified_at: 2026-12-26T13:45:20Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-lich-thu-ngoai-kho-vao-kho-va-so-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2026-12-26T13:45:20Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-lich-thu-ngoai-kho-vao-kho-va-so-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-12-26T13:45:20Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-lich-thu-ngoai-kho-vao-kho-va-so-SUITE-test_that-r1
  exit_code: 0
  verified_at: 2026-12-26T13:45:20Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-lich-thu-ngoai-kho-vao-kho-va-so-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-26T13:45:20Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-lich-thu-ngoai-kho-vao-kho-va-so-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-26T13:45:20Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-lich-thu-ngoai-kho-vao-kho-va-so-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r1
  exit_code: 0
  verified_at: 2026-12-26T13:45:20Z

## Known limits

- Đoạn đầu ra được giữ lại cho các eval máy chỉ gồm dòng xuất xứ máy phụ và dấu kết thúc. Số ca mà từng phép đo kỳ vọng (ca đạt, ca bỏ qua, chiều đỏ) không hiện trong báo cáo này.
- `verified_at` là mốc khởi lượt chấm, lấy theo mã lượt 20261226134520. Không ghi được giờ riêng của từng lệnh.
- Giao diện, ngoài tiêu chí: ở 1280 px, tab «Chưa đo», dấu «—» đè lên đuôi tên «Bật cơ sở dữ liệu khi khởi động» (E9-step3.png).
- ZC39 «S10 báo xong khi thử dở», chưa sửa ở vòng này: trình duyệt của S10 dừng giữa chừng mà không báo lỗi thì bản thu dở vẫn được nạp và sổ ghi «Xong». Chưa thấy xảy ra ở lượt thật.
- ZC40 «S06 thu số hỏng phải báo», chưa sửa ở vòng này, có hai lỗi. Một: trang S06 lỗi hay đổi nút thì lượt không lấy được số nào vẫn ghi «Xong». Hai: ghi số vào DB hỏng thì lượt cũng ghi «Xong»; số còn trong bản thu và có lệnh bù.
- Ngưỡng của bước nạp S09, S10: dưới 90% số căn đọc được mã căn (S09 tính cả giá bán) thì không nạp và sổ ghi «Hỏng». Số nền các bản tháng 12: S09 bốn bản, mã căn 100%, giá bán 97,99%; S10 năm bản gộp cả nguồn, mã căn 100%. Nguồn ẩn giá hơn 10% số căn S09 thì lịch dừng nạp cho tới khi có người nới ngưỡng.
- Trước lượt này có bốn lượt chấm bị dừng giữa chừng, chưa lượt nào ra phán quyết: một lượt vì bộ kiểm có sẵn báo đỏ với ba lịch mới, ba lượt vì tìm ra bản thu rỗng hay đổi khuôn vẫn được nạp. Lý do và mã lượt ở `run-log.jsonl`.
- Không chạy phép đo trên commit gốc để đối chứng, theo lời giám sát 26/12. Chiều đỏ nằm trong lệnh của từng phép đo.
- Commit được chấm đứng trên main 39f0e333a cộng nhánh BT33 (ed615b97e), chưa phải main lúc gộp. Lấy main lần nữa thì phải xét lại bằng chứng.

## Ngoài hợp đồng

Chi tiết ở `review-findings.md`; người quyết ở Gate 2.

- Tệp bọc S06 thu số không in dòng JOB FAIL khi bước thu hỏng (mức low).
- Bộ thử tệp bọc S09/S10 truyền nguyên env của máy, trái lời khai (mức low).
- LNK-2 chỉ đếm bảng bản thu, bỏ qua số dòng stg (mức medium).
- Luật «dự án đủ căn» không có ca nào đối chiếu với view 130 (mức medium).
- Phép soát địa chỉ, tên miền, khoá ở E10 hẹp hơn lời khai (mức low).

## Analyst

carried tu round truoc — baseline khong do lai round nay

Eval không phân biệt: không có eval nào được liệt kê.

Baseline khong do: trường `baseline` của mọi eval ghi n-a. Hợp đồng (mục Notes) ghi lượt chấm đi khoá M5 thì tắt bước đối chứng trên commit gốc; chiều đỏ của từng phép đo nằm trong lệnh của nó.

## Variance

none — không có eval nào chạy nhiều lần.

## Iterations

Round 1: E1–E10 và các lệnh suite đạt tại commit 465c2adcd5d296edd3bd703ab271abf57ba40eeb.

### Re-pin lần 1 — 2026-12-27, do lấy main có HT7, BT7, HT95 và bản sửa SLT-DC-7
run_id: repin-20261227T052034Z-17193
sha: 5c141d678099ba91730e4d4e2e2511f705f30459 · suites: 9 lệnh exit 0 · evals: 9/9 eval máy đạt kỳ vọng · ngoài làn máy: E9 · chạy lại theo phần đổi: E1 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/lich-thu-ngoai-kho-vao-kho-va-so/probes/pham-vi.sh), E2 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/lich-thu-ngoai-kho-vao-kho-va-so/probes/pham-vi.sh), E3 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/lich-thu-ngoai-kho-vao-kho-va-so/probes/pham-vi.sh), E4 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/lich-thu-ngoai-kho-vao-kho-va-so/probes/pham-vi.sh), E5 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/lich-thu-ngoai-kho-vao-kho-va-so/probes/pham-vi.sh), E6 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/lich-thu-ngoai-kho-vao-kho-va-so/probes/pham-vi.sh), E7 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/lich-thu-ngoai-kho-vao-kho-va-so/probes/pham-vi.sh), E8 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/lich-thu-ngoai-kho-vao-kho-va-so/probes/pham-vi.sh), E10 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/lich-thu-ngoai-kho-vao-kho-va-so/probes/pham-vi.sh)
